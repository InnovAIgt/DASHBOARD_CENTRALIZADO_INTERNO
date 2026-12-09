// Pruebas de «Publicaciones hechas por semana» con publicaciones INVENTADAS.
import assert from 'node:assert/strict'
import test from 'node:test'
import { columnasDelMes, FLOTANTES, hechasConMeta, META_PUBLICACIONES_MES, META_SEMANAL, publicacionesDeColumna, tablaSemanal } from './publicacionesSemana.js'

let n = 0
const pub = (marca, fecha, red = 'fb', estado = 'publicada') => ({ id: `p${++n}`, marca, fecha, red, estado })

test('constantes: 3 por semana × 4 + 2 flotantes = 14', () => {
  assert.equal(META_SEMANAL * 4 + FLOTANTES, META_PUBLICACIONES_MES)
})

test('columnas: semana en curso, terminadas y futuras; febrero sin flotantes', () => {
  const c = columnasDelMes('2026-12', '2026-12-08')
  assert.deepEqual(c.semanas.map((s) => s.estado), ['terminada', 'en_curso', 'futura', 'futura'])
  assert.deepEqual([c.flotantes.desde, c.flotantes.hasta, c.flotantes.estado], [29, 31, 'futura'])
  assert.deepEqual(columnasDelMes('2026-11', '2026-12-08').semanas.map((s) => s.estado), ['terminada', 'terminada', 'terminada', 'terminada'])
  assert.equal(columnasDelMes('2026-11', '2026-12-08').flotantes.estado, 'terminada')
  assert.equal(columnasDelMes('2027-02', '2027-03-01').flotantes, null)
  assert.equal(columnasDelMes('2026-12', '2026-12-07').semanas[0].estado, 'en_curso', 'el día 7 todavía es la semana 1')
})

test('Facebook e Instagram cuentan por separado; solo las publicadas', () => {
  const items = [pub('gt', '2026-12-02', 'fb'), pub('gt', '2026-12-02', 'ig'), pub('gt', '2026-12-03'), pub('gt', '2026-12-05', 'fb', 'programada')]
  const t = tablaSemanal(items, '2026-12', '2026-12-08', ['gt'])
  assert.equal(t.filas[0].semanas[0].hechas, 3)
  assert.equal(t.filas[0].semanas[0].resultado, 'cumplio')
})

test('como el mockup: GT al día, SV cumplió con 4, DATA RED atrasada; fila Todas y 42', () => {
  const items = [
    ...['01', '03', '05'].map((d) => pub('gt', `2026-12-${d}`)),
    ...['01', '02', '04', '06', '08', '09'].map((d) => pub('sv', `2026-12-${d}`)),
    ...['02', '06'].map((d) => pub('dr', `2026-12-${d}`)),
  ]
  const t = tablaSemanal(items, '2026-12', '2026-12-08', ['gt', 'sv', 'dr'])
  const [gt, sv, dr] = t.filas
  assert.deepEqual([gt.semanas[0].hechas, gt.semanas[1].hechas, gt.semanas[1].resultado, gt.semanas[1].faltan, gt.atrasada], [3, 0, 'en_curso', 3, false])
  assert.deepEqual([sv.semanas[0].hechas, sv.semanas[0].resultado, sv.semanas[1].hechas, sv.semanas[1].acumulado, sv.atrasada], [4, 'cumplio', 2, 6, false])
  assert.deepEqual([dr.semanas[0].resultado, dr.semanas[0].faltan, dr.atrasada, dr.hechas, dr.faltan], ['falto', 1, true, 2, 12])
  assert.equal(t.atrasadas, 1)
  assert.deepEqual([t.todas.hechas, t.todas.meta], [11, 42])
  assert.deepEqual(t.todas.semanas[0], { hechas: 9, meta: 9 })
  assert.deepEqual(t.todas.semanas[1], { hechas: 2, meta: 9 })
  assert.equal(t.todas.semanas[2], null)
  assert.equal(t.todas.flotantes, null, 'flotantes todavía no llegan')
})

test('mes cerrado: atrasada mira el acumulado de la semana 4; flotantes nunca en rojo', () => {
  const items = [...['01', '02', '03', '08', '09', '10', '15', '16', '17', '22', '23'].map((d) => pub('gt', `2026-11-${d}`))]
  const t = tablaSemanal(items, '2026-11', '2026-12-08', ['gt'])
  const gt = t.filas[0]
  assert.deepEqual([gt.semanas[3].hechas, gt.semanas[3].resultado, gt.semanas[3].acumulado], [2, 'falto', 11])
  assert.equal(gt.atrasada, true, '11 de 12 al cerrar la semana 4')
  assert.equal(gt.flotantes.resultado, 'opcional')
  const conFlot = tablaSemanal([...items, pub('gt', '2026-11-24'), pub('gt', '2026-11-29'), pub('gt', '2026-11-30')], '2026-11', '2026-12-08', ['gt']).filas[0]
  assert.deepEqual([conFlot.atrasada, conFlot.flotantes.hechas, conFlot.flotantes.resultado, conFlot.hechas, conFlot.faltan], [false, 2, 'cumplio', 14, 0])
})

test('sin semanas terminadas la marca está al día; publicaciones de una celda', () => {
  const items = [pub('sv', '2026-12-01'), pub('sv', '2026-12-09'), pub('gt', '2026-12-02')]
  assert.equal(tablaSemanal([], '2026-12', '2026-12-03', ['sv']).filas[0].atrasada, false)
  assert.deepEqual(publicacionesDeColumna(items, '2026-12', 'sv', 1, 7).map((p) => p.fecha), ['2026-12-01'])
  assert.equal(publicacionesDeColumna(items, '2026-12', '', 1, 7).length, 2)
})

test('tabla del Resumen con meta 14: como noviembre (GT 13 al día, SV 15 cumplida, DATA RED 0 atrasada) y coincide con la de semanas', () => {
  const dias = ['01', '02', '03', '08', '09', '10', '15', '16', '17', '22', '23', '24', '29', '30', '04']
  const items = [
    ...dias.slice(0, 7).map((d) => pub('gt', `2026-11-${d}`, 'fb')), ...dias.slice(7, 13).map((d) => pub('gt', `2026-11-${d}`, 'ig')),
    ...dias.slice(0, 7).map((d) => pub('sv', `2026-11-${d}`, 'fb')), ...dias.slice(7, 15).map((d) => pub('sv', `2026-11-${d}`, 'ig')),
    pub('gt', '2026-10-31', 'fb'), pub('sv', '2026-11-05', 'fb', 'programada'),
  ]
  const [gt, sv] = hechasConMeta(items, '2026-11', '2026-12-08', ['gt', 'sv', 'dr'])
  const { semanas: semGt, ...restoGt } = gt.marcas[0]
  assert.deepEqual(restoGt, { marca: 'gt', fbHechas: 7, igHechas: 6, hechas: 13, meta: 14, faltan: 1, atrasada: false }, 'solo noviembre y solo hechas')
  assert.deepEqual(sv.marcas.map((x) => [x.marca, x.hechas, x.faltan, x.atrasada]), [['sv', 15, 0, false], ['dr', 0, 14, true]])
  const { semanas: semTotal, ...restoTotal } = sv.total
  assert.deepEqual(restoTotal, { fbHechas: 7, igHechas: 8, hechas: 15, meta: 28 })
  // En qué semana se hizo cada publicación: mismas cifras y resultados que la tabla de semanas.
  assert.deepEqual(semGt.map((s) => [s.n, s.hechas, s.resultado]), [[1, 3, 'cumplio'], [2, 3, 'cumplio'], [3, 3, 'cumplio'], [4, 3, 'cumplio'], ['flot', 1, 'opcional']])
  assert.deepEqual(sv.marcas[1].semanas.map((s) => s.resultado), ['falto', 'falto', 'falto', 'falto', 'opcional'], 'DATA RED: faltó cada semana')
  assert.deepEqual(semTotal.map((s) => [s.hechas, s.meta]), [[4, 6], [3, 6], [3, 6], [3, 6], [2, 4]], 'total de El Salvador por columna')
  const semanas = tablaSemanal(items, '2026-11', '2026-12-08', ['gt', 'sv', 'dr']).filas
  assert.deepEqual(semanas.map((f) => [f.hechas, f.atrasada]), [[13, false], [15, false], [0, true]], 'igual que la tabla de semanas')
  assert.equal(hechasConMeta(items, '2026-11', '2026-12-08', ['dr']).length, 1, 'con filtro de marca solo sale su país')
})
