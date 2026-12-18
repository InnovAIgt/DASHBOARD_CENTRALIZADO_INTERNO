// Pruebas del resumen diario y del recordatorio 24 h con datos INVENTADOS y una función de envío FALSA.
// Nunca se llama a Brevo ni se abre una conexión SMTP.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { EJECUTIVO_RESUMEN, prepararResumen, responderResumenDiario, vencidosPorEjecutivo } from './resumenDiario.js'
import { configAvisos } from './avisos.js'
import { datosResumen } from '../../src/modulos/marketing/marketing-v2/datos/resumenCorregidos.js'

const AHORA = Date.parse('2026-12-15T23:30:00.000Z') // 17:30 del martes 15/12 en Guatemala (el cron corre a esa hora, lunes a viernes)
const BASE = {
  MAILING_AVISOS_REMITENTE: 'marketing@example.org', MAILING_AVISOS_CORREO_PRUEBA: 'prueba@example.org', MAILING_AVISOS_CC: 'copia@example.org',
  BREVO_SMTP_USUARIO: 'usuario-inventado', BREVO_SMTP_CLAVE: 'clave-smtp-inventada', CRON_SECRET: 'cron-inventado', MAILING_URL_DASHBOARD: 'https://dashboard.example.org/',
}
const cabecera = { authorization: 'Bearer cron-inventado' }
const empresa = { pais: 'GT', codigo: 'CL001', cliente: 'Empresa Inventada A', ejecutivo: 'Ana Ejemplo', correoEjecutivo: 'ana@example.org', cargos: ['GG'], contactos: [] }
const persona = (correo, extra = {}) => ({ correo, grupo: 'no_existe', nCampanas: 2, cargo: 'GG', clientes: [empresa], empresas: [empresa], ...extra })
const corregido = (correo, fecha, estado = 'corregido') => persona(correo, {
  correccion: { estado, cerrado: true, nuevo: 'nuevo@example.com', nuevos: ['nuevo@example.com'], fecha, autor: 'Ana Ejemplo', cargo: 'GG', cliente: 'Empresa Inventada A', codigo: 'CL001', pais: 'GT', ejecutivo: 'Ana Ejemplo' },
})
const DATOS = {
  resumen: { porCorregir: [persona('pendiente@example.com')], corregidos: [corregido('viejo@example.com', '2026-12-15T20:00:00.000Z'), corregido('antes@example.com', '2026-12-10T20:00:00.000Z', 'confirmado')] },
  grupos: { exacta: [{ ejecutivo: 'Ana Ejemplo', correoEjecutivo: 'ana@example.org', tipo: 'exacta', personas: [persona('pendiente@example.com')] }], posible: [], sin: [] },
}
const falso = () => { const enviados = []; return { enviados, enviar: async (m) => { enviados.push(m); return { id: 'id-falso' } } } }
const registroFalso = (filas = new Map(), { falla = false } = {}) => {
  const guardadas = []
  return { guardadas, leer: async (ej) => { if (falla) throw new Error('tabla sin crear'); return filas.get(ej) ?? [] }, guardar: async (f) => { guardadas.push(f) } }
}
const nunca = () => { throw new Error('no debía llamarse') }

test('APAGADO: no lee datos, no abre SMTP y no envía (resumen ni recordatorio)', async () => {
  for (const env of [
    { ...BASE, MAILING_RESUMEN_DIARIO: 'si', MAILING_RECORDATORIO: 'si' }, // sin modo
    { ...BASE, MAILING_AVISOS_MODO: 'encendido', MAILING_RESUMEN_DIARIO: 'si', MAILING_RECORDATORIO: 'si' }, // modo raro
    { ...BASE, MAILING_AVISOS_MODO: 'activo' }, // interruptores sin «si»
  ]) {
    const r = await responderResumenDiario({ method: 'GET', headers: cabecera, env, ahora: AHORA, enviar: nunca, crearEnvio: nunca, cargar: nunca, registro: { leer: nunca, guardar: nunca } })
    assert.equal(r.status, 200)
    assert.equal(JSON.parse(r.body).enviados, 0)
  }
  const sinClave = await responderResumenDiario({ method: 'GET', headers: {}, env: { ...BASE, MAILING_AVISOS_MODO: 'prueba', MAILING_RESUMEN_DIARIO: 'si' }, enviar: nunca, cargar: nunca })
  assert.equal(sinClave.status, 401)
})

test('PRUEBA: el resumen va SOLO al correo de prueba, con el CSV adjunto y el enlace al dashboard', async () => {
  const f = falso()
  const reg = registroFalso(new Map(), { falla: true }) // en prueba funciona sin tabla
  const r = await responderResumenDiario({ method: 'GET', headers: cabecera, env: { ...BASE, MAILING_AVISOS_MODO: 'prueba', MAILING_RESUMEN_DIARIO: 'si' }, ahora: AHORA, enviar: f.enviar, cargar: async () => DATOS, registro: reg })
  assert.equal(r.status, 200)
  assert.equal(JSON.parse(r.body).resumen.enviado, true)
  assert.equal(f.enviados.length, 1)
  const m = f.enviados[0]
  assert.deepEqual(m.to, ['prueba@example.org'])
  assert.deepEqual(m.cc, [])
  assert.ok(!JSON.stringify([m.to, m.cc, m.replyTo]).includes('copia@example.org'))
  assert.match(m.subject, /^\[PRUEBA\] ✅ 1 correo corregido hoy/)
  assert.ok(m.html.includes('viejo@example.com') && m.html.includes('nuevo@example.com'))
  assert.ok(!m.html.includes('antes@example.com'), 'solo los de las últimas 24 h')
  assert.ok(m.html.includes('https://dashboard.example.org/?vista=mailing-corregidos'))
  assert.ok(!/display:\s*flex|var\(--/.test(m.html), 'compatible con Outlook')
  assert.match(m.attachments[0].content, /Correo viejo/)
})

test('sin correcciones hoy → no se envía el resumen', async () => {
  const f = falso()
  const datos = { ...DATOS, resumen: { ...DATOS.resumen, corregidos: [DATOS.resumen.corregidos[1]] } }
  const r = await responderResumenDiario({ method: 'GET', headers: cabecera, env: { ...BASE, MAILING_AVISOS_MODO: 'prueba', MAILING_RESUMEN_DIARIO: 'si' }, ahora: AHORA, enviar: f.enviar, cargar: async () => datos, registro: registroFalso() })
  assert.equal(JSON.parse(r.body).resumen.enviado, false)
  assert.equal(f.enviados.length, 0)
})

test('ACTIVO: el resumen va a Marketing (MAILING_AVISOS_CC), una sola vez al día; sin registro no se envía', async () => {
  const env = { ...BASE, MAILING_AVISOS_MODO: 'activo', MAILING_RESUMEN_DIARIO: 'si' }
  const f = falso()
  const reg = registroFalso()
  await responderResumenDiario({ method: 'GET', headers: cabecera, env, ahora: AHORA, enviar: f.enviar, cargar: async () => DATOS, registro: reg })
  assert.deepEqual(f.enviados[0].to, ['copia@example.org'])
  assert.equal(reg.guardadas[0].tipo, 'resumen')
  // Ya enviado hoy → no se repite.
  const f2 = falso()
  const ya = registroFalso(new Map([[EJECUTIVO_RESUMEN, [{ tipo: 'resumen', modo: 'activo', creado_en: '2026-12-15T23:00:00.000Z', correos: [] }]]]))
  const r2 = await responderResumenDiario({ method: 'GET', headers: cabecera, env, ahora: AHORA, enviar: f2.enviar, cargar: async () => DATOS, registro: ya })
  assert.equal(f2.enviados.length, 0)
  assert.match(JSON.parse(r2.body).resumen.motivo, /ya se envió/)
  // Sin tabla de registro → no se envía en activo.
  const f3 = falso()
  await responderResumenDiario({ method: 'GET', headers: cabecera, env, ahora: AHORA, enviar: f3.enviar, cargar: async () => DATOS, registro: registroFalso(new Map(), { falla: true }) })
  assert.equal(f3.enviados.length, 0)
})

test('RECORDATORIO: solo si el aviso tiene 24 h o más, el correo sigue pendiente y no hubo recordatorio en 7 días', async () => {
  const env = { ...BASE, MAILING_AVISOS_MODO: 'activo', MAILING_RECORDATORIO: 'si' }
  const aviso = (horas, tipo) => ({ ...(tipo ? { tipo } : {}), modo: 'activo', creado_en: new Date(AHORA - horas * 3_600_000).toISOString(), correos: ['pendiente@example.com'] })
  // Aviso hace 50 h → recordatorio al ejecutivo, con «Recordatorio:» en el asunto.
  const f = falso()
  const reg = registroFalso(new Map([['Ana Ejemplo', [aviso(50)]]]))
  await responderResumenDiario({ method: 'GET', headers: cabecera, env, ahora: AHORA, enviar: f.enviar, cargar: async () => DATOS, registro: reg })
  assert.equal(f.enviados.length, 1)
  assert.deepEqual(f.enviados[0].to, ['ana@example.org'])
  assert.match(f.enviados[0].subject, /^Recordatorio: /)
  assert.equal(reg.guardadas[0].tipo, 'recordatorio')
  // Aviso hace 10 h → todavía no.
  const f2 = falso()
  await responderResumenDiario({ method: 'GET', headers: cabecera, env, ahora: AHORA, enviar: f2.enviar, cargar: async () => DATOS, registro: registroFalso(new Map([['Ana Ejemplo', [aviso(10)]]])) })
  assert.equal(f2.enviados.length, 0)
  // Ya hubo un recordatorio hace 3 días (y el aviso hace 5) → no se repite antes de 7 días.
  const f3 = falso()
  await responderResumenDiario({ method: 'GET', headers: cabecera, env, ahora: AHORA, enviar: f3.enviar, cargar: async () => DATOS, registro: registroFalso(new Map([['Ana Ejemplo', [aviso(120), aviso(72, 'recordatorio')]]])) })
  assert.equal(f3.enviados.length, 0)
  // Sin registro → no sabe a quién se avisó: no envía.
  const f4 = falso()
  const r4 = await responderResumenDiario({ method: 'GET', headers: cabecera, env, ahora: AHORA, enviar: f4.enviar, cargar: async () => DATOS, registro: registroFalso(new Map(), { falla: true }) })
  assert.equal(f4.enviados.length, 0)
  assert.match(JSON.parse(r4.body).recordatorios.motivo, /Sin registro/)
})

test('vencidosPorEjecutivo: el aviso más reciente manda; los corregidos ya no cuentan', () => {
  const grupos = [{ ejecutivo: 'Ana Ejemplo', personas: [persona('a@example.com'), persona('b@example.com')] }]
  const filas = new Map([['Ana Ejemplo', [
    { creado_en: new Date(AHORA - 60 * 3_600_000).toISOString(), correos: ['a@example.com', 'b@example.com', 'ya-corregido@example.com'] },
    { tipo: 'recordatorio', creado_en: new Date(AHORA - 5 * 3_600_000).toISOString(), correos: ['b@example.com'] },
  ]]])
  assert.deepEqual([...vencidosPorEjecutivo(grupos, filas, AHORA).get('Ana Ejemplo')], ['a@example.com'])
})

test('prepararResumen en apagado lanza «Envío automático apagado»', () => {
  const d = datosResumen(DATOS.resumen, { ahora: AHORA })
  assert.throws(() => prepararResumen({ config: configAvisos({ ...BASE }), datos: d }), /apagado/)
})
