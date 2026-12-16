/**
 * Canales de marketing · Mailing: conexión SMTP de Brevo para los avisos a ejecutivos (decisión de Keily, 15/12/2026).
 *
 * Solo se usa desde server/mailing/avisos.js y SOLO si MAILING_AVISOS_MODO es «prueba» o «activo». En «apagado» este
 * archivo ni siquiera se carga. Usa una CLAVE SMTP de Brevo (solo sirve para enviar; no abre la cuenta).
 * Variables (solo servidor, sin VITE_): BREVO_SMTP_USUARIO y BREVO_SMTP_CLAVE. Nunca se escriben en registros.
 */

export const SMTP_SERVIDOR = 'smtp-relay.brevo.com'
export const SMTP_PUERTO = 587
export const SMTP_ESPERA_MS = 20_000

/**
 * Prepara la función que envía un correo por SMTP. Lanza un error (sin datos) si faltan las variables.
 * @returns {Promise<(m: {from: string, to: string[], cc?: string[], replyTo?: string, subject: string, html: string, text: string}) => Promise<{id: string|null}>>}
 */
export async function crearEnvioSmtp(env = process.env) {
  const usuario = String(env?.BREVO_SMTP_USUARIO ?? '').trim()
  const clave = String(env?.BREVO_SMTP_CLAVE ?? '').trim()
  if (!usuario || !clave) throw new Error('Falta configurar BREVO_SMTP_USUARIO o BREVO_SMTP_CLAVE en el servidor.')
  const { default: nodemailer } = await import('nodemailer')
  const transporte = nodemailer.createTransport({
    host: SMTP_SERVIDOR,
    port: SMTP_PUERTO,
    secure: false, // 587: empieza sin cifrar y exige STARTTLS
    requireTLS: true,
    auth: { user: usuario, pass: clave },
    connectionTimeout: SMTP_ESPERA_MS,
    greetingTimeout: SMTP_ESPERA_MS,
    socketTimeout: SMTP_ESPERA_MS,
  })
  return async (m) => {
    const r = await transporte.sendMail(m)
    return { id: r?.messageId ?? null }
  }
}
