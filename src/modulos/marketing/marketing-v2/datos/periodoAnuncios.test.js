import { test } from 'node:test'
import assert from 'node:assert/strict'
import { anunciosDelPeriodo, hallazgosPeriodo, idCampana, porMesPais, rankingCampanas, totalesPais } from './periodoAnuncios.js'

const fila = (camp, nombre, pais, mes, gastado, mensajes, imp = 1000, clics = 20, extra = {}) =>
  ({ id: `ad-${camp}-${pais === 'GT' ? 'gt' : 'sv'}-${mes}`, campana: nombre, marca: pais === 'GT' ? 'gt' : 'sv', pais, mes, moneda: pais === 'GT' ? 'GTQ' : 'USD', gastado, mensajes, visualizaciones: imp, clics, ...extra })
const ads = [
  fila('1', 'BF 30 oct', 'SV', '2026-10', 60, 50, 20000, 400),
  fila('1', 'BF 30 oct', 'SV', '2026-11', 35.7, 26, 18042, 285),
  fila('2', 'Engagement oct', 'SV', '2026-10', 19.95, 39, 10450, 100),
  fila('3', 'Poquito', 'SV', '2026-11', 1, 5),
  fila('9', 'Reclutamiento', 'SV', '2026-11', 500, 500, 1, 1, { reclutamiento: true }),
  fila('4', 'Noviembre 18', 'GT', '2026-11', 226.5, 94, 14818, 300),
  fila('5', 'Interacciones', 'GT', '2026-10', 300, 40),
]

test('idCampana lee el id de la campaña', () => {
  assert.equal(idCampana({ id: 'ad-123-sv-2026-10' }), '123')
})

test('totalesPais: suma primero y divide al final; sin reclutamiento', () => {
  const t = totalesPais(anunciosDelPeriodo(ads, ['2026-10', '2026-11']), 'SV')
  assert.equal(t.campanas, 3)
  assert.equal(t.mensajes, 120)
  assert.equal(t.inversion, 116.65)
  assert.equal(t.ctr, (805 / 49492) * 100)
  assert.equal(t.costo, 116.65 / 120)
})

test('rankingCampanas: una campaña de varios meses se suma; 🏆 y ⚡', () => {
  const r = rankingCampanas(anunciosDelPeriodo(ads, ['2026-10', '2026-11']), 'SV')
  assert.equal(r.masConv.campana, 'BF 30 oct')
  assert.equal(r.masConv.mensajes, 76)
  assert.deepEqual(r.masConv.meses, ['2026-10', '2026-11'])
  assert.equal(r.masBarata.campana, 'Engagement oct')
  assert.equal(r.lista.length, 3)
})

test('porMesPais y hallazgosPeriodo', () => {
  const pm = porMesPais(ads, ['2026-11', '2026-10'], 'GT')
  assert.deepEqual(pm.map((x) => x.mensajes), [40, 94])
  const h = hallazgosPeriodo({ anuncios: ads, meses: ['2026-10', '2026-11'], nombreMes: (m) => (m === '2026-11' ? 'Noviembre 2026' : 'Octubre 2026'),
    leads: [{ pais: 'GT', fecha: '2026-11-03' }, { pais: 'GT', fecha: '2026-10-03' }] })
  const gt = h.filter((x) => x.pais === 'GT').map((x) => x.texto)
  assert.ok(gt.some((t) => t.includes('subieron 135 %') && t.includes('40 → 94')))
  assert.ok(gt.some((t) => t.includes('mejor mes fue noviembre')))
  assert.ok(gt.some((t) => t.includes('2 leads calificados')))
  assert.ok(h.some((x) => x.pais === 'SV' && x.icono === '⚡'))
})

test('hallazgos con número grande, detalle y a dónde lleva el clic; alcance en el ranking', () => {
  const h = hallazgosPeriodo({ anuncios: ads, meses: ['2026-10', '2026-11'], nombreMes: (m) => (m === '2026-11' ? 'Noviembre 2026' : 'Octubre 2026') })
  const conv = h.find((x) => x.pais === 'GT' && x.titulo === 'Conversaciones')
  assert.equal(conv.grande, '+135 %')
  assert.ok(conv.detalle.includes('**40**') && conv.detalle.includes('**94**'))
  assert.deepEqual(h.find((x) => x.pais === 'GT' && x.titulo === 'Mejor mes').ir, { mes: '2026-11' })
  assert.deepEqual(h.find((x) => x.icono === '🏆').ir, { pestana: 'anuncios' })
  const r = rankingCampanas([{ ...ads[0], alcance: 800 }, { ...ads[1], alcance: 700 }], 'SV')
  assert.equal(r.lista[0].alcance, 1500)
  assert.equal(totalesPais([{ ...ads[0], alcance: 800 }], 'SV').alcance, 800)
})
