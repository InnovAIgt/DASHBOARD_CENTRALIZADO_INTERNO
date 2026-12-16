// Pruebas de los cuadritos de días y la ventana del día (datos INVENTADOS).
import assert from 'node:assert/strict'
import test from 'node:test'
import { comparadoCorto, diasDeColumna, gruposDelDia, publicacionesDelDia, resumenDia } from './diaPublicaciones.js'
import { tablaSemanal } from './publicacionesSemana.js'

const pub = (id, fecha, red, extra = {}) => ({ id, fecha, red, marca: 'sv', estado: 'publicada', titulo: 'Pieza inventada de prueba para radios', ...extra })
const ITEMS = [
  pub('a', '2026-12-08', 'fb', { alcance: 96, vistas: 158, clics: 1, leads: 1, horaMinuto: '10:15' }),
  pub('b', '2026-12-08', 'ig', { alcance: 22, vistas: 52, clics: null, leads: 1, horaMinuto: '10:15' }),
  pub('c', '2026-12-09', 'fb', { titulo: 'Otra pieza inventada distinta', alcance: 10, vistas: 20, clics: 0 }),
  pub('d', '2026-12-09', 'fb', { titulo: 'Tercera pieza inventada distinta', estado: 'programada' }),
  pub('e', '2026-12-10', 'fb', { marca: 'gt', titulo: 'De otra marca inventada' }),
]

test('cuadritos: 0 gris, 1 azul suave, 2+ azul fuerte; hoy con borde; futuros apagados; suman lo mismo que la semana', () => {
  const dias = diasDeColumna(ITEMS, '2026-12', 'sv', 8, 14, '2026-12-10')
  assert.deepEqual(dias.map((d) => d.n), [2, 1, 0, 0, 0, 0, 0])
  assert.deepEqual(dias.map((d) => d.nivel), [2, 1, 0, 0, 0, 0, 0])
  assert.deepEqual(dias.filter((d) => d.hoy).map((d) => d.dia), [10])
  assert.deepEqual(dias.filter((d) => d.futuro).map((d) => d.dia), [11, 12, 13, 14])
  const semana2 = tablaSemanal(ITEMS, '2026-12', '2026-12-10', ['sv']).filas[0].semanas[1]
  assert.equal(dias.reduce((s, d) => s + d.n, 0), semana2.hechas)
  assert.ok(diasDeColumna(ITEMS, '2026-11', 'sv', 1, 7, '2026-12-10').every((d) => !d.futuro && !d.hoy), 'mes cerrado')
})

test('ventana del día: resumen, misma pieza lado a lado y comparación corta', () => {
  const pubs = publicacionesDelDia(ITEMS, '2026-12', 'sv', 8)
  assert.deepEqual(resumenDia(pubs), { n: 2, alcance: 118, vistas: 210, clics: 1, leads: 2 })
  const { grupos, pares } = gruposDelDia(pubs)
  assert.equal(pares, 1)
  assert.deepEqual(grupos[0].map((p) => p.red), ['fb', 'ig'])
  assert.equal(resumenDia([ITEMS[1]]).clics, null, 'Instagram no da clics')
  assert.deepEqual(comparadoCorto({ dir: 'arriba', veces: 2.94 }), { dir: 'arriba', texto: '▲ 2.9× prom.' })
  assert.equal(comparadoCorto(null), null)
})
