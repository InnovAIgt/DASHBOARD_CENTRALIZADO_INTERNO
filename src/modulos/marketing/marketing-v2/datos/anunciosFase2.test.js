// Pruebas de Anuncios fase 2 (datos inventados).
import assert from 'node:assert/strict'
import test from 'node:test'
import { edadesDe, filtrarDetalle, formulariosDe, horasDe, horarioPublicaciones, masBarato, mejoresHorario, presupuestosDe, segmentosDe, textoPublico, ubicacionesDe } from './anunciosFase2.js'

test('«pocos datos»: menos de 5 mensajes nunca sale como el más barato', () => {
  const edades = edadesDe([
    { marca: 'sv', edad: '18-24', sexo: 'hombres', gastado: 1, mensajes: 4 },
    { marca: 'sv', edad: '25-34', sexo: 'hombres', gastado: 10, mensajes: 4 },
    { marca: 'sv', edad: '25-34', sexo: 'mujeres', gastado: 5, mensajes: 2 },
    { marca: 'sv', edad: '35-44', sexo: 'mujeres', gastado: 30, mensajes: 10 },
  ])
  assert.deepEqual(edades.map((e) => [e.edad, e.mensajes, e.pocos]), [['18–24', 4, true], ['25–34', 6, false], ['35–44', 10, false]])
  assert.equal(masBarato(edades).edad, '25–34', '18–24 es más barato pero tiene pocos datos')
  const u = ubicacionesDe([{ plataforma: 'facebook', posicion: 'feed', impresiones: 100, gastado: 10, mensajes: 5 }, { plataforma: 'instagram', posicion: 'instagram_reels', impresiones: 50, gastado: 1, mensajes: 1 }])
  assert.deepEqual(u.map((x) => [x.nombre, x.red, x.pocos]), [['Facebook · Feed', 'fb', false], ['Instagram · Reels', 'ig', true]])
  assert.equal(masBarato(u).nombre, 'Facebook · Feed')
})

test('horarios: matriz 7×12 y el mejor solo con 5+ mensajes', () => {
  assert.equal(horasDe([{ dia: 0, franja: 6, mensajes: 4 }]).mejor, null)
  const h = horasDe([{ dia: 1, franja: 5, mensajes: 3 }, { dia: 1, franja: 5, mensajes: 3 }, { dia: 4, franja: 9, mensajes: 5 }])
  assert.deepEqual(h.mejor, { dia: 1, franja: 5, mensajes: 6 })
  assert.equal(h.total, 11)
})

test('segmentos, presupuestos, formularios y filtros por marca, país y red', () => {
  const s = segmentosDe([{ id: 'a', mensajes: 2, gastado: 1, publico: {} }, { id: 'b', mensajes: 10, gastado: 20, publico: {} }, { id: 'c', mensajes: 8, gastado: 8, publico: {} }], 'USD')
  assert.deepEqual(s.map((x) => x.id), ['c', 'b', 'a'], 'ganadores por costo; «pocos datos» al final')
  const [p] = presupuestosDe([{ id: 'x', mensajes: 3, gastado: 9, presupuestoDiario: 5 }], 'USD')
  assert.deepEqual([p.pocos, p.semaforo, p.costo], [true, null, 3])
  assert.equal(formulariosDe([{ formularios: 3 }, { formularios: 1 }]), 4)
  assert.equal(textoPublico({ edad: '25–54', sexo: 'Ambos', ubicaciones: 'Automáticas', paises: ['SV'], intereses: ['A', 'B', 'C', 'D'] }), 'Edad 25–54 · Ambos · ubicaciones automáticas · SV · intereses: A, B, C (+1)')
  const det = { edadSexo: [{ marca: 'sv' }, { marca: '' }, { marca: 'gt' }], ubicaciones: [{ marca: 'sv', plataforma: 'facebook' }, { marca: 'sv', plataforma: 'instagram' }], horas: [], segmentos: [], presupuestos: [], formularios: [] }
  assert.equal(filtrarDetalle(det, {}).edadSexo.length, 3)
  assert.equal(filtrarDetalle(det, { pais: 'SV' }, { sv: 'SV', gt: 'GT' }).edadSexo.length, 1, 'sin página no entra con filtro de país')
  assert.equal(filtrarDetalle(det, { red: 'ig' }).ubicaciones.length, 1)
  assert.equal(filtrarDetalle(null, {}), null)
})

test('mejoresHorario: mejor día, mejor hora y la combinación más barata, solo con 5+ mensajes (datos inventados)', () => {
  const horas = [
    { dia: 0, franja: 6, mensajes: 20, gastado: 10 }, { dia: 0, franja: 9, mensajes: 6, gastado: 1.2 },
    { dia: 2, franja: 6, mensajes: 12, gastado: 12 }, { dia: 4, franja: 1, mensajes: 3, gastado: 0.1 },
  ]
  const m = mejoresHorario(horas)
  assert.equal(m.dia.dia, 0, 'el lunes trae más mensajes')
  assert.deepEqual([m.franja.franja, m.franja.desde, m.franja.hasta, m.franja.mensajes], [6, 12, 14, 32])
  assert.deepEqual([m.barato.dia, m.barato.franja], [0, 9], 'la más barata con 5+ mensajes; la de 3 mensajes no cuenta')
  assert.deepEqual(mejoresHorario([{ dia: 1, franja: 2, mensajes: 2, gastado: 1 }]), { dia: null, franja: null, barato: null })
})

test('horarioPublicaciones: promedio de interacciones por día y hora, mejor con 2+ publicaciones (datos inventados)', () => {
  const pubs = [
    { fecha: '2026-11-02', hora: 9, interacciones: 40 }, { fecha: '2026-11-09', hora: 8, interacciones: 60 }, // lunes 8–10 h
    { fecha: '2026-11-04', hora: 18, interacciones: 500 }, // miércoles, una sola: no gana
    { fecha: '2026-11-06', hora: 13, interacciones: 10 }, { fecha: '2026-11-13', hora: 12, interacciones: 20 },
  ]
  const h = horarioPublicaciones(pubs)
  assert.equal(h.total, 5)
  assert.deepEqual([h.mejorDia.nombre, h.mejorDia.prom], ['lunes', 50])
  assert.deepEqual([h.mejorFranja.desde, h.mejorFranja.hasta, h.mejorFranja.prom], [8, 10, 50])
  assert.deepEqual([h.mejorCelda.dia, h.mejorCelda.franja], [0, 4])
  assert.equal(h.matriz[2][9].pocos, true, 'una sola publicación = pocos datos')
})
