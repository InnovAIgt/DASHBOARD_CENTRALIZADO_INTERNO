// Pruebas de «calificado sin reunión» con leads INVENTADOS.
import assert from 'node:assert/strict'
import test from 'node:test'
import { avisoSinReunion, resumenReunion, textoReunion, tieneReunion } from './leadsReunion.js'

const con = { codigo: 'A', reunion: { fecha: '2026-12-10', hora: '09:30', tipo: 'Llamada telefónica' } }
const soloFecha = { codigo: 'B', reunion: { fecha: '2026-12-11', hora: '', tipo: '' } }
const sin = { codigo: 'C', reunion: { fecha: '', hora: '', tipo: '(sin reunion)' } }
const viejo = { codigo: 'D' }

test('reunión = fecha y hora; sin alguna de las dos, «sin reunión»', () => {
  assert.deepEqual([con, soloFecha, sin, viejo].map(tieneReunion), [true, false, false, false])
  assert.deepEqual(resumenReunion([con, soloFecha, sin, viejo]), { total: 4, sinReunion: 3, conReunion: 1 })
})

test('aviso y texto', () => {
  assert.equal(avisoSinReunion([con, sin]), '1 de 2 calificados sin reunión agendada (Prospekt no trae su fecha y hora)')
  assert.equal(avisoSinReunion([con]), '')
  assert.equal(avisoSinReunion([]), '')
  assert.equal(textoReunion(con), '10/12 09:30 · Llamada telefónica')
  assert.equal(textoReunion(sin), 'Sin reunión agendada')
})
