/**
 * Ventas · Flash de altas y de renovaciones: colaboradores de SAN (activos e inactivos, con fecha de ingreso y de
 * egreso), leídos por el servidor del portal (pedido de Keily, 21/12/2026).
 *
 *   GET /api/ventas/colaboradores → { ok, actualizado, total, data: [{ anacod, nombre, pais, estado, area, fecha_ingreso, fecha_egreso }] }
 *
 * SAN: GET {COLABORADORES_API_URL}  (por defecto https://san.red.com.sv/API/colaboradores.html) con la llave
 * COLABORADORES_API_KEY en el encabezado x-api-key. SOLO servidor, sin VITE_: la llave nunca llega al navegador.
 *
 * Con esto las páginas de Flash saben solas quién está activo y desde/hasta cuándo trabajó cada ejecutivo (la meta de
 * 60 se reparte por los días trabajados del mes en que entró o salió). Si esta ruta falla, las páginas usan la lista
 * EJECUTIVOS que está escrita a mano (como antes).
 *
 * Al navegador solo le llega lo necesario: sin correo, puesto ni jefe. Tampoco los que salieron antes de
 * COLABORADORES_DESDE (por defecto el inicio de FLASH_DESDE, o 2026-01-01): no afectan ninguna meta de los datos.
 * Caché en memoria 1 h; si SAN falla, se devuelve la última copia buena (encabezado X-Flash-Aviso).
 * Nunca se escriben la llave ni datos de personas en los registros.
 * Documentación: docs/ventas-flash-altas/README.md
 */

export const COLAB_URL_POR_DEFECTO = 'https://san.red.com.sv/API/colaboradores.html'
export const COLAB_CACHE_MS = 3600 * 1000
const ESPERA_MS = 15_000
const CABECERAS = { 'Content-Type': 'application/json; charset=utf-8', 'X-Content-Type-Options': 'nosniff' }
const FECHA = /^\d{4}-\d{2}-\d{2}$/

let copia = null    // { cuerpo, t }
let enCurso = null
export function vaciarCacheColaboradores() { copia = null; enCurso = null }

/** «AAAA-MM-DD» válida (SAN a veces manda 0001-01-01 como egreso: eso es «sin dato»). */
export function fechaValida(v) {
  const t = String(v ?? '').trim().slice(0, 10)
  return FECHA.test(t) && t >= '1990-01-01' ? t : null
}

/** Desde qué fecha importan los egresos: COLABORADORES_DESDE, o el mes de FLASH_DESDE, o 2026-01-01. */
export function desdeDe(env = {}) {
  const propio = fechaValida(env.COLABORADORES_DESDE)
  if (propio) return propio
  const m = String(env.FLASH_DESDE ?? '').trim().match(/^(\d{4})-(\d{1,2})$/)
  return m ? `${m[1]}-${m[2].padStart(2, '0')}-01` : '2026-01-01'
}

/** Una fila de SAN → solo los 7 campos que usan las páginas. Sin código → null. */
export function filaColaborador(r) {
  const anacod = String(r?.anacod ?? '').trim().toUpperCase()
  if (!anacod) return null
  const estado = String(r?.estado ?? '').trim().toUpperCase()
  return {
    anacod,
    nombre: String(r?.nombre ?? '').replace(/\s+/g, ' ').trim(),
    pais: String(r?.pais ?? '').trim().toUpperCase(),
    estado,
    area: String(r?.area ?? '').trim().toUpperCase(),
    fecha_ingreso: fechaValida(r?.fecha_ingreso),
    fecha_egreso: estado === 'I' ? fechaValida(r?.fecha_egreso) : null,
  }
}

/** ¿Sirve para alguna meta? Activos (A, E…) siempre; inactivos solo si salieron desde «desde» o sin fecha de egreso. */
export const importa = (c, desde) => c.estado !== 'I' || !c.fecha_egreso || c.fecha_egreso >= desde

async function leerSan({ env, fetchFn }) {
  const llave = String(env?.COLABORADORES_API_KEY ?? '').trim()
  if (!llave) { const e = new Error('Falta COLABORADORES_API_KEY en el servidor.'); e.motivo = 'sin_llave'; throw e }
  const url = String(env?.COLABORADORES_API_URL ?? '').trim() || COLAB_URL_POR_DEFECTO
  const control = new AbortController()
  const reloj = setTimeout(() => control.abort(), ESPERA_MS)
  try {
    const r = await fetchFn(url, { method: 'GET', headers: { Accept: 'application/json', 'x-api-key': llave }, signal: control.signal })
    const json = await r.json().catch(() => null)
    if (r.status === 401) { const e = new Error('SAN no aceptó la llave de colaboradores.'); e.motivo = 'llave'; throw e }
    if (!r.ok || !json || json.ok === false || !Array.isArray(json.data)) { const e = new Error(`SAN respondió sin colaboradores (código ${r.status}).`); e.motivo = 'formato'; throw e }
    const desde = desdeDe(env)
    const vistos = new Set()
    const data = json.data.map(filaColaborador).filter((c) => c && importa(c, desde) && !vistos.has(c.anacod) && vistos.add(c.anacod))
    if (!data.length) { const e = new Error('SAN no trajo colaboradores.'); e.motivo = 'formato'; throw e }
    return { ok: true, actualizado: new Date().toISOString(), total: data.length, data }
  } catch (e) {
    if (e?.name === 'AbortError') { const x = new Error(`SAN tardó más de ${ESPERA_MS / 1000} s.`); x.motivo = 'caida'; throw x }
    if (!e?.motivo) e.motivo = 'caida'
    throw e
  } finally {
    clearTimeout(reloj)
  }
}

/** Manejador de la ruta (lo usan api/ventas/flash.js y server.ts): → { status, headers, body (texto) }. */
export async function responderColaboradores({ method = 'GET', env = process.env, fetchFn = fetch, ahora = Date.now() } = {}) {
  if (method !== 'GET') {
    return { status: 405, headers: { ...CABECERAS, Allow: 'GET', 'Cache-Control': 'no-store' }, body: JSON.stringify({ ok: false, message: 'Método no permitido. Usa GET.' }) }
  }
  const conCopia = (aviso) => ({
    status: 200,
    headers: { ...CABECERAS, 'Cache-Control': 'public, max-age=0, s-maxage=600', ...(aviso ? { 'X-Flash-Aviso': aviso } : {}) },
    body: JSON.stringify(copia.cuerpo),
  })
  if (copia && ahora - copia.t < COLAB_CACHE_MS) return conCopia('')
  try {
    enCurso ??= leerSan({ env, fetchFn }).finally(() => { enCurso = null })
    copia = { cuerpo: await enCurso, t: ahora }
    return conCopia('')
  } catch (e) {
    console.warn(`[Colaboradores] ${e?.message || 'error'}${copia ? ' · se usa la última copia buena' : ''}`)
    if (copia) return conCopia('copia-anterior')
    const status = e?.motivo === 'sin_llave' ? 503 : 502
    return { status, headers: { ...CABECERAS, 'Cache-Control': 'no-store' }, body: JSON.stringify({ ok: false, motivo: e?.motivo || 'caida', message: 'No se pudo leer la lista de colaboradores.', data: [] }) }
  }
}
