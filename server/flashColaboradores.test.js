// Pruebas de colaboradores para Flash (servidor y cuentas de la página). Datos inventados; sin red (fetch falso).
import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'
import { desdeDe, fechaValida, filaColaborador, responderColaboradores, vaciarCacheColaboradores } from './flashColaboradores.js'

// La página lo carga como <script> (window.FlashColaboradores): aquí se corre igual, en una ventana falsa.
const ventana = {}
vm.runInNewContext(readFileSync(new URL('../public/assets/js/flash-colaboradores.js', import.meta.url), 'utf8'), { window: ventana })
const FC = ventana.FlashColaboradores

const ENV = { COLABORADORES_API_KEY: 'llave-inventada', FLASH_DESDE: '2026-01' }
const persona = (anacod, estado, ingreso, egreso = null, extra = {}) => ({
  anacod, nombre: `Persona ${anacod}`, correo: `${anacod.toLowerCase()}@ejemplo.com`, area: 'VTS', puesto: 'Asesor', pais: 'SV',
  estado, jefe: 'JEFE1', nombre_jefe: 'Jefe Inventado', fecha_ingreso: ingreso, fecha_egreso: egreso, ...extra,
})
function sanFalso(status, cuerpo) {
  const pedidos = []
  const fetchFn = async (url, opciones) => { pedidos.push({ url, llave: opciones.headers['x-api-key'] }); return { ok: status === 200, status, json: async () => cuerpo } }
  return { fetchFn, pedidos }
}

afterEach(() => vaciarCacheColaboradores())

test('fechas: 0001-01-01 y basura = sin dato', () => {
  assert.equal(fechaValida('2026-04-23'), '2026-04-23')
  assert.equal(fechaValida('0001-01-01'), null)
  assert.equal(fechaValida(''), null)
  assert.equal(desdeDe({ FLASH_DESDE: '2026-3' }), '2026-03-01')
  assert.equal(desdeDe({ COLABORADORES_DESDE: '2025-06-01', FLASH_DESDE: '2026-01' }), '2025-06-01')
})

test('fila: sin correo, puesto ni jefe; activos sin fecha de egreso', () => {
  const f = filaColaborador(persona('aprueba ', 'A', '2026-01-10', '2026-02-01'))
  assert.deepEqual(Object.keys(f), ['anacod', 'nombre', 'pais', 'estado', 'area', 'fecha_ingreso', 'fecha_egreso'])
  assert.equal(f.anacod, 'APRUEBA')
  assert.equal(f.fecha_egreso, null)
})

test('ruta: manda la llave en x-api-key y quita a quien salió antes del inicio de los datos', async () => {
  const { fetchFn, pedidos } = sanFalso(200, { ok: true, data: [
    persona('ACTIVO1', 'A', '2024-05-01'),
    persona('SALIO2026', 'I', '2023-01-01', '2026-04-23'),
    persona('SALIO2020', 'I', '2019-01-01', '2020-06-30'),
    persona('FREELANCE', 'E', null),
  ] })
  const r = await responderColaboradores({ env: ENV, fetchFn })
  assert.equal(r.status, 200)
  assert.equal(pedidos[0].llave, 'llave-inventada')
  const cuerpo = JSON.parse(r.body)
  assert.deepEqual(cuerpo.data.map((c) => c.anacod), ['ACTIVO1', 'SALIO2026', 'FREELANCE'])
  assert.ok(!r.body.includes('@ejemplo.com'), 'no se publican correos')
  assert.ok(!r.body.includes('llave-inventada'))
})

test('ruta: sin llave → 503; SAN falla → última copia buena', async () => {
  assert.equal((await responderColaboradores({ env: {}, fetchFn: async () => { throw new Error('no debe llamar') } })).status, 503)
  const bien = sanFalso(200, { ok: true, data: [persona('ACTIVO1', 'A', '2024-05-01')] })
  await responderColaboradores({ env: ENV, fetchFn: bien.fetchFn, ahora: 0 })
  const mal = sanFalso(500, { ok: false, data: [] })
  const r = await responderColaboradores({ env: ENV, fetchFn: mal.fetchFn, ahora: 2 * 3600 * 1000 })
  assert.equal(r.status, 200)
  assert.equal(r.headers['X-Flash-Aviso'], 'copia-anterior')
  vaciarCacheColaboradores()
  assert.equal((await responderColaboradores({ env: ENV, fetchFn: sanFalso(401, { ok: false }).fetchFn })).status, 502)
})

test('meta por días trabajados (decisión de Keily, 21/12/2026)', () => {
  const idx = FC.indice({ data: [
    { anacod: 'ENTRA', estado: 'A', fecha_ingreso: '2026-11-17' },
    { anacod: 'SALE', estado: 'I', fecha_ingreso: '2023-01-01', fecha_egreso: '2026-10-30' },
    { anacod: 'VIEJO', estado: 'A', fecha_ingreso: '2020-01-01' },
    { anacod: 'SINFECHA', estado: 'I', fecha_ingreso: '2023-01-01', fecha_egreso: '0001-01-01' },
  ] })
  // Entró el 17/11 (30 días): trabajó 14 días → 60 × 14 / 30 = 28. Octubre: 0. Diciembre: 60.
  assert.equal(FC.metaMes(idx.ENTRA, '2026-11', 60), 28)
  assert.equal(FC.metaMes(idx.ENTRA, '2026-10', 60), 0)
  assert.equal(FC.metaMes(idx.ENTRA, '2026-12', 60), 60)
  // Salió el 30/10 (31 días): 30 días → 58. Noviembre: 0.
  assert.equal(FC.metaMes(idx.SALE, '2026-10', 60), 58)
  assert.equal(FC.metaMes(idx.SALE, '2026-11', 60), 0)
  assert.equal(FC.metaMes(idx.VIEJO, '2026-02', 60), 60)
  // Inactivo sin fecha de egreso válida: no se inventan meses de trabajo.
  assert.equal(FC.metaMes(idx.SINFECHA, '2026-05', 60), 0)
  // Sin datos de la persona: 60, como antes.
  assert.equal(FC.metaMes(null, '2026-05', 60), 60)
})

test('estado, vendedores nuevos y diferencias con la lista a mano', () => {
  const idx = FC.indice({ data: [
    { anacod: 'UNO', estado: 'A', area: 'VTS' }, { anacod: 'DOS', estado: 'I', area: 'VTS' },
    { anacod: 'NUEVO', estado: 'A', area: 'VTS' }, { anacod: 'CONTA', estado: 'A', area: 'FIN' }, { anacod: 'FREE', estado: 'E', area: 'VTS' },
  ] })
  assert.equal(FC.estado(idx.DOS), 'inactivo')
  assert.equal(FC.estado(idx.FREE), 'activo')
  const lista = { UNO: { activo: true }, DOS: { activo: true } }
  assert.deepEqual([...FC.vendedoresNuevos(idx, lista)], ['NUEVO'])
  assert.deepEqual([...FC.diferencias(idx, lista)], ['DOS'])
  assert.equal(FC.indice({ data: [] }), null)
})
