// Canales de marketing · Mailing: «Enviar aviso» a un ejecutivo (server/mailing/avisos.js). APAGADO por defecto:
// el servidor decide el modo (MAILING_AVISOS_MODO) y a quién va; aquí solo se pregunta el modo y se mandan el
// ejecutivo y los correos marcados, con el permiso de la clave de Marketing (datos/edicion.js).

import { olvidarPermiso, permisoActual } from './edicion.js'

const RUTA = '/api/marketing/mailing/avisos'
export const MODO_APAGADO = 'apagado'

let consulta = null // una sola consulta del modo por carga de página

/** Modo del servidor: 'apagado' | 'prueba' | 'activo'. Si no responde, 'apagado' (nunca se ofrece enviar). */
export function modoAvisos() {
  if (!consulta) {
    consulta = fetch(RUTA, { headers: { Accept: 'application/json' } })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => (['prueba', 'activo'].includes(d?.modo) ? d.modo : MODO_APAGADO))
      .catch(() => MODO_APAGADO)
  }
  return consulta
}

/** Pregunta de confirmación antes de enviar. */
export function textoConfirmar(n, ejecutivo, modo) {
  const base = `Vas a enviar ${n} ${n === 1 ? 'correo' : 'correos'} a ${ejecutivo}. ¿Seguro?`
  return modo === 'prueba' ? `${base}\n\nModo prueba: el aviso llega SOLO al correo de prueba, no al ejecutivo.` : base
}

/** Envía el aviso. Lanza un error con .status (401 = falta la clave de Marketing). */
export async function enviarAviso({ ejecutivo, tipo, correos }) {
  const p = permisoActual()
  if (!p) { const e = new Error('Falta la clave de Marketing.'); e.status = 401; throw e }
  const r = await fetch(RUTA, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ permiso: p.permiso, ejecutivo, tipo, correos }),
  })
  let datos = null
  try { datos = await r.json() } catch { /* sin JSON */ }
  if (r.status === 401) olvidarPermiso()
  if (!r.ok) { const e = new Error(datos?.error || `El servidor respondió HTTP ${r.status}.`); e.status = r.status; throw e }
  return datos
}
