// Canales de marketing · enlace directo a una parte del dashboard (15/12/2026).
// ?vista=mailing-corregidos abre Marketing → Mailing → «Correos por corregir» y baja a la sección «Corregidos».
// Lo usan el resumen diario a Marketing (botón «Ver en el dashboard») y MAILING_URL_DASHBOARD.
// No guarda nada en la base: solo deja la pestaña elegida en sessionStorage y quita el parámetro de la dirección.

export const VISTA_CORREGIDOS = 'mailing-corregidos'
const BANDERA = 'mkv2-ir-corregidos'

/** Dirección del dashboard con la vista (para los correos). '' si no hay base. */
export function urlVista(base, vista = VISTA_CORREGIDOS) {
  const b = String(base ?? '').trim()
  if (!b) return ''
  try { const u = new URL(b); u.searchParams.set('vista', vista); return u.toString() } catch { return '' }
}

/**
 * Lee ?vista= al abrir el portal. Si es una vista conocida, prepara las pestañas y devuelve la página del menú a abrir
 * ('marketing-v2'); si no, null. `sesion` y `ubicacion` se pueden cambiar en las pruebas.
 */
export function tomarVistaInicial({ ubicacion = globalThis.location, sesion = globalThis.sessionStorage, historia = globalThis.history } = {}) {
  let vista = ''
  try { vista = new URLSearchParams(ubicacion?.search ?? '').get('vista') ?? '' } catch { return null }
  if (vista !== VISTA_CORREGIDOS) return null
  try {
    sesion?.setItem('mkv2-pestana', 'mailing')
    sesion?.setItem('mkv2-mailing', 'corregir')
    sesion?.setItem(BANDERA, '1')
  } catch { /* sin sessionStorage */ }
  try {
    const u = new URL(ubicacion.href)
    u.searchParams.delete('vista')
    historia?.replaceState(historia.state, '', u.pathname + u.search + u.hash)
  } catch { /* sin historial */ }
  return 'marketing-v2'
}

/** true una sola vez si hay que bajar a la sección «Corregidos». */
export function tomarDesplazarCorregidos(sesion = globalThis.sessionStorage) {
  try {
    if (sesion?.getItem(BANDERA) !== '1') return false
    sesion.removeItem(BANDERA)
    return true
  } catch { return false }
}
