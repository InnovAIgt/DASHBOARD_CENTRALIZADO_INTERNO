// Pruebas de «💰 Promocionada» (datos INVENTADOS).
import assert from 'node:assert/strict'
import test from 'node:test'
import { conPauta, pautaPorPublicacion, resumenPauta } from './pautaPublicacion.js'

const anuncios = [
  { id: 'ad-1-gt-2026-11', campana: 'Prueba A', publicacion: '111_222', gastado: 30, mensajes: 10, clics: 40, alcance: 900, moneda: 'USD', tipo: 'pauta' },
  { id: 'ad-2-gt-2026-11', campana: 'Prueba B', publicacion: '111_222', gastado: 50, mensajes: 15, clics: 20, alcance: 500, moneda: 'USD', tipo: 'ads' },
  { id: 'ad-3-sv-2026-11', campana: 'Vacante inventada', publicacion: '333_444', gastado: 20, mensajes: 2, moneda: 'USD', reclutamiento: true },
  { id: 'ad-4-sv-2026-11', campana: 'Sin publicación', gastado: 10, mensajes: 1, moneda: 'USD' },
]

test('suma la pauta de cada publicación y ordena sus campañas por gasto', () => {
  const m = pautaPorPublicacion(anuncios)
  assert.equal(m.size, 1)
  const x = m.get('fb-111_222')
  assert.equal(x.gastado, 80)
  assert.equal(x.mensajes, 25)
  assert.equal(x.costo, 3.2)
  assert.deepEqual(x.tipos, ['pauta', 'ads'])
  assert.equal(x.campanas[0].campana, 'Prueba B')
})

test('reclutamiento y anuncios sin publicación no se ligan', () => {
  const m = pautaPorPublicacion(anuncios)
  assert.equal(m.has('fb-333_444'), false)
})

test('marca las publicaciones promocionadas y resume', () => {
  const items = [{ id: 'fb-111_222' }, { id: 'fb-999' }, { id: 'ig-1' }]
  const con = conPauta(items, pautaPorPublicacion(anuncios))
  assert.equal(con[0].pauta.gastado, 80)
  assert.equal(con[1].pauta, undefined)
  assert.deepEqual(resumenPauta(con), { promocionadas: 1, total: 3, gastado: 80, mensajes: 25 })
})
