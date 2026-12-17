import test from 'node:test'
import assert from 'node:assert/strict'
import { alcanceDiarioMarca, detalleFormato, cambioLegible, lecturaFormatos, lecturaMarcas, rendimientoPorFormato, rendimientoPorMarca } from './contenidoRedes.js'

const pubs = [
  { estado: 'publicada', marca: 'gt', red: 'fb', formato: 'foto', alcance: 100, interacciones: 5 },
  { estado: 'publicada', marca: 'gt', red: 'fb', formato: 'foto', alcance: 300, interacciones: 15 },
  { estado: 'publicada', marca: 'sv', red: 'ig', formato: 'video', alcance: 900, interacciones: 90 },
  { estado: 'publicada', marca: 'sv', red: 'ig', formato: 'video', alcance: 700, interacciones: 10 },
  { estado: 'programada', marca: 'sv', red: 'ig', formato: 'video', alcance: 0 },
]

test('rendimiento por marca: cuenta por red, promedio y tasa', () => {
  const [gt, sv] = rendimientoPorMarca(pubs, ['gt', 'sv'])
  assert.deepEqual([gt.n, gt.fb, gt.ig, gt.alcProm, gt.tasa], [2, 2, 0, 200, 5])
  assert.equal(sv.n, 2)
  assert.equal(sv.mejor.alcance, 900)
})

test('rendimiento por formato: ordena por promedio y elige el mejor con 2+', () => {
  const r = rendimientoPorFormato(pubs)
  assert.equal(r.filas[0].clave, 'ig|video')
  assert.equal(r.mejor, 'ig|video')
  assert.match(lecturaFormatos({ filas: r.filas, mejor: r.mejor }, (f) => f.clave), /ig\|video/)
})

test('lectura de marcas compara publicar más contra rendir más', () => {
  const filas = rendimientoPorMarca([...pubs, { estado: 'publicada', marca: 'gt', red: 'fb', formato: 'foto', alcance: 50, interacciones: 1 }], ['gt', 'sv'])
  assert.match(lecturaMarcas(filas, (m) => m.toUpperCase()), /^GT publica más, pero cada publicación de SV llega a más gente \(\d\.\d veces lo de cada publicación de GT\)/)
})

test('cambio legible: × cuando el mes anterior casi no tuvo', () => {
  assert.deepEqual(cambioLegible(9942, 12).texto, '×829')
  assert.equal(cambioLegible(120, 100).texto, '20 %')
  assert.equal(cambioLegible(80, 100).sube, false)
  assert.equal(cambioLegible(5, 0), null)
  assert.equal(cambioLegible(5, null), null)
})

test('alcance diario de una marca, en orden', () => {
  const cuentas = [{ marca: 'gt', alcancePorDia: { '2026-11-02': 5, '2026-11-01': 3, '2026-10-30': 9 } }, { marca: 'gt', alcancePorDia: { '2026-11-01': 2 } }, { marca: 'sv', alcancePorDia: { '2026-11-01': 50 } }]
  assert.deepEqual(alcanceDiarioMarca(cuentas, '2026-11', 'gt'), [5, 5])
})

test('siempre los 8 formatos y detalle de un formato', () => {
  const r = rendimientoPorFormato(pubs)
  assert.equal(r.filas.length, 8)
  assert.equal(r.filas.filter((f) => f.n === 0).length, 6)
  const d = detalleFormato('ig|video', { items: pubs, mes: '2026-11' })
  assert.equal(d.kpis[0].v, '2')
  assert.ok(d.bloques.some((b) => b.grafica === 'pubs' && b.filas.length === 2))
  const v = detalleFormato('fb|reel', { items: pubs })
  assert.match(v.texto, /no se publicó ningún reel en Facebook/)
})
