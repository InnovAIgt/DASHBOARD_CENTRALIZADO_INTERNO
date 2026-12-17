// Pruebas de los leads de Redes con respuestas INVENTADAS de Prospekt (nunca se llama a Prospekt).
import assert from 'node:assert/strict'
import test from 'node:test'
import { leadRedes, leadsDeRedes, mesNoCalificado, paisNoCalificado, responderLeadsRedes, vaciarCacheLeadsRedes } from './leads.js'

const reg = (codigo, extra = {}) => ({ codigo_prospecto: codigo, nombre_prospecto: 'Cliente Inventado', telefono: '5555-0000', email: 'no-tiene',
  validator_source: 'PostIAlo Redes Sociales', pais: 'sv', fecha_creado: '2026-11-02', hora_creado: '03:30:00', asesor_nombre: ' Asesor  Inventado ',
  status: 'en_proceso', opportunity_stage: 2, gestiones: [{ fecha_gestion: '2026-11-03', tipo: 'llamada', etapa_numero: 2, notas: 'nota inventada', display_user: 'Asesor' }], ...extra })

test('lead de Redes: fecha en UTC−6, correo solo si es correo, asesor limpio, gestiones', () => {
  const l = leadRedes(reg('A1'))
  assert.deepEqual([l.fecha, l.hora, l.pais, l.correo, l.asesor, l.etapa, l.gestiones.length], ['2026-11-01', '21:30', 'SV', '', 'Asesor Inventado', 2, 1], '03:30 UTC del 2 es el 1 a las 21:30 en UTC−6')
})

test('reunión agendada: fecha y hora de Prospekt; vacía si no viene; no cambia el conteo', () => {
  assert.deepEqual(leadRedes(reg('R1', { fecha_agendada: '2026-12-10', hora_agendada: '9:30:00', tipo_reunion: 'Llamada telefónica' })).reunion,
    { fecha: '2026-12-10', hora: '09:30', tipo: 'Llamada telefónica' })
  assert.deepEqual(leadRedes(reg('R2', { fecha_agendada: null, hora_agendada: null, tipo_reunion: '(sin reunion)' })).reunion, { fecha: '', hora: '', tipo: '' })
  assert.deepEqual(leadRedes(reg('R3')).reunion, { fecha: '', hora: '', tipo: '' })
  const json = { leads: [reg('R1', { fecha_agendada: '2026-12-10', hora_agendada: '09:30:00' }), reg('R2')] }
  assert.equal(leadsDeRedes(json).length, 2, 'los calificados sin reunión se siguen contando')
})

test('país de un no calificado: campo de país o código del teléfono (datos inventados)', () => {
  assert.equal(paisNoCalificado({ pais: 'gt' }), 'GT')
  assert.equal(paisNoCalificado({ client_phone: '+502 5555-0000' }), 'GT')
  assert.equal(paisNoCalificado({ client_phone: '50377770000' }), 'SV')
  assert.equal(paisNoCalificado({ client_phone: '1555' }), null)
})

test('no calificados por mes: hora de Guatemala/El Salvador, de 500 en 500, sin datos del cliente', async () => {
  assert.equal(mesNoCalificado({ created_at: '2026-12-01T05:30:00+00:00' }), '2026-11', '05:30 UTC del 1/12 es el 30/11 en UTC−6')
  assert.equal(mesNoCalificado({ created_at: '2026-12-01T09:00:00-06:00' }), '2026-12')
  assert.equal(mesNoCalificado({ created_at: '' }), null)
  vaciarCacheLeadsRedes()
  const item = (fecha) => ({ client_id: 'LD1', client_name: 'Persona No Calificada Inventada', client_phone: '50399990000', created_at: fecha })
  const pagina1 = [...Array.from({ length: 499 }, () => item('2026-11-15T12:00:00+00:00')), item('2026-12-02T12:00:00+00:00')]
  const pagina2 = [item('2026-12-03T12:00:00+00:00'), item('2026-12-01T03:00:00+00:00')]
  const urls = []
  const fetchFn = async (url) => {
    urls.push(String(url))
    if (!String(url).includes('no-calificados')) return { ok: true, status: 200, json: async () => ({ leads: [reg('A1')] }) }
    if (String(url).includes('limit=1&')) return { ok: true, status: 200, json: async () => ({ total: 502, items: [] }) }
    return { ok: true, status: 200, json: async () => ({ total: 502, items: String(url).includes('offset=0') ? pagina1 : pagina2 }) }
  }
  const r = await responderLeadsRedes({ method: 'GET', env: { PROSPEKT_API_KEY: 'llave-inventada' }, fetchFn })
  const c = JSON.parse(r.body)
  assert.deepEqual(c.noCalificados, { total: 502, porMes: { '2026-11': 500, '2026-12': 2 }, porMesPais: { '2026-11': { SV: 500 }, '2026-12': { SV: 2 } } })
  assert.ok(urls.some((u) => u.includes('limit=500&offset=500')), 'lee la segunda página')
  assert.ok(!r.body.includes('Persona No Calificada Inventada') && !r.body.includes('50399990000'), 'no devuelve datos de no calificados')
  vaciarCacheLeadsRedes()
})

test('solo origen «PostIAlo Redes Sociales», sin repetidos y sin LDTEST', () => {
  const json = { leads: [reg('A1'), reg('A2', { validator_source: 'PostIAlo Mailing' }), reg('LDTEST-9'), reg('A3', { nombre_prospecto: 'ldtest prueba' })], por_pais: { sv: [reg('A1')] } }
  assert.deepEqual(leadsDeRedes(json).map((l) => l.codigo), ['A1'])
})

test('ruta: sin llave, con datos y total de no calificados, y nunca datos de clientes en los registros', async () => {
  vaciarCacheLeadsRedes()
  assert.equal(JSON.parse((await responderLeadsRedes({ method: 'GET', env: {} })).body).fuente, 'sin_llave')
  const fetchFn = async (url) => ({ ok: true, status: 200, json: async () => (String(url).includes('no-calificados') ? { total: 1548, items: [] } : { leads: [reg('A1'), reg('B2', { pais: 'GT' })] }) })
  const r = await responderLeadsRedes({ method: 'GET', env: { PROSPEKT_API_KEY: 'llave-inventada' }, fetchFn })
  const c = JSON.parse(r.body)
  assert.deepEqual([r.status, c.fuente, c.leads.length, c.noCalificados.total, r.headers['Cache-Control']], [200, 'prospekt', 2, 1548, 'no-store'])
  assert.ok(!r.body.includes('llave-inventada'))
  vaciarCacheLeadsRedes()
  const logs = []
  const original = console.error
  console.error = (...a) => logs.push(a.join(' '))
  try {
    const mal = await responderLeadsRedes({ method: 'GET', env: { PROSPEKT_API_KEY: 'llave-inventada' }, fetchFn: async () => ({ ok: false, status: 401, json: async () => ({}) }) })
    assert.equal(mal.status, 502)
    assert.ok(logs.every((t) => !t.includes('Cliente Inventado') && !t.includes('llave-inventada')))
  } finally { console.error = original }
  assert.equal((await responderLeadsRedes({ method: 'POST', env: {} })).status, 405)
})
