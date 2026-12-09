// Canales de marketing · Redes sociales · «¿Qué publicación funcionó mejor este mes?» y «Detalle de cada publicación»
// (mockup_redes_v7). Sin pantalla ni red; se prueba con node --test.
//
// Impacto: más leads calificados; en empate, más clics; luego más alcance. Los leads de cada publicación son los
// ESTIMADOS que ya calcula datos/redesLeads.js (leadsDePublicacion): las publicaciones del mismo día y país comparten
// sus leads, así que la suma por publicación puede pasar del total del mes. Aquí no se cambia esa regla.
// «Aperturas» no existe en redes: se usan las vistas.
import { MARCAS } from './redes.js'

const num = (v) => Number(v) || 0
const UN_DIA = 86_400_000

/** ¿Se publicó hoy o ayer? Meta todavía no da todos sus números (puede tardar hasta 48 h). */
export const recienPublicada = (p, hoy) => Boolean(hoy && p?.fecha && Date.parse(`${hoy}T12:00:00Z`) - Date.parse(`${String(p.fecha).slice(0, 10)}T12:00:00Z`) < 2 * UN_DIA)

/** Comparador por impacto (de mayor a menor): leads → clics → alcance → más reciente. */
export const porImpacto = (a, b) => b.leads - a.leads || num(b.clics) - num(a.clics) || num(b.alcance) - num(a.alcance)
  || String(b.fecha).localeCompare(String(a.fecha)) || String(a.id).localeCompare(String(b.id))

/**
 * Publicadas con sus leads estimados, ordenadas por impacto, con «mejorDeMarca» en la mejor de cada marca.
 * leadsDe = (id) => número de leads estimados de esa publicación.
 */
export function publicacionesPorImpacto(items = [], leadsDe = () => 0) {
  const lista = items.filter((p) => p.estado === 'publicada').map((p) => ({ ...p, leads: num(leadsDe(p.id)) })).sort(porImpacto)
  const vistas = new Set()
  return lista.map((p) => { const mejor = !vistas.has(p.marca); vistas.add(p.marca); return { ...p, mejorDeMarca: mejor } })
}

/** La de más de un campo (en empate, la de más impacto). null si nadie tiene más de 0. */
const laDeMas = (lista, campo) => {
  const g = [...lista].sort((a, b) => num(b[campo]) - num(a[campo]) || porImpacto(a, b))[0]
  return g && num(g[campo]) > 0 ? g : null
}

/**
 * Resumen del mes: ganadora (#1), la mejor en cada cosa y el peor resultado.
 * Peor resultado = menos leads; en empate, menos alcance. No entran las recién publicadas (Meta aún no da sus números).
 * totalLeads = leads calificados de Redes del mes (exactos, Prospekt) para la frase «Trajo X de Y».
 */
export function mejorDelMes(items = [], leadsDe = () => 0, { hoy = null, totalLeads = 0 } = {}) {
  const lista = publicacionesPorImpacto(items, leadsDe)
  const ganadora = lista[0] ?? null
  const medibles = lista.filter((p) => !recienPublicada(p, hoy))
  const peor = medibles.length > 1 ? [...medibles].sort((a, b) => a.leads - b.leads || num(a.alcance) - num(b.alcance) || porImpacto(b, a))[0] : null
  return {
    lista,
    ganadora,
    ganaPor: !ganadora ? null : ganadora.leads > 0 ? 'leads' : num(ganadora.clics) > 0 ? 'clics' : 'alcance',
    totalLeads,
    frase: fraseGanadora(ganadora, totalLeads),
    masClics: laDeMas(lista, 'clics'),
    masAlcance: laDeMas(lista, 'alcance'),
    masInteracciones: laDeMas(lista, 'interacciones'),
    peor,
    maxLeads: Math.max(0, ...lista.map((p) => p.leads)),
  }
}

/** «Trajo X de Y leads calificados de Redes del mes (estimado)», o por qué gana si no hay leads. */
export function fraseGanadora(p, totalLeads = 0) {
  if (!p) return ''
  if (!totalLeads) return 'Todavía no hay leads calificados de Redes este mes: gana por clics (y, si empatan, por alcance).'
  if (!p.leads) return `Ninguna publicación tiene leads estimados este mes (${totalLeads} ${totalLeads === 1 ? 'lead calificado' : 'leads calificados'} de Redes sin publicación estimada): gana por clics.`
  return `Trajo ${p.leads} de ${totalLeads} leads calificados de Redes del mes (estimado: comparte los leads con las publicaciones de su mismo día).`
}

/** Texto corto de la marca y la red: «RED SV · FB». */
export const marcaRed = (p) => `${MARCAS[p.marca]?.corto ?? p.marca} · ${p.red === 'fb' ? 'FB' : 'IG'}`

/**
 * % de clic de una publicación: clics ÷ vistas × 100 (08/12/2026, tabla «Detalle de cada publicación»). null si es de
 * Instagram (Meta no da clics por publicación) o no tiene vistas.
 */
export const pctClic = (p) => (p?.red === 'ig' || !num(p?.vistas) || p?.clics == null ? null : (num(p.clics) / num(p.vistas)) * 100)

/**
 * Fila de total de la tabla: vistas y clics sumados; % de clic solo con las que dan clics (Facebook); leads = los del mes
 * exactos de Prospekt (no la suma de la columna: las publicaciones del mismo día comparten sus leads).
 */
export function totalesDetalle(lista = [], totalLeads = 0) {
  const conClic = lista.filter((p) => pctClic(p) !== null)
  const clics = conClic.reduce((n, p) => n + num(p.clics), 0)
  const vistasConClic = conClic.reduce((n, p) => n + num(p.vistas), 0)
  return { vistas: lista.reduce((n, p) => n + num(p.vistas), 0), clics, pctClic: vistasConClic ? (clics / vistasConClic) * 100 : null,
    leads: totalLeads, alcance: lista.reduce((n, p) => n + num(p.alcance), 0), interacciones: lista.reduce((n, p) => n + num(p.interacciones), 0) }
}
