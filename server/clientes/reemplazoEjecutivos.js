/**
 * REEMPLAZO DE EJECUTIVOS (decisión de Keily, 15/12/2026; docs/marketing/v2/DECISIONES.md).
 *
 * Para un ejecutivo que ya no está en la empresa y cuyos clientes atiende otra persona, mientras el Store de
 * Contactos Clientes (Cumplimiento) no los reasigne. NO cambia nada en Cumplimiento ni en el Store (solo lectura):
 * el servidor cambia el nombre al leer, así que en TODAS las pantallas de Mailing (Correos por corregir, Por
 * comercial, listados, ventana del ejecutivo, aviso, CSV y PDF) sale el ejecutivo nuevo.
 *
 *  - El nombre se compara sin tildes, sin mayúsculas y sin espacios de más («Londono» = «Londoño»).
 *  - Si el ejecutivo nuevo ya tenía clientes propios, todo se junta bajo su nombre (una sola tarjeta).
 *  - El correo del ejecutivo nuevo sale SOLO de «correo» de aquí abajo (nunca el del ejecutivo anterior ni el de la
 *    cartera). Vacío = «Para» sale vacío en la ventana y el envío en modo «activo» no sale («Falta el correo del
 *    ejecutivo»).
 *
 * PUNTO CENTRAL: aplicarReemplazoFilas() corre dentro de leerSoloLectura() (cumplimiento.js), por donde pasa TODA
 * lectura de Cumplimiento (cartera, contactos, coincidencia exacta y por dominio, historial del Store). Así cualquier
 * camino que arme el nombre del ejecutivo (Correos por corregir, Por comercial, avisos, resumen diario, recordatorio,
 * CSV y PDF) ya recibe el nombre nuevo. Leads (Prospekt) usa nombreEjecutivo() con la misma lista.
 *
 * Para QUITAR un reemplazo (cuando el Store ya reasignó los clientes): borra su bloque { … } de la lista.
 */

export const REEMPLAZOS_EJECUTIVOS = [
  {
    de: 'Alexandra Londoño Rubio', // ya no trabaja en la empresa (15/12/2026)
    a: 'Eduardo Méndez',
    // ↓↓↓ Correo de Eduardo Méndez, entre las comillas. Es el que tiene en Cumplimiento (correos_usuarios), confirmado
    // por Keily el 15/12/2026. Vacío = «Para» sale vacío y en modo «activo» no se envía.
    correo: 'emendez@red.com.sv',
  },
]

/**
 * CORREOS FIJOS DE EJECUTIVOS (Keily, 18/12/2026): para ejecutivos que en Cumplimiento (correos_usuarios) todavía no
 * tienen correo. Solo se usan si el Store NO trae correo: si algún día lo trae, gana el del Store.
 * Para agregar uno: copia una línea { nombre, correo }. El nombre se compara sin tildes ni mayúsculas.
 */
export const CORREOS_EJECUTIVOS = [
  { nombre: 'Cesar Augusto Renderos Escamilla', correo: 'crenderos@red.com.sv' },
  { nombre: 'Jorge Mariano Serrano Henriquez', correo: 'jserrano@red.com.sv' },
]

/** Correo fijo de un ejecutivo ('' si no está en la lista o no parece un correo). */
export function correoFijoDe(nombre, correos = CORREOS_EJECUTIVOS) {
  const n = normalizarNombre(nombre)
  if (!n) return ''
  return correoReemplazo(correos.find((x) => normalizarNombre(x.nombre) === n))
}

/** Nombre comparable: sin tildes, minúsculas, un solo espacio. */
export const normalizarNombre = (t) => String(t ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim()

/** Reemplazo que corresponde a un nombre (el anterior o el nuevo), o null. */
export function reemplazoDe(nombre, lista = REEMPLAZOS_EJECUTIVOS) {
  const n = normalizarNombre(nombre)
  if (!n) return null
  return lista.find((r) => normalizarNombre(r.de) === n || normalizarNombre(r.a) === n) ?? null
}

/** Nombre que se muestra: el nuevo si hay reemplazo; si no, el mismo. */
export const nombreEjecutivo = (nombre, lista = REEMPLAZOS_EJECUTIVOS) => reemplazoDe(nombre, lista)?.a ?? nombre

/** Correo limpio del reemplazo ('' si está vacío o no parece un correo). */
export const correoReemplazo = (r) => { const c = String(r?.correo ?? '').trim().toLowerCase(); return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(c) ? c : '' }

/**
 * Filas de contactos de Cumplimiento (pais, codigo, cliente, ejecutivo, usuario_ejecutivo, correo_ejecutivo, …):
 * las del ejecutivo anterior y las del nuevo quedan con el nombre nuevo y el correo de aquí (nunca el anterior).
 */
export function aplicarReemplazoContactos(filas = [], lista = REEMPLAZOS_EJECUTIVOS) {
  if (!lista.length) return filas
  return filas.map((f) => {
    const r = reemplazoDe(f.ejecutivo, lista)
    return r ? { ...f, ejecutivo: r.a, usuario_ejecutivo: '', correo_ejecutivo: correoReemplazo(r) } : f
  })
}

/** Columnas de Cumplimiento que llevan el NOMBRE de un ejecutivo (quien atiende o quien hizo un cambio en el Store). */
export const COLUMNAS_NOMBRE = ['ejecutivo', 'autor_nombre']

/**
 * Cualquier fila leída de Cumplimiento: cambia el nombre en las columnas de ejecutivo y autor; si cambió «ejecutivo»,
 * borra el usuario y pone SOLO el correo del reemplazo (nunca el del ejecutivo anterior).
 */
export function aplicarReemplazoFilas(filas = [], lista = REEMPLAZOS_EJECUTIVOS, correos = CORREOS_EJECUTIVOS) {
  if ((!lista.length && !correos.length) || !Array.isArray(filas)) return filas
  return filas.map((f) => {
    if (!f || typeof f !== 'object') return f
    let out = f
    for (const col of COLUMNAS_NOMBRE) {
      if (!(col in f)) continue
      const r = reemplazoDe(f[col], lista)
      if (!r) continue
      out = { ...out, [col]: r.a }
      if (col === 'ejecutivo') {
        if ('usuario_ejecutivo' in f) out.usuario_ejecutivo = ''
        if ('correo_ejecutivo' in f) out.correo_ejecutivo = correoReemplazo(r)
      }
    }
    // Correo fijo (CORREOS_EJECUTIVOS) solo si el Store no trae ninguno.
    if ('correo_ejecutivo' in out && !String(out.correo_ejecutivo ?? '').trim()) {
      const c = correoFijoDe(out.ejecutivo, correos)
      if (c) out = { ...out, correo_ejecutivo: c }
    }
    return out
  })
}

/** Cartera [{ejecutivo, pais, clientes}]: cambia el nombre y junta las filas del mismo ejecutivo y país. */
export function aplicarReemplazoCartera(filas = [], lista = REEMPLAZOS_EJECUTIVOS) {
  if (!lista.length) return filas
  const juntas = new Map()
  for (const f of filas) {
    const ejecutivo = nombreEjecutivo(f.ejecutivo, lista)
    const k = `${ejecutivo}|${f.pais}`
    const antes = juntas.get(k)
    juntas.set(k, antes ? { ...antes, clientes: antes.clientes + (Number(f.clientes) || 0) } : { ...f, ejecutivo })
  }
  return [...juntas.values()].sort((a, b) => String(a.ejecutivo).localeCompare(String(b.ejecutivo), 'es') || String(a.pais).localeCompare(String(b.pais)))
}
