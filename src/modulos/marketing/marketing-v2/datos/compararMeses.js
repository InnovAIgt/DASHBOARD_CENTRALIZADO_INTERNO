// Canales de marketing · Redes sociales · VARIOS MESES en el Resumen (17/12/2026, pedido de Keily).
// Los meses se marcan en el filtro «Mes» (casillas). Con 1 mes el Resumen es el de siempre; con varios:
//   - las tarjetas de arriba suman los meses marcados y muestran cada mes con su ▲▼ (filasPorMes, totalesFilas);
//   - cada gráfica se vuelve un carrusel con un panel por mes (pantalla/redes/CompararMeses.jsx);
//   - «¿Qué marca va mejor?» lleva las alertas de cada marca en ese mes (alertasMarcaUnMes).
// Cálculos puros, probados con node --test.
import { cambioPct, mesAntes } from './historico.js'

/**
 * Mantiene juntos `meses` (casillas) y `mes` (el del detalle): si cambian las casillas, `mes` pasa al más reciente
 * marcado; si se elige un mes que no estaba marcado, queda solo ese. Nunca queda sin meses.
 */
export function ajustarMeses(f, cambio = {}) {
  const n = { ...f, ...cambio }
  const antes = (f.meses ?? []).join(',')
  if (cambio.meses && [...cambio.meses].sort().join(',') !== antes) {
    n.meses = [...new Set(cambio.meses)].filter(Boolean).sort()
    if (!n.meses.length) n.meses = [f.mes]
    n.mes = n.meses.at(-1)
  } else if (cambio.mes && !(n.meses ?? []).includes(cambio.mes)) {
    n.meses = [cambio.mes]
  }
  if (!n.meses?.length) n.meses = [n.mes]
  return n
}

/**
 * Un renglón por mes marcado (ordenados) con sus valores y su cambio contra el mes anterior del calendario (aunque no
 * esté marcado). calcular(mes) devuelve { clave: valor } o null si ese mes no tiene datos.
 */
export function filasPorMes(meses = [], calcular, claves = []) {
  return [...new Set(meses)].filter(Boolean).sort().map((mes) => {
    const x = calcular(mes) ?? {}
    const y = calcular(mesAntes(mes))
    return { mes, ...x, cambio: Object.fromEntries(claves.map((k) => [k, y && y[k] != null && x[k] != null ? cambioPct(x[k], y[k]) : null])) }
  })
}

/** Suma de los renglones por clave (los null no cuentan). costo = inversión ÷ mensajes del total, nunca el promedio de costos. */
export function totalesFilas(filas = [], claves = []) {
  const t = Object.fromEntries(claves.map((k) => [k, filas.reduce((n, f) => n + (Number(f[k]) || 0), 0)]))
  if ('inversion' in t) t.inversion = Math.round(t.inversion * 100) / 100
  if ('inversion' in t && 'mensajes' in t) t.costo = t.mensajes > 0 ? t.inversion / t.mensajes : null
  return t
}

/** Umbral (en %) y mínimo de datos para alertar en una marca (los mismos criterios que tenía el Histórico). */
const UMBRAL_MARCA = { alcance: 30, publicaciones: 40 }
const MINIMO_MARCA = { publicaciones: 4, alcance: 100 }
const NOMBRE = { alcance: { t: 'Alcance', plural: false }, publicaciones: { t: 'Publicaciones', plural: true } }
const num = (v) => Number(v) || 0

const miles = (n) => Math.round(n).toLocaleString('es-GT')

/**
 * Texto de una alerta. Con un cambio enorme (el mes anterior casi no tuvo, más de 3 veces) el % no dice nada
 * («87058 %»): se dice cuánto pasó de → a y cuántas veces más o menos.
 */
export function textoAlerta(k, antes, despues, pct, textoAnt = 'vs mes anterior') {
  const sube = pct > 0
  const nombre = NOMBRE[k]?.t ?? k
  const veces = antes > 0 ? despues / antes : null
  if (sube && veces != null && veces >= 3) return `${nombre}: de ${miles(antes)} a ${miles(despues)} (${veces >= 10 ? `${miles(veces)} veces más` : `${veces.toFixed(1).replace('.0', '')} veces más`}) ${textoAnt}`
  const verbo = NOMBRE[k]?.plural ? (sube ? 'subieron' : 'bajaron') : sube ? 'subió' : 'bajó'
  return `${nombre} ${verbo} ${Math.round(Math.abs(pct))} %: de ${miles(antes)} a ${miles(despues)} ${textoAnt}`
}

/**
 * Alertas de cada marca en UN mes: ese mes contra el mes anterior (si el mes está en curso, contra el mismo período).
 * actual/anterior = { marca: { publicaciones, alcance } }. textoAnt = «vs 1–16 nov» o «vs mes anterior».
 * Devuelve { marca: [{ k, pct, bien, antes, despues, texto }] }, de la más fuerte a la más suave, máximo `maximo` por marca.
 */
export function alertasMarcaUnMes(actual = {}, anterior = null, { textoAnt = 'vs mes anterior', maximo = 3 } = {}) {
  if (!anterior) return {}
  const out = {}
  for (const marca of Object.keys(actual)) {
    const x = actual[marca] ?? {}
    const y = anterior[marca] ?? {}
    const lista = []
    for (const k of ['publicaciones', 'alcance']) {
      const pct = num(y[k]) > 0 ? cambioPct(num(x[k]), num(y[k])) : null
      if (pct == null || Math.abs(pct) < UMBRAL_MARCA[k]) continue
      if (Math.max(num(x[k]), num(y[k])) < MINIMO_MARCA[k]) continue
      const sube = pct > 0
      lista.push({ k, pct, bien: sube, antes: num(y[k]), despues: num(x[k]), texto: textoAlerta(k, num(y[k]), num(x[k]), pct, textoAnt) })
    }
    out[marca] = lista.sort((a, b) => Math.abs(b.pct) - Math.abs(a.pct)).slice(0, maximo)
  }
  return out
}

/**
 * «¿Qué mes fue mejor?» en Rendimiento de publicaciones: por mes, publicaciones, leads (estimados por publicación),
 * vistas, clics, % clic (clics ÷ vistas de Facebook), alcance e interacciones, la mejor publicación del mes (la primera
 * de `lista`, ya ordenada por impacto) y cuál mes ganó (más leads; empate, más clics; luego alcance).
 */
export function resumenPorMes(lista = [], meses = []) {
  const filas = [...new Set(meses)].sort().map((mes) => {
    const pubs = lista.filter((p) => String(p.fecha).slice(0, 7) === mes)
    const fb = pubs.filter((p) => p.red === 'fb')
    const suma = (arr, k) => arr.reduce((n, p) => n + num(p[k]), 0)
    const vistasFb = suma(fb, 'vistas')
    return {
      mes, publicaciones: pubs.length, leads: suma(pubs, 'leads'), vistas: suma(pubs, 'vistas'), clics: suma(fb, 'clics'),
      pctClic: vistasFb > 0 ? (suma(fb, 'clics') / vistasFb) * 100 : null, alcance: suma(pubs, 'alcance'), interacciones: suma(pubs, 'interacciones'),
      mejor: pubs[0] ?? null,
    }
  })
  const ganador = [...filas].filter((f) => f.publicaciones > 0).sort((a, b) => b.leads - a.leads || b.clics - a.clics || b.alcance - a.alcance)[0]?.mes ?? null
  return { filas, ganador }
}
