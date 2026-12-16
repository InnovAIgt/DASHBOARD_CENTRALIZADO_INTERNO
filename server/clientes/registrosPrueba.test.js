// Pruebas de «registros de prueba fuera del dashboard» con datos INVENTADOS. Sin conexión: Postgres y Supabase falsos.
import assert from 'node:assert/strict'
import test from 'node:test'
import { esCorreoPrueba, esFilaPrueba, quitarPruebasEventos, REGISTROS_PRUEBA } from './registrosPrueba.js'
import { carteraCumplimiento, contactosCumplimiento, historialCorreosCumplimiento, vaciarCacheCumplimiento } from './cumplimiento.js'
import { cruzarFilas, indexarContactos } from './cruce.js'
import { leerEventos } from '../mktSupabase.js'
import { armarDetalle } from '../mailing/detalle.js'
import { aplicarCorrecciones } from '../mailing/corregidos.js'
import { ejecutivosConPersonas, resumenRebotes } from '../../src/modulos/marketing/marketing-v2/datos/rebotes.js'

// Así se ven en el Store los registros de prueba (inventados igual que los reales de prueba).
const PRUEBA = /prueba repetidos|zoe prueba|test-repetidos|empresa inventada prueba|@[a-z.]*\.local\b|@example\.(com|org|net)\b/i

test('qué cuenta como prueba (y qué NO)', () => {
  for (const c of ['ana.prueba@test.local', 'prueba_repetidos@intelfon.local', 'x@example.com', 'x@sub.example.org']) assert.ok(esCorreoPrueba(c), c)
  for (const c of ['gerencia@cliente.inventado.test', 'ventas@localidad.com', 'pruebas@cliente.com.gt', 'x@example.com.gt']) assert.ok(!esCorreoPrueba(c), c)
  assert.ok(esFilaPrueba({ ejecutivo: 'EJECUTIVO PRUEBA REPETIDOS' }))
  assert.ok(esFilaPrueba({ ejecutivo: 'Zoe Prueba Automática' }), 'sin tildes ni mayúsculas')
  assert.ok(esFilaPrueba({ codigo: 'test-repetidos-001' }))
  // Un nombre con «prueba» que no está en la lista NO se quita (no se adivina).
  assert.ok(!esFilaPrueba({ ejecutivo: 'Pruebas Reales S.A.', codigo: 'CL0001', email: 'gg@cliente.inventado.test' }))
  // Una celda con un correo real y uno de prueba NO se quita (nunca se pierde un correo real).
  assert.ok(!esFilaPrueba({ email: 'gg@cliente.inventado.test; ana.prueba@test.local' }))
  assert.ok(REGISTROS_PRUEBA.ejecutivos.length >= 2)
})

/** Postgres falso: la cartera, los contactos y el historial traen un registro real y los de prueba. */
const clienteFalso = class {
  async connect() {}
  async end() {}
  async query(sql) {
    if (/^\s*(begin|set|rollback)/i.test(sql)) return { rows: [] }
    if (/from public\.historial/i.test(sql)) {
      return { rows: [
        { pais: 'SV', codigo: 'TEST-REPETIDOS-001', cliente: 'Empresa Inventada Prueba Repetidos', ejecutivo: 'Ejecutivo Prueba Repetidos', cargo: 'gg', anterior: '', nuevo: 'ana.prueba@test.local', creado_en: '2026-12-01T16:00:00Z', autor_nombre: 'Ejecutivo Prueba Repetidos' },
        { pais: 'GT', codigo: 'CL1', cliente: 'Cliente Real Inventado', ejecutivo: 'Ana Real', cargo: 'gf', anterior: 'viejo@cliente.inventado.test', nuevo: 'nuevo@cliente.inventado.test', creado_en: '2026-12-02T16:00:00Z', autor_nombre: 'Ana Real' },
      ] }
    }
    if (/count\(/i.test(sql)) return { rows: [{ ejecutivo: 'Ejecutivo Prueba Repetidos', pais: 'SV', clientes: 1 }, { ejecutivo: 'Zoe Prueba Automatica', pais: 'GT', clientes: 2 }, { ejecutivo: 'Ana Real', pais: 'GT', clientes: 5 }] }
    return { rows: [
      { pais: 'SV', codigo: 'TEST-REPETIDOS-001', cliente: 'Empresa Inventada Prueba Repetidos', ejecutivo: 'Ejecutivo Prueba Repetidos', usuario_ejecutivo: 'prueba', cargo: 'gg', email: 'ana.prueba@test.local', contacto: 'Ana', correo_ejecutivo: 'prueba_repetidos@intelfon.local' },
      { pais: 'SV', codigo: 'TEST-REPETIDOS-001', cliente: 'Empresa Inventada Prueba Repetidos', ejecutivo: 'Ejecutivo Prueba Repetidos', usuario_ejecutivo: 'prueba', cargo: 'go', email: 'luis.diferente@test.local', contacto: 'Luis', correo_ejecutivo: 'prueba_repetidos@intelfon.local' },
      { pais: 'GT', codigo: 'CL2', cliente: 'Otro Cliente Inventado', ejecutivo: 'Zoe Prueba Automatica', usuario_ejecutivo: 'zoe', cargo: 'gg', email: 'gg@otro.inventado.test', contacto: 'Otro', correo_ejecutivo: 'zoe@red.inventado.test' },
      { pais: 'GT', codigo: 'CL1', cliente: 'Cliente Real Inventado', ejecutivo: 'Ana Real', usuario_ejecutivo: 'ana', cargo: 'gg', email: 'gg@cliente.inventado.test', contacto: 'Gerente', correo_ejecutivo: 'ana@red.inventado.test' },
    ] }
  }
}

/** Supabase falso: eventos de Brevo con correos reales inventados y de prueba. */
const ev = (campana_id, correo, evento, fecha, motivo = null) => ({ campana_id, evento, correo, fecha_evento: fecha, fecha_envio: fecha, motivo, origen: 'webhook', cantidad: null, fecha_aproximada: false, url: null })
const EVENTOS = [
  ev(1, 'ana.prueba@test.local', 'soft_bounce', '2026-12-01T15:00:00Z', 'Unable to find MX of domain test.local'),
  ev(1, 'luis.diferente@test.local', 'soft_bounce', '2026-12-01T15:00:00Z', 'Unable to find MX of domain test.local'),
  ev(1, 'persona@example.com', 'hard_bounce', '2026-12-01T15:00:00Z', '550 5.1.1 user unknown'),
  ev(1, 'gg@cliente.inventado.test', 'hard_bounce', '2026-12-01T15:00:00Z', '550 5.1.1 user unknown'),
  ev(1, 'gg@otro.inventado.test', 'hard_bounce', '2026-12-01T15:00:00Z', '550 5.1.1 user unknown'),
]
const fetchFalso = async () => ({ ok: true, json: async () => EVENTOS })
const ENV = { CC_DB_PASSWORD: 'clave-inventada', MKT_SUPABASE_URL: 'https://mkt.inventado.test', MKT_SUPABASE_SECRET_KEY: 'llave-inventada' }

test('ningún registro de prueba llega a los resultados (cartera, contactos, historial, eventos, tarjetas y listados)', async () => {
  vaciarCacheCumplimiento()
  const contactos = await contactosCumplimiento({ env: ENV, Cliente: clienteFalso, ahora: 0 })
  const historial = await historialCorreosCumplimiento({ env: ENV, Cliente: clienteFalso, ahora: 0 })
  const cartera = await carteraCumplimiento({ env: ENV, Cliente: clienteFalso, ahora: 0 })
  const eventos = await leerEventos({ env: ENV, fetchFn: fetchFalso })
  assert.deepEqual(eventos.map((e) => e.correo), ['gg@cliente.inventado.test', 'gg@otro.inventado.test'])
  const ind = indexarContactos(contactos)
  const filas = aplicarCorrecciones(cruzarFilas(armarDetalle(eventos), ind), historial, (c) => ind.porCorreo.has(c))
  const r = resumenRebotes(filas)
  const g = ejecutivosConPersonas(r.porCorregir)
  assert.equal(r.personas, 2, 'solo las 2 personas que no son de prueba')
  assert.deepEqual(cartera.map((c) => c.ejecutivo), ['Ana Real'])
  assert.deepEqual(g.exacta.map((x) => x.ejecutivo), ['Ana Real'])
  const todo = JSON.stringify({ contactos, historial, cartera, eventos, filas, r, g })
  const hallado = todo.match(PRUEBA)
  assert.ok(!hallado, `salió un registro de prueba: ${hallado?.[0]}`)
  vaciarCacheCumplimiento()
})

test('quitarPruebasEventos deja pasar todo lo que no es de prueba', () => {
  const lista = [{ correo: 'a@cliente.inventado.test' }, { correo: 'b@test.local' }, { correo: null }]
  assert.deepEqual(quitarPruebasEventos(lista), [{ correo: 'a@cliente.inventado.test' }, { correo: null }])
})
