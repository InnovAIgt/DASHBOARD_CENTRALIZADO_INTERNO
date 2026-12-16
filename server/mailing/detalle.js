/**
 * Canales de marketing · Mailing: detalle por correo (GET /api/marketing/mailing/detalle).
 *
 * Una fila por correo y campaña, armada con los eventos de mkt_brevo_eventos (historial importado y webhook) y las
 * reglas de server/mailing/reglas.js: estado final, CORREGIR / MANTENER, motivo técnico, indicación, apertura, clic y
 * origen. Alimenta «Correos por corregir» y «Detalle por correo».
 *
 * DECISIÓN DE KEILY (23/11/2026): los correos se muestran SIN inicio de sesión, en todos los ambientes
 * (docs/marketing/v2/DECISIONES.md). Interruptor de servidor MKT_MOSTRAR_CORREOS: si NO existe o vale «si», se
 * muestran; con «no» la ruta devuelve solo el número de filas, sin correos.
 *
 * Del motivo de Brevo solo devuelve una versión corta y limpia (motivoBrevo: sin correos, IP ni enlaces; decisión de
 * Keily del 15/12/2026). Nunca el texto original. Nunca se guarda en la caché
 * de Vercel (no-store) y pide no indexarse.
 */
import { cruzarFilas, indiceCumplimiento } from '../clientes/cruce.js'
import { carteraCumplimiento, historialCorreosCumplimiento } from '../clientes/cumplimiento.js'
import { aplicarCorrecciones, correosDeEjecutivos } from './corregidos.js'
import { leerEventos } from '../mktSupabase.js'
import { clasificarEnvio, estadoApertura, estadoClic, ESTADOS, GRUPOS_REBOTE, indiceMotivos } from './reglas.js'
import { leerParametroCampanas } from './resumen.js'

export const DETALLE_CACHE_MS = 2 * 60 * 1000
const MAX_COPIAS = 30

/** ¿Se muestran los correos? Por defecto sí; solo «no» (o «false» / «0») los oculta. */
export function mostrarCorreos(env = process.env) {
  const v = String(env?.MKT_MOSTRAR_CORREOS ?? 'si').trim().toLowerCase()
  return !['no', 'false', '0'].includes(v)
}

/** Qué hacer con la dirección según el grupo del rebote (MAILING.md 4.2; grupos del 15/12/2026). */
export function indicacion({ estado, grupo, motivoTecnico }) {
  if (estado !== 'rebote_temporal' && estado !== 'rebote_permanente') return 'Sin acción'
  if (grupo === 'temporal' && motivoTecnico === 'Buzón lleno') return 'Pedir que libere espacio y reintentar'
  return GRUPOS_REBOTE[grupo]?.que ?? 'Revisar a mano'
}

const ISO = (t) => (Number.isFinite(t) ? new Date(t).toISOString() : null)

/**
 * Una fila del detalle a partir de los eventos de UN correo en UNA campaña.
 * indice = indiceMotivos de TODOS los eventos, para heredar el motivo cuando Brevo solo dice «hard bounce».
 */
export function filaDetalle(eventos, indice = indiceMotivos(eventos)) {
  const { final, s } = clasificarEnvio(eventos, indice)
  const tipos = new Set(eventos.map((e) => e.evento))
  // Apertura automática de Apple: apple_mpp (historial, CSV) o proxy_open («cargado por proxy», webhook).
  const apple = tipos.has('apple_mpp') || tipos.has('proxy_open')
  const origenes = new Set(eventos.map((e) => (e.origen === 'historial' ? 'historial' : 'webhook')))
  const tiempos = (filtro) => eventos.filter(filtro).map((e) => Date.parse(e.fecha_evento)).filter(Number.isFinite)
  const rebote = final.estado === 'rebote_temporal' ? 'soft_bounce' : final.estado === 'rebote_permanente' ? 'hard_bounce' : null
  const envio = eventos.map((e) => Date.parse(e.fecha_envio)).filter(Number.isFinite)
  return {
    correo: eventos[0].correo,
    campana_id: Number(eventos[0].campana_id),
    estado: final.estado,
    estadoTexto: ESTADOS[final.estado],
    status: s.status,
    motivoTecnico: s.motivoTecnico,
    categoria: s.categoria,
    grupo: s.grupo,
    codigo: s.codigo,
    motivoBrevo: s.motivoBrevo,
    heredadoDe: s.heredadoDe,
    indicacion: indicacion({ estado: final.estado, ...s }),
    apertura: estadoApertura({ conFecha: tipos.has('opened'), automaticas: apple ? 1 : 0 }),
    // true si hubo alguna apertura automática de Apple (aunque también haya una apertura real).
    aperturaApple: apple,
    clic: estadoClic(tipos.has('click') ? 1 : 0),
    baja: tipos.has('unsubscribe'),
    spam: tipos.has('spam'),
    origen: origenes.size > 1 ? 'ambos' : [...origenes][0],
    fechaEnvio: envio.length ? ISO(Math.min(...envio)) : null,
    fechaRebote: rebote ? ISO(Math.max(...tiempos((e) => e.evento === rebote))) : null,
    ultimoEvento: ISO(Math.max(...tiempos(() => true))),
    urlClic: eventos.find((e) => e.evento === 'click' && e.url)?.url ?? null,
    // «Secuencia registrada» de la ficha: cada evento con su fecha (sin el texto original del motivo).
    eventos: secuencia(eventos),
  }
}

/** Eventos de UN correo en UNA campaña, ordenados por fecha, para la ficha. */
export function secuencia(eventos = []) {
  return eventos
    .map((e) => ({
      evento: e.evento,
      fecha: Number.isFinite(Date.parse(e.fecha_evento)) ? new Date(Date.parse(e.fecha_evento)).toISOString() : null,
      origen: e.origen === 'historial' ? 'historial' : 'webhook',
      cantidad: Number.isFinite(Number(e.cantidad)) && e.cantidad !== null ? Number(e.cantidad) : null,
      fechaAproximada: !!e.fecha_aproximada,
      url: e.evento === 'click' ? e.url ?? null : null,
    }))
    .sort((a, b) => String(a.fecha ?? '').localeCompare(String(b.fecha ?? '')))
}

/** Todas las filas del detalle (una por correo y campaña), ordenadas por campaña y correo. */
export function armarDetalle(eventos = []) {
  const grupos = new Map()
  for (const e of eventos) {
    const clave = `${e.campana_id}|${e.correo}`
    const lista = grupos.get(clave)
    if (lista) lista.push(e)
    else grupos.set(clave, [e])
  }
  const indice = indiceMotivos(eventos)
  return [...grupos.values()].map((lista) => filaDetalle(lista, indice))
    .sort((a, b) => b.campana_id - a.campana_id || a.correo.localeCompare(b.correo))
}

const copias = new Map()
/** Solo para pruebas. */
export function vaciarCacheDetalle() { copias.clear() }

function respuesta(status, datos, extra = {}) {
  return {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow', ...extra },
    body: JSON.stringify(datos),
  }
}

/**
 * Atiende GET /api/marketing/mailing/detalle (?campanas=12,13 opcional).
 * @param {{method: string, query?: {campanas?: string}, env?: object, fetchFn?: Function, leer?: Function, ahora?: number}} p
 */
export async function responderDetalle({ method, query = {}, env = process.env, fetchFn = fetch, leer = leerEventos, indice = indiceCumplimiento, cartera = carteraCumplimiento, historial = historialCorreosCumplimiento, ahora = Date.now() }) {
  if (method !== 'GET') return respuesta(405, { error: 'Método no permitido. Usa GET.' }, { Allow: 'GET' })
  let campanas
  try {
    campanas = leerParametroCampanas(query.campanas)
  } catch (err) {
    return respuesta(err.status ?? 400, { error: err.message })
  }
  const clave = campanas ? campanas.join(',') : '*'
  let filas
  const copia = copias.get(clave)
  if (copia && copia.vence > ahora) filas = copia.filas
  else {
    try {
      filas = armarDetalle(await leer({ campanas, env, fetchFn }))
      // Una respuesta vacía no se guarda: la siguiente consulta vuelve a leer Supabase.
      if (filas.length) {
        if (copias.size >= MAX_COPIAS) copias.delete(copias.keys().next().value)
        copias.set(clave, { filas, vence: ahora + DETALLE_CACHE_MS })
      }
    } catch (err) {
      const mensaje = String(err?.message || '')
      console.warn('[Mailing] detalle:', mensaje.replace(/[^\s@]+@[^\s@]+/g, '[correo]'))
      if (/faltan las variables|no es una dirección|debe ser https/.test(mensaje)) return respuesta(503, { error: 'Falta configurar la conexión con Supabase en el servidor.' })
      if (/no respondió/.test(mensaje)) return respuesta(504, { error: 'Supabase no respondió a tiempo.' })
      return respuesta(502, { error: 'No se pudo leer el detalle por correo.' })
    }
  }
  const base = { actualizado: new Date(ahora).toISOString(), campanasConsultadas: campanas, total: filas.length }
  if (!mostrarCorreos(env)) return respuesta(200, { ...base, mostrarCorreos: false, filas: [], aviso: 'Los correos están ocultos (MKT_MOSTRAR_CORREOS = no).' })

  // Cruce con Cumplimiento de Clientes (SOLO LECTURA). Si falla, el detalle sigue sin Cliente/Ejecutivo y avisa.
  let cruce = 'ok'
  let avisoCruce = null
  let carteras = null // cartera por ejecutivo y país (solo conteos); si falla, la pantalla dice «cartera no disponible»
  try {
    const ind = await indice({ env })
    filas = cruzarFilas(filas, ind)
    // ¿Ya se corrigió? Historial del Store (solo lectura). Si falla, todo sigue igual (sin «Corregidos»).
    try { filas = aplicarCorrecciones(filas, await historial({ env }), (c) => ind.porCorreo.has(c), correosDeEjecutivos(ind)) } catch (err) { console.warn('[Mailing] historial del Store:', String(err?.message || '').slice(0, 120)) }
    try { carteras = await cartera({ env }) } catch (err) { console.warn('[Mailing] cartera de Cumplimiento:', String(err?.message || '').slice(0, 120)) }
  } catch (err) {
    const mensaje = String(err?.message || '')
    const sinConfigurar = /CC_DB_PASSWORD/.test(mensaje)
    cruce = sinConfigurar ? 'sin_configurar' : 'error'
    avisoCruce = sinConfigurar ? 'Falta configurar CC_DB_PASSWORD en el servidor.' : 'No se pudo leer Cumplimiento de Clientes; Cliente y Ejecutivo quedan sin llenar.'
    console.warn('[Mailing] cruce con Cumplimiento:', avisoCruce)
    filas = filas.map((f) => ({ ...f, clientes: null, posibles: null }))
  }
  return respuesta(200, { ...base, mostrarCorreos: true, cruce, avisoCruce, carteras, filas })
}
