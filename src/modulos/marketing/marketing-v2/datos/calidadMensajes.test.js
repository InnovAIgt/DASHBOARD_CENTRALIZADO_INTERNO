import { test } from 'node:test'
import assert from 'node:assert/strict'
import { calidadMensajes, colorCalidad } from './calidadMensajes.js'

const ad = (mes, pais, gastado, mensajes, extra = {}) => ({ mes, pais, marca: pais === 'GT' ? 'gt' : 'sv', moneda: 'USD', gastado, mensajes, ...extra })
const anio = {
  meses: ['2026-07', '2026-08', '2026-09', '2026-10', '2026-11'],
  filas: [],
  anuncios: [ad('2026-07', 'GT', 46, 148), ad('2026-10', 'GT', 120, 200), ad('2026-11', 'GT', 148, 242), ad('2026-11', 'GT', 500, 500, { reclutamiento: true }), ad('2026-11', 'SV', 10, 5)],
}
const lead = (fecha, pais) => ({ fecha, pais })
const leads = [...Array(25)].map(() => lead('2026-07-10', 'GT')).concat([...Array(10)].map(() => lead('2026-10-03', 'GT')), [...Array(6)].map(() => lead('2026-11-03', 'GT')))

test('tasa por mes, alertas y mejor mes (sin reclutamiento)', () => {
  const [gt, sv] = calidadMensajes(anio, '2026-11', { leads, nombreMes: (m) => ({ '2026-07': 'Julio 2026', '2026-10': 'Octubre 2026', '2026-11': 'Noviembre 2026' }[m] ?? m) })
  assert.equal(gt.filas.length, 5)
  assert.equal(gt.actual.mensajes, 242)
  assert.equal(Math.round(gt.actual.tasa * 10) / 10, 2.5)
  assert.equal(gt.mejor.mes, '2026-07')
  assert.ok(gt.alertas.some((a) => a.texto.includes('bajó') && a.texto.includes('octubre → noviembre')))
  assert.ok(gt.alertas.some((a) => a.texto.includes('inversión subió 23 %') && a.texto.includes('de 10 a 6')))
  assert.ok(gt.alertas.some((a) => a.texto.includes('En julio era 16.9')))
  assert.equal(sv.alertas.length, 0) // 5 mensajes: muy pocos para alertar
  assert.equal(gt.filas.find((f) => f.mes === '2026-08').tasa, null)
})

test('sin Prospekt no hay calidad; colores contra el mejor', () => {
  assert.deepEqual(calidadMensajes(anio, '2026-11', { leads, listos: false }), [])
  assert.equal(colorCalidad(16, { tasa: 16.9 }), '#2f8f76')
  assert.equal(colorCalidad(8, { tasa: 16.9 }), '#c59600')
  assert.equal(colorCalidad(2.5, { tasa: 16.9 }), '#e0485f')
})
