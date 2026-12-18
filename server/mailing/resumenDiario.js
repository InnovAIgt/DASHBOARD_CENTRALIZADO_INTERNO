/**
 * Canales de marketing · Mailing: tareas DIARIAS de «Correos corregidos», ARMADAS PERO APAGADAS
 * (decisiones de Keily, 15/12/2026; docs/marketing/v2/MAILING.md, 4.5).
 *
 * Una sola ruta de cron (vercel.json): GET /api/marketing/mailing/resumen-diario (CRON_SECRET). Hace dos cosas, cada una
 * con su propio interruptor y SIEMPRE con el interruptor general MAILING_AVISOS_MODO:
 *   1. RECORDATORIO al ejecutivo (MAILING_RECORDATORIO = si): si pasó el plazo (datos/plazo.js, 24 h) desde su aviso y el correo sigue
 *      pendiente, le manda la misma plantilla del aviso con el asunto «Recordatorio: …». No repite el recordatorio del
 *      mismo correo antes de MAILING_AVISOS_DIAS_SIN_REPETIR días (7). Necesita el registro (SQL 006 y 007): sin él no
 *      sabe a quién se avisó y no envía.
 *   2. RESUMEN a Marketing (MAILING_RESUMEN_DIARIO = si): una vez al día y SOLO si hubo correcciones ese día (hora de
 *      Guatemala). Va a MAILING_AVISOS_CC (en «prueba», al correo de prueba). Lleva adjunta la lista para Brevo (CSV)
 *      y los botones a MAILING_URL_DASHBOARD?vista=mailing-corregidos.
 * Si el modo es «apagado» o el interruptor no dice «si», no se envía nada y ni siquiera se abre la conexión SMTP.
 * Las pruebas usan una función de envío FALSA: nunca se llama a Brevo.
 */
import { cronAutorizado } from '../mktMantener.js'
import { avisoVencido, puedeEnviar } from '../../src/modulos/marketing/marketing-v2/datos/diasHabiles.js'
import { armarResumen, asuntoResumen, csvResumen, datosResumen, diaGuatemala, textoResumen } from '../../src/modulos/marketing/marketing-v2/datos/resumenCorregidos.js'
import { HORAS_PLAZO } from '../../src/modulos/marketing/marketing-v2/datos/avisoCorreo.js'
import {
  cargarDatos, configAvisos, correoLimpio, crearEnvioPorDefecto, enviarUno, REGISTRO, respuesta, sinDatos, TEXTO_APAGADO, tipoFila,
} from './avisos.js'

/** En el registro, el resumen se guarda con este «ejecutivo» (no es una persona). */
export const EJECUTIVO_RESUMEN = 'Marketing · resumen diario'
const NOMBRE_REMITENTE = 'RED Intelfon · Marketing'
const DIAS_REGISTRO = 30

/**
 * Lee del registro los envíos de cada ejecutivo (últimos 30 días). null si no hay registro (tabla sin crear).
 * @returns {Promise<Map<string, object[]>|null>}
 */
async function leerRegistro(ejecutivos, { registro, env, fetchFn, ahora }) {
  const desde = new Date(ahora - DIAS_REGISTRO * 86_400_000).toISOString()
  const m = new Map()
  try {
    for (const e of ejecutivos) m.set(e, await registro.leer(e, desde, { env, fetchFn }))
  } catch (err) {
    console.warn('[Mailing] resumen diario, registro:', sinDatos(err?.message))
    return null
  }
  return m
}

/**
 * Correos con aviso VENCIDO: avisados (aviso o recordatorio) hace HORAS_PLAZO o más, sin aviso más reciente, y que siguen
 * pendientes. Devuelve Map ejecutivo → Set de correos.
 */
export function vencidosPorEjecutivo(grupos, filasRegistro, ahora = Date.now(), horas = HORAS_PLAZO) {
  // Plazo de 1 día hábil (18/12/2026), con los feriados del país del ejecutivo (`horas` queda por compatibilidad).
  const out = new Map()
  for (const g of grupos) {
    const ultimo = new Map()
    for (const r of filasRegistro.get(g.ejecutivo) ?? []) {
      if (tipoFila(r) === 'resumen') continue
      const t = Date.parse(r.creado_en)
      for (const c of Array.isArray(r.correos) ? r.correos : []) {
        const k = String(c).toLowerCase()
        if (!ultimo.has(k) || t > ultimo.get(k)) ultimo.set(k, t)
      }
    }
    const pais = g.paises?.[0]
    const vencidos = new Set(g.personas.map((p) => String(p.correo).toLowerCase()).filter((c) => ultimo.has(c) && avisoVencido(ultimo.get(c), ahora, pais)))
    if (vencidos.size) out.set(g.ejecutivo, vencidos)
  }
  return out
}

/** Prepara el correo del resumen (sin enviarlo). Lanza un error con status si falta algo. */
export function prepararResumen({ config, datos }) {
  const falta = (t, status = 503) => Object.assign(new Error(t), { status })
  if (!config.remitente) throw falta('Falta configurar MAILING_AVISOS_REMITENTE en el servidor.')
  let to
  if (config.modo === 'prueba') {
    if (!config.correoPrueba) throw falta('Falta configurar MAILING_AVISOS_CORREO_PRUEBA en el servidor.')
    to = config.correoPrueba
  } else if (config.modo === 'activo') {
    if (!config.cc) throw falta('Falta configurar MAILING_AVISOS_CC en el servidor.')
    to = config.cc
  } else throw falta(TEXTO_APAGADO, 403)
  const prueba = config.modo === 'prueba'
  return {
    from: { name: NOMBRE_REMITENTE, address: config.remitente },
    to: [to], cc: [], replyTo: undefined,
    subject: `${prueba ? '[PRUEBA] ' : ''}${asuntoResumen(datos)}`,
    html: armarResumen(datos),
    text: textoResumen(datos),
    attachments: [{ filename: `correos-corregidos-para-brevo_${diaGuatemala(datos.fecha)}.csv`, content: csvResumen(datos), contentType: 'text/csv; charset=utf-8' }],
  }
}

/**
 * Atiende el cron diario. deps (pruebas): enviar (falsa), crearEnvio, cargar (→ {resumen, grupos}), registro.
 */
export async function responderResumenDiario({ method, headers = {}, env = process.env, fetchFn = fetch, ahora = Date.now(), enviar = null, crearEnvio = crearEnvioPorDefecto, cargar = cargarDatos, registro = REGISTRO }) {
  if (method !== 'GET') return respuesta(405, { error: 'Método no permitido. Usa GET.' })
  if (!cronAutorizado(headers, env)) return respuesta(401, { error: 'No autorizado.' })
  const config = configAvisos(env)
  const hacerRecordatorio = config.recordatorio
  const hacerResumen = config.resumenDiario
  // APAGADO: no se lee nada ni se abre la conexión SMTP.
  if (config.modo === 'apagado' || (!hacerRecordatorio && !hacerResumen)) {
    return respuesta(200, { enviados: 0, motivo: TEXTO_APAGADO, modo: config.modo, resumenDiario: hacerResumen, recordatorio: hacerRecordatorio })
  }

  let datos
  try { datos = await cargar({ env, fetchFn }) } catch (err) {
    console.warn('[Mailing] resumen diario, datos:', sinDatos(err?.message))
    return respuesta(502, { error: 'No se pudieron leer los correos por corregir.' })
  }
  const grupos = datos.grupos?.exacta ?? []
  const filasRegistro = await leerRegistro([...grupos.map((g) => g.ejecutivo), EJECUTIVO_RESUMEN], { registro, env, fetchFn, ahora })
  const vencidos = filasRegistro ? vencidosPorEjecutivo(grupos, filasRegistro, ahora) : new Map()

  let enviarFn = enviar
  const conexion = async () => {
    if (!enviarFn) enviarFn = await crearEnvio(env)
    return enviarFn
  }
  const salida = { modo: config.modo, recordatorios: null, resumen: null }

  // 1. Recordatorios (necesitan el registro para saber a quién se avisó).
  if (hacerRecordatorio) {
    if (!filasRegistro) salida.recordatorios = { enviados: 0, motivo: 'Sin registro de avisos (SQL 006 y 007): no se sabe a quién se avisó.' }
    else {
      const resultados = []
      let enviados = 0
      for (const g of grupos) {
        const correos = [...(vencidos.get(g.ejecutivo) ?? [])]
        if (!correos.length) continue
        if (enviados >= config.max) { resultados.push({ ejecutivo: g.ejecutivo, status: 429, error: 'Límite de envíos por ejecución.' }); continue }
        let fn
        try { fn = await conexion() } catch (err) { return respuesta(503, { error: sinDatos(err?.message) }) }
        const r = await enviarUno({ config, grupo: g, correos, enviadoPor: 'automático', origen: 'programado', tipo: 'recordatorio', enviar: fn, registro, env, fetchFn, ahora })
        if (r.ok) enviados += 1
        resultados.push({ ejecutivo: g.ejecutivo, status: r.status, ...(r.error ? { error: r.error } : { cantidad: r.cantidad }) })
      }
      salida.recordatorios = { enviados, resultados }
    }
  }

  // 2. Resumen a Marketing: solo si hubo correcciones HOY y no se mandó ya hoy.
  if (hacerResumen) {
    const pendientesVencidos = [...vencidos].map(([ejecutivo, set]) => ({ ejecutivo, n: set.size }))
    const d = datosResumen(datos.resumen, { ahora, dashboard: config.dashboard, pendientesVencidos })
    const hoy = diaGuatemala(ahora)
    const yaHoy = (filasRegistro?.get(EJECUTIVO_RESUMEN) ?? []).some((r) => tipoFila(r) === 'resumen' && r.modo === config.modo && diaGuatemala(r.creado_en) === hoy)
    if (!d.corregidos.length) salida.resumen = { enviado: false, motivo: 'Hoy no hubo correcciones.' }
    else if (config.modo === 'activo' && !filasRegistro) salida.resumen = { enviado: false, motivo: 'Sin registro de avisos (SQL 006 y 007): en modo activo no se envía.' }
    else if (yaHoy) salida.resumen = { enviado: false, motivo: 'El resumen de hoy ya se envió.' }
    else if (!puedeEnviar(ahora, 'GT').ok) salida.resumen = { enviado: false, motivo: puedeEnviar(ahora, 'GT').motivo }
    else {
      let correo
      try { correo = prepararResumen({ config, datos: d }) } catch (err) { return respuesta(err.status ?? 400, { error: err.message }) }
      let fn
      try { fn = await conexion() } catch (err) { return respuesta(503, { error: sinDatos(err?.message) }) }
      const fila = {
        ejecutivo: EJECUTIVO_RESUMEN, correo_ejecutivo: null, destinatario: correo.to.join(', '), cc: null, modo: config.modo, origen: 'programado',
        enviado_por: 'automático', correos: d.corregidos.map((c) => c.viejo), cantidad: d.corregidos.length, asunto: correo.subject, tipo: 'resumen',
      }
      const registrar = async (extra) => { try { await registro.guardar({ ...fila, ...extra }, { env, fetchFn }) } catch (err) { console.warn('[Mailing] resumen diario, no se pudo registrar:', sinDatos(err?.message)) } }
      try {
        const id = (await fn(correo))?.id ?? null
        await registrar({ resultado: 'enviado', id_mensaje: id })
        salida.resumen = { enviado: true, cantidad: d.corregidos.length, destinatario: correoLimpio(correo.to[0]) }
      } catch (err) {
        const mensaje = sinDatos(err?.message)
        console.warn('[Mailing] resumen diario, envío:', mensaje)
        await registrar({ resultado: 'error', error: mensaje })
        salida.resumen = { enviado: false, motivo: 'No se pudo enviar el resumen.' }
      }
    }
  }
  return respuesta(200, salida)
}
