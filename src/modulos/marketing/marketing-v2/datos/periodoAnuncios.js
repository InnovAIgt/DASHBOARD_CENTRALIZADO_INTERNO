// Canales de marketing · Redes sociales · PERÍODO de varios meses (17/12/2026, pedido de Keily; idea del informe del
// bot «RED — Meta Ads Intelligence»). Con los meses marcados en el filtro «Mes»:
//   - Anuncios: total del período por país (cada país en su moneda), mes a mes y ranking de campañas del período
//     (🏆 la de más conversaciones, ⚡ la más eficiente). Una campaña que corrió en varios meses se suma en una sola.
//   - Resumen: «Hallazgos del período», frases calculadas con estos mismos números (sin inventar recomendaciones).
// Conversaciones = mensajes de la pauta. CTR = clics ÷ impresiones (sumando primero). Sin reclutamiento.
// Cálculos puros, probados con node --test.
import { cambioPct, gastoLocal, mesAntes, PAISES_HIST } from './historico.js'

const num = (v) => Number(v) || 0
const nombrePais = (p) => PAISES_HIST.find((x) => x.pais === p)?.nombre ?? p
export const monedaDePais = (p) => PAISES_HIST.find((x) => x.pais === p)?.moneda ?? 'USD'

/** Id de la campaña de una fila de /anuncios («ad-<campaña>-<marca>-<mes>»). */
export const idCampana = (a) => String(a?.id ?? '').split('-')[1] || String(a?.campana ?? '')

/** Filas de pauta de los meses (sin reclutamiento), con país, marca y tipo de la barra. */
export function anunciosDelPeriodo(anuncios = [], meses = [], { pais = '', marca = '', tipo = '' } = {}) {
  const ok = new Set(meses)
  return anuncios.filter((a) => ok.has(a.mes) && !a.reclutamiento && (!pais || a.pais === pais) && (!marca || a.marca === marca)
    && (!tipo || (a.tipo ?? a.campanaInfo?.tipo) === tipo))
}

/** Totales de un país: campañas, inversión (moneda del país), conversaciones, impresiones, clics, CTR y costo por conversación. */
export function totalesPais(filas = [], pais, tc = null) {
  const f = filas.filter((a) => a.pais === pais)
  const inversion = Math.round(f.reduce((n, a) => n + gastoLocal(a, tc), 0) * 100) / 100
  const mensajes = f.reduce((n, a) => n + num(a.mensajes), 0)
  const impresiones = f.reduce((n, a) => n + num(a.visualizaciones), 0)
  const clics = f.reduce((n, a) => n + num(a.clics), 0)
  const alcance = f.reduce((n, a) => n + num(a.alcance), 0) // personas alcanzadas (suma de campañas y meses)
  return {
    pais, moneda: monedaDePais(pais), campanas: new Set(f.map(idCampana)).size, inversion, mensajes, impresiones, clics, alcance,
    ctr: impresiones > 0 ? (clics / impresiones) * 100 : null, costo: mensajes > 0 ? inversion / mensajes : null,
  }
}

/** Mes a mes de un país: inversión, conversaciones y costo por conversación. */
export function porMesPais(anuncios = [], meses = [], pais, tc = null, filtros = {}) {
  return [...new Set(meses)].sort().map((mes) => ({ mes, ...totalesPais(anunciosDelPeriodo(anuncios, [mes], filtros), pais, tc) }))
}

/**
 * Ranking de campañas del período en un país: cada campaña (id + marca) suma sus meses. Orden: más conversaciones; en
 * empate, menor costo. masConv = la primera; masBarata = la de menor costo por conversación con al menos `minMensajes`.
 */
export function rankingCampanas(filas = [], pais, tc = null, { n = 5, minMensajes = 10 } = {}) {
  const grupos = new Map()
  for (const a of filas.filter((x) => x.pais === pais)) {
    const clave = `${idCampana(a)}|${a.marca ?? ''}`
    const g = grupos.get(clave) ?? { clave, campana: a.campana, marca: a.marca, meses: new Set(), inversion: 0, mensajes: 0, impresiones: 0, alcance: 0, clics: 0, miniatura: null, vistaPrevia: null, _img: -1 }
    g.meses.add(a.mes)
    const gasto = gastoLocal(a, tc)
    g.inversion += gasto
    g.mensajes += num(a.mensajes)
    g.impresiones += num(a.visualizaciones)
    g.clics += num(a.clics)
    g.alcance += num(a.alcance)
    if (a.miniatura && gasto >= g._img) { g._img = gasto; g.miniatura = a.miniatura; g.vistaPrevia = a.vistaPrevia ?? null }
    grupos.set(clave, g)
  }
  const todas = [...grupos.values()].map(({ _img, meses, ...g }) => ({
    ...g, meses: [...meses].sort(), inversion: Math.round(g.inversion * 100) / 100,
    costo: g.mensajes > 0 ? g.inversion / g.mensajes : null, ctr: g.impresiones > 0 ? (g.clics / g.impresiones) * 100 : null,
  }))
  const orden = [...todas].sort((a, b) => b.mensajes - a.mensajes || (a.costo ?? Infinity) - (b.costo ?? Infinity))
  const masConv = orden[0]?.mensajes > 0 ? orden[0] : null
  const masBarata = [...todas].filter((c) => c.mensajes >= minMensajes && c.costo != null).sort((a, b) => a.costo - b.costo)[0] ?? null
  return { lista: orden.slice(0, n), total: todas.length, masConv, masBarata, maxMensajes: Math.max(1, ...todas.map((c) => c.mensajes)) }
}

const dineroTxt = (v, moneda) => (v == null ? '—' : `${moneda === 'GTQ' ? 'Q' : 'US$'}${(Math.round(v * 100) / 100).toLocaleString('es-GT', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`)
const miles = (n) => Math.round(num(n)).toLocaleString('es-GT')
const pctSigno = (v) => `${v > 0 ? '+' : '−'}${Math.round(Math.abs(v))} %`

/**
 * Hallazgos del período, por país: el último mes marcado contra su mes anterior (conversaciones, inversión y costo),
 * el mejor mes, la mejor campaña y la más eficiente, y los leads calificados con su costo. Cada uno:
 * { pais, tono: 'bien' | 'mal' | 'info', icono, texto, titulo, grande, chico, detalle, ir? }. `texto` = la frase completa;
 * `grande`/`chico` = el número protagonista y su etiqueta; `detalle` = la frase corta con **negritas**; `ir` = a dónde
 * lleva el clic ({ mes } o { pestana }). Sin datos suficientes no se dice nada.
 */
export function hallazgosPeriodo({ anuncios = [], leads = [], meses = [], tc = null, paises = ['GT', 'SV'], filtros = {}, nombreMes = (m) => m } = {}) {
  const lista = [...new Set(meses)].sort()
  if (!lista.length) return []
  const ultimo = lista.at(-1)
  const antes = mesAntes(ultimo)
  const out = []
  for (const pais of paises) {
    const nom = nombrePais(pais)
    const mon = monedaDePais(pais)
    const a = totalesPais(anunciosDelPeriodo(anuncios, [ultimo], filtros), pais, tc)
    const b = totalesPais(anunciosDelPeriodo(anuncios, [antes], filtros), pais, tc)
    const mes1 = nombreMes(ultimo).split(' ')[0].toLowerCase()
    const mes0 = nombreMes(antes).split(' ')[0].toLowerCase()
    const pc = b.mensajes >= 20 ? cambioPct(a.mensajes, b.mensajes) : null
    if (pc != null && Math.abs(pc) >= 15) {
      const pi = b.inversion > 0 ? cambioPct(a.inversion, b.inversion) : null
      const conInv = pi == null || Math.abs(pi) < 5 ? ' con una inversión parecida' : pi < 0 ? ' con menos inversión' : ` con ${Math.round(pi)} % más inversión`
      out.push({ pais, tono: pc > 0 ? 'bien' : 'mal', icono: pc > 0 ? '📈' : '📉', titulo: 'Conversaciones', grande: pctSigno(pc), chico: `contra ${mes0}`,
        detalle: `En **${mes1}** ${pc > 0 ? 'subieron' : 'bajaron'} de **${miles(b.mensajes)}** a **${miles(a.mensajes)}**${conInv}.`, ir: { mes: ultimo },
        texto: `${nom}: en ${mes1} las conversaciones ${pc > 0 ? 'subieron' : 'bajaron'} ${Math.round(Math.abs(pc))} % contra ${mes0} (${miles(b.mensajes)} → ${miles(a.mensajes)})${conInv}.` })
    }
    const pk = a.costo != null && b.costo != null && b.mensajes >= 20 ? cambioPct(a.costo, b.costo) : null
    if (pk != null && Math.abs(pk) >= 20) {
      out.push({ pais, tono: pk < 0 ? 'bien' : 'mal', icono: pk < 0 ? '💸' : '⚠️', titulo: 'Costo por conversación', grande: pctSigno(pk), chico: pk < 0 ? 'más barato' : 'más caro',
        detalle: `En **${mes1}** ${pk < 0 ? 'bajó' : 'subió'} de **${dineroTxt(b.costo, mon)}** a **${dineroTxt(a.costo, mon)}**.`, ir: { mes: ultimo },
        texto: `${nom}: el costo por conversación ${pk < 0 ? 'bajó' : 'subió'} ${Math.round(Math.abs(pk))} % en ${mes1} (${dineroTxt(b.costo, mon)} → ${dineroTxt(a.costo, mon)}).` })
    }
    const filas = anunciosDelPeriodo(anuncios, lista, filtros)
    if (lista.length > 1) {
      const pm = porMesPais(anuncios, lista, pais, tc, filtros).filter((x) => x.mensajes > 0)
      const mejor = [...pm].sort((x, y) => y.mensajes - x.mensajes)[0]
      const nm = mejor ? nombreMes(mejor.mes).split(' ')[0] : ''
      if (mejor && pm.length > 1) out.push({ pais, tono: 'info', icono: '🗓️', titulo: 'Mejor mes', grande: nm.slice(0, 3), chico: `${miles(mejor.mensajes)} conversaciones`,
        detalle: `**${nm}**: **${miles(mejor.mensajes)}** conversaciones a **${dineroTxt(mejor.costo, mon)}** c/u.`, ir: { mes: mejor.mes }, texto: `${nom}: el mejor mes fue ${nombreMes(mejor.mes).split(' ')[0].toLowerCase()} con ${miles(mejor.mensajes)} conversaciones a ${dineroTxt(mejor.costo, mon)} c/u.` })
    }
    const r = rankingCampanas(filas, pais, tc)
    if (r.masConv) out.push({ pais, tono: 'bien', icono: '🏆', titulo: 'Campaña con más conversaciones', grande: miles(r.masConv.mensajes), chico: 'conversaciones',
      detalle: `**«${r.masConv.campana}»** a **${dineroTxt(r.masConv.costo, mon)}** c/u${r.masConv.alcance ? ` · ${miles(r.masConv.alcance)} personas alcanzadas` : ''}.`, ir: { pestana: 'anuncios' }, texto: `${nom}: la campaña con más conversaciones fue «${r.masConv.campana}» (${miles(r.masConv.mensajes)} a ${dineroTxt(r.masConv.costo, mon)} c/u).` })
    if (r.masBarata && r.masBarata.clave !== r.masConv?.clave) out.push({ pais, tono: 'bien', icono: '⚡', titulo: 'Campaña más eficiente', grande: dineroTxt(r.masBarata.costo, mon), chico: 'por conversación',
      detalle: `**«${r.masBarata.campana}»** con **${miles(r.masBarata.mensajes)}** conversaciones.`, ir: { pestana: 'anuncios' }, texto: `${nom}: la más eficiente fue «${r.masBarata.campana}»: ${dineroTxt(r.masBarata.costo, mon)} por conversación (${miles(r.masBarata.mensajes)} conversaciones).` })
    const t = totalesPais(filas, pais, tc)
    const nl = leads.filter((l) => l.pais === pais && lista.some((m) => String(l.fecha ?? '').startsWith(m))).length
    if (nl > 0 && t.inversion > 0) out.push({ pais, tono: 'info', icono: '🎯', titulo: 'Leads calificados de Redes', grande: miles(nl), chico: 'leads',
      detalle: `A **${dineroTxt(t.inversion / nl, mon)}** cada uno ${lista.length > 1 ? 'en el período' : `en ${mes1}`} (inversión ÷ leads).`, texto: `${nom}: ${miles(nl)} leads calificados de Redes ${lista.length > 1 ? 'en el período' : `en ${mes1}`}, a ${dineroTxt(t.inversion / nl, mon)} cada uno (inversión ÷ leads).` })
  }
  return out
}
