import { test } from 'node:test'
import assert from 'node:assert/strict'
import { comoLanzar, fichasPublicaciones, filasGaleria, nivel, textoReceta } from './fichasPublicaciones.js'

// Datos inventados.
const pub = (id, extra) => ({ id, marca: 'gt', red: 'fb', formato: 'foto', estado: 'publicada', fecha: '2026-11-03', hora: 10, titulo: 'Hola', alcance: 100, interacciones: 10, clics: 2, ...extra })

test('nivel contra el promedio', () => {
  assert.equal(nivel(150, 100), 'alto')
  assert.equal(nivel(100, 100), 'arriba')
  assert.equal(nivel(60, 100), 'abajo')
  assert.equal(nivel(10, 100), 'bajo')
  assert.equal(nivel(null, 100), 'sin')
})

test('fichas ordenadas por puntaje, sin clics en Instagram', () => {
  const { fichas } = fichasPublicaciones([pub('a'), pub('b', { alcance: 300, interacciones: 60 }), pub('c', { red: 'ig', estado: 'no_publicada' })])
  assert.equal(fichas.length, 2)
  assert.equal(fichas[0].p.id, 'b')
  assert.equal(fichas[0].puesto, 1)
  assert.ok(fichas[0].puntaje > 100 && fichas[1].puntaje < 100)
  const ig = fichasPublicaciones([pub('x', { red: 'ig' })]).fichas[0]
  assert.equal(ig.metricas.some((m) => m.k === 'clics'), false)
})

test('filas de galería con imagen y destino', () => {
  const f = filasGaleria([pub('a', { imagen: 'https://ejemplo.test/a.jpg' })], (p) => ({ titulo: p.id }))
  assert.equal(f[0].img, 'https://ejemplo.test/a.jpg')
  assert.deepEqual(f[0].ir, { titulo: 'a' })
})

test('cómo lanzar: gana el día con más alcance y tasa (mínimo 2 publicaciones)', () => {
  const pubs = [
    pub('1', { fecha: '2026-11-03', alcance: 400, interacciones: 60 }), pub('2', { fecha: '2026-11-10', alcance: 500, interacciones: 70 }), // martes
    pub('3', { fecha: '2026-11-05', alcance: 100, interacciones: 5 }), pub('4', { fecha: '2026-11-12', alcance: 80, interacciones: 4 }), // jueves
    pub('5', { fecha: '2026-11-07', alcance: 300, interacciones: 20 }), // sábado: una sola, no puede ganar
  ]
  const r = comoLanzar(pubs)
  const dia = r.dimensiones.find((d) => d.k === 'dia')
  assert.equal(dia.ganadora.l, 'Martes')
  assert.equal(dia.opciones[0].l, 'Martes')
  assert.equal(r.n, 5)
  assert.match(textoReceta(r.receta), /Martes/)
})

test('llamado a la acción y hashtags salen del texto', () => {
  const r = comoLanzar([pub('1', { titulo: 'Escríbenos al WhatsApp #Internet' }), pub('2', { titulo: 'Buenos días' })])
  assert.deepEqual(r.dimensiones.find((d) => d.k === 'llamado').opciones.map((o) => o.k), ['si', 'no'])
  assert.deepEqual(r.dimensiones.find((d) => d.k === 'hashtags').opciones.map((o) => o.k), ['si', 'no'])
  assert.equal(textoReceta([]), 'Todavía no hay suficientes publicaciones para una receta')
})
