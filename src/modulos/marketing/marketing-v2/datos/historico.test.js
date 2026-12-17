// Pruebas del Histórico de Redes (datos INVENTADOS).
import assert from 'node:assert/strict'
import test from 'node:test'
import { alertasHistorico, gastoLocal, historico, mesAntes, mesDePais, mesesIniciales } from './historico.js'

const anio = {
  meses: ['2026-08', '2026-09', '2026-10'],
  filas: [
    { mes: '2026-09', marca: 'gt', pais: 'GT', red: 'fb', publicaciones: 10, alcance: 1000 },
    { mes: '2026-10', marca: 'gt', pais: 'GT', red: 'fb', publicaciones: 12, alcance: 1500 },
    { mes: '2026-10', marca: 'sv', pais: 'SV', red: 'ig', publicaciones: 5, alcance: 400 },
  ],
  anuncios: [
    { mes: '2026-09', marca: 'gt', pais: 'GT', moneda: 'USD', gastado: 100, gastadoOriginal: 764, monedaOriginal: 'GTQ', mensajes: 100 },
    { mes: '2026-10', marca: 'gt', pais: 'GT', moneda: 'USD', gastado: 100, mensajes: 50 },
    { mes: '2026-10', marca: 'sv', pais: 'SV', moneda: 'USD', gastado: 80, mensajes: 40 },
    { mes: '2026-10', marca: 'sv', pais: 'SV', moneda: 'USD', gastado: 500, mensajes: 1, reclutamiento: true },
  ],
}
const leads = [{ fecha: '2026-10-03', pais: 'GT' }, { fecha: '2026-10-04', pais: 'SV' }, { fecha: '2026-09-04', pais: 'GT' }]

test('el gasto de Guatemala va en quetzales y El Salvador en dólares', () => {
  assert.equal(gastoLocal(anio.anuncios[0], 7.64), 764)
  assert.equal(gastoLocal(anio.anuncios[1], 7.64), 764)
  assert.equal(gastoLocal(anio.anuncios[2], 7.64), 80)
})

test('un mes de un país, sin reclutamiento, con leads y no calificados', () => {
  const x = mesDePais(anio, '2026-10', 'SV', { leads, noCalificados: { '2026-10': { SV: 9 } }, tc: 7.64 })
  assert.equal(x.inversion, 80)
  assert.equal(x.mensajes, 40)
  assert.equal(x.costo, 2)
  assert.equal(x.leads, 1)
  assert.equal(x.noCalificados, 9)
  assert.equal(x.publicaciones, 5)
})

test('meses salteados y cambio contra el mes anterior del calendario', () => {
  const h = historico(anio, ['2026-10', '2026-08', '2026-12'], { leads, tc: 7.64 })
  assert.deepEqual(h.map((f) => f.mes), ['2026-08', '2026-10'])
  const gt = h[1].paises.find((p) => p.pais === 'GT')
  assert.equal(h[1].anterior, '2026-09')
  assert.equal(gt.cambio.mensajes, -50)
  assert.equal(Math.round(gt.cambio.costo), 100)
  assert.equal(h[0].anterior, null)
})

test('alertas: costo de GT subió; con pocos datos no se alerta', () => {
  const h = historico(anio, ['2026-10'], { leads, tc: 7.64 })
  const a = alertasHistorico(h)
  const costo = a.find((x) => x.k === 'costo' && x.pais === 'GT')
  assert.ok(costo)
  assert.equal(costo.bien, false)
  assert.ok(!a.some((x) => x.k === 'leads'))
})

test('ayudas de meses', () => {
  assert.equal(mesAntes('2026-01'), '2025-12')
  assert.deepEqual(mesesIniciales(['2026-01', '2026-03', '2026-02', '2026-04']), ['2026-02', '2026-03', '2026-04'])
})
