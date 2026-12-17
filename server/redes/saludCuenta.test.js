// Pruebas de «Estado de la cuenta» (datos INVENTADOS).
import assert from 'node:assert/strict'
import test from 'node:test'
import { anuncioConProblema, cambioDeActividad, juntarEstados, leerEstadoCuenta, recomendacion } from './saludCuenta.js'

test('un cambio de la cuenta en limpio, con hora de Guatemala', () => {
  const c = cambioDeActividad({ event_type: 'update_campaign_budget', translated_event_type: 'Presupuesto de la campaña actualizado', event_time: '2026-11-12T18:30:00+0000',
    actor_name: 'Persona Inventada', object_name: 'Campaña de prueba', extra_data: '{"old_value":{"value":5000},"new_value":{"value":8000}}' })
  assert.equal(c.fecha, '2026-11-12 12:30')
  assert.equal(c.antes, '5000')
  assert.equal(c.despues, '8000')
  assert.equal(c.enCentavos, true)
  assert.equal(cambioDeActividad({ event_type: 'ad_review_approved' }).texto, 'ad review approved')
})

test('recomendación y anuncio con problemas', () => {
  const r = recomendacion({ type: 'BUDGET_LIMITED', body: 'Subí el presupuesto', opportunity_score_lift: 6, object_ids: ['1', '2'], url: 'javascript:x' })
  assert.deepEqual([r.texto, r.puntos, r.objetos, r.enlace], ['Subí el presupuesto', 6, 2, null])
  const p = anuncioConProblema({ id: 9, name: 'Anuncio X', effective_status: 'DISAPPROVED', campaign: { name: 'C' },
    issues_info: [{ error_summary: 'Texto con demasiadas promesas' }], ad_review_feedback: { global: { POLICY: 'Incumple la política' } } })
  assert.deepEqual(p.motivos, ['Texto con demasiadas promesas', 'Incumple la política'])
})

test('si Meta niega una parte, las otras siguen', async () => {
  const llamar = async (ruta) => {
    if (ruta.endsWith('/activities')) throw new Error('Falta el permiso ads_management en el token de Meta.')
    if (ruta.endsWith('/recommendations')) return { data: [{ recommendations: [{ type: 'X', body: 'Hacé algo' }] }] }
    return {}
  }
  const e = await leerEstadoCuenta({ cuentaId: '123', marca: 'gt', pais: 'GT', llamar, llamarTodo: async () => [{ id: 1, effective_status: 'WITH_ISSUES' }] })
  assert.ok(e.errores.cambios)
  assert.equal(e.recomendaciones.length, 1)
  assert.equal(e.problemas.length, 1)
  assert.equal(juntarEstados([e]).problemas[0].marca, 'gt')
})
