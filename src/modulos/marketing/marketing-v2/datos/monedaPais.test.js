// Pruebas de «cada país en su moneda» (datos INVENTADOS).
import assert from 'node:assert/strict'
import test from 'node:test'
import { anunciosDelPais, detalleDelPais, dineroDePais, metasConQuetzales, tipoCambioGtq } from './monedaPais.js'

test('tipo de cambio: el del servidor o el que se deduce de una fila de Guatemala', () => {
  assert.equal(tipoCambioGtq({ GTQ: 7.7 }), 7.7)
  assert.equal(tipoCambioGtq({}, [{ monedaOriginal: 'GTQ', gastado: 10, gastadoOriginal: 77 }]), 7.7)
  assert.equal(tipoCambioGtq({}, [{ gastado: 10 }]), null)
})

test('con filtro GT el dinero de Guatemala vuelve a quetzales; El Salvador no cambia', () => {
  const ads = [{ pais: 'GT', moneda: 'USD', gastado: 10, presupuesto: 20, mensajes: 5, monedaOriginal: 'GTQ', gastadoOriginal: 77 }, { pais: 'SV', moneda: 'USD', gastado: 3 }]
  const [gt, sv] = anunciosDelPais(ads, 'GT', 7.7)
  assert.equal(gt.moneda, 'GTQ')
  assert.equal(gt.gastado, 77)
  assert.equal(gt.presupuesto, 154)
  assert.equal(gt.mensajes, 5)
  assert.equal(gt.monedaOriginal, undefined)
  assert.deepEqual(sv, ads[1])
  assert.equal(anunciosDelPais(ads, '', 7.7), ads, 'con «Todos» todo sigue en US$')
})

test('detalle con filtro GT en quetzales; metas y montos de un país', () => {
  const dt = { moneda: 'USD', segmentos: [{ gastado: 2 }], presupuestos: [{ gastado: 1, presupuestoTotal: 4 }] }
  const q = detalleDelPais(dt, 'GT', 7.5)
  assert.equal(q.moneda, 'GTQ')
  assert.equal(q.segmentos[0].gastado, 15)
  assert.equal(q.presupuestos[0].presupuestoTotal, 30)
  assert.equal(detalleDelPais(dt, 'SV', 7.5), dt)
  assert.equal(metasConQuetzales({ USD: 1.5 }, 7.5).GTQ, 11.25)
  assert.match(dineroDePais(10, 'GT', 7.5), /^Q 75/)
  assert.match(dineroDePais(10, 'SV', 7.5), /^US\$ 10/)
})
