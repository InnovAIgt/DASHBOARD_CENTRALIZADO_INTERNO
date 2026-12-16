/**
 * Canales de marketing · Mailing: ¿el ejecutivo ya CORRIGIÓ el correo? (decisiones de Keily, 15/12/2026;
 * docs/marketing/v2/MAILING.md, 4.5).
 *
 * Se detecta leyendo el Store de clientes (Cumplimiento, SOLO LECTURA): la cartera actual (contactos) y el historial de
 * cambios de correo (tabla historial). El mismo contacto = cliente (país + código) + cargo (GG, GF o GO): en el Store
 * hay exactamente un contacto por cliente y cargo.
 *
 * Un correo por corregir está:
 *  - CORREGIDO: ya no está en NINGÚN contacto de la cartera y el historial dice que se cambió por otro (fecha y autor
 *    del Store). Si el mismo correo sigue en otro contacto, sigue pendiente.
 *  - CONFIRMADO: además, el correo nuevo se entregó en una campaña enviada después del cambio.
 *  - QUITADO: se borró el correo y no se puso otro. NO cuenta como corregido: sigue en la lista para revisar.
 *  - El correo nuevo también rebotó (después del cambio): si el nuevo ya está «por corregir», el caso sigue con el
 *    correo nuevo (el viejo se cierra para no contarlo doble); si no, el viejo vuelve a «Pendiente» con esa nota.
 * Al correo corregido se le pone el cliente del historial (aunque ya no esté en la cartera), así deja de ser «sin
 * identificar». Funciones puras: se prueban con datos inventados (corregidos.test.js).
 */
import { separarCorreos } from '../clientes/cruce.js'
import { nombreEjecutivo } from '../clientes/reemplazoEjecutivos.js'

const iso = (v) => { const t = v instanceof Date ? v.getTime() : Date.parse(v); return Number.isFinite(t) ? new Date(t).toISOString() : null }
const clave = (c) => String(c ?? '').trim().toLowerCase()
const esRebote = (f) => f.estado === 'rebote_temporal' || f.estado === 'rebote_permanente'

/**
 * Historial (pais, codigo, cliente, ejecutivo, cargo, anterior, nuevo, creado_en, autor_nombre) → Map correo viejo →
 * cambios (el más reciente por contacto).
 */
export function indiceCorrecciones(historial = []) {
  const mapa = new Map()
  const orden = [...historial].sort((a, b) => String(iso(a.creado_en)).localeCompare(String(iso(b.creado_en))))
  for (const h of orden) {
    const despues = separarCorreos(h.nuevo)
    for (const viejo of separarCorreos(h.anterior)) {
      if (despues.includes(viejo)) continue
      const cambio = {
        pais: h.pais ?? '', codigo: String(h.codigo ?? ''), cliente: h.cliente ?? '', ejecutivo: nombreEjecutivo(h.ejecutivo ?? ''),
        cargo: String(h.cargo ?? '').toUpperCase(), nuevos: despues, fecha: iso(h.creado_en), autor: h.autor_nombre || null,
      }
      const porContacto = mapa.get(viejo) ?? new Map()
      porContacto.set(`${cambio.pais}|${cambio.codigo}|${cambio.cargo}`, cambio) // queda el más reciente
      mapa.set(viejo, porContacto)
    }
  }
  return new Map([...mapa].map(([k, m]) => [k, [...m.values()].sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)))]))
}

/**
 * Agrega «correccion» a las filas del detalle (correo + campaña) de los correos por corregir que ya cambiaron.
 * @param {object[]} filas filas del detalle YA cruzadas con la cartera (clientes / posibles)
 * @param {object[]} historial filas de CONSULTA_HISTORIAL_CORREOS
 * @param {(correo: string) => boolean} estaEnCartera ¿el correo sigue en algún contacto?
 * @param {Map<string, string>} correoDeEjecutivo nombre del ejecutivo → su correo (para el aviso de los «quitados»)
 */
export function aplicarCorrecciones(filas = [], historial = [], estaEnCartera = () => false, correoDeEjecutivo = new Map()) {
  if (!historial.length) return filas
  const indice = indiceCorrecciones(historial)
  const porCorreo = new Map()
  for (const f of filas) { const k = clave(f.correo); porCorreo.set(k, [...(porCorreo.get(k) ?? []), f]) }
  const porCorregir = (correo) => (porCorreo.get(correo) ?? []).some((f) => f.status === 'CORREGIR')

  const correcciones = new Map()
  for (const [correo, lista] of porCorreo) {
    if (!lista.some((f) => f.status === 'CORREGIR') || estaEnCartera(correo)) continue
    const cambios = indice.get(correo)
    if (!cambios?.length) continue
    const c = cambios[0]
    const nuevo = c.nuevos[0] ?? null
    let estado = 'corregido'
    let cerrado = true
    let confirmacion = null
    let reboto = null
    if (!nuevo) { estado = 'quitado'; cerrado = false }
    else {
      const despues = c.nuevos.flatMap((n) => porCorreo.get(n) ?? []).filter((f) => (f.fechaEnvio ?? '') > c.fecha)
        .sort((a, b) => String(a.fechaEnvio).localeCompare(String(b.fechaEnvio)))
      const r = despues.find(esRebote)
      const e = despues.find((f) => f.estado === 'entregado')
      if (r) {
        estado = 'nuevo_reboto'
        reboto = { campana_id: r.campana_id, fecha: r.fechaRebote ?? r.fechaEnvio }
        cerrado = c.nuevos.some(porCorregir) // el caso sigue con el correo nuevo
      } else if (e) { estado = 'confirmado'; confirmacion = { campana_id: e.campana_id, fecha: e.fechaEnvio } }
    }
    const empresas = cambios.map((x) => ({
      pais: x.pais, codigo: x.codigo, cliente: x.cliente, ejecutivo: x.ejecutivo, usuarioEjecutivo: '',
      correoEjecutivo: correoDeEjecutivo.get(x.ejecutivo) || null, cargos: [x.cargo], contactos: [], origen: 'historial',
    }))
    correcciones.set(correo, {
      correccion: { estado, cerrado, nuevo, nuevos: c.nuevos, fecha: c.fecha, autor: c.autor, cargo: c.cargo, cliente: c.cliente, codigo: c.codigo, pais: c.pais, ejecutivo: c.ejecutivo, contactos: cambios.length, confirmacion, reboto },
      empresas,
    })
  }
  if (!correcciones.size) return filas
  return filas.map((f) => {
    const x = correcciones.get(clave(f.correo))
    if (!x) return f
    const conCliente = Array.isArray(f.clientes) && f.clientes.length
    return { ...f, correccion: x.correccion, ...(Array.isArray(f.clientes) && !conCliente ? { clientes: x.empresas, posibles: [] } : {}) }
  })
}

/** Nombre del ejecutivo → su correo, a partir del índice de la cartera (cruce.js). */
export function correosDeEjecutivos(indice) {
  const m = new Map()
  for (const empresas of indice?.porCorreo?.values?.() ?? []) for (const e of empresas.values()) if (e.ejecutivo && e.correoEjecutivo && !m.has(e.ejecutivo)) m.set(e.ejecutivo, e.correoEjecutivo)
  return m
}
