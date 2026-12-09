// Pruebas de las tarjetas por país y del aviso de leads, con datos INVENTADOS.
import assert from 'node:assert/strict'
import test from 'node:test'
import { avisoSinLeads, tarjetasPorPais } from './tarjetasPais.js'

const items = [
  { id: '1', marca: 'gt', pais: 'GT', red: 'fb', fecha: '2026-12-02', estado: 'publicada', clics: 10 },
  { id: '2', marca: 'gt', pais: 'GT', red: 'ig', fecha: '2026-12-03', estado: 'publicada', clics: null },
  { id: '3', marca: 'sv', pais: 'SV', red: 'fb', fecha: '2026-12-04', estado: 'publicada', clics: 5 },
  { id: '4', marca: 'dr', pais: 'SV', red: 'fb', fecha: '2026-12-05', estado: 'publicada', clics: 2 },
  { id: '5', marca: 'sv', pais: 'SV', red: 'fb', fecha: '2026-11-28', estado: 'publicada', clics: 99 },
]
const cuentas = [
  { id: 'c1', marca: 'gt', pais: 'GT', red: 'fb', metricas: { '2026-12': { alcanceDiario: 1000 } } },
  { id: 'c2', marca: 'gt', pais: 'GT', red: 'ig', metricas: { '2026-12': { alcanceDiario: 240 } } },
  { id: 'c3', marca: 'sv', pais: 'SV', red: 'fb', metricas: { '2026-12': { alcanceDiario: 3000 } } },
  { id: 'c4', marca: 'dr', pais: 'SV', red: 'fb', metricas: { '2026-12': { alcanceDiario: 410 } } },
]
const leads = [
  { codigo: 'L1', pais: 'GT', marca: 'gt', fecha: '2026-12-03' },
  { codigo: 'L2', pais: 'SV', marca: 'sv', fecha: '2026-12-04' },
  { codigo: 'L3', pais: 'SV', marca: '', fecha: '2026-12-05' },
  { codigo: 'L4', pais: 'SV', marca: 'sv', fecha: '2026-11-30' },
]

test('Guatemala y El Salvador (RED SV + DATA RED): leads, publicaciones, alcance y clics del mes', () => {
  const t = tarjetasPorPais({ items, cuentas, leads, mes: '2026-12' })
  assert.deepEqual(t.map((x) => [x.pais, x.leads, x.publicaciones, x.alcance, x.clics]), [['GT', 1, 2, 1240, 10], ['SV', 2, 2, 3410, 7]])
})

test('con filtro de país solo sale ese país; con filtro de red, solo esa red; sin Prospekt, leads = null', () => {
  assert.deepEqual(tarjetasPorPais({ items, cuentas, leads, mes: '2026-12', filtros: { pais: 'SV' } }).map((x) => x.pais), ['SV'])
  const fb = tarjetasPorPais({ items, cuentas, leads: null, mes: '2026-12', filtros: { red: 'fb' } })
  assert.deepEqual(fb.map((x) => [x.leads, x.publicaciones, x.alcance]), [[null, 1, 1000], [null, 2, 3410]])
})

test('aviso: mes sin leads dice cuándo llegó el último; con leads, ninguno', () => {
  assert.equal(avisoSinLeads(leads, '2026-12'), null)
  assert.match(avisoSinLeads(leads.filter((l) => l.fecha < '2026-12-01'), '2026-12'), /todavía no tiene leads calificados de Redes en diciembre 2026 \(el último llegó el 30\/11\)/)
  assert.match(avisoSinLeads(leads, '2026-12', { pais: 'SV', marca: 'x' }), /para El Salvador \(el último llegó el 30\/11\)/)
  assert.equal(avisoSinLeads(null, '2026-12'), null)
})
