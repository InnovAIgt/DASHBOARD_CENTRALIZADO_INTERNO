/**
 * Proxy de solo lectura para consultar Notas de Crédito por país en SAP:
 * https://sapapi.red.com.sv/api/procesos/consultarnc?var_pais=<SV|GT>
 * La llave X-API-KEY se lee únicamente de process.env.SAP_API_KEY en el servidor.
 */
export const NOTAS_CREDITO_URL = 'https://sapapi.red.com.sv/api/procesos/consultarnc'
export const NOTAS_CREDITO_CACHE_MS = 5 * 60 * 1000
export const NOTAS_CREDITO_RESPALDO_MS = 120 * 60 * 1000
export const NOTAS_CREDITO_ESPERA_MS = 30 * 1000

const PAISES_VALIDOS = new Set(['SV', 'GT', 'COMBINED'])
const cachePorPais = new Map()
const enVueloPorPais = new Map()

export function vaciarCacheNotasCredito() {
  cachePorPais.clear()
  enVueloPorPais.clear()
}

export function parseNcFechaIso(raw) {
  if (!raw) return ''
  const str = String(raw).trim()
  const dm = str.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/)
  if (dm) {
    return `${dm[3]}-${dm[2].padStart(2, '0')}-${dm[1].padStart(2, '0')}`
  }
  const iso = str.match(/^(\d{4}-\d{2}-\d{2})/)
  if (iso) return iso[1]
  const parsed = new Date(str)
  if (Number.isNaN(parsed.getTime())) return ''
  return `${parsed.getUTCFullYear()}-${String(parsed.getUTCMonth() + 1).padStart(2, '0')}-${String(parsed.getUTCDate()).padStart(2, '0')}`
}

export function normalizarNotaCredito(raw, paisFallback = '') {
  if (!raw || typeof raw !== 'object') return null
  const docnum = String(raw.DOCNUM ?? raw.docnum ?? raw.DocNum ?? '').trim()
  const cardcode = String(raw.CARDCODE ?? raw.cardcode ?? raw.CardCode ?? '').trim().toUpperCase()
  const cardname = String(raw.CARDNAME ?? raw.cardname ?? raw.CardName ?? '').trim()
  if (!docnum && !cardcode) return null

  const paisRaw = String(raw.pais ?? raw.Pais ?? raw.var_pais ?? paisFallback).trim().toUpperCase()
  const pais = paisRaw === 'GT' || paisRaw === 'GUATEMALA'
    ? 'GT'
    : (paisRaw === 'SV' || paisRaw === 'EL SALVADOR' ? 'SV' : paisFallback)

  const docDateRaw = String(raw.DOCDATE ?? raw.docdate ?? raw.DocDate ?? '').trim()
  const fechaIso = parseNcFechaIso(docDateRaw)
  const motivo = String(raw.motivo ?? raw.Motivo ?? '').trim()
  const comments = String(raw.Comments ?? raw.comments ?? raw.comentario ?? '').trim()
  const docTotal = Number(raw.DocTotal ?? raw.docTotal ?? raw.total ?? 0) || 0
  const usuario = String(raw.usuario ?? raw.Usuario ?? '').trim()

  return {
    docnum,
    docdate: docDateRaw,
    fechaIso,
    pais,
    cardcode,
    cardname: cardname || cardcode || 'Sin nombre',
    motivo: motivo || 'SIN MOTIVO',
    comments,
    doctotal: docTotal,
    usuario: usuario || '—',
  }
}

function extraerLista(body) {
  if (Array.isArray(body)) return body
  if (body && typeof body === 'object') {
    for (const key of ['data', 'notas', 'result', 'rows', 'items', 'value']) {
      if (Array.isArray(body[key])) return body[key]
    }
  }
  return null
}

async function consultarPaisUpstream(pais, apiKey, { fetchFn = fetch, esperaMs = NOTAS_CREDITO_ESPERA_MS } = {}) {
  const url = `${NOTAS_CREDITO_URL}?var_pais=${encodeURIComponent(pais)}`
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
      return { ok: false, status, error: `SAP notas de crédito (${pais}) respondió HTTP ${response.status}.` }
    }

    const rawLista = extraerLista(body)
    if (!rawLista) {
      return { ok: false, status: 502, error: `La respuesta de notas de crédito (${pais}) no contiene una lista válida.` }
    }

    const normalizados = rawLista.map((row) => normalizarNotaCredito(row, pais)).filter(Boolean)
    return { ok: true, lista: normalizados }
  } catch (error) {
    const timeoutError = error?.name === 'AbortError'
    return {
      ok: false,
      status: 502,
      error: timeoutError
        ? `SAP notas de crédito (${pais}) tardó demasiado en responder.`
        : `No fue posible conectar con SAP notas de crédito (${pais}).`,
    }
  } finally {
    clearTimeout(timeout)
  }
}

function construirRespuesta(entry, { pais, cached = false, stale = false, advertencia = '' } = {}) {
  return {
    data: entry.lista,
    meta: {
      pais,
      generadoEn: entry.generadoEn,
      total: entry.lista.length,
      cached,
      stale,
      ...(advertencia ? { advertencia } : {}),
    },
  }
}

export async function obtenerNotasCredito({
  method = 'GET',
  pais = 'COMBINED',
  refresh = false,
  env = process.env,
  fetchFn = fetch,
  ahora = Date.now(),
  ahoraFn = Date.now,
  esperaMs = NOTAS_CREDITO_ESPERA_MS,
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
    return {
      status: 503,
      headers: { 'Cache-Control': 'no-store' },
      body: { error: 'La integración de notas de crédito no está configurada en el servidor (SAP_API_KEY).' },
    }
  }

  const entryCache = cachePorPais.get(paisNorm)
  if (!refresh && entryCache && ahora - entryCache.t < NOTAS_CREDITO_CACHE_MS) {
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
      const combinada = exitosos.flatMap((r) => r.lista)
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

  if (!refresh && entryCache && ahora - entryCache.t < NOTAS_CREDITO_RESPALDO_MS) {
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
