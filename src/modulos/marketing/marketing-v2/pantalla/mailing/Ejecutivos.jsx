// Canales de marketing · Mailing · libreta de correos de los ejecutivos (solo en este navegador).
// Desde el 15/12/2026, «Correos por corregir» y «Por comercial» usan el MISMO aviso dinámico (PorCorregir.jsx +
// avisoCorreo.js); el aviso anterior (vista previa simple y «Correo simple») se quitó. NUNCA se envía nada.

// Correos de ejecutivos que la persona escribió (solo en este navegador). Si no hay, se usa el de correos_usuarios.
const CLAVE_LIBRETA = 'mkv2-correos-ejecutivos'
export const leerLibreta = () => { try { return JSON.parse(localStorage.getItem(CLAVE_LIBRETA) || '{}') || {} } catch { return {} } }
export const guardarLibreta = (libreta) => { try { localStorage.setItem(CLAVE_LIBRETA, JSON.stringify(libreta)) } catch { /* solo en memoria */ } }
