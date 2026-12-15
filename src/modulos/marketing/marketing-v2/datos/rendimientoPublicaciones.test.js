// Pruebas de «Rendimiento de publicaciones» (datos inventados).
import assert from 'node:assert/strict'
import test from 'node:test'
import { mejorDelMes } from './mejorPublicacion.js'
import {
  comparar, destacadas, filtrarRed, leadsDeRed, interaccionesDe, mismaPieza, notaEmpate, ordenarPor, promedioMes, recorrido, textoNormal, top3,
} from './rendimientoPublicaciones.js'

const pub = (id, red, extra = {}) => ({ id, red, marca: 'sv', estado: 'publicada', fecha: '2026-11-10', titulo: `Pieza inventada ${id}`,
  vistas: 1000, alcance: 800, clics: red === 'fb' ? 20 : null, interacciones: 50, reacciones: 30, ...extra })

const items = [
  pub('a', 'fb', { vistas: 4000, clics: 40, alcance: 3000 }),
  pub('b', 'fb', { vistas: 2000, clics: 90, alcance: 1500 }),
  pub('c', 'ig', { vistas: 9000, alcance: 7000 }),
  pub('d', 'fb', { vistas: 500, clics: 5, alcance: 400 }),
]
const leads = { a: 3, b: 3, c: 1, d: 0 }
const leadsDe = (id) => leads[id] ?? 0

test('filtro de red: solo esa red; «todas» deja todo', () => {
  assert.deepEqual(filtrarRed(items, 'ig').map((p) => p.id), ['c'])
  assert.equal(filtrarRed(items, 'todas').length, 4)
  assert.equal(filtrarRed(items, 'otra').length, 4)
})

test('leads del total según la red: «todas» = los del mes; una red = los estimados a esa red', () => {
  const leadsMes = [{ codigo: 'L1', estimada: { ids: ['a'] } }, { codigo: 'L2', estimada: { ids: ['a', 'c'] } }, { codigo: 'L3', estimada: null }]
  assert.equal(leadsDeRed(leadsMes, items, 'todas').length, 3)
  assert.deepEqual(leadsDeRed(leadsMes, items, 'fb').map((l) => l.codigo), ['L1', 'L2'])
  assert.deepEqual(leadsDeRed(leadsMes, items, 'ig').map((l) => l.codigo), ['L2'])
})

test('orden: por leads es el mismo del ranking; por clics y vistas con desempate por impacto', () => {
  const m = mejorDelMes(items, leadsDe)
  assert.deepEqual(ordenarPor(m.lista, 'leads').map((p) => p.id), m.lista.map((p) => p.id), 'no cambia el ranking')
  assert.deepEqual(m.lista.map((p) => p.id), ['b', 'a', 'c', 'd'])
  assert.deepEqual(ordenarPor(m.lista, 'clics').map((p) => p.id), ['b', 'a', 'd', 'c'], 'Instagram sin clics al final')
  assert.deepEqual(top3(m.lista, 'vistas').map((p) => p.id), ['c', 'a', 'b'])
})

test('nota de empate: dice por qué gana la #1; nada si no hay empate o es 0', () => {
  const m = mejorDelMes(items, leadsDe)
  assert.equal(notaEmpate(m.lista, 'leads'), '#1 empata en 3 leads con la #2 y gana por clics')
  assert.equal(notaEmpate(ordenarPor(m.lista, 'vistas'), 'vistas'), null)
  assert.equal(notaEmpate([{ leads: 0 }, { leads: 0 }], 'leads'), null)
  const iguales = [{ leads: 2, clics: 5, alcance: 10 }, { leads: 2, clics: 5, alcance: 10 }]
  assert.equal(notaEmpate(iguales, 'leads'), '#1 empata en 2 leads con la #2 y gana por ser la más reciente')
  assert.equal(notaEmpate([{ leads: 1, clics: 4, alcance: 98 }, { leads: 1, clics: 4, alcance: 41 }], 'leads'), '#1 empata en 1 lead con la #2 y gana por alcance')
})

test('promedio del mes y comparación ▲/▼', () => {
  const m = mejorDelMes(items, leadsDe)
  const prom = promedioMes(m.lista)
  assert.equal(prom.vistas, 15500 / 4)
  assert.equal(prom.clics, 135 / 3, 'clics solo de Facebook')
  assert.equal(prom.leads, 7 / 4)
  assert.equal(Math.round(prom.pctClic * 100) / 100, Math.round((135 / 6500) * 10000) / 100)
  assert.equal(promedioMes([]), null)
  assert.equal(comparar(200, 100).texto, '▲ 2× el promedio del mes')
  assert.equal(comparar(25, 100).texto, '▼ 75 % bajo el promedio del mes')
  assert.equal(comparar(102, 100).dir, 'igual')
  assert.equal(comparar(null, 100), null)
  assert.equal(comparar(10, 0), null)
})

test('recorrido: salta los clics de Instagram; anchos y % del paso anterior', () => {
  const [v, , , c, l] = recorrido({ ...items[1], leads: 3 })
  assert.deepEqual([v.id, v.ancho, c.id, c.valor, l.valor], ['vistas', 100, 'clics', 90, 3])
  assert.equal(Math.round(l.deAnterior * 100) / 100, Math.round((3 / 90) * 10000) / 100)
  assert.deepEqual(recorrido({ ...items[2], leads: 1 }).map((p) => p.id), ['vistas', 'alcance', 'interacciones', 'leads'])
  assert.deepEqual(recorrido({ ...items[1], leads: 3 }, ['vistas', 'clics', 'leads']).map((p) => p.id), ['vistas', 'clics', 'leads'])
  assert.deepEqual(recorrido(null), [])
})

test('interacciones: «no aplica» los guardados de Facebook; null = sin dato', () => {
  const fb = interaccionesDe({ ...items[0], comentarios: null, compartidos: 4, guardados: null })
  assert.equal(fb.tasa, (50 / 3000) * 100)
  assert.deepEqual(fb.partes.map((x) => [x.id, x.valor, Boolean(x.noAplica)]),
    [['reacciones', 30, false], ['comentarios', null, false], ['compartidos', 4, false], ['guardados', null, true]])
  assert.equal(interaccionesDe({ ...items[2], guardados: 7 }).partes[3].noAplica, false)
})

test('misma pieza en la otra red: misma marca, mismo texto y ±1 día', () => {
  const texto = '🔥 ¡Promoción inventada de radios en cuotas!'
  const fb = pub('f1', 'fb', { texto })
  const ig = pub('i1', 'ig', { texto: '¡PROMOCIÓN inventada de radios en cuotas! 📻', fecha: '2026-11-11' })
  const lejos = pub('i2', 'ig', { texto, fecha: '2026-11-13' })
  const otraMarca = pub('i3', 'ig', { texto, marca: 'gt' })
  assert.equal(textoNormal('¡Hola, Mundo!'), 'hola mundo')
  assert.equal(mismaPieza(fb, [fb, ig, lejos, otraMarca])?.id, 'i1')
  assert.equal(mismaPieza(ig, [fb, ig])?.id, 'f1')
  assert.equal(mismaPieza(pub('x', 'fb', { texto: 'Hola', titulo: 'Hola' }), [pub('y', 'ig', { texto: 'Hola', titulo: 'Hola' })]), null, 'texto muy corto')
})

test('destacadas: las 4 de mejorDelMes, sin calcular nada nuevo', () => {
  const m = mejorDelMes(items, leadsDe)
  assert.deepEqual(destacadas(m).map((d) => [d.id, d.pub?.id ?? null]), [['clics', 'b'], ['alcance', 'c'], ['interacciones', 'b'], ['peor', 'd']])
  assert.deepEqual(destacadas(null).map((d) => d.pub), [null, null, null, null])
})
