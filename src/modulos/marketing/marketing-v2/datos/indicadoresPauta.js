// Canales de marketing · Redes sociales · INDICADORES DE PAUTA del Resumen (16/12/2026): CTR, CTR enlaces, costo por clic,
// CPM y frecuencia. De Meta solo llegan NÚMEROS CRUDOS (gasto, impresiones, alcance, clics y clics al enlace;
// server/redes/pauta.js): aquí se suma primero y se divide al final; nunca se promedian porcentajes. Sin pantalla ni red.
import { pct } from './calculos.js'
import { dinero } from './redes.js'

const usd = (v) => dinero(v, 'USD')
const dividir = (a, b, por = 1) => (Number(b) > 0 ? (Number(a) / Number(b)) * por : null)

/** mejor: 'alto' = más es mejor; 'bajo' = menos es mejor. Sin dato, valor = null (la pantalla dice «—»). */
export const INDICADORES = [
  { id: 'ctr', nombre: 'CTR', corto: 'clic en el anuncio', color: '#4fb3ff', mejor: 'alto', formato: (v) => `${v.toFixed(2)} %`, valor: (x) => dividir(x.clics, x.impresiones, 100),
    formula: 'todos los clics ÷ impresiones (ctr de Meta)',
    significa: 'De cada 100 veces que se mostró el anuncio, cuántas recibió un clic de cualquier tipo: en la foto, en «ver más», en «me gusta» o en el enlace. Más alto = el anuncio llama más la atención.' },
  { id: 'ctrEnlace', nombre: 'CTR enlaces', corto: 'clic al enlace', color: '#4cc3a2', mejor: 'alto', formato: (v) => `${v.toFixed(2)} %`, valor: (x) => dividir(x.clicsEnlace, x.impresiones, 100),
    formula: 'clics en el enlace ÷ impresiones (inline_link_click_ctr de Meta)',
    significa: 'De cada 100 veces que se mostró el anuncio, cuántas terminaron en un clic al enlace o al botón (por ejemplo, «Enviar mensaje»). Más alto = más gente dio el siguiente paso.' },
  { id: 'cpc', nombre: 'Costo por clic', corto: 'CPC', color: '#f0c44a', mejor: 'bajo', formato: usd, valor: (x) => dividir(x.gastado, x.clics),
    formula: 'gasto ÷ todos los clics (cpc de Meta)',
    significa: 'Cuánto costó, en promedio, cada clic en el anuncio. Más bajo = cada clic sale más barato.' },
  { id: 'cpm', nombre: 'CPM', corto: 'por 1,000 vistas', color: '#b3a8ff', mejor: 'bajo', formato: usd, valor: (x) => dividir(x.gastado, x.impresiones, 1000),
    formula: 'gasto ÷ impresiones × 1,000 (cpm de Meta)',
    significa: 'Cuánto cuesta que el anuncio se muestre 1,000 veces. Más bajo = mostrarse sale más barato.' },
  { id: 'frecuencia', nombre: 'Frecuencia', corto: 'veces por persona', color: '#ff7ab8', mejor: 'bajo', formato: (v) => v.toFixed(2), valor: (x) => dividir(x.impresiones, x.alcance),
    formula: 'impresiones ÷ personas alcanzadas (frequency de Meta)',
    significa: 'Cuántas veces vio el anuncio, en promedio, cada persona. Si sube mucho, la misma gente lo está viendo de más y conviene cambiar el anuncio o ampliar el público.' },
]

/** Con menos impresiones que esto, una campaña no se elige como la mejor ni la peor (pocos datos). */
export const MIN_IMPRESIONES = 1000

const CAMPOS = ['gastado', 'impresiones', 'clics', 'clicsEnlace']
/**
 * Suma de conteos (null si no hay ninguno). El ALCANCE no se suma: la misma persona puede estar en las dos cuentas, así que
 * con más de una queda en null y la frecuencia sale «—» (se ve por país).
 */
export function sumar(lista = []) {
  const con = lista.filter(Boolean)
  if (!con.length) return null
  return { ...Object.fromEntries(CAMPOS.map((k) => [k, con.reduce((n, x) => n + (Number(x[k]) || 0), 0)])), alcance: con.length === 1 ? con[0].alcance : null }
}

const valorDe = (ind, x) => (x ? ind.valor(x) : null)
export const texto = (ind, v) => (v === null || v === undefined ? '—' : ind.formato(v))

/** Cambio contra el período anterior: {pct, dir, bueno}. null si falta alguno de los dos. */
export function cambio(ind, ahora, antes) {
  if (ahora === null || antes === null || !antes) return null
  const p = ((ahora - antes) / antes) * 100
  if (Math.abs(p) < 0.5) return { pct: 0, dir: 'igual', bueno: null, texto: 'igual' }
  return { pct: p, dir: p > 0 ? 'sube' : 'baja', bueno: (p > 0) === (ind.mejor === 'alto'), texto: `${p > 0 ? '▲' : '▼'} ${pct(Math.abs(p))}` }
}

/**
 * Todo lo del panel de un indicador: valor del mes y del período anterior, por país, ranking de campañas (de la mejor a
 * la peor; las de pocos datos al final, sin medalla) y por semana. d = respuesta de /api/marketing/redes/pauta.
 */
export function detalleIndicadorPauta(ind, d) {
  // Si un país no se pudo leer, no hay total: sería incompleto. Igual con el período anterior.
  const fallo = d.paises.some((p) => p.error)
  const valor = fallo ? null : valorDe(ind, sumar(d.paises.map((p) => p.actual)))
  const completo = !fallo && d.paises.every((p) => p.anterior || !p.actual)
  const anterior = completo ? valorDe(ind, sumar(d.paises.map((p) => p.anterior))) : null
  const orden = (a, b) => (ind.mejor === 'alto' ? b.valor - a.valor : a.valor - b.valor)
  const campanas = d.campanas.map((c) => ({ ...c, valor: ind.valor(c), pocos: c.impresiones < MIN_IMPRESIONES })).filter((c) => c.valor !== null)
  const buenas = campanas.filter((c) => !c.pocos).sort(orden)
  const ranking = [...buenas, ...campanas.filter((c) => c.pocos).sort(orden)]
  // Por semana: juntas; la frecuencia (y si falta un país), una barra por país.
  const conDatos = [...new Set(d.semanas.map((s) => s.pais))]
  const porPais = conDatos.length > 1 && ind.id === 'frecuencia'
  const semanas = [...new Set(d.semanas.map((s) => s.desde))].sort().flatMap((desde) => {
    const q = d.semanas.filter((s) => s.desde === desde)
    return (porPais ? q.map((x) => [x]) : [q]).map((g) => ({ desde, hasta: g[0].hasta, pais: porPais || fallo ? g[0].pais : '', valor: ind.valor(sumar(g)) }))
  })
  return {
    valor, anterior, cambio: cambio(ind, valor, anterior),
    paises: d.paises.map((p) => { const v = valorDe(ind, p.actual); const a = valorDe(ind, p.anterior); return { pais: p.pais, valor: v, anterior: a, cambio: cambio(ind, v, a) } }),
    ranking: ranking.map((c) => ({ ...c, marca: buenas.length < 2 ? '' : c === buenas[0] ? 'mejor' : c === buenas.at(-1) ? 'peor' : '' })),
    semanas,
    // Frecuencia con dos cuentas: no hay total (Meta no dice cuántas personas se repiten entre ellas).
    sinTotal: ind.id === 'frecuencia' && !fallo && d.paises.filter((p) => p.actual).length > 1,
  }
}
