/**
 * REGISTROS DE PRUEBA que NO deben salir en el dashboard (decisión de Keily, 15/12/2026; docs/marketing/v2/DECISIONES.md).
 *
 * En el Store de Contactos Clientes (Cumplimiento) y en las listas de Brevo quedaron datos de prueba (un ejecutivo, un
 * cliente y sus correos). NO se borra nada (Store y Brevo: solo lectura): el servidor los quita AL LEER, en dos puntos
 * centrales, así no salen en tarjetas, listados, Por comercial, Otros rebotes, conteos, avisos, resumen diario, CSV ni PDF:
 *   - leerSoloLectura() de cumplimiento.js  → toda lectura del Store (cartera, contactos, historial).
 *   - leerEventos() de mktSupabase.js       → todos los eventos de Brevo guardados (detalle, resumen, avisos, leads).
 *
 * Solo se ponen aquí cosas SEGURAS de ser prueba. Para agregar o quitar, edita las listas de abajo.
 * Los totales oficiales de Brevo por campaña (enviados, entregados, rebotes, tasa de entrega) NO cambian: vienen del
 * reporte de Brevo, que sí contó esos envíos.
 */

export const REGISTROS_PRUEBA = {
  // Ejecutivos de prueba del Store (se comparan sin tildes ni mayúsculas).
  ejecutivos: ['Ejecutivo Prueba Repetidos', 'Zoe Prueba Automatica'],
  // Códigos de cliente que empiezan así.
  prefijosCodigo: ['TEST-'],
  // Dominios de correo de prueba: «.local» no existe en internet y example.com/org/net están reservados para ejemplos.
  terminacionesDominio: ['.local'],
  dominios: ['example.com', 'example.org', 'example.net'],
  // Correos INTERNOS de RED (decisión de Keily, 16/12/2026): no cuentan en Mailing (envíos, entregas, rebotes, aperturas).
  // Solo aplica a los eventos y totales de Brevo, no a la cartera del Store. Si TODOS los destinatarios de un envío son
  // internos, el envío completo se trata como prueba (server/mailing/sinPruebas.js).
  dominiosInternos: ['red.com.gt', 'red.com.sv'],
  // Correos sueltos (en minúsculas), si hiciera falta alguno más.
  correos: [],
}

const normalizar = (t) => String(t ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim()

/** ¿Este correo es de prueba? */
export function esCorreoPrueba(correo, lista = REGISTROS_PRUEBA) {
  const c = String(correo ?? '').trim().toLowerCase()
  const at = c.lastIndexOf('@')
  if (at < 0) return false
  const dominio = c.slice(at + 1)
  return lista.correos.includes(c)
    || lista.terminacionesDominio.some((t) => dominio.endsWith(t))
    || lista.dominios.some((d) => dominio === d || dominio.endsWith(`.${d}`))
}

/** ¿Este correo no debe contar en Mailing? De prueba o interno de RED. */
export function esCorreoExcluido(correo, lista = REGISTROS_PRUEBA) {
  if (esCorreoPrueba(correo, lista)) return true
  const dominio = String(correo ?? '').trim().toLowerCase().split('@').at(-1)
  return String(correo ?? '').includes('@') && (lista.dominiosInternos ?? []).some((d) => dominio === d || dominio.endsWith(`.${d}`))
}

/** Un texto con uno o varios correos es de prueba si TODOS sus correos lo son (nunca se pierde un correo real). */
function campoDePrueba(texto, lista) {
  const correos = String(texto ?? '').split(/[\s,;]+/).filter((x) => x.includes('@'))
  return correos.length > 0 && correos.every((c) => esCorreoPrueba(c, lista))
}

export const esEjecutivoPrueba = (nombre, lista = REGISTROS_PRUEBA) => { const n = normalizar(nombre); return !!n && lista.ejecutivos.some((e) => normalizar(e) === n) }
export const esCodigoPrueba = (codigo, lista = REGISTROS_PRUEBA) => { const c = String(codigo ?? '').trim().toUpperCase(); return !!c && lista.prefijosCodigo.some((p) => c.startsWith(p.toUpperCase())) }

/** ¿Una fila del Store es de prueba? (ejecutivo, código de cliente o el correo del contacto / del cambio). */
export function esFilaPrueba(f, lista = REGISTROS_PRUEBA) {
  if (!f || typeof f !== 'object') return false
  return esEjecutivoPrueba(f.ejecutivo, lista) || esCodigoPrueba(f.codigo, lista)
    || ['email', 'anterior', 'nuevo'].some((k) => campoDePrueba(f[k], lista))
}

/** Filas del Store sin las de prueba. */
export const quitarPruebasStore = (filas, lista = REGISTROS_PRUEBA) => (Array.isArray(filas) ? filas.filter((f) => !esFilaPrueba(f, lista)) : filas)

/** Eventos de Brevo sin los de correos de prueba ni internos de RED. */
export const quitarPruebasEventos = (filas, lista = REGISTROS_PRUEBA) => (Array.isArray(filas) ? filas.filter((f) => !esCorreoExcluido(f?.correo, lista)) : filas)
