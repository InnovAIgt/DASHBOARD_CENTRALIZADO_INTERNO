// Canales de marketing · Redes sociales · «Rendimiento de publicaciones» (15/12/2026, mockup v8). Solo cálculos para
// mostrar: no cambia el ranking, los leads estimados ni los totales (todo eso sigue en mejorPublicacion.js y
// redesLeads.js). Sin pantalla; se prueba con node --test.
import { porImpacto, pctClic, totalesDetalle } from './mejorPublicacion.js'

const num = (v) => Number(v) || 0
const UN_DIA = 86_400_000

/** Filtro de red de la sección (solo afecta a esta sección). */
export const REDES_FILTRO = [
  { id: 'todas', etiqueta: 'Todas' },
  { id: 'fb', etiqueta: 'Facebook' },
  { id: 'ig', etiqueta: 'Instagram' },
]
export const filtrarRed = (items = [], red = 'todas') => (red === 'fb' || red === 'ig' ? items.filter((p) => p.red === red) : items)

/**
 * Leads del mes para la fila «Total del mes» según la red elegida en la sección. Con «Todas»: los del mes exactos
 * (Prospekt), igual que siempre. Con una red: solo los que tienen estimada alguna publicación de esa red (un lead que
 * comparten FB e IG del mismo día cuenta en las dos).
 */
export function leadsDeRed(leadsMes = [], items = [], red = 'todas') {
  if (red !== 'fb' && red !== 'ig') return leadsMes
  const ids = new Set(items.filter((p) => p.red === red).map((p) => p.id))
  return leadsMes.filter((l) => l.estimada?.ids.some((id) => ids.has(id)))
}

/** Orden de la sección. «Leads» = el mismo orden por impacto de siempre. */
export const ORDENES = [
  { id: 'leads', etiqueta: 'Leads' },
  { id: 'clics', etiqueta: 'Clics' },
  { id: 'vistas', etiqueta: 'Vistas' },
]

/** Lista (ya con «leads», la de mejorDelMes) ordenada por leads, clics o vistas; en empate manda el impacto. */
export function ordenarPor(lista = [], criterio = 'leads') {
  if (criterio !== 'clics' && criterio !== 'vistas') return [...lista].sort(porImpacto)
  return [...lista].sort((a, b) => num(b[criterio]) - num(a[criterio]) || porImpacto(a, b))
}

/** Las 3 primeras según el criterio. */
export const top3 = (lista = [], criterio = 'leads') => ordenarPor(lista, criterio).slice(0, 3)

// [singular, plural] para la nota corta del encabezado.
const NOMBRE = { leads: ['lead', 'leads'], clics: ['clic', 'clics'], vistas: ['vista', 'vistas'], alcance: ['alcance', 'alcance'] }

/**
 * Nota de empate de la #1, corta para el encabezado («#1 empata en 1 lead con la #2 y gana por alcance»): si la #2 tiene
 * el mismo valor en el criterio, por qué gana la #1
 * (el desempate es el de siempre: leads → clics → alcance → la más reciente). null si no hay empate o el valor es 0.
 */
export function notaEmpate(ordenada = [], criterio = 'leads') {
  const [a, b] = ordenada
  if (!a || !b) return null
  const valor = num(a[criterio])
  if (!valor || valor !== num(b[criterio])) return null
  const desempate = ['leads', 'clics', 'alcance'].filter((c) => c !== criterio).find((c) => num(a[c]) !== num(b[c]))
  const por = desempate ? NOMBRE[desempate][1] : 'ser la más reciente'
  return `#1 empata en ${valor.toLocaleString('es-GT')} ${NOMBRE[criterio][valor === 1 ? 0 : 1]} con la #2 y gana por ${por}`
}

/**
 * Promedio del mes por publicación (de la lista que se está viendo). Vistas, alcance, interacciones y leads estimados:
 * total ÷ número de publicaciones. Clics: solo las de Facebook (Instagram no los da). % de clic: el del total del mes.
 */
export function promedioMes(lista = []) {
  const n = lista.length
  if (!n) return null
  const fb = lista.filter((p) => p.red === 'fb' && p.clics != null)
  const prom = (campo) => lista.reduce((s, p) => s + num(p[campo]), 0) / n
  return {
    n,
    vistas: prom('vistas'),
    alcance: prom('alcance'),
    interacciones: prom('interacciones'),
    leads: prom('leads'),
    clics: fb.length ? fb.reduce((s, p) => s + num(p.clics), 0) / fb.length : null,
    pctClic: totalesDetalle(lista).pctClic,
  }
}

const decimal = (v) => v.toLocaleString('es-GT', { maximumFractionDigits: 1 })

/**
 * Comparación con el promedio: { dir: 'arriba'|'abajo'|'igual', veces, texto }. null si falta el valor o el promedio.
 * Dentro de ±5 % cuenta como «en el promedio».
 */
export function comparar(valor, promedio) {
  if (valor == null || !Number.isFinite(Number(valor)) || !promedio) return null
  const veces = Number(valor) / promedio
  if (veces >= 1.05) return { dir: 'arriba', veces, texto: `▲ ${decimal(veces)}× el promedio del mes` }
  if (veces <= 0.95) return { dir: 'abajo', veces, texto: `▼ ${Math.round((1 - veces) * 100)} % bajo el promedio del mes` }
  return { dir: 'igual', veces, texto: '≈ en el promedio del mes' }
}

const PASOS = {
  vistas: 'Vistas',
  alcance: 'Alcance',
  interacciones: 'Interacciones',
  clics: 'Clics',
  leads: 'Leads (estimado)',
}

/**
 * Recorrido de una publicación (vistas → … → leads). Se saltan los pasos que Meta no da (clics de Instagram).
 * ancho = % del primer paso (para la barra); deAnterior = % del paso anterior (null si el anterior es 0).
 */
export function recorrido(p, pasos = ['vistas', 'alcance', 'interacciones', 'clics', 'leads']) {
  if (!p) return []
  const vivos = pasos.filter((id) => p[id] != null && !(id === 'clics' && p.red === 'ig'))
  const base = num(p[vivos[0]])
  return vivos.map((id, i) => {
    const valor = num(p[id])
    const anterior = i ? num(p[vivos[i - 1]]) : null
    return { id, etiqueta: PASOS[id], valor, ancho: base ? Math.min(100, (valor / base) * 100) : 0, deAnterior: anterior ? (valor / anterior) * 100 : null }
  })
}

/**
 * Interacciones desglosadas. valor null = Meta no lo da (se muestra «sin dato» o «no aplica»).
 * tasa = interacciones ÷ alcance × 100 (null sin alcance).
 */
export function interaccionesDe(p) {
  if (!p) return null
  return {
    total: num(p.interacciones),
    tasa: num(p.alcance) ? (num(p.interacciones) / num(p.alcance)) * 100 : null,
    partes: [
      { id: 'reacciones', etiqueta: 'Reacciones', valor: p.reacciones ?? null },
      { id: 'comentarios', etiqueta: 'Comentarios', valor: p.comentarios ?? null },
      { id: 'compartidos', etiqueta: 'Compartidos', valor: p.compartidos ?? null },
      // Facebook no tiene «guardados»: no aplica (no es un dato que falte).
      { id: 'guardados', etiqueta: 'Guardados', valor: p.guardados ?? null, noAplica: p.red === 'fb' },
    ],
  }
}

/** Texto normalizado para comparar piezas: sin emojis, signos ni espacios de más, en minúsculas. */
export const textoNormal = (t) => String(t ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
  .replace(/[^\p{L}\p{N}]+/gu, ' ').trim()

const LARGO_MIN = 12 // con menos letras, dos textos pueden coincidir por casualidad

/**
 * La misma pieza en la otra red: otra red, misma marca, mismo texto (normalizado) y publicada con ±1 día.
 * Si hay varias, la de fecha más cercana. null si no hay.
 */
export function mismaPieza(p, items = []) {
  const texto = textoNormal(p?.texto || p?.titulo)
  if (!p || texto.length < LARGO_MIN) return null
  const dia = (x) => Date.parse(`${String(x.fecha).slice(0, 10)}T12:00:00Z`)
  return items
    .filter((o) => o.id !== p.id && o.red !== p.red && o.marca === p.marca && o.estado === 'publicada'
      && Math.abs(dia(o) - dia(p)) <= UN_DIA && textoNormal(o.texto || o.titulo) === texto)
    .sort((a, b) => Math.abs(dia(a) - dia(p)) - Math.abs(dia(b) - dia(p)) || String(a.id).localeCompare(String(b.id)))[0] ?? null
}

/** Las 4 destacadas (o null en cada una si no hay). Vienen de mejorDelMes; aquí solo se arman para la pantalla. */
export const destacadas = (m) => [
  { id: 'clics', etiqueta: 'Más clics', pub: m?.masClics ?? null, campo: 'clics' },
  { id: 'alcance', etiqueta: 'Más alcance', pub: m?.masAlcance ?? null, campo: 'alcance' },
  { id: 'interacciones', etiqueta: 'Más interacciones', pub: m?.masInteracciones ?? null, campo: 'interacciones' },
  { id: 'peor', etiqueta: 'Requiere atención', pub: m?.peor ?? null, campo: 'leads' },
]

export { pctClic }
