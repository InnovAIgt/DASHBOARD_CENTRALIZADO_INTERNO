// Canales de marketing · Redes sociales · «HISTÓRICO» de Resumen (17/12/2026, pedido de David, idea del bot
// «RED — Meta Ads Intelligence»): elegir varios meses (no necesariamente seguidos) y ver Guatemala contra El Salvador
// mes a mes, cada país en su moneda (GT en Q, SV en US$), con alertas de cambios fuertes contra el mes anterior.
// Entrada: la respuesta de /api/marketing/redes/anio (la misma de «Año»), los leads de Prospekt y los no calificados
// por mes y país. Sin reclutamiento. Cálculos puros, probados con node --test.

export const PAISES_HIST = [
  { pais: 'GT', nombre: 'Guatemala', moneda: 'GTQ', color: '#3987e5' },
  { pais: 'SV', nombre: 'El Salvador', moneda: 'USD', color: '#3fcf8e' },
]

/**
 * Medidas del histórico. `inverso`: subir es malo (costo). `neutro`: subir o bajar no es bueno ni malo (inversión).
 * `dinero`: va en la moneda del país. `plural`: para escribir «subieron» o «subió».
 */
export const MEDIDAS_HIST = [
  { k: 'inversion', nombre: 'Inversión', dinero: true, neutro: true },
  { k: 'mensajes', nombre: 'Mensajes', plural: true },
  { k: 'costo', nombre: 'Costo por mensaje', dinero: true, inverso: true },
  { k: 'leads', nombre: 'Leads calificados', plural: true },
  { k: 'alcance', nombre: 'Alcance' },
  { k: 'publicaciones', nombre: 'Publicaciones', plural: true },
]

const num = (v) => Number(v) || 0

/** Gasto de una fila de anuncios en la moneda de su país (GT en Q con el monto original o el tipo de cambio). */
export function gastoLocal(a, tc) {
  if (a.pais !== 'GT') return num(a.gastado)
  if (a.moneda === 'GTQ') return num(a.gastado)
  if (a.monedaOriginal === 'GTQ' && a.gastadoOriginal != null) return num(a.gastadoOriginal)
  return tc ? num(a.gastado) * tc : num(a.gastado)
}

/** Un mes de un país: publicaciones, alcance, inversión (moneda local), mensajes, costo, leads y no calificados. */
export function mesDePais(anio, mes, pais, { leads = [], noCalificados = null, marca = '', red = '', tc = null } = {}) {
  const pasa = (x) => x.mes === mes && x.pais === pais && (!marca || x.marca === marca)
  const filas = (anio?.filas ?? []).filter((x) => pasa(x) && (!red || x.red === red))
  const ads = (anio?.anuncios ?? []).filter((a) => pasa(a) && !a.reclutamiento)
  const inversion = Math.round(ads.reduce((n, a) => n + gastoLocal(a, tc), 0) * 100) / 100
  const mensajes = ads.reduce((n, a) => n + num(a.mensajes), 0)
  const nl = leads.filter((l) => String(l.fecha ?? '').startsWith(mes) && l.pais === pais).length
  const nc = noCalificados?.[mes]?.[pais]
  return {
    mes, pais,
    publicaciones: filas.reduce((n, x) => n + num(x.publicaciones), 0),
    alcance: filas.reduce((n, x) => n + num(x.alcance), 0),
    inversion, mensajes,
    costo: mensajes > 0 ? inversion / mensajes : null,
    leads: nl,
    noCalificados: nc == null ? null : num(nc),
  }
}

/** Mes anterior en el calendario («2026-01» → «2025-12»). */
export function mesAntes(mes) {
  const [a, m] = String(mes).split('-').map(Number)
  return m === 1 ? `${a - 1}-12` : `${a}-${String(m - 1).padStart(2, '0')}`
}

/** Cambio en % (null si no hay base). */
export const cambioPct = (actual, antes) => (antes == null || actual == null || !(antes > 0) ? null : ((actual - antes) / antes) * 100)

/**
 * Tabla del histórico: por cada mes elegido (ordenados), un renglón por país con su cambio contra el mes anterior
 * del calendario (aunque no esté elegido, si está en los datos).
 */
export function historico(anio, meses = [], { paises = ['GT', 'SV'], ...op } = {}) {
  const disponibles = new Set(anio?.meses ?? [])
  const elegidos = [...new Set(meses)].filter((m) => disponibles.has(m)).sort()
  return elegidos.map((mes) => {
    const ant = disponibles.has(mesAntes(mes)) ? mesAntes(mes) : null
    return {
      mes,
      anterior: ant,
      paises: paises.map((p) => {
        const x = mesDePais(anio, mes, p, op)
        const y = ant ? mesDePais(anio, ant, p, op) : null
        return { ...x, cambio: Object.fromEntries(MEDIDAS_HIST.map((m) => [m.k, y ? cambioPct(x[m.k], y[m.k]) : null])) }
      }),
    }
  })
}

/** Umbral de alerta por medida (en %) y mínimo de datos para que un cambio cuente. */
const UMBRAL = { inversion: 30, mensajes: 30, costo: 25, leads: 30, alcance: 30, publicaciones: 40 }
const MINIMO = { mensajes: 20, leads: 5, publicaciones: 4 }

/**
 * Alertas: cambios fuertes contra el mes anterior, de los meses elegidos. Cada una: { mes, pais, k, pct, bien (true, false o null si es neutra), texto }.
 * Se ordenan por tamaño del cambio. Con pocos datos (p. ej. menos de 20 mensajes) no se alerta.
 */
export function alertasHistorico(filas = [], { nombreMes = (m) => m, maximo = 6 } = {}) {
  const out = []
  for (const f of filas) {
    for (const x of f.paises) {
      for (const m of MEDIDAS_HIST) {
        const pct = x.cambio?.[m.k]
        if (pct == null || Math.abs(pct) < UMBRAL[m.k]) continue
        const base = m.k === 'costo' ? x.mensajes : x[m.k]
        if (MINIMO[m.k === 'costo' ? 'mensajes' : m.k] && num(base) < MINIMO[m.k === 'costo' ? 'mensajes' : m.k]) continue
        const sube = pct > 0
        const bien = m.neutro ? null : m.inverso ? !sube : sube
        const verbo = m.plural ? (sube ? 'subieron' : 'bajaron') : sube ? 'subió' : 'bajó'
        const pais = PAISES_HIST.find((p) => p.pais === x.pais)?.nombre ?? x.pais
        out.push({ mes: f.mes, pais: x.pais, k: m.k, pct, bien,
          texto: `${pais} · ${nombreMes(f.mes)}: ${m.nombre.toLowerCase()} ${verbo} ${Math.round(Math.abs(pct))} % contra ${nombreMes(f.anterior)}` })
      }
    }
  }
  return out.sort((a, b) => Math.abs(b.pct) - Math.abs(a.pct)).slice(0, maximo)
}

/** Meses que se marcan al abrir: los últimos 3 con datos. */
export const mesesIniciales = (meses = [], n = 3) => [...meses].sort().slice(-n)
