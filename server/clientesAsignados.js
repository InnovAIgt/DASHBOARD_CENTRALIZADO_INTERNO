/**
 * Proxy de solo lectura para consultar clientes asignados a cobros por país en SAP:
 * https://sapapi.red.com.sv/api/Cliente/clienteasignadocobros?var_pais=<SV|GT>
 * La llave X-API-KEY se lee únicamente de process.env.SAP_API_KEY en el servidor.
 */
export const CLIENTES_ASIGNADOS_URL = 'https://sapapi.red.com.sv/api/Cliente/clienteasignadocobros'
export const CLIENTES_ASIGNADOS_CACHE_MS = 10 * 60 * 1000
export const CLIENTES_ASIGNADOS_RESPALDO_MS = 120 * 60 * 1000
export const CLIENTES_ASIGNADOS_ESPERA_MS = 35 * 1000

const PAISES_VALIDOS = new Set(['SV', 'GT', 'COMBINED'])
const cachePorPais = new Map() // pais -> { lista, generadoEn, t }
const enVueloPorPais = new Map()

export function vaciarCacheClientesAsignados() {
  cachePorPais.clear()
  enVueloPorPais.clear()
}

function leerCampo(obj, candidatos) {
  if (!obj || typeof obj !== 'object') return ''
  for (const clave of candidatos) {
    const val = obj[clave]
    if (val !== undefined && val !== null && String(val).trim() !== '') {
      return String(val).trim()
    }
  }
  // Búsqueda insensible a mayúsculas/guiones bajos si SAP usa otro formato
  const mapaLower = new Map(
    Object.keys(obj).map((k) => [k.toLowerCase().replace(/[^a-z0-9]/g, ''), obj[k]]),
  )
  for (const clave of candidatos) {
    const norm = clave.toLowerCase().replace(/[^a-z0-9]/g, '')
    const val = mapaLower.get(norm)
    if (val !== undefined && val !== null && String(val).trim() !== '') {
      return String(val).trim()
    }
  }
  return ''
}

export function normalizarLineaNegocioCliente(raw) {
  const txt = String(raw ?? '').trim()
  if (!txt) return ''
  const upper = txt
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
  if (upper.includes('DATARED') || upper.includes('DATA RED')) return 'DATARED'
  if (upper.includes('INFRA')) return 'INFRA'
  if (
    upper.includes('PTT') ||
    upper.includes('RADIO') ||
    upper === 'RED' ||
    upper.startsWith('RED ') ||
    upper.includes('RED PTT')
  ) {
    return 'Red PTT'
  }
  return txt
}

function esRegistroActivo(raw) {
  const estado = leerCampo(raw, ['estado', 'Estado', 'status', 'Status', 'Estatus', 'frozenFor']).toUpperCase()
  if (estado === 'INACTIVO' || estado === 'I' || estado === 'CANCELADO' || estado === 'SUSPENDIDO' || estado === 'Y') {
    return false
  }
  const activo = leerCampo(raw, ['activo', 'Activo', 'active', 'Active']).toUpperCase()
  if (activo === 'N' || activo === 'NO' || activo === 'FALSE' || activo === '0') {
    return false
  }
  return true
}

export function normalizarClienteAsignado(raw, paisFallback = '') {
  if (!raw || typeof raw !== 'object') return null
  if (!esRegistroActivo(raw)) return null

  const paisRaw = leerCampo(raw, [
    'pais',
    'Pais',
    'var_pais',
    'clipai',
    'Clipai',
    'Country',
    'U_Pais',
  ]).toUpperCase()
  const pais = paisRaw === 'GT' || paisRaw === 'GUATEMALA'
    ? 'GT'
    : (paisRaw === 'SV' || paisRaw === 'EL SALVADOR' ? 'SV' : paisFallback)

  const codigo = leerCampo(raw, [
    'codigo',
    'Codigo',
    'clicod',
    'CliCod',
    'CardCode',
    'cardcode',
    'cod_cliente',
    'CodigoCliente',
    'cliente_codigo',
    'id_cliente',
  ]).toUpperCase()

  const cliente = leerCampo(raw, [
    'cliente',
    'Cliente',
    'clinam',
    'CliNam',
    'CardName',
    'cardname',
    'nombre',
    'Nombre',
    'NombreCliente',
    'razon_social',
    'RazonSocial',
  ])

  if (!codigo && !cliente) return null

  const lineaRaw = leerCampo(raw, [
    'linea_negocio',
    'LineaNegocio',
    'lineanegocio',
    'linea',
    'Linea',
    'segmento',
    'Segmento',
    'U_Linea',
    'GroupName',
  ])

  const vendedor = leerCampo(raw, [
    'vendedor',
    'Vendedor',
    'SlpName',
    'slpname',
    'ejecutivo',
    'Ejecutivo',
    'gestor',
    'Gestor',
    'gestorcomercial',
    'GestorComercial',
    'cobrador',
    'Cobrador',
    'codigocobros',
    'CodigoCobros',
    'usuario',
    'Usuario',
  ])

  const estado = leerCampo(raw, ['estado', 'Estado', 'status', 'Status', 'activo', 'Activo']) || 'Activo'
  const fechaAsignacion = leerCampo(raw, ['fecha', 'Fecha', 'fecha_asignacion', 'FechaAsignacion', 'CreateDate'])

  return {
    pais,
    codigo,
    cliente: cliente || codigo,
    lineaRaw,
    linea: normalizarLineaNegocioCliente(lineaRaw),
    vendedor,
    estado,
    fechaAsignacion,
  }
}

function extraerLista(body) {
  if (Array.isArray(body)) return body
  if (body && typeof body === 'object') {
    for (const key of ['data', 'clientes', 'result', 'rows', 'items', 'value']) {
      if (Array.isArray(body[key])) return body[key]
    }
  }
  return null
}

async function consultarPaisUpstream(pais, apiKey, { fetchFn = fetch, esperaMs = CLIENTES_ASIGNADOS_ESPERA_MS } = {}) {
  const url = `${CLIENTES_ASIGNADOS_URL}?var_pais=${encodeURIComponent(pais)}`
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), esperaMs)
  try {
    const response = await fetchFn(url, {
      method: 'GET',
      headers: {
        'X-API-KEY': apiKey,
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
      return { ok: false, status, error: `SAP clientes asignados (${pais}) respondió HTTP ${response.status}.` }
    }

    const rawLista = extraerLista(body)
    if (!rawLista) {
      return { ok: false, status: 502, error: `La respuesta de clientes asignados (${pais}) no contiene una lista válida.` }
    }

    const normalizados = rawLista.map((row) => normalizarClienteAsignado(row, pais)).filter(Boolean)
    return { ok: true, lista: normalizados }
  } catch (error) {
    const timeoutError = error?.name === 'AbortError'
    return {
      ok: false,
      status: 502,
      error: timeoutError
        ? `SAP clientes asignados (${pais}) tardó demasiado en responder.`
        : `No fue posible conectar con SAP clientes asignados (${pais}).`,
    }
  } finally {
    clearTimeout(timeout)
  }
}

function dedupeClientes(lista) {
  const mapa = new Map()
  for (const item of lista) {
    const key = `${item.pais}::${item.codigo || item.cliente.toUpperCase()}::${item.linea}`
    if (!mapa.has(key)) mapa.set(key, item)
  }
  return Array.from(mapa.values())
}

function construirRespuesta(entry, { pais, cached = false, stale = false, advertencia = '' } = {}) {
  return {
    data: entry.lista,
    meta: {
      pais,
      generadoEn: entry.generadoEn,
      totalActivos: entry.lista.length,
      cached,
      stale,
      ...(advertencia ? { advertencia } : {}),
    },
  }
}

export async function obtenerClientesAsignados({
  method = 'GET',
  pais = 'COMBINED',
  refresh = false,
  env = process.env,
  fetchFn = fetch,
  ahora = Date.now(),
  ahoraFn = Date.now,
  esperaMs = CLIENTES_ASIGNADOS_ESPERA_MS,
} = {}) {
  if (method !== 'GET') {
    return { status: 405, headers: { 'Cache-Control': 'no-store' }, body: { error: 'Método no permitido' } }
  }

  const paisNorm = String(pais || 'COMBINED').trim().toUpperCase() || 'COMBINED'
  if (!PAISES_VALIDOS.has(paisNorm)) {
    return {
      status: 400,
      headers: { 'Cache-Control': 'no-store' },
      body: { error: 'Parámetro pais inválido. Use SV, GT o COMBINED.' },
    }
  }

  const apiKey = String(env?.SAP_API_KEY ?? '').trim()
  if (!apiKey) {
    console.error('[Clientes Asignados] Falta configurar SAP_API_KEY en el entorno del servidor.')
    return {
      status: 503,
      headers: { 'Cache-Control': 'no-store' },
      body: { error: 'La integración de clientes asignados no está configurada en el servidor (SAP_API_KEY).' },
    }
  }

  const entryCache = cachePorPais.get(paisNorm)
  if (!refresh && entryCache && ahora - entryCache.t < CLIENTES_ASIGNADOS_CACHE_MS) {
    return {
      status: 200,
      headers: { 'Cache-Control': 'no-store' },
      cached: true,
      body: construirRespuesta(entryCache, { pais: paisNorm, cached: true, stale: false }),
    }
  }

  if (!enVueloPorPais.has(paisNorm) || refresh) {
    const promesa = (async () => {
      const paisesObjetivo = paisNorm === 'COMBINED' ? ['SV', 'GT'] : [paisNorm]
      const resultados = await Promise.all(
        paisesObjetivo.map((p) => consultarPaisUpstream(p, apiKey, { fetchFn, esperaMs })),
      )
      const exitosos = resultados.filter((r) => r.ok)
      if (!exitosos.length) {
        return resultados[0]
      }
      const combinada = dedupeClientes(exitosos.flatMap((r) => r.lista))
      const errores = resultados.filter((r) => !r.ok).map((r) => r.error)
      const tAhora = ahoraFn()
      const entry = {
        lista: combinada,
        generadoEn: new Date(tAhora).toISOString(),
        t: tAhora,
        advertencia: errores.join(' '),
      }
      cachePorPais.set(paisNorm, entry)
      return { ok: true, entry }
    })().finally(() => {
      if (enVueloPorPais.get(paisNorm) === promesa) enVueloPorPais.delete(paisNorm)
    })
    enVueloPorPais.set(paisNorm, promesa)
  }

  const res = await enVueloPorPais.get(paisNorm)
  if (res.ok) {
    return {
      status: 200,
      headers: { 'Cache-Control': 'no-store' },
      cached: false,
      body: construirRespuesta(res.entry, {
        pais: paisNorm,
        cached: false,
        stale: false,
        advertencia: res.entry.advertencia,
      }),
    }
  }

  console.error(`[Clientes Asignados] ${res.error}`)
  if (!refresh && entryCache && ahora - entryCache.t < CLIENTES_ASIGNADOS_RESPALDO_MS) {
    return {
      status: 200,
      headers: { 'Cache-Control': 'no-store' },
      cached: true,
      stale: true,
      body: construirRespuesta(entryCache, { pais: paisNorm, cached: true, stale: true }),
    }
  }

  return {
    status: res.status || 502,
    headers: { 'Cache-Control': 'no-store' },
    body: { error: res.error },
  }
}
