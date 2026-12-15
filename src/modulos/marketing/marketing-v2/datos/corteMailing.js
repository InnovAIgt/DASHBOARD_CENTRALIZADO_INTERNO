// Canales de marketing · Mailing · CORTE DEL 1 DE NOVIEMBRE DE 2026 (decisión de Keily, 15/12/2026; DECISIONES.md).
// Todo Mailing trabaja SOLO con las campañas lanzadas (fecha de envío, hora de Guatemala) desde INICIO_MAILING:
//   - campañas: las de antes no se muestran ni se cuentan (las programadas a futuro sí entran);
//   - detalle por correo: solo las filas de esas campañas;
//   - leads: solo los asignados a alguna de esas campañas. Los «sin campaña» y los de campañas viejas NO cuentan.
// No se borra nada: los datos siguen en Brevo, Prospekt y el servidor. Para mover el corte, basta cambiar la fecha.
// Sin pantalla ni red; se prueba con node --test.
import { diaGuatemala } from './calculos.js'

/** Primer día (hora de Guatemala) de las campañas que cuenta Mailing. */
export const INICIO_MAILING = '2026-11-01'

/** ¿La campaña se lanzó desde el inicio? Sin fecha no se puede saber: no entra. */
export const desdeInicio = (c) => { const dia = diaGuatemala(c?.fecha); return Boolean(dia) && dia >= INICIO_MAILING }

/** Campañas lanzadas desde el inicio. */
export const recortarCampanas = (campanas = []) => campanas.filter(desdeInicio)

/** Ids (número) de las campañas que quedan. */
export const idsDe = (campanas = []) => new Set(campanas.map((c) => Number(c.id)))

/** Detalle por correo: solo las filas de las campañas que quedan (ids = idsDe(campañas recortadas)). */
export function recortarDetalle(detalle, ids) {
  if (!detalle || !Array.isArray(detalle.filas)) return detalle
  return { ...detalle, filas: detalle.filas.filter((f) => ids.has(Number(f.campana_id))) }
}

/**
 * Leads: solo los asignados (exacta o estimada) a alguna campaña que queda. Del grupo de un lead se quitan las
 * campañas viejas; si no le queda ninguna, el lead no cuenta. Los «sin campaña» nunca cuentan.
 */
export function recortarLeads(filas = [], ids) {
  return filas.flatMap((x) => {
    if (x.atribucion === 'sin_campana') return []
    const campanas = (x.campanas ?? []).filter((id) => ids.has(Number(id)))
    return campanas.length ? [{ ...x, campanas }] : []
  })
}
