// Canales de marketing · Redes sociales · LEAD CALIFICADO Y REUNIÓN (Parte 5, 08/12/2026).
// Según el ingeniero, «calificado» = el cliente agendó una reunión con fecha y hora. Prospekt manda fecha_agendada,
// hora_agendada y tipo_reunion (el servidor los pasa como lead.reunion). Aquí NO se cambia cómo se cuentan los
// calificados: solo se marca y se avisa cuáles vienen «sin reunión agendada». Sin pantalla ni red (node --test).

/** ¿El lead trae reunión con fecha Y hora? */
export const tieneReunion = (l) => Boolean(l?.reunion?.fecha && l?.reunion?.hora)

/** Conteo para el aviso: { total, sinReunion, conReunion }. */
export function resumenReunion(leads = []) {
  const sinReunion = leads.filter((l) => !tieneReunion(l)).length
  return { total: leads.length, sinReunion, conReunion: leads.length - sinReunion }
}

/** «N de M calificados sin reunión agendada», o '' si todos la tienen (o no hay leads). */
export function avisoSinReunion(leads = []) {
  const r = resumenReunion(leads)
  if (!r.total || !r.sinReunion) return ''
  return `${r.sinReunion} de ${r.total} ${r.total === 1 ? 'calificado' : 'calificados'} sin reunión agendada (Prospekt no trae su fecha y hora)`
}

/** Texto de la reunión para la lista y la ficha: «10/12 09:30 · Llamada telefónica» o «Sin reunión agendada». */
export function textoReunion(l) {
  if (!tieneReunion(l)) return 'Sin reunión agendada'
  const f = l.reunion.fecha
  return `${f.slice(8, 10)}/${f.slice(5, 7)} ${l.reunion.hora}${l.reunion.tipo ? ` · ${l.reunion.tipo}` : ''}`
}
