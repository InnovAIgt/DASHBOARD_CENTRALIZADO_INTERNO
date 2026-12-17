import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ajustarMeses, alertasMarcaUnMes, filasPorMes, resumenPorMes, textoAlerta, totalesFilas } from './compararMeses.js'

test('ajustarMeses: el mes del detalle sigue al más reciente marcado y nunca queda vacío', () => {
  const f = { mes: '2026-12', meses: ['2026-12'], pais: '' }
  const a = ajustarMeses(f, { meses: ['2026-12', '2026-10', '2026-11'] })
  assert.deepEqual(a.meses, ['2026-10', '2026-11', '2026-12'])
  assert.equal(a.mes, '2026-12')
  const b = ajustarMeses(a, { meses: ['2026-10'] })
  assert.equal(b.mes, '2026-10')
  assert.deepEqual(ajustarMeses(a, { meses: [] }).meses, ['2026-12'])
  // Clic en un mes de la comparación: cambia el detalle, las casillas quedan.
  const c = ajustarMeses(a, { mes: '2026-11' })
  assert.deepEqual(c.meses, a.meses)
  assert.equal(c.mes, '2026-11')
  // Elegir un mes no marcado deja solo ese.
  assert.deepEqual(ajustarMeses(a, { mes: '2026-05' }).meses, ['2026-05'])
  // Cambiar otro filtro no toca los meses.
  assert.equal(ajustarMeses(c, { ...c, pais: 'GT' }).mes, '2026-11')
})

test('filasPorMes y totalesFilas: cambio contra el mes anterior y total = suma de los meses', () => {
  const datos = { '2026-09': { pub: 10, inversion: 50, mensajes: 50 }, '2026-10': { pub: 20, inversion: 100, mensajes: 40 }, '2026-11': { pub: 15, inversion: 60.555, mensajes: 60 } }
  const filas = filasPorMes(['2026-11', '2026-10'], (m) => datos[m] ?? null, ['pub', 'inversion', 'mensajes'])
  assert.deepEqual(filas.map((f) => f.mes), ['2026-10', '2026-11'])
  assert.equal(filas[0].cambio.pub, 100)
  assert.equal(filas[1].cambio.pub, -25)
  const t = totalesFilas(filas, ['pub', 'inversion', 'mensajes'])
  assert.equal(t.pub, 35)
  assert.equal(t.inversion, 160.56)
  assert.equal(t.costo, 160.56 / 100)
  // Un mes sin mes anterior con datos: cambio null.
  assert.equal(filasPorMes(['2026-09'], (m) => datos[m] ?? null, ['pub'])[0].cambio.pub, null)
})

test('alertasMarcaUnMes: compara contra el mismo período y no alerta con pocos datos', () => {
  const al = alertasMarcaUnMes({ gt: { publicaciones: 2, alcance: 50 }, sv: { publicaciones: 10, alcance: 5000 } },
    { gt: { publicaciones: 3, alcance: 60 }, sv: { publicaciones: 4, alcance: 1000 } }, { textoAnt: 'vs 1–16 nov' })
  assert.deepEqual(al.gt, [])
  assert.equal(al.sv.length, 2)
  assert.ok(al.sv.every((a) => a.bien))
  assert.ok(al.sv[0].texto.endsWith('vs 1–16 nov'))
  assert.deepEqual(alertasMarcaUnMes({ gt: {} }, null), {})
})

test('textoAlerta: con un salto enorme no da un % sin sentido', () => {
  assert.equal(textoAlerta('alcance', 18, 15688, 87055, 'vs 1–17 nov'), 'Alcance: de 18 a 15,688 (872 veces más) vs 1–17 nov')
  assert.equal(textoAlerta('publicaciones', 6, 2, -66.7, 'vs mes anterior'), 'Publicaciones bajaron 67 %: de 6 a 2 vs mes anterior')
  assert.ok(textoAlerta('alcance', 1000, 3500, 250).includes('3.5 veces más'))
})

test('resumenPorMes: totales por mes, mejor publicación y mes ganador por leads', () => {
  const lista = [
    { id: 'a', fecha: '2026-11-03', red: 'fb', leads: 2, vistas: 100, clics: 10, alcance: 50 },
    { id: 'b', fecha: '2026-10-05', red: 'fb', leads: 3, vistas: 200, clics: 2, alcance: 80 },
    { id: 'c', fecha: '2026-11-09', red: 'ig', leads: 2, vistas: 50, alcance: 40 },
  ]
  const r = resumenPorMes(lista, ['2026-11', '2026-10', '2026-12'])
  assert.deepEqual(r.filas.map((f) => f.mes), ['2026-10', '2026-11', '2026-12'])
  assert.equal(r.filas[1].leads, 4)
  assert.equal(r.filas[1].pctClic, 10) // solo Facebook
  assert.equal(r.filas[1].mejor.id, 'a')
  assert.equal(r.filas[2].publicaciones, 0)
  assert.equal(r.ganador, '2026-11')
})
