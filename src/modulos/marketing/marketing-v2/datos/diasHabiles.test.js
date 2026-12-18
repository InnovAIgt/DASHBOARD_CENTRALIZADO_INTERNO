import { test } from 'node:test'
import assert from 'node:assert/strict'
import { avisoVencido, esHabil, horasHabilesEntre, puedeEnviar, sumarHorasHabiles, venceAviso } from './diasHabiles.js'

// Hora de Guatemala (UTC−6): «2027-01-08T09:00» local = 15:00 UTC.
const gt = (s) => Date.parse(`${s}:00-06:00`)
const enGt = (t) => new Date(t - 6 * 3_600_000).toISOString().slice(0, 16)

test('fines de semana y feriados no son hábiles', () => {
  assert.equal(esHabil(gt('2027-01-09T10:00')), false, 'sábado')
  assert.equal(esHabil(gt('2027-01-10T10:00')), false, 'domingo')
  assert.equal(esHabil(gt('2027-01-11T10:00')), true, 'lunes')
  assert.equal(esHabil(gt('2027-06-28T10:00'), 'GT'), false, '30 de junio trasladado al lunes 28 en GT')
  assert.equal(esHabil(gt('2027-06-28T10:00'), 'SV'), true, 'en SV el 28 de junio sí es hábil')
  assert.equal(esHabil(gt('2027-06-17T10:00'), 'SV'), false, 'Día del Padre en SV')
  assert.equal(esHabil(gt('2026-12-24T10:00'), 'GT'), true, 'medio día: hábil en la mañana')
  assert.equal(esHabil(gt('2026-12-24T14:00'), 'GT'), false, 'medio día: no hábil en la tarde')
})

test('el plazo de 24 h se salta el fin de semana', () => {
  assert.equal(enGt(sumarHorasHabiles(gt('2027-01-08T09:00'), 24)), '2027-01-11T09:00', 'viernes 9:00 → lunes 9:00')
  assert.equal(enGt(sumarHorasHabiles(gt('2027-01-12T09:00'), 24)), '2027-01-13T09:00', 'martes → miércoles')
  assert.equal(enGt(sumarHorasHabiles(gt('2027-01-09T10:00'), 24)), '2027-01-12T00:00', 'aviso en sábado: cuenta desde el lunes')
  assert.equal(enGt(sumarHorasHabiles(gt('2027-03-24T09:00'), 24, 'GT')), '2027-03-29T09:00', 'Semana Santa: miércoles → lunes')
  assert.equal(enGt(sumarHorasHabiles(gt('2026-12-23T15:00'), 24, 'GT')), '2026-12-28T03:00', 'Nochebuena medio día y Navidad')
})

test('horas hábiles entre dos fechas', () => {
  assert.equal(horasHabilesEntre(gt('2027-01-08T09:00'), gt('2027-01-11T09:00')), 24)
  assert.equal(horasHabilesEntre(gt('2027-01-08T09:00'), gt('2027-01-10T23:00')), 15, 'el fin de semana no cuenta')
  assert.equal(horasHabilesEntre(gt('2027-01-11T09:00'), gt('2027-01-08T09:00')), 0)
})

test('no se envía en día no hábil ni fuera del horario de 8 a. m. a 6 p. m.', () => {
  assert.equal(puedeEnviar(gt('2027-01-11T07:59')).ok, false, 'antes de las 8')
  assert.equal(puedeEnviar(gt('2027-01-11T08:00')).ok, true)
  assert.equal(puedeEnviar(gt('2027-01-11T17:59')).ok, true)
  assert.equal(puedeEnviar(gt('2027-01-11T18:00')).ok, false)
  assert.equal(puedeEnviar(gt('2027-01-09T10:00')).ok, false, 'sábado')
  assert.equal(puedeEnviar(gt('2027-11-02T10:00'), 'SV').ok, false, 'Día de los Difuntos en SV')
  assert.equal(puedeEnviar(gt('2027-11-02T10:00'), 'GT').ok, true)
})

test('plazo de 1 día hábil: vence el siguiente día hábil a la misma hora', () => {
  assert.equal(enGt(venceAviso(gt('2027-01-11T09:00'))), '2027-01-12T09:00', 'lunes 9:00 → martes 9:00')
  assert.equal(enGt(venceAviso(gt('2027-01-08T09:00'))), '2027-01-11T09:00', 'viernes 9:00 → lunes 9:00')
  assert.equal(enGt(venceAviso(gt('2027-01-11T19:30'))), '2027-01-13T08:00', 'después de las 6: cuenta desde el martes 8:00')
  assert.equal(enGt(venceAviso(gt('2027-01-09T10:00'))), '2027-01-12T08:00', 'sábado: cuenta desde el lunes 8:00')
  assert.equal(enGt(venceAviso(gt('2027-03-24T15:00'), 'GT')), '2027-03-29T15:00', 'Semana Santa')
  assert.equal(enGt(venceAviso(gt('2026-12-23T15:00'), 'GT')), '2026-12-28T15:00', 'el 24 es medio día: en la tarde no cuenta')
  assert.equal(enGt(venceAviso(gt('2026-12-23T10:00'), 'GT')), '2026-12-24T10:00', 'el 24 en la mañana sí')
  assert.equal(enGt(venceAviso(gt('2027-06-16T10:00'), 'SV')), '2027-06-18T10:00', 'Día del Padre en SV')
  assert.equal(avisoVencido(gt('2027-01-11T09:00'), gt('2027-01-12T09:30')), true)
  assert.equal(avisoVencido(gt('2027-01-08T09:00'), gt('2027-01-10T20:00')), false, 'el fin de semana no vence')
})
