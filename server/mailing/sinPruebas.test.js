// Pruebas de «descontar los envíos a correos de prueba de los totales de Brevo» con datos INVENTADOS.
import assert from 'node:assert/strict'
import test from 'node:test'
import { descontarPruebas, descuentosPorCampana } from './sinPruebas.js'
import { cargarCampanas } from './campanas.js'
import { partesIncidencias, tarjetasRebote } from '../../src/modulos/marketing/marketing-v2/datos/rebotes.js'
import { sumarTotales } from '../../src/modulos/marketing/marketing-v2/datos/calculos.js'

const ev = (campana_id, correo, evento, motivo = null) => ({ campana_id, correo, evento, fecha_evento: '2026-12-01T15:00:00Z', fecha_envio: '2026-12-01T15:00:00Z', motivo, origen: 'webhook' })
const EVENTOS = [
  ev(1, 'ana.prueba@test.local', 'soft_bounce', 'Unable to find MX of domain test.local'),
  ev(1, 'luis.diferente@test.local', 'soft_bounce', 'Unable to find MX of domain test.local'),
  ev(2, 'ana.prueba@test.local', 'delivered'), ev(2, 'ana.prueba@test.local', 'opened'),
  ev(2, 'real@cliente.inventado.test', 'hard_bounce', '550 5.1.1'), // NO es de prueba: no se descuenta
]
const campana = (id, enviados, entregados, reboteTemporal, rebotePermanente, aperturas = 0) => ({
  id, estado: 'enviada', totales: { enviados, entregados, reboteTemporal, rebotePermanente, sinConfirmacion: 0, aperturas, clics: 0 },
})

test('descuenta de cada campaña lo que pasó con cada correo de prueba', () => {
  const d = descuentosPorCampana(EVENTOS)
  assert.deepEqual(d.get(1), { enviados: 2, entregados: 0, reboteTemporal: 2, rebotePermanente: 0, aperturas: 0, aperturasApple: 0, clics: 0 })
  assert.deepEqual(d.get(2), { enviados: 1, entregados: 1, reboteTemporal: 0, rebotePermanente: 0, aperturas: 1, aperturasApple: 0, clics: 0 })
  const [c1, c2, c3] = descontarPruebas([campana(1, 100, 90, 6, 4), campana(2, 50, 48, 0, 2, 20), campana(3, 10, 10, 0, 0)], EVENTOS)
  assert.deepEqual([c1.totales.enviados, c1.totales.entregados, c1.totales.reboteTemporal, c1.totales.rebotePermanente, c1.totales.pruebasExcluidas], [98, 90, 4, 4, 2])
  assert.equal(c1.tasas.entrega, 91.8)
  assert.deepEqual([c2.totales.enviados, c2.totales.entregados, c2.totales.aperturas, c2.totales.pruebasExcluidas], [49, 47, 19, 1])
  assert.equal(c3.totales.pruebasExcluidas, undefined, 'una campaña sin pruebas queda igual')
})

test('sin los de prueba, las 4 cajitas siguen sumando exacto los enviados y las tarjetas no los cuentan', () => {
  const campanas = descontarPruebas([campana(1, 100, 90, 6, 4)], EVENTOS)
  const t = sumarTotales(campanas)
  assert.equal(t.pruebasExcluidas, 2)
  // Detalle por correo SIN los de prueba (leerEventos ya los quita): 4 temporales y 4 duros reales.
  const filas = [
    ...[1, 2, 3, 4].map((n) => ({ correo: `t${n}@cliente.inventado.test`, campana_id: 1, estado: 'rebote_temporal', grupo: 'temporal' })),
    ...[1, 2, 3, 4].map((n) => ({ correo: `d${n}@cliente.inventado.test`, campana_id: 1, estado: 'rebote_permanente', grupo: 'no_existe' })),
  ]
  const tr = tarjetasRebote(filas, campanas)
  assert.deepEqual([tr.duro.envios, tr.temporal.envios, tr.enviados], [4, 4, 98])
  const n = partesIncidencias(t, tr)
  assert.equal(n.entregados + n.temporal + n.duro + n.sinConfirmacion, t.enviados)
})

test('si no se pueden leer los envíos de prueba, quedan los totales de Brevo y se avisa', async () => {
  const brevo = async (u) => ({ ok: true, status: 200, json: async () => (String(u).includes('status=sent') ? { campaigns: [{ id: 1, name: 'Campaña inventada', status: 'sent', statistics: { globalStats: { sent: 10, delivered: 9, softBounces: 1, hardBounces: 0 } } }], count: 1 } : { campaigns: [], count: 0 }) })
  const r = await cargarCampanas({ env: { BREVO_API_KEY: 'llave-inventada' }, fetchFn: brevo, leerCargos: async () => new Map(), leerPruebas: async () => { throw new Error('sin conexión') } })
  assert.equal(r.campanas[0].totales.enviados, 10)
  assert.ok(r.avisos.some((a) => /prueba/.test(a)))
  const r2 = await cargarCampanas({ env: { BREVO_API_KEY: 'llave-inventada' }, fetchFn: brevo, leerCargos: async () => new Map(), leerPruebas: async () => [ev(1, 'ana.prueba@test.local', 'soft_bounce')] })
  assert.deepEqual([r2.campanas[0].totales.enviados, r2.campanas[0].totales.reboteTemporal, r2.campanas[0].totales.pruebasExcluidas], [9, 0, 1])
})

test('correos internos de RED: no cuentan; un envío solo a internos es prueba; «Prueba2» y G.G.F.O por el nombre', async () => {
  const { cargoDesdeNombre, clasificarCruce, esCampanaPrueba } = await import('./reglas.js')
  const { quitarPruebasEventos, quitarPruebasStore } = await import('../clientes/registrosPrueba.js')
  const E = [ev(5, 'uno@red.com.sv', 'delivered'), ev(5, 'dos@red.com.gt', 'delivered'), ev(6, 'uno@red.com.sv', 'delivered'), ev(6, 'real@infored.com.sv', 'delivered')]
  const [solo, mixta] = descontarPruebas([campana(5, 2, 2, 0, 0), campana(6, 10, 9, 1, 0)], E)
  assert.deepEqual([solo.esPrueba, solo.totales.enviados], [true, 2])
  assert.deepEqual([mixta.esPrueba, mixta.totales.enviados, mixta.totales.entregados], [undefined, 9, 8])
  assert.deepEqual(quitarPruebasEventos(E).map((e) => e.correo), ['real@infored.com.sv'])
  assert.equal(quitarPruebasStore([{ email: 'uno@red.com.gt' }]).length, 1, 'la cartera del Store no cambia')
  assert.deepEqual(['Prueba2', 'Probando ventas'].map(esCampanaPrueba), [true, false])
  assert.deepEqual(['Rondas Industria- G.G.F.O', 'BOLETIN DATA RED 2026', 'DATA RED - GF - Nov'].map((n) => cargoDesdeNombre(n).cargo), ['GG+GF+GO', 'DATA RED', 'GF'])
  assert.equal(clasificarCruce({ clientes: [{ cargos: ['GO'] }] }, 'GG+GF+GO'), 'objetivo')
})
