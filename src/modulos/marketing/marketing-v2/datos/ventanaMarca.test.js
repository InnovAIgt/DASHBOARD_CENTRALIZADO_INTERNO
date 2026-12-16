// Pruebas de la ventana de una marca (datos INVENTADOS).
import assert from 'node:assert/strict'
import test from 'node:test'
import { bloquesDelPeriodo, consejoDe, ganoRed, leadsDeVarias, marcaDelMes, publicacionesDelPeriodo, totalesDe, vecesPromedio } from './ventanaMarca.js'

const T = 'Pieza inventada de respaldo para empresas'
const pub = (id, dia, red, extra = {}) => ({ id, fecha: `2026-12-${dia}`, red, marca: 'dr', pais: 'SV', estado: 'publicada', titulo: T, ...extra })
const ITEMS = [
  pub('a', '08', 'fb', { alcance: 16, vistas: 40, clics: 1, interacciones: 2 }),
  pub('b', '08', 'ig', { alcance: 8, vistas: 11, clics: null, interacciones: 0 }),
  pub('c', '10', 'fb', { titulo: 'Otra pieza inventada muy distinta', alcance: 5, vistas: 10, clics: 0, interacciones: 1 }),
  pub('x', '08', 'fb', { marca: 'sv' }),
]
const LEADS = [{ codigo: 1, estimada: { ids: ['a', 'b', 'x'] } }, { codigo: 2, estimada: { ids: ['c'] } }, { codigo: 3, estimada: null }]
const m = marcaDelMes(ITEMS, '2026-12', '2026-12-15', 'dr')

test('encabezado: X de 14, días que quedan, semana actual y consejo (falta ÷ semanas que quedan)', () => {
  assert.deepEqual([m.hechas, m.meta, m.faltan, m.porcentaje, m.diasQuedan, m.atrasada, m.actual.id], [3, 14, 11, 21, 16, true, 3])
  assert.deepEqual(consejoDe(m), { tipo: 'ritmo', semanas: 2, porSemana: 6, soloFlotantes: false })
  assert.equal(consejoDe(marcaDelMes(ITEMS, '2026-12', '2026-12-30', 'dr')).porSemana, 11)
  assert.equal(consejoDe(marcaDelMes(ITEMS, '2026-12', '2027-01-05', 'dr')), null, 'mes cerrado sin llegar: sin consejo')
  const catorce = Array.from({ length: 14 }, (_, i) => pub(`n${i}`, String(i + 1).padStart(2, '0'), 'fb'))
  assert.equal(consejoDe(marcaDelMes(catorce, '2026-12', '2026-12-15', 'dr')).tipo, 'cumplida')
})

test('día, semana y mes: solo lo de ese periodo; la misma pieza en FB e IG es una tarjeta; semanas vacías', () => {
  const ids = (p) => publicacionesDelPeriodo(ITEMS, '2026-12', 'dr', m, p).map((x) => x.id)
  assert.deepEqual(ids({ tipo: 'dia', dia: 8 }), ['a', 'b'])
  assert.deepEqual(ids({ tipo: 'semana', col: 2 }), ['a', 'b', 'c'])
  assert.deepEqual(ids({ tipo: 'semana', col: 1 }), [])
  const mes = bloquesDelPeriodo(publicacionesDelPeriodo(ITEMS, '2026-12', 'dr', m, { tipo: 'mes' }), m, { tipo: 'mes' })
  assert.deepEqual(mes.map((b) => [b.col.id, b.col.estado, b.piezas.map((g) => g.length)]), [[1, 'terminada', []], [2, 'terminada', [2, 1]], [3, 'en_curso', []]])
})

test('totales: cada lead una vez, clics solo de Facebook, y qué red ganó', () => {
  const par = ITEMS.slice(0, 2)
  assert.deepEqual(totalesDe(par, LEADS), { alcance: 24, vistas: 51, interacciones: 2, clics: 1, pctClic: 2.5, leads: 1 })
  assert.equal(leadsDeVarias(LEADS, ITEMS).length, 2)
  assert.deepEqual([totalesDe([ITEMS[1]]).clics, totalesDe([ITEMS[1]]).pctClic], [null, null])
  const g = ganoRed(par)
  assert.deepEqual([g.gana, g.campo, g.veces.toFixed(1), g.empate], ['fb', 'vistas', '3.6', false])
  assert.equal(ganoRed([ITEMS[0]]), null)
  assert.deepEqual(vecesPromedio({ dir: 'abajo', veces: 0.52 }), { dir: 'abajo', texto: '▼ 0.5×' })
  assert.equal(vecesPromedio({ dir: 'abajo', veces: 0.02 }).texto, '▼ <0.1×')
})
