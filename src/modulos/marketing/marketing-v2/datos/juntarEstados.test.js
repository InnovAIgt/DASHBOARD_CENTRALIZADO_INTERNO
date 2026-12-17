import { test } from 'node:test'
import assert from 'node:assert/strict'
import { juntarEstados } from './useRedesDatos.js'

const mes = (m, ant, extra = {}) => ({
  fuente: 'meta', hoy: '2026-12-17', meses: [m, ant], avisos: [`aviso ${m}`], errores: {},
  cuentas: [{ id: 'gt-fb', marca: 'gt', seguidores: m === '2026-12' ? 200 : 100, metricas: { [m]: { alcanceDiario: 10 }, [ant]: { alcanceDiario: 5 } }, alcancePorDia: { [`${m}-01`]: 10 } }],
  publicaciones: [{ id: `p-${m}`, fecha: `${m}-02` }, { id: `p-${ant}`, fecha: `${ant}-02` }],
  programadas: [], plan: [],
  anuncios: [{ id: 'a1', mes: m, gastado: 1 }, { id: 'a1', mes: ant, gastado: 1 }],
  marcasConAnuncios: ['gt'], tiposCambio: {}, ...extra,
})

test('juntarEstados: une meses sin repetir y deja los seguidores del más reciente', () => {
  const j = juntarEstados([mes('2026-11', '2026-10'), mes('2026-12', '2026-11')])
  assert.deepEqual(j.meses, ['2026-12', '2026-11', '2026-10'])
  assert.equal(j.publicaciones.length, 3) // p-2026-11 viene en las dos respuestas: una sola vez
  assert.equal(j.anuncios.length, 3)
  assert.equal(j.cuentas.length, 1)
  assert.deepEqual(Object.keys(j.cuentas[0].metricas).sort(), ['2026-10', '2026-11', '2026-12'])
  assert.equal(j.cuentas[0].seguidores, 200)
  assert.equal(j.avisos.length, 2)
})

test('juntarEstados: un mes que falló no borra a los demás; un solo mes queda igual', () => {
  const uno = mes('2026-12', '2026-11')
  assert.equal(juntarEstados([uno]), uno)
  const j = juntarEstados([{ error: 'falló', errores: { publicaciones: 'falló' } }, uno])
  assert.equal(j.publicaciones.length, 2)
  assert.equal(j.errores.publicaciones, 'falló')
})
