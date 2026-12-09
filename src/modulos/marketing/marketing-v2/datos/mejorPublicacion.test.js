// Pruebas de «¿Qué publicación funcionó mejor?» con publicaciones y leads INVENTADOS.
import assert from 'node:assert/strict'
import test from 'node:test'
import { fraseGanadora, marcaRed, mejorDelMes, publicacionesPorImpacto, recienPublicada } from './mejorPublicacion.js'

const p = (id, marca, red, fecha, alcance, clics, interacciones, estado = 'publicada') => ({ id, marca, red, fecha, alcance, clics, interacciones, vistas: alcance * 2, estado })
const items = [
  p('a', 'sv', 'fb', '2026-12-04', 56, 1, 1), p('b', 'sv', 'ig', '2026-12-04', 14, 0, 1), p('c', 'sv', 'fb', '2026-12-05', 120, 6, 9),
  p('d', 'gt', 'fb', '2026-12-03', 48, 4, 0), p('e', 'gt', 'ig', '2026-12-03', 7, 0, 0), p('f', 'dr', 'fb', '2026-12-06', 33, 2, 3),
  p('g', 'gt', 'fb', '2026-12-08', 0, 0, 0), p('h', 'gt', 'fb', '2026-12-09', 0, 0, 0, 'programada'),
]
const leads = { a: 4, b: 4, c: 2, d: 1 }
const leadsDe = (id) => leads[id] ?? 0

test('orden por impacto: leads, luego clics, luego alcance; solo publicadas; «mejor de» cada marca', () => {
  const l = publicacionesPorImpacto(items, leadsDe)
  assert.deepEqual(l.map((x) => x.id), ['a', 'b', 'c', 'd', 'f', 'e', 'g'], 'a y b empatan en leads: gana a por clics; f (2 clics) antes que e')
  assert.deepEqual(l.filter((x) => x.mejorDeMarca).map((x) => x.id), ['a', 'd', 'f'])
})

test('ganadora, la mejor en cada cosa y el peor resultado (sin las recién publicadas)', () => {
  const m = mejorDelMes(items, leadsDe, { hoy: '2026-12-08', totalLeads: 12 })
  assert.equal(m.ganadora.id, 'a')
  assert.equal(m.ganaPor, 'leads')
  assert.deepEqual([m.masClics.id, m.masAlcance.id, m.masInteracciones.id], ['c', 'c', 'c'])
  assert.equal(m.peor.id, 'e', 'g es de hoy: Meta todavía no da sus números')
  assert.equal(m.maxLeads, 4)
  assert.match(m.frase, /^Trajo 4 de 12 leads calificados/)
})

test('sin leads en el mes: gana por clics y la frase lo dice', () => {
  const m = mejorDelMes(items, () => 0, { hoy: '2026-12-08', totalLeads: 0 })
  assert.equal(m.ganadora.id, 'c')
  assert.equal(m.ganaPor, 'clics')
  assert.match(m.frase, /gana por clics/)
  assert.equal(mejorDelMes([], leadsDe).ganadora, null)
  assert.equal(fraseGanadora(null, 3), '')
})

test('recién publicada = hoy o ayer; marca y red', () => {
  assert.deepEqual(['2026-12-08', '2026-12-07', '2026-12-06'].map((fecha) => recienPublicada({ fecha }, '2026-12-08')), [true, true, false])
  assert.equal(recienPublicada({ fecha: '2026-12-08' }, null), false)
  assert.equal(marcaRed(items[1]), 'RED SV · IG')
})

test('% de clic y fila de total: Instagram sin clics; leads del total = los exactos del mes', async () => {
  const { pctClic, totalesDetalle } = await import('./mejorPublicacion.js')
  assert.equal(pctClic({ red: 'fb', clics: 4, vistas: 72 }).toFixed(1), '5.6')
  assert.equal(pctClic({ red: 'ig', clics: 0, vistas: 36 }), null)
  assert.equal(pctClic({ red: 'fb', clics: 1, vistas: 0 }), null)
  const t = totalesDetalle([{ red: 'fb', clics: 4, vistas: 72, alcance: 49 }, { red: 'fb', clics: 1, vistas: 28, alcance: 10 }, { red: 'ig', clics: null, vistas: 36, alcance: 19 }], 13)
  assert.deepEqual([t.vistas, t.clics, t.pctClic, t.leads, t.alcance], [136, 5, 5, 13, 78], '% de clic solo sobre las vistas de Facebook (5 ÷ 100)')
})
