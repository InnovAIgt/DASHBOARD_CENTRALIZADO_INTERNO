/**
 * Canales de marketing · Mailing: ENVÍO de avisos a los ejecutivos («Correos por corregir»), ARMADO PERO APAGADO
 * (decisiones de Keily, 15/12/2026; docs/marketing/v2/DECISIONES.md y MAILING.md).
 *
 * Interruptor MAILING_AVISOS_MODO (solo servidor):
 *   - «apagado» (por defecto; también si falta o trae otro valor): NO envía nada. Ni siquiera carga la conexión SMTP.
 *   - «prueba»: envía SOLO a MAILING_AVISOS_CORREO_PRUEBA (asunto «[PRUEBA] …»), nunca al ejecutivo. Puede funcionar
 *     sin la tabla de registro.
 *   - «activo»: envía al correo del ejecutivo SEGÚN LA CARTERA (con el reemplazo de ejecutivos aplicado; nunca el que
 *     se escribe en el navegador), con CC y Reply-To a Marketing (MAILING_AVISOS_CC). Exige la tabla
 *     mkt_avisos_ejecutivos (SQL 006): sin ella no envía.
 *
 * Rutas (server/marketingCanales.js):
 *   GET  /api/marketing/mailing/avisos              → modo actual (sin datos privados).
 *   POST /api/marketing/mailing/avisos              → {permiso, ejecutivo, tipo, correos}: envía UN aviso. Pide el
 *        permiso de la CLAVE DE MARKETING (MKT_CLAVE_EDICION, el mismo de «Cargo y objetivo»); su nombre queda en el
 *        registro como «enviado_por».
 *   GET  /api/marketing/mailing/avisos-programados  → cron de vercel.json (CRON_SECRET). Solo envía si
 *        MAILING_AVISOS_PROGRAMADO = si y el modo no es «apagado».
 *
 * Candados: el servidor rearma la lista y el diseño (el navegador solo dice qué correos van; si alguno no es de ese
 * ejecutivo, se rechaza); solo entran los correos marcados; no repite el mismo correo al mismo ejecutivo antes de
 * MAILING_AVISOS_DIAS_SIN_REPETIR días (7); máximo MAILING_AVISOS_MAX_POR_EJECUCION avisos por ejecución (10).
 * Las pruebas usan una función de envío FALSA: nunca se llama a Brevo.
 */
import { puedeEnviar } from '../../src/modulos/marketing/marketing-v2/datos/diasHabiles.js'
import { cruzarFilas, indiceCumplimiento } from '../clientes/cruce.js'
import { historialCorreosCumplimiento } from '../clientes/cumplimiento.js'
import { aplicarCorrecciones, correosDeEjecutivos } from './corregidos.js'
import { cronAutorizado } from '../mktMantener.js'
import { guardarAviso, leerAvisosRecientes, leerEventos } from '../mktSupabase.js'
import { desdeInicio } from '../../src/modulos/marketing/marketing-v2/datos/corteMailing.js'
import { ejecutivosConPersonas, resumenRebotes } from '../../src/modulos/marketing/marketing-v2/datos/rebotes.js'
import { armarAviso, asuntoAviso, HORAS_PLAZO, textoAviso } from '../../src/modulos/marketing/marketing-v2/datos/avisoCorreo.js'
import { obtenerCampanas } from './campanas.js'
import { leerPermiso } from './cargoEditar.js'
import { armarDetalle, mostrarCorreos } from './detalle.js'

export const MODOS = ['apagado', 'prueba', 'activo']
export const DIAS_SIN_REPETIR = 7
export const MAX_POR_EJECUCION = 10
export const MAX_CORREOS_PEDIDOS = 500
export const TEXTO_APAGADO = 'Envío automático apagado'
export const TEXTO_SIN_CORREO = 'Falta el correo del ejecutivo'
export const TIPOS = ['aviso', 'recordatorio', 'resumen']
/** Tipo de una fila del registro (las filas sin la columna «tipo», de antes del SQL 007, son avisos). */
export const tipoFila = (r) => (TIPOS.includes(r?.tipo) ? r.tipo : 'aviso')
const NOMBRE_REMITENTE = 'RED Intelfon · Marketing'

export const respuesta = (status, datos) => ({ status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }, body: JSON.stringify(datos) })
export const correoLimpio = (v) => { const c = String(v ?? '').trim().toLowerCase(); return /^[^@\s,;<>]+@[^@\s,;<>]+\.[^@\s,;<>]+$/.test(c) ? c : '' }
const entero = (v, porDefecto, maximo) => { const n = Number(String(v ?? '').trim()); return Number.isInteger(n) && n >= 1 ? Math.min(n, maximo) : porDefecto }
/** Texto de error sin correos ni datos privados. */
export const sinDatos = (t) => String(t ?? 'error').replace(/[^\s@<>]+@[^\s@<>]+/g, '[correo]').slice(0, 160)

/** Lee la configuración. Si MAILING_AVISOS_MODO falta o trae otro valor → «apagado». */
export function configAvisos(env = process.env) {
  const m = String(env?.MAILING_AVISOS_MODO ?? '').trim().toLowerCase()
  return {
    modo: MODOS.includes(m) ? m : 'apagado',
    correoPrueba: correoLimpio(env?.MAILING_AVISOS_CORREO_PRUEBA),
    remitente: correoLimpio(env?.MAILING_AVISOS_REMITENTE),
    cc: correoLimpio(env?.MAILING_AVISOS_CC),
    dias: entero(env?.MAILING_AVISOS_DIAS_SIN_REPETIR, DIAS_SIN_REPETIR, 365),
    max: entero(env?.MAILING_AVISOS_MAX_POR_EJECUCION, MAX_POR_EJECUCION, 50),
    programado: String(env?.MAILING_AVISOS_PROGRAMADO ?? '').trim().toLowerCase() === 'si',
    resumenDiario: String(env?.MAILING_RESUMEN_DIARIO ?? '').trim().toLowerCase() === 'si',
    recordatorio: String(env?.MAILING_RECORDATORIO ?? '').trim().toLowerCase() === 'si',
    dashboard: String(env?.MAILING_URL_DASHBOARD ?? '').trim(),
  }
}

export class ErrorAviso extends Error {
  constructor(status, mensaje) { super(mensaje); this.status = status }
}

/** A quién va según el modo: {to, cc, replyTo}. Lanza ErrorAviso si falta algo. */
export function destinosAviso(config, grupo) {
  if (config.modo === 'prueba') {
    if (!config.correoPrueba) throw new ErrorAviso(503, 'Falta configurar MAILING_AVISOS_CORREO_PRUEBA en el servidor.')
    return { to: [config.correoPrueba], cc: [], replyTo: undefined }
  }
  if (config.modo === 'activo') {
    const correo = correoLimpio(grupo?.correoEjecutivo)
    if (!correo) throw new ErrorAviso(409, TEXTO_SIN_CORREO)
    if (!config.cc) throw new ErrorAviso(503, 'Falta configurar MAILING_AVISOS_CC en el servidor.')
    return { to: [correo], cc: [config.cc], replyTo: config.cc }
  }
  throw new ErrorAviso(403, TEXTO_APAGADO)
}

/** Franja amarilla al inicio del correo de PRUEBA: dice a quién iría en modo activo. */
export function franjaPrueba(grupo) {
  const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))
  const correo = correoLimpio(grupo?.correoEjecutivo) || 'sin correo configurado'
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td align="center" style="background:#fff4d6;padding:10px 12px;font:700 13px Arial,Helvetica,sans-serif;color:#7a5200">PRUEBA · Este aviso NO se envió al ejecutivo. En modo activo iría a: ${esc(grupo?.ejecutivo)} (${esc(correo)}).</td></tr></table>`
}

/**
 * Correo listo para enviar (sin enviarlo): remitente, destinos según el modo, asunto dinámico y el diseño de
 * avisoCorreo.js con SOLO las personas indicadas.
 */
export function prepararCorreo({ config, grupo, personas, tipo = 'aviso', ahora = Date.now() }) {
  if (!config.remitente) throw new ErrorAviso(503, 'Falta configurar MAILING_AVISOS_REMITENTE en el servidor.')
  if (!personas?.length) throw new ErrorAviso(400, 'Marca al menos un correo para el aviso.')
  const destinos = destinosAviso(config, grupo)
  const datos = { ejecutivo: grupo.ejecutivo, personas, horas: HORAS_PLAZO, ahora }
  let html = armarAviso(datos)
  let subject = `${tipo === 'recordatorio' ? 'Recordatorio: ' : ''}${asuntoAviso(personas, HORAS_PLAZO)}`
  let text = textoAviso(datos)
  if (config.modo === 'prueba') {
    html = html.replace(/(<body[^>]*>)/i, (b) => `${b}${franjaPrueba(grupo)}`)
    subject = `[PRUEBA] ${subject}`
    text = `PRUEBA · En modo activo iría a: ${grupo.ejecutivo} (${correoLimpio(grupo.correoEjecutivo) || 'sin correo configurado'}).\n\n${text}`
  }
  return { from: { name: NOMBRE_REMITENTE, address: config.remitente }, ...destinos, subject, html, text }
}

/** Correos por corregir de las campañas que cuenta Mailing (desde el 01/11, sin pruebas), agrupados por ejecutivo. */
export async function cargarDatos({ env = process.env, fetchFn = fetch, leer = leerEventos, indice = indiceCumplimiento, campanas = obtenerCampanas, historial = historialCorreosCumplimiento } = {}) {
  const lista = await campanas({ env, fetchFn })
  const ids = new Set(lista.filter((c) => desdeInicio(c) && !c.esPrueba).map((c) => Number(c.id)))
  const ind = await indice({ env })
  // Las correcciones se calculan con TODAS las campañas (la confirmación puede venir de cualquiera posterior).
  let filas = cruzarFilas(armarDetalle(await leer({ env, fetchFn })), ind)
  try { filas = aplicarCorrecciones(filas, await historial({ env }), (c) => ind.porCorreo.has(c), correosDeEjecutivos(ind)) } catch (err) {
    console.warn('[Mailing] avisos, historial del Store:', sinDatos(err?.message))
  }
  const resumen = resumenRebotes(filas.filter((f) => ids.has(Number(f.campana_id))))
  return { resumen, grupos: ejecutivosConPersonas(resumen.porCorregir) }
}

/** Solo los grupos por ejecutivo (correos pendientes: los corregidos ya no entran en el aviso). */
export async function cargarGrupos(opciones = {}) { return (await cargarDatos(opciones)).grupos }

export const REGISTRO = { leer: leerAvisosRecientes, guardar: guardarAviso }
export const crearEnvioPorDefecto = async (env) => (await import('./smtpBrevo.js')).crearEnvioSmtp(env)

/**
 * Envía UN aviso (o explica por qué no). personasPedidas = correos marcados (null = todos los del grupo).
 * @returns {Promise<{status: number, ok?: boolean, error?: string, cantidad?: number, omitidos?: number, destinatario?: string}>}
 */
export async function enviarUno({ config, grupo, correos = null, enviadoPor, origen = 'manual', tipo = 'aviso', enviar, registro = REGISTRO, env = process.env, fetchFn = fetch, ahora = Date.now() }) {
  if (config.modo === 'apagado') return { status: 403, error: TEXTO_APAGADO }
  // Días hábiles (18/12/2026): en modo activo no se envía a un ejecutivo en fin de semana, feriado de su país ni
  // después de las 6 p. m. (en «prueba» sí, porque solo le llega a Marketing).
  if (config.modo === 'activo') {
    const hoy = puedeEnviar(ahora, grupo?.paises?.[0])
    if (!hoy.ok) return { status: 409, error: hoy.motivo }
  }
  const pedidos = correos ? new Set(correos.map((c) => String(c).trim().toLowerCase())) : null
  let personas = pedidos ? grupo.personas.filter((p) => pedidos.has(String(p.correo).toLowerCase())) : [...grupo.personas]
  let omitidos = 0

  // «activo»: sin tabla de registro no se envía; no repetir el mismo correo antes de N días.
  if (config.modo === 'activo') {
    let recientes
    try {
      recientes = await registro.leer(grupo.ejecutivo, new Date(ahora - config.dias * 86_400_000).toISOString(), { env, fetchFn })
    } catch (err) {
      console.warn('[Mailing] avisos, registro:', sinDatos(err?.message))
      return { status: 503, error: 'Falta crear la tabla de registro de avisos (SQL 006): en modo activo no se envía.' }
    }
    // Solo cuentan los del MISMO tipo: un recordatorio no se frena por el aviso que lo originó.
    const avisados = new Set(recientes.filter((r) => tipoFila(r) === tipo).flatMap((r) => (Array.isArray(r.correos) ? r.correos : [])).map((c) => String(c).toLowerCase()))
    const antes = personas.length
    personas = personas.filter((p) => !avisados.has(String(p.correo).toLowerCase()))
    omitidos = antes - personas.length
    if (!personas.length && antes) return { status: 409, error: `Ya se avisó de ${antes === 1 ? 'este correo' : 'estos correos'} a este ejecutivo en los últimos ${config.dias} días.`, omitidos }
  }

  let correo
  try {
    correo = prepararCorreo({ config, grupo, personas, tipo, ahora })
  } catch (err) {
    return { status: err.status ?? 400, error: err.message }
  }

  const fila = {
    ejecutivo: grupo.ejecutivo, correo_ejecutivo: correoLimpio(grupo.correoEjecutivo) || null, destinatario: correo.to.join(', '),
    cc: correo.cc.join(', ') || null, modo: config.modo, origen, enviado_por: enviadoPor, correos: personas.map((p) => p.correo),
    cantidad: personas.length, asunto: correo.subject,
    ...(tipo !== 'aviso' ? { tipo } : {}), // la columna «tipo» llega con el SQL 007
  }
  const registrar = async (extra) => {
    try { await registro.guardar({ ...fila, ...extra }, { env, fetchFn }); return true } catch (err) {
      console.warn('[Mailing] avisos, no se pudo registrar:', sinDatos(err?.message))
      return false
    }
  }

  let id = null
  try {
    id = (await enviar(correo))?.id ?? null
  } catch (err) {
    const mensaje = sinDatos(err?.message)
    console.warn('[Mailing] avisos, envío:', mensaje)
    await registrar({ resultado: 'error', error: mensaje })
    return { status: 502, error: 'No se pudo enviar el aviso. Intenta de nuevo más tarde.' }
  }
  const registrado = await registrar({ resultado: 'enviado', id_mensaje: id })
  return { status: 200, ok: true, modo: config.modo, destinatario: correo.to.join(', '), cantidad: personas.length, omitidos, registrado }
}

/**
 * Atiende /api/marketing/mailing/avisos.
 * deps (pruebas): enviar (función falsa), crearEnvio, cargar (grupos), registro.
 */
export async function responderAvisos({ method, body = {}, env = process.env, fetchFn = fetch, ahora = Date.now(), enviar = null, crearEnvio = crearEnvioPorDefecto, cargar = cargarGrupos, registro = REGISTRO }) {
  const config = configAvisos(env)
  if (method === 'GET') return respuesta(200, { modo: config.modo, diasSinRepetir: config.dias, maxPorEjecucion: config.max, programado: config.programado })
  if (method !== 'POST') return { ...respuesta(405, { error: 'Método no permitido.' }), headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', Allow: 'GET, POST' } }

  // 1. Apagado: no se hace NADA más (ni datos, ni conexión SMTP).
  if (config.modo === 'apagado') return respuesta(403, { error: TEXTO_APAGADO, modo: 'apagado' })

  // 2. Clave de Marketing: quién envía.
  const clave = String(env?.MKT_CLAVE_EDICION ?? '').trim()
  if (!clave) return respuesta(503, { error: 'Falta configurar la clave de Marketing en el servidor.' })
  const b = body && typeof body === 'object' ? body : {}
  const nombre = leerPermiso(b.permiso, clave, ahora)
  if (!nombre) return respuesta(401, { error: 'Falta la clave de Marketing o el permiso venció. Vuelve a escribir la clave.' })
  if (!mostrarCorreos(env)) return respuesta(403, { error: 'Los correos están ocultos en el servidor (MKT_MOSTRAR_CORREOS = no).' })

  // 3. Qué pide: ejecutivo, grupo (exacta / posible) y los correos marcados.
  const ejecutivo = String(b.ejecutivo ?? '').trim()
  const tipo = b.tipo === 'posible' ? 'posible' : 'exacta'
  const correos = Array.isArray(b.correos) ? b.correos.map((c) => String(c).trim().toLowerCase()).filter(Boolean) : []
  if (!ejecutivo) return respuesta(400, { error: 'Falta el ejecutivo.' })
  if (!correos.length) return respuesta(400, { error: 'Marca al menos un correo para el aviso.' })
  if (correos.length > MAX_CORREOS_PEDIDOS) return respuesta(400, { error: 'Demasiados correos en un solo aviso.' })

  // 4. El servidor rearma la lista: solo correos por corregir de ESE ejecutivo.
  let grupo
  try {
    grupo = (await cargar({ env, fetchFn }))[tipo].find((g) => g.ejecutivo === ejecutivo)
  } catch (err) {
    console.warn('[Mailing] avisos, datos:', sinDatos(err?.message))
    return respuesta(502, { error: 'No se pudieron leer los correos por corregir. Intenta de nuevo.' })
  }
  if (!grupo) return respuesta(404, { error: 'Ese ejecutivo no tiene correos por corregir.' })
  const suyos = new Set(grupo.personas.map((p) => String(p.correo).toLowerCase()))
  if (correos.some((c) => !suyos.has(c))) return respuesta(400, { error: 'Hay correos que no son de este ejecutivo o ya no están por corregir. Recarga la página.' })

  // 5. Recién aquí se prepara la conexión SMTP (nunca en «apagado»).
  let enviarFn = enviar
  if (!enviarFn) {
    try { enviarFn = await crearEnvio(env) } catch (err) { return respuesta(503, { error: sinDatos(err?.message) }) }
  }
  const r = await enviarUno({ config, grupo, correos, enviadoPor: nombre, origen: 'manual', enviar: enviarFn, registro, env, fetchFn, ahora })
  const { status, ...datos } = r
  return respuesta(status, datos)
}

/** Atiende el cron /api/marketing/mailing/avisos-programados (vercel.json). */
export async function responderAvisosProgramados({ method, headers = {}, env = process.env, fetchFn = fetch, ahora = Date.now(), enviar = null, crearEnvio = crearEnvioPorDefecto, cargar = cargarGrupos, registro = REGISTRO }) {
  if (method !== 'GET') return respuesta(405, { error: 'Método no permitido. Usa GET.' })
  if (!cronAutorizado(headers, env)) return respuesta(401, { error: 'No autorizado.' })
  const config = configAvisos(env)
  if (config.modo === 'apagado' || !config.programado) return respuesta(200, { enviados: 0, motivo: TEXTO_APAGADO, modo: config.modo, programado: config.programado })

  let grupos
  try { grupos = (await cargar({ env, fetchFn })).exacta } catch (err) {
    console.warn('[Mailing] avisos programados, datos:', sinDatos(err?.message))
    return respuesta(502, { error: 'No se pudieron leer los correos por corregir.' })
  }
  let enviarFn = enviar
  if (!enviarFn) {
    try { enviarFn = await crearEnvio(env) } catch (err) { return respuesta(503, { error: sinDatos(err?.message) }) }
  }
  const resultados = []
  let enviados = 0
  for (const grupo of grupos) {
    if (enviados >= config.max) { resultados.push({ ejecutivo: grupo.ejecutivo, status: 429, error: 'Límite de envíos por ejecución.' }); continue }
    const r = await enviarUno({ config, grupo, enviadoPor: 'automático', origen: 'programado', enviar: enviarFn, registro, env, fetchFn, ahora })
    if (r.ok) enviados += 1
    resultados.push({ ejecutivo: grupo.ejecutivo, status: r.status, ...(r.error ? { error: r.error } : { cantidad: r.cantidad }) })
  }
  return respuesta(200, { enviados, modo: config.modo, resultados })
}
