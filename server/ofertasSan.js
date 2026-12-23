/**
 * Proxy de solo lectura para consultar ofertas SAN (https://sapapi.red.com.sv/api/Procesos/consultaofertassan).
 * La llave se obtiene únicamente de SAP_API_KEY (variable de servidor).
 * Mantiene caché en memoria (5 min) y respaldo ante fallos (60 min), compactando cada oferta
 * únicamente con las líneas cuya Descripcion inicia con "EQUIPO" (excluyendo SIM Cards y consolas).
 */
export const OFERTAS_SAN_URL = 'https://sapapi.red.com.sv/api/Procesos/consultaofertassan'
export const OFERTAS_SAN_CACHE_MS = 10 * 60 * 1000
export const OFERTAS_SAN_RESPALDO_MS = 120 * 60 * 1000
export const OFERTAS_SAN_ESPERA_MS = 50 * 1000

let cacheOfertas = null // { lista, generadoEn, t }
let consultaEnVuelo = null

export function vaciarCacheOfertasSan() {
  cacheOfertas = null
  consultaEnVuelo = null
}

/** Convierte fechas de SAN ("14/01/2021 10:16:34 a.m." o ISO) a "YYYY-MM-DD". */
export function parsearFechaOfertaSan(rawDate) {
  const value = String(rawDate ?? '').trim()
  if (!value) return ''
  const isoMatch = value.match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (isoMatch) return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`
  const dmyMatch = value.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/)
  if (!dmyMatch) return ''
  const dd = Number(dmyMatch[1])
  const mm = Number(dmyMatch[2])
  const yyyy = Number(dmyMatch[3])
  if (mm < 1 || mm > 12 || dd < 1 || dd > 31 || yyyy < 1990) return ''
  return `${yyyy}-${String(mm).padStart(2, '0')}-${String(dd).padStart(2, '0')}`
}

/** Determina si la línea de detalle corresponde a un equipo/radio válido (inicia con "EQUIPO" y no es consola). */
export function esDescripcionEquipoValida(descripcion) {
  const texto = String(descripcion ?? '').trim()
  if (!texto) return false
  const upper = texto.toUpperCase()
  if (!upper.startsWith('EQUIPO')) return false
  const esConsola = /\bCONSOLAS?\b/i.test(upper)
  const mencionaRadio = /\bRADIOS?\b/i.test(upper)
  if (esConsola && !mencionaRadio) return false
  return true
}

/** Determina si la línea de detalle corresponde a una SIM (incluye carrier/4G como TIGO 4G o códigos 730xxx) excluyendo equipos, consolas y accesorios. */
export function esDescripcionSimValida(descripcion, itemCode = '') {
  const texto = String(descripcion ?? '').trim()
  const code = String(itemCode ?? '').trim().toUpperCase()
  if (!texto && !code) return false
  if (esDescripcionEquipoValida(texto)) return false
  const upper = texto.toUpperCase()
  if (/\bCONSOLAS?\b/i.test(upper)) return false
  if (/\b(CARGADOR|BATERIA|ANTENA|MICROFONO|CABLE|FUENTE|CLIP|HOLSTER|ESTUCHE|BASE|MANOS\s*LIBRES|AURICULAR|DIADEMA|CUNA|SOPORTE|INSTALACION|FLETE|ENVIO|MANTENIMIENTO)\b/i.test(upper)) {
    return false
  }
  if (/\bSIMS?\b|SIM\s*CARD|SIMCARD|TARJETA\s*SIM|\bIMSI\b|\bCHIP\b|\bESIM\b|\bFLEXI\s*POOL\b/i.test(upper)) return true
  if (/(?:^|[-_])73\d{3,}/i.test(code) || /(?:^|[-_])SIM/i.test(code)) return true
  if (/\b(TIGO|CLARO|MOVISTAR|DIGICEL|TELEFONICA)\b/i.test(upper)) return true
  if (/^(?:DATOS|PLAN|INTERNET)\b/i.test(upper) && /\b([345]G|LTE|MB|GB|TB|M2M)\b/i.test(upper)) return true
  return false
}

function resolverTextoCondicion(texto) {
  const upper = String(texto ?? '').trim().toUpperCase()
  if (!upper || upper === 'NO DEFINIDO' || upper === 'N/A' || upper === 'NULL') return ''
  if (/USAD/i.test(upper)) return 'usado'
  if (/REFURB|RECUPERAD/i.test(upper)) return 'refurbished'
  if (/NUEV/i.test(upper)) return 'nuevo'
  return ''
}

/**
 * Clasifica Nuevo / Usado / Refurbished alternando entre:
 * 1) Paréntesis al final de Descripcion: (USADO), (REFURBISHED), (NUEVO)
 * 2) Campo EstadoArticulo (ignorando "No definido")
 * 3) Palabra clave libre en Descripcion
 * 4) Prefijo de ItemCode (1-/N- => nuevo, 2-/U- => usado, 3-/R- => refurbished)
 * Si ninguna señal indica condición, clasifica como "nuevo".
 */
export function clasificarCondicionArticulo({ descripcion = '', estadoArticulo = '', itemCode = '' } = {}) {
  const texto = String(descripcion ?? '').trim()
  if (texto) {
    const matches = [...texto.matchAll(/\(([^)]+)\)/g)]
    const fragmentos = matches.map((m) => m[1].trim()).reverse()
    for (const frag of fragmentos) {
      const c = resolverTextoCondicion(frag)
      if (c) return c
    }
  }

  const porEstado = resolverTextoCondicion(estadoArticulo)
  if (porEstado) return porEstado

  if (texto) {
    const upper = texto.toUpperCase()
    if (/\bUSAD[OA]?S?\b/i.test(upper)) return 'usado'
    if (/REFURB|RECUPERAD/i.test(upper)) return 'refurbished'
    if (/\bNUEV[OA]?S?\b/i.test(upper)) return 'nuevo'
  }

  const code = String(itemCode ?? '').trim().toUpperCase()
  if (/^(?:2|U)[-_]/.test(code)) return 'usado'
  if (/^(?:3|R)[-_]/.test(code)) return 'refurbished'
  if (/^(?:1|N)[-_]/.test(code)) return 'nuevo'

  return 'nuevo'
}

/** Alias compatible con llamadas previas por descripción únicamente. */
export function clasificarCondicionDescripcion(descripcion) {
  return clasificarCondicionArticulo({ descripcion })
}

function extraerListaIdentificadores(d) {
  const posiblesArrays = [
    d.series, d.Series, d.imeis, d.IMEIs, d.Imeis,
    d.numerosSerie, d.NumerosSerie, d.detalleSeries, d.DetalleSeries,
    d.identificadores, d.Identificadores,
  ]
  const lista = []
  for (const arr of posiblesArrays) {
    if (!Array.isArray(arr)) continue
    for (const entry of arr) {
      if (typeof entry === 'string' || typeof entry === 'number') {
        const val = String(entry).trim()
        if (val) lista.push(val)
      } else if (entry && typeof entry === 'object') {
        const val = String(
          entry.imei ?? entry.IMEI ?? entry.Imei
          ?? entry.iccid ?? entry.ICCID ?? entry.Iccid
          ?? entry.serienumero ?? entry.SerieNumero ?? entry.Serienumero ?? entry.SERIENUMERO
          ?? entry.serie ?? entry.Serie ?? entry.SERIE
          ?? entry.DistNumber ?? entry.MnfSerial
          ?? entry.identificador ?? entry.Identificador ?? ''
        ).trim()
        if (val) lista.push(val)
      }
    }
  }
  return [...new Set(lista)]
}

function agruparLineasDetalleSan(filas) {
  const grupos = new Map()
  for (const row of filas) {
    const key = [
      row.linea != null && row.linea !== '' ? String(row.linea) : '',
      row.itemCode.toUpperCase(),
      row.descripcion.toUpperCase(),
      row.bodega.toUpperCase(),
      row.condicion,
    ].join('|')

    let entry = grupos.get(key)
    if (!entry) {
      entry = {
        linea: row.linea,
        itemCode: row.itemCode,
        descripcion: row.descripcion,
        estadoArticulo: row.estadoArticulo,
        condicion: row.condicion,
        bodega: row.bodega,
        imei: row.imei,
        iccid: row.iccid,
        serie: row.serie,
        identificador: row.identificador,
        seriesSet: new Set(),
        maxSerialRowQty: 0,
        noSerialQty: 0,
        hasSerialRows: false,
      }
      grupos.set(key, entry)
    }

    if (!entry.imei && row.imei) entry.imei = row.imei
    if (!entry.iccid && row.iccid) entry.iccid = row.iccid
    if (!entry.serie && row.serie) entry.serie = row.serie
    if (!entry.identificador && row.identificador) entry.identificador = row.identificador

    const rowIds = new Set(Array.isArray(row.series) ? row.series : [])
    if (row.identificador) rowIds.add(row.identificador)

    if (rowIds.size > 0) {
      entry.hasSerialRows = true
      entry.maxSerialRowQty = Math.max(entry.maxSerialRowQty, row.cantidad)
      for (const id of rowIds) entry.seriesSet.add(id)
    } else {
      entry.noSerialQty += row.cantidad
    }
  }

  return Array.from(grupos.values()).map((g) => {
    const series = Array.from(g.seriesSet)
    const serialQty = g.hasSerialRows ? Math.max(g.maxSerialRowQty, series.length) : 0
    const cantidad = Math.max(1, g.noSerialQty + serialQty)
    const identificador = g.identificador || series[0] || ''
    return {
      linea: g.linea,
      itemCode: g.itemCode,
      descripcion: g.descripcion,
      estadoArticulo: g.estadoArticulo,
      cantidad,
      condicion: g.condicion,
      bodega: g.bodega,
      ...(g.imei ? { imei: g.imei } : {}),
      ...(g.iccid ? { iccid: g.iccid } : {}),
      ...(g.serie ? { serie: g.serie } : {}),
      ...(identificador ? { identificador } : {}),
      ...(series.length > 0 ? { series } : {}),
    }
  })
}

/** Compacta una oferta de SAN conservando líneas válidas de EQUIPO y las líneas de SIM asociadas. */
export function compactarOfertaSan(raw) {
  if (!raw || typeof raw !== 'object') return null
  const rawDetalle = Array.isArray(raw.detalle) ? raw.detalle : []
  const rawEquipos = []
  const rawSims = []

  for (const d of rawDetalle) {
    if (!d || typeof d !== 'object') continue
    const itemCode = String(d.ItemCode ?? d.itemCode ?? '').trim()
    const descripcion = String(d.Descripcion ?? d.descripcion ?? '').trim()
    const estadoArticulo = String(d.EstadoArticulo ?? d.estadoArticulo ?? '').trim()
    const cantidadRaw = Number(d.Cantidad ?? d.cantidad ?? 0)
    const cantidad = Number.isFinite(cantidadRaw) && cantidadRaw > 0 ? Math.round(cantidadRaw) : 1
    const imei = String(d.imei ?? d.IMEI ?? d.Imei ?? '').trim()
    const iccid = String(d.iccid ?? d.ICCID ?? d.Iccid ?? d.imsi ?? d.IMSI ?? '').trim()
    const serie = String(
      d.serienumero ?? d.SerieNumero ?? d.Serienumero ?? d.SERIENUMERO
      ?? d.serie ?? d.Serie ?? d.SERIE ?? d.numSerie ?? d.NumSerie
      ?? d.numeroSerie ?? d.NumeroSerie ?? d.DistNumber ?? d.MnfSerial ?? ''
    ).trim()
    const identificador = String(d.identificador ?? d.Identificador ?? '').trim() || imei || iccid || serie
    const series = extraerListaIdentificadores(d)
    const bodega = String(
      d.BodegaOrigen ?? d.bodegaOrigen ?? d.bodegaorigen ?? d.Bodega ?? d.bodega ?? ''
    ).trim()
    const baseItem = {
      linea: d.Linea ?? d.linea ?? null,
      itemCode,
      descripcion,
      estadoArticulo,
      cantidad,
      condicion: clasificarCondicionArticulo({ descripcion, estadoArticulo, itemCode }),
      bodega,
      ...(imei ? { imei } : {}),
      ...(iccid ? { iccid } : {}),
      ...(serie ? { serie } : {}),
      ...(identificador ? { identificador } : {}),
      ...(series.length > 0 ? { series } : {}),
    }

    if (esDescripcionEquipoValida(descripcion)) {
      rawEquipos.push(baseItem)
    } else if (esDescripcionSimValida(descripcion, itemCode)) {
      rawSims.push(baseItem)
    }
  }

  const equipos = agruparLineasDetalleSan(rawEquipos)
  const sims = agruparLineasDetalleSan(rawSims)

  if (equipos.length === 0 && sims.length === 0) return null

  const cantidadEquipos = equipos.reduce((acc, eq) => acc + eq.cantidad, 0)
  const cantidadSims = sims.reduce((acc, sim) => acc + sim.cantidad, 0)
  const ofrftr = String(raw.ofrftr ?? '').trim()

  return {
    ofrcor: String(raw.ofrcor ?? '').trim(),
    sapnum: raw.sapnum ?? null,
    ofrusr: String(raw.ofrusr ?? '').trim(),
    ofrftr,
    fechaIso: parsearFechaOfertaSan(ofrftr),
    ofrcon: String(raw.ofrcon ?? '').trim(),
    clipai: String(raw.clipai ?? '').trim().toUpperCase(),
    clicod: String(raw.clicod ?? '').trim().toUpperCase(),
    clinam: String(raw.clinam ?? '').trim(),
    totalLineas: rawDetalle.length,
    lineasEquipo: equipos.length,
    cantidadEquipos,
    equipos,
    lineasSim: sims.length,
    cantidadSims,
    sims,
  }
}

function filtrarPorRango(lista, { desde = '', hasta = '' } = {}) {
  const d = /^\d{4}-\d{2}-\d{2}$/.test(String(desde)) ? String(desde) : ''
  const h = /^\d{4}-\d{2}-\d{2}$/.test(String(hasta)) ? String(hasta) : ''
  if (!d && !h) return lista
  return lista.filter((item) => {
    if (!item.fechaIso) return false
    if (d && item.fechaIso < d) return false
    if (h && item.fechaIso > h) return false
    return true
  })
}

function construirBody(entry, { desde = '', hasta = '', cached = false, stale = false } = {}) {
  const data = filtrarPorRango(entry.lista, { desde, hasta })
  return {
    data,
    meta: {
      generadoEn: entry.generadoEn,
      totalOfertasConEquipo: entry.lista.length,
      totalFiltrado: data.length,
      cached,
      stale,
    },
  }
}

async function consultarUpstream(apiKey, { fetchFn = fetch, esperaMs = OFERTAS_SAN_ESPERA_MS, ahoraFn = Date.now } = {}) {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), esperaMs)
  try {
    const response = await fetchFn(OFERTAS_SAN_URL, {
      method: 'GET',
      headers: {
        'x-api-key': apiKey,
        Accept: 'application/json',
      },
      cache: 'no-store',
      signal: controller.signal,
    })

    const bodyText = await response.text()
    let body
    try {
      body = bodyText ? JSON.parse(bodyText) : null
    } catch {
      body = null
    }

    if (!response.ok) {
      const status = response.status >= 500 ? 502 : response.status
      return { ok: false, status, error: `SAP Ofertas SAN respondió HTTP ${response.status}.` }
    }

    const rawLista = Array.isArray(body) ? body : (body && Array.isArray(body.data) ? body.data : null)
    if (!rawLista) {
      return { ok: false, status: 502, error: 'La respuesta de Ofertas SAN no contiene una lista válida.' }
    }

    const lista = rawLista.map(compactarOfertaSan).filter(Boolean)
    const ahora = ahoraFn()
    const entry = {
      lista,
      generadoEn: new Date(ahora).toISOString(),
      t: ahora,
    }
    cacheOfertas = entry
    return { ok: true, entry }
  } catch (error) {
    const timeoutError = error?.name === 'AbortError'
    return {
      ok: false,
      status: 502,
      error: timeoutError
        ? 'SAP Ofertas SAN tardó demasiado en responder.'
        : 'No fue posible conectar con SAP Ofertas SAN.',
    }
  } finally {
    clearTimeout(timeout)
  }
}

export async function obtenerOfertasSan({
  method = 'GET',
  refresh = false,
  desde = '',
  hasta = '',
  env = process.env,
  fetchFn = fetch,
  ahora = Date.now(),
  ahoraFn = Date.now,
  esperaMs = OFERTAS_SAN_ESPERA_MS,
} = {}) {
  if (method !== 'GET') {
    return { status: 405, body: { error: 'Método no permitido' } }
  }

  const apiKey = String(env?.SAP_API_KEY ?? '').trim()
  if (!apiKey) {
    console.error('[Ofertas SAN] Falta configurar SAP_API_KEY en el entorno del servidor.')
    return {
      status: 503,
      body: { error: 'La integración de Ofertas SAN no está configurada en el servidor (SAP_API_KEY).' },
    }
  }

  if (!refresh && cacheOfertas && ahora - cacheOfertas.t < OFERTAS_SAN_CACHE_MS) {
    return {
      status: 200,
      cached: true,
      body: construirBody(cacheOfertas, { desde, hasta, cached: true, stale: false }),
    }
  }

  if (!consultaEnVuelo || refresh) {
    const promesa = consultarUpstream(apiKey, { fetchFn, esperaMs, ahoraFn }).finally(() => {
      if (consultaEnVuelo === promesa) consultaEnVuelo = null
    })
    consultaEnVuelo = promesa
  }

  const res = await consultaEnVuelo
  if (res.ok) {
    return {
      status: 200,
      cached: false,
      body: construirBody(res.entry, { desde, hasta, cached: false, stale: false }),
    }
  }

  console.error(`[Ofertas SAN] ${res.error}`)
  if (!refresh && cacheOfertas && ahora - cacheOfertas.t < OFERTAS_SAN_RESPALDO_MS) {
    return {
      status: 200,
      cached: true,
      stale: true,
      body: construirBody(cacheOfertas, { desde, hasta, cached: true, stale: true }),
    }
  }

  return { status: res.status, body: { error: res.error } }
}
