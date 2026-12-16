// Pruebas de «¿ya se corrigió el correo?» con datos INVENTADOS (nada real).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { aplicarCorrecciones, correosDeEjecutivos, indiceCorrecciones } from './corregidos.js'

const H = (anterior, nuevo, creado_en, extra = {}) => ({
  pais: 'GT', codigo: '1001', cliente: 'Ferretería Inventada', ejecutivo: 'Ana Prueba', cargo: 'gg', anterior, nuevo, creado_en, autor_nombre: 'Ana Prueba', ...extra,
})
const F = (correo, campana_id, estado, fechaEnvio, status = 'CORREGIR', extra = {}) => ({ correo, campana_id, estado, fechaEnvio, status, clientes: [], ...extra })
const nada = () => false

test('corregido: el correo cambió en el Store y ya no está en la cartera', () => {
  const filas = [F('viejo@inventado.test', 1, 'rebote_permanente', '2026-11-05T15:00:00Z')]
  const [f] = aplicarCorrecciones(filas, [H('viejo@inventado.test', 'nuevo@inventado.test', '2026-12-10T16:00:00Z')], nada)
  assert.equal(f.correccion.estado, 'corregido')
  assert.equal(f.correccion.cerrado, true)
  assert.equal(f.correccion.nuevo, 'nuevo@inventado.test')
  assert.equal(f.correccion.cargo, 'GG')
  // Deja de ser «sin identificar»: toma el cliente del historial.
  assert.equal(f.clientes[0].cliente, 'Ferretería Inventada')
  assert.equal(f.clientes[0].origen, 'historial')
})

test('sigue igual: sin cambio en el historial no se toca', () => {
  const filas = [F('igual@inventado.test', 1, 'rebote_permanente', '2026-11-05T15:00:00Z')]
  const out = aplicarCorrecciones(filas, [H('otro@inventado.test', 'otro2@inventado.test', '2026-12-10T16:00:00Z')], nada)
  assert.equal(out[0].correccion, undefined)
})

test('corregido en 1 de 2 contactos: si el correo sigue en otro contacto, sigue pendiente', () => {
  const filas = [F('doble@inventado.test', 1, 'rebote_permanente', '2026-11-05T15:00:00Z')]
  const out = aplicarCorrecciones(filas, [H('doble@inventado.test', 'nuevo@inventado.test', '2026-12-10T16:00:00Z')], (c) => c === 'doble@inventado.test')
  assert.equal(out[0].correccion, undefined)
})

test('celda con varios correos: solo cuenta el que se quitó', () => {
  const idx = indiceCorrecciones([H('a@inventado.test; b@inventado.test', 'b@inventado.test; c@inventado.test', '2026-12-10T16:00:00Z')])
  assert.ok(idx.has('a@inventado.test'))
  assert.ok(!idx.has('b@inventado.test'))
  assert.deepEqual(idx.get('a@inventado.test')[0].nuevos, ['b@inventado.test', 'c@inventado.test'])
})

test('quitado: se borró sin poner otro → NO cuenta como corregido', () => {
  const filas = [F('borrado@inventado.test', 1, 'rebote_permanente', '2026-11-05T15:00:00Z')]
  const [f] = aplicarCorrecciones(filas, [H('borrado@inventado.test', '', '2026-12-10T16:00:00Z')], nada)
  assert.equal(f.correccion.estado, 'quitado')
  assert.equal(f.correccion.cerrado, false)
})

test('confirmado: el correo nuevo se entregó en una campaña posterior', () => {
  const filas = [
    F('viejo@inventado.test', 1, 'rebote_permanente', '2026-11-05T15:00:00Z'),
    F('nuevo@inventado.test', 9, 'entregado', '2026-12-12T15:00:00Z', 'OK'),
  ]
  const out = aplicarCorrecciones(filas, [H('viejo@inventado.test', 'nuevo@inventado.test', '2026-12-10T16:00:00Z')], nada)
  assert.equal(out[0].correccion.estado, 'confirmado')
  assert.equal(out[0].correccion.confirmacion.campana_id, 9)
  // Una entrega ANTES del cambio no confirma.
  const antes = aplicarCorrecciones([filas[0], F('nuevo@inventado.test', 2, 'entregado', '2026-12-01T15:00:00Z', 'OK')],
    [H('viejo@inventado.test', 'nuevo@inventado.test', '2026-12-10T16:00:00Z')], nada)
  assert.equal(antes[0].correccion.estado, 'corregido')
})

test('el correo nuevo también rebotó: el viejo vuelve a pendiente (o el caso sigue con el nuevo)', () => {
  const h = [H('viejo@inventado.test', 'nuevo@inventado.test', '2026-12-10T16:00:00Z')]
  // El nuevo rebotó con motivo «mantener»: el viejo vuelve a pendiente.
  const a = aplicarCorrecciones([
    F('viejo@inventado.test', 1, 'rebote_permanente', '2026-11-05T15:00:00Z'),
    F('nuevo@inventado.test', 9, 'rebote_temporal', '2026-12-12T15:00:00Z', 'MANTENER'),
  ], h, nada)
  assert.equal(a[0].correccion.estado, 'nuevo_reboto')
  assert.equal(a[0].correccion.cerrado, false)
  // El nuevo también está por corregir: el viejo se cierra para no contarlo doble.
  const b = aplicarCorrecciones([
    F('viejo@inventado.test', 1, 'rebote_permanente', '2026-11-05T15:00:00Z'),
    F('nuevo@inventado.test', 9, 'rebote_permanente', '2026-12-12T15:00:00Z'),
  ], h, nada)
  assert.equal(b[0].correccion.cerrado, true)
})

test('el cambio más reciente del contacto es el que cuenta', () => {
  const idx = indiceCorrecciones([
    H('viejo@inventado.test', 'primero@inventado.test', '2026-12-01T16:00:00Z'),
    H('viejo@inventado.test', 'segundo@inventado.test', '2026-12-05T16:00:00Z'),
  ])
  assert.equal(idx.get('viejo@inventado.test').length, 1)
  assert.equal(idx.get('viejo@inventado.test')[0].nuevos[0], 'segundo@inventado.test')
})

test('sin historial no cambia nada; correosDeEjecutivos arma el mapa', () => {
  const filas = [F('x@inventado.test', 1, 'rebote_permanente', '2026-11-05T15:00:00Z')]
  assert.equal(aplicarCorrecciones(filas, []), filas)
  const indice = { porCorreo: new Map([['c@inventado.test', new Map([['k', { ejecutivo: 'Ana Prueba', correoEjecutivo: 'ana@inventado.test' }]])]]) }
  assert.equal(correosDeEjecutivos(indice).get('Ana Prueba'), 'ana@inventado.test')
})
