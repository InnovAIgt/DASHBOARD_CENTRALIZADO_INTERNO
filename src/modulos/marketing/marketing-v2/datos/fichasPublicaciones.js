// Canales de marketing · Redes sociales (17/12/2026): «cómo le fue a cada publicación» comparada con el promedio y
// «¿Cómo lanzar la próxima publicación?» (pestaña Publicaciones). Funciones puras, probadas con node --test.
//   · fichasPublicaciones: cada publicación con sus métricas y qué tan arriba o abajo quedó del promedio del grupo.
//   · comoLanzar: qué día, hora, largo de texto, llamado a la acción y hashtags le fueron mejor a las publicaciones.
import { numero, pct } from './calculos.js'
import { COLOR_RED, FORMATOS, MARCAS, REDES, tituloLimpio } from './redes.js'

const fechaCorta = (f) => (f ? `${f.slice(8, 10)}/${f.slice(5, 7)}` : '—')
const tasaDe = (p) => (p.alcance ? ((Number(p.interacciones) || 0) / p.alcance) * 100 : null)
const prom = (xs) => { const v = xs.filter((x) => x !== null && x !== undefined && !Number.isNaN(x)); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null }

/** Nivel de un valor contra el promedio: alto (≥ 1.5×), arriba (≥ 1×), abajo (≥ 0.5×) o bajo. */
export function nivel(v, promedio) {
  if (v === null || v === undefined || !promedio) return 'sin'
  const r = v / promedio
  return r >= 1.5 ? 'alto' : r >= 1 ? 'arriba' : r >= 0.5 ? 'abajo' : 'bajo'
}

const METRICAS = [
  { k: 'alcance', t: 'Alcance', v: (p) => Number(p.alcance) || 0, f: numero },
  { k: 'interacciones', t: 'Interacciones', v: (p) => Number(p.interacciones) || 0, f: numero },
  { k: 'tasa', t: 'Tasa', v: tasaDe, f: pct },
  { k: 'clics', t: 'Clics', v: (p) => (p.red === 'ig' ? null : Number(p.clics) || 0), f: numero },
  { k: 'comentarios', t: 'Comentarios', v: (p) => (p.comentarios == null ? null : Number(p.comentarios) || 0), f: numero },
  { k: 'compartidos', t: 'Compartidos', v: (p) => (p.compartidos == null ? null : Number(p.compartidos) || 0), f: numero },
  { k: 'guardados', t: 'Guardados', v: (p) => (p.guardados == null ? null : Number(p.guardados) || 0), f: numero },
]

/**
 * Publicadas, cada una con sus métricas contra el promedio del grupo y un puntaje (promedio de alcance, interacciones
 * y tasa, cada uno dividido entre su promedio; 100 = igual al promedio). Ordenadas de mejor a peor.
 */
export function fichasPublicaciones(pubs = []) {
  const ps = pubs.filter((p) => p.estado === 'publicada')
  const promedios = Object.fromEntries(METRICAS.map((m) => [m.k, prom(ps.map(m.v))]))
  const fichas = ps.map((p) => {
    const metricas = METRICAS.map((m) => { const v = m.v(p); return { k: m.k, t: m.t, v, txt: v === null ? '—' : m.f(v), prom: promedios[m.k], nivel: nivel(v, promedios[m.k]) } })
      .filter((m) => m.v !== null)
    const rel = ['alcance', 'interacciones', 'tasa'].map((k) => { const m = metricas.find((x) => x.k === k); return m && promedios[k] ? m.v / promedios[k] : null })
    const r = prom(rel)
    return { p, metricas, puntaje: r === null ? null : Math.round(r * 100) }
  }).sort((a, b) => (b.puntaje ?? -1) - (a.puntaje ?? -1) || (Number(b.p.alcance) || 0) - (Number(a.p.alcance) || 0))
  fichas.forEach((f, i) => { f.puesto = i + 1 })
  return { fichas, promedios }
}

/** Filas para el bloque «galeria» de la ventana de detalle (Detalle.jsx). */
export function filasGaleria(pubs = [], detalleDe = null) {
  return fichasPublicaciones(pubs).fichas.map((f) => ({
    img: f.p.imagen ?? '', red: f.p.red, c: MARCAS[f.p.marca]?.color ?? COLOR_RED[f.p.red],
    l: tituloLimpio(f.p.titulo), tip: f.p.titulo,
    sub: `${MARCAS[f.p.marca]?.corto ?? ''} · ${REDES[f.p.red] ?? f.p.red} · ${FORMATOS[f.p.formato] ?? f.p.formato ?? ''} · ${fechaCorta(f.p.fecha)}`,
    puesto: f.puesto, puntaje: f.puntaje,
    metricas: f.metricas.map((m) => ({ t: m.t, v: m.txt, nivel: m.nivel, tip: m.prom === null ? '' : `Promedio: ${m.k === 'tasa' ? pct(m.prom) : numero(Math.round(m.prom))}` })),
    ir: detalleDe ? detalleDe(f.p) : undefined,
  }))
}

/* ------------------------------------------------------------------ ¿Cómo lanzar la próxima publicación? */

const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']
const diaDe = (f) => (f ? new Date(`${f.slice(0, 10)}T12:00:00`).getDay() : null)
const franjaDe = (h) => (h == null ? null : h < 6 ? 'madrugada' : h < 12 ? 'manana' : h < 15 ? 'mediodia' : h < 19 ? 'tarde' : 'noche')
const FRANJAS = { manana: 'Mañana (6–12)', mediodia: 'Mediodía (12–15)', tarde: 'Tarde (15–19)', noche: 'Noche (19–24)', madrugada: 'Madrugada (0–6)' }
const largoDe = (t = '') => { const n = String(t).trim().length; return n < 80 ? 'corto' : n <= 220 ? 'medio' : 'largo' }
const LARGOS = { corto: 'Corto (menos de 80 letras)', medio: 'Medio (80 a 220)', largo: 'Largo (más de 220)' }
const RE_LLAMADO = /(escr[ií]b|whats|wa\.me|ll[aá]ma|cont[aá]ct|cotiz|m[aá]s info|inf[oó]rmate|link|enlace|clic|click|inbox|mensaje|dm\b|reserva|compra|adquiere|solicita|visita|aprovecha)/i
const RE_HASHTAG = /#[\p{L}\d_]+/u
const textoDe = (p) => String(p.texto ?? p.titulo ?? '')

/** Las 5 preguntas: cada una agrupa las publicaciones por una característica. */
export const DIMENSIONES = [
  { k: 'dia', t: 'Qué día', de: (p) => diaDe(p.fecha), nombre: (x) => DIAS[x], orden: [1, 2, 3, 4, 5, 6, 0] },
  { k: 'hora', t: 'A qué hora', de: (p) => franjaDe(p.hora), nombre: (x) => FRANJAS[x], orden: Object.keys(FRANJAS) },
  { k: 'largo', t: 'Qué tan largo el texto', de: (p) => largoDe(textoDe(p)), nombre: (x) => LARGOS[x], orden: Object.keys(LARGOS) },
  { k: 'llamado', t: 'Con llamado a la acción', de: (p) => (RE_LLAMADO.test(textoDe(p)) ? 'si' : 'no'), nombre: (x) => (x === 'si' ? 'Con llamado («escríbenos», «cotiza»…)' : 'Sin llamado'), orden: ['si', 'no'] },
  { k: 'hashtags', t: 'Con hashtags', de: (p) => (RE_HASHTAG.test(textoDe(p)) ? 'si' : 'no'), nombre: (x) => (x === 'si' ? 'Con hashtags (#)' : 'Sin hashtags'), orden: ['si', 'no'] },
]

/**
 * Para cada pregunta: sus opciones con publicaciones, alcance por publicación, tasa de interacción e «índice»
 * (100 = igual al promedio de todas; mitad alcance, mitad tasa). La ganadora necesita al menos 2 publicaciones.
 */
export function comoLanzar(pubs = []) {
  const ps = pubs.filter((p) => p.estado === 'publicada')
  const alcTodo = ps.reduce((n, p) => n + (Number(p.alcance) || 0), 0)
  const intTodo = ps.reduce((n, p) => n + (Number(p.interacciones) || 0), 0)
  const alcProm = ps.length ? alcTodo / ps.length : 0
  const tasaTodo = alcTodo ? (intTodo / alcTodo) * 100 : 0
  const dimensiones = DIMENSIONES.map((d) => {
    const grupos = new Map()
    for (const p of ps) { const x = d.de(p); if (x === null || x === undefined) continue; grupos.set(x, [...(grupos.get(x) ?? []), p]) }
    const opciones = d.orden.filter((x) => grupos.has(x)).map((x) => {
      const g = grupos.get(x)
      const alc = g.reduce((n, p) => n + (Number(p.alcance) || 0), 0)
      const int = g.reduce((n, p) => n + (Number(p.interacciones) || 0), 0)
      const ap = alc / g.length
      const tasa = alc ? (int / alc) * 100 : 0
      const partes = [alcProm ? ap / alcProm : null, tasaTodo ? tasa / tasaTodo : null].filter((v) => v !== null)
      return { k: x, l: d.nombre(x), n: g.length, alcProm: ap, tasa, indice: partes.length ? Math.round((partes.reduce((a, b) => a + b, 0) / partes.length) * 100) : 100, pubs: g }
    })
    const candidatas = opciones.filter((o) => o.n >= 2)
    const ganadora = (candidatas.length >= 2 ? candidatas : []).reduce((m, o) => (!m || o.indice > m.indice ? o : m), null)
    return { k: d.k, t: d.t, opciones, ganadora, sinHora: d.k === 'hora' && !opciones.length }
  })
  const receta = dimensiones.filter((d) => d.ganadora && d.ganadora.indice > 100)
    .map((d) => ({ k: d.k, t: d.t, l: d.ganadora.l, mas: d.ganadora.indice - 100 }))
  return { n: ps.length, alcProm, tasa: tasaTodo, dimensiones, receta }
}

/** Texto corto de la receta: «Martes · Tarde (15–19) · Texto corto». */
export function textoReceta(receta = []) {
  return receta.length ? receta.map((r) => r.l.replace(/\s*\(.*\)$/, '')).join(' · ') : 'Todavía no hay suficientes publicaciones para una receta'
}
