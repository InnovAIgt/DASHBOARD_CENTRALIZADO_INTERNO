// «💰 Promocionada» en Publicaciones (17/12/2026, pedido de David): qué publicaciones orgánicas se promocionaron
// con pauta y cuánto se invirtió en ellas.
// Cada fila de anuncios (por campaña, marca y mes) trae `publicacion` = la publicación de Facebook que usa su anuncio
// de mayor gasto (effective_object_story_id). Esa publicación es la de id «fb-<publicacion>» en /publicaciones.
// Límite: una publicación por fila de campaña (si una campaña usa varias, solo se liga la de mayor gasto).
// Sin reclutamiento (no es marketing). Instagram no se liga: Meta da el id de la publicación de Facebook.

/** Map «id de publicación» → { gastado, mensajes, clics, alcance, moneda, costo, tipos, campanas[] }. */
export function pautaPorPublicacion(anuncios = []) {
  const mapa = new Map()
  for (const a of anuncios) {
    if (!a?.publicacion || a.reclutamiento) continue
    const id = `fb-${a.publicacion}`
    const x = mapa.get(id) ?? { gastado: 0, mensajes: 0, clics: 0, alcance: 0, moneda: a.moneda, tipos: [], campanas: [] }
    x.gastado += Number(a.gastado) || 0
    x.mensajes += Number(a.mensajes) || 0
    x.clics += Number(a.clics) || 0
    x.alcance += Number(a.alcance) || 0
    if (a.tipo && !x.tipos.includes(a.tipo)) x.tipos.push(a.tipo)
    x.campanas.push(a)
    mapa.set(id, x)
  }
  for (const x of mapa.values()) {
    x.costo = x.mensajes > 0 ? x.gastado / x.mensajes : null
    x.campanas.sort((a, b) => (Number(b.gastado) || 0) - (Number(a.gastado) || 0))
  }
  return mapa
}

/** Las publicaciones con su pauta (`p.pauta`). Las que no se promocionaron quedan igual. */
export function conPauta(items = [], mapa = new Map()) {
  if (!mapa.size) return items
  return items.map((p) => (mapa.has(p.id) ? { ...p, pauta: mapa.get(p.id) } : p))
}

/** Resumen: cuántas se promocionaron, inversión y mensajes (en la moneda en que vengan). */
export function resumenPauta(items = []) {
  const prom = items.filter((p) => p.pauta)
  return {
    promocionadas: prom.length,
    total: items.length,
    gastado: prom.reduce((n, p) => n + p.pauta.gastado, 0),
    mensajes: prom.reduce((n, p) => n + p.pauta.mensajes, 0),
  }
}
