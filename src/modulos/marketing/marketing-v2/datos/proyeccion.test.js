import { test } from 'node:test'
import assert from 'node:assert/strict'
import { baseProyeccion, estimar, mesDespues } from './proyeccion.js'

const ad = (mes, pais, gastado, mensajes) => ({ mes, pais, marca: pais === 'GT' ? 'gt' : 'sv', moneda: pais === 'GT' ? 'GTQ' : 'USD', gastado, mensajes })
const anio = {
  meses: ['2026-09', '2026-10', '2026-11', '2026-12'], filas: [],
  anuncios: [ad('2026-09', 'GT', 400, 100), ad('2026-10', 'GT', 1000, 200), ad('2026-11', 'GT', 1130, 242), ad('2026-12', 'GT', 900, 300), ad('2026-11', 'SV', 176, 120)],
}
const L = (n, fecha, pais) => [...Array(n)].map(() => ({ fecha, pais }))
const leads = [...L(20, '2026-09-05', 'GT'), ...L(10, '2026-10-05', 'GT'), ...L(6, '2026-11-05', 'GT'), ...L(1, '2026-12-05', 'GT'), ...L(6, '2026-11-05', 'SV')]

test('mesDespues', () => { assert.equal(mesDespues('2026-12'), '2027-01'); assert.equal(mesDespues('2026-03'), '2026-04') })

test('escenarios con meses completos (diciembre en curso no cuenta)', () => {
  const [gt, sv] = baseProyeccion(anio, '2026-12', { leads })
  assert.equal(gt.objetivo, '2027-01')
  assert.equal(gt.presupuesto, 1150) // 1130 redondeado a 50
  assert.deepEqual(gt.escenarios.conservador.meses, ['2026-11'])
  assert.equal(Math.round(gt.escenarios.conservador.costoLead * 100) / 100, 188.33)
  assert.deepEqual(gt.escenarios.base.meses, ['2026-10', '2026-11'])
  assert.equal(gt.escenarios.base.costoLead, 2130 / 16)
  assert.deepEqual(gt.escenarios.optimista.meses, ['2026-09']) // Q20 por lead
  const e = estimar(gt.escenarios.optimista, 1150)
  assert.equal(e.leads, 58)
  assert.equal(e.mensajes, 288)
  assert.equal(sv.presupuesto, 175)
  assert.equal(sv.escenarios.optimista.meses[0], '2026-11')
})

test('sin Prospekt no hay proyección; escenario vacío no rompe', () => {
  assert.deepEqual(baseProyeccion(anio, '2026-12', { leads, listos: false }), [])
  assert.deepEqual(estimar(null, 100), { mensajes: null, leads: null, costoLead: null })
})
