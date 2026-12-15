// Pruebas del corte del 01/11/2026 de Mailing (campañas, correos y leads INVENTADOS).
import assert from 'node:assert/strict'
import test from 'node:test'
import { desdeInicio, idsDe, INICIO_MAILING, recortarCampanas, recortarDetalle, recortarLeads } from './corteMailing.js'
import { filtrarCampanas, FILTROS_INICIALES, sumarTotales } from './calculos.js'

const tot = (enviados) => ({ enviados, entregados: enviados, reboteTemporal: 0, rebotePermanente: 0, sinConfirmacion: 0, aperturas: 0, aperturasApple: 0, clics: 0 })
const C = [
  { id: 60, estado: 'enviada', fecha: '2026-10-20T10:00:00.000-06:00', totales: tot(500) }, // octubre: fuera
  // 31/10 a las 23:30 en Guatemala (ya es 1/11 en UTC): fuera, cuenta la hora de Guatemala.
  { id: 61, estado: 'enviada', fecha: '2026-11-01T05:30:00.000Z', totales: tot(40) },
  { id: 62, estado: 'enviada', fecha: '2026-11-01T00:05:00.000-06:00', totales: tot(100) }, // 1/11 00:05: dentro
  { id: 63, estado: 'enviada', fecha: '2026-12-03T09:00:00.000-06:00', totales: tot(200) },
  { id: 64, estado: 'programada', fecha: '2026-12-20T09:00:00.000-06:00', totales: tot(0) }, // programada a futuro: dentro
  { id: 65, estado: 'enviada', fecha: null, totales: tot(9) }, // sin fecha: fuera
]

test('el corte es el 01/11/2026 en hora de Guatemala', () => {
  assert.equal(INICIO_MAILING, '2026-11-01')
  assert.deepEqual(C.map(desdeInicio), [false, false, true, true, true, false])
  assert.deepEqual(recortarCampanas(C).map((c) => c.id), [62, 63, 64])
})

test('las cifras solo suman las campañas desde noviembre; una campaña de noviembre da lo mismo que antes', () => {
  const recortadas = recortarCampanas(C)
  assert.equal(sumarTotales(recortadas).enviados, 300)
  // Con el filtro de una sola campaña de noviembre, el resultado es el mismo con o sin el corte.
  const una = { ...FILTROS_INICIALES, campanas: ['63'] }
  assert.deepEqual(filtrarCampanas(recortadas, una), filtrarCampanas(C, una))
  // Dos marcadas = la suma de las dos.
  assert.equal(sumarTotales(filtrarCampanas(recortadas, { ...FILTROS_INICIALES, campanas: ['62', '63'] })).enviados, 300)
  // Una de octubre marcada (por ejemplo, de un enlace viejo) ya no aparece.
  assert.deepEqual(filtrarCampanas(recortadas, { ...FILTROS_INICIALES, campanas: ['60'] }), [])
})

test('detalle por correo: solo las filas de las campañas que quedan', () => {
  const ids = idsDe(recortarCampanas(C))
  const detalle = { mostrarCorreos: true, filas: [
    { correo: 'a@empresa.example.com', campana_id: 60 }, { correo: 'b@empresa.example.com', campana_id: 63 }, { correo: 'c@empresa.example.com', campana_id: '62' },
  ] }
  assert.deepEqual(recortarDetalle(detalle, ids).filas.map((f) => f.correo), ['b@empresa.example.com', 'c@empresa.example.com'])
  assert.equal(recortarDetalle(detalle, ids).mostrarCorreos, true)
  assert.equal(recortarDetalle(null, ids), null)
  const oculto = { mostrarCorreos: false, total: 3 }
  assert.deepEqual(recortarDetalle(oculto, ids), oculto)
})

test('leads: solo los asignados a una campaña desde noviembre; sin campaña o de campañas viejas no cuentan', () => {
  const ids = idsDe(recortarCampanas(C))
  const lead = (codigo, atribucion, campanas) => ({ codigo, atribucion, campanas })
  const filas = [
    lead('LD-1', 'exacta', [63]),
    lead('LD-2', 'estimada', [60]), // campaña de octubre: no cuenta
    lead('LD-3', 'sin_campana', []), // sin campaña: no cuenta
    lead('LD-4', 'estimada', [61, 62]), // grupo: se queda solo con la de noviembre
    lead('LD-5', 'exacta', [999]), // campaña que no está en la lista: no cuenta
  ]
  const r = recortarLeads(filas, ids)
  assert.deepEqual(r.map((x) => x.codigo), ['LD-1', 'LD-4'])
  assert.deepEqual(r.find((x) => x.codigo === 'LD-4').campanas, [62])
  assert.deepEqual(filas[3].campanas, [61, 62], 'no cambia la fila original')
})
