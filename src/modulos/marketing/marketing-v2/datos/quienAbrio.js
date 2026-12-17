// Canales de marketing · Mailing · QUIÉN ABRIÓ Y QUIÉN HIZO CLIC en una campaña (17/12/2026, tarea de Keily:
// «Profundizar el análisis por campaña integrando la identidad del destinatario»). Cálculo puro, probado con node --test.
// Usa las filas del detalle por correo (server/mailing/detalle.js: eventos del webhook y del historial de Brevo, ya
// cruzadas con Cumplimiento en solo lectura). No pide nada nuevo a Brevo ni a Supabase.
//   - Grupos: «clic» (hizo clic), «abrio» (apertura registrada), «apple» (solo apertura automática de Apple: no es una
//     persona leyendo), «no» (entregado sin apertura). Los rebotes no entran: ya tienen su sección.
//   - Identidad: cliente exacto de Cumplimiento (cliente, país, ejecutivo, cargos) o «posible» por dominio, o sin
//     identificar.

export const GRUPOS_QA = {
  clic: { nombre: 'Hizo clic', corto: 'Clic' },
  abrio: { nombre: 'Abrió', corto: 'Abrió' },
  apple: { nombre: 'Solo apertura automática', corto: 'Apple' },
  no: { nombre: 'No abrió', corto: 'No abrió' },
}
const AUTOMATICAS = new Set(['apple_mpp', 'proxy_open'])
const cuenta = (e) => (Number.isFinite(Number(e.cantidad)) && e.cantidad !== null && Number(e.cantidad) > 0 ? Number(e.cantidad) : 1)
const primera = (lista) => lista.map((e) => e.fecha).filter(Boolean).sort()[0] ?? null

/** Grupo de una fila: clic > abrió > solo Apple > no abrió; null si rebotó (o no se entregó). */
export function grupoDe(f) {
  if (f.estado === 'rebote_temporal' || f.estado === 'rebote_permanente') return null
  if (f.clic === 'CLIC REGISTRADO') return 'clic'
  if (f.apertura === 'APERTURA REGISTRADA') return 'abrio'
  if (f.apertura === 'APERTURA AUTOMÁTICA' || f.aperturaApple) return 'apple'
  return 'no'
}

/** Identidad pública de una fila (sin datos de más): cliente(s) exacto(s), o posible por dominio, o sin identificar. */
export function identidadDe(f) {
  const ex = f.clientes ?? []
  if (ex.length) {
    return { tipo: 'exacta', cliente: [...new Set(ex.map((x) => x.cliente))].join(' · '), pais: [...new Set(ex.map((x) => x.pais).filter(Boolean))].join(' · '),
      ejecutivo: [...new Set(ex.map((x) => x.ejecutivo).filter(Boolean))].join(' · ') || null, cargos: [...new Set(ex.flatMap((x) => x.cargos ?? []))] }
  }
  const pos = f.posibles ?? []
  if (pos.length) return { tipo: 'posible', cliente: pos[0].cliente, pais: pos[0].pais ?? '', ejecutivo: pos[0].ejecutivo ?? null, cargos: [], otros: pos.length - 1 }
  return { tipo: 'ninguna', cliente: null, pais: '', ejecutivo: null, cargos: [] }
}

/**
 * Personas de una campaña: [{ correo, grupo, ...identidad, aperturas, primeraApertura, clics, primerClic, enlaces, fila }]
 * ordenadas (clic, abrió, Apple, no abrió; dentro, la más reciente arriba). Más conteos, empresas y ejecutivos.
 */
export function quienAbrio(filas = [], { porPersona = false } = {}) {
  let personas = []
  for (const f of filas) {
    const grupo = grupoDe(f)
    if (!grupo) continue
    const ev = f.eventos ?? []
    const op = ev.filter((e) => e.evento === 'opened')
    const ck = ev.filter((e) => e.evento === 'click')
    personas.push({
      correo: String(f.correo ?? '').toLowerCase(), grupo, ...identidadDe(f),
      aperturas: op.reduce((n, e) => n + cuenta(e), 0), primeraApertura: primera(op),
      automaticas: ev.filter((e) => AUTOMATICAS.has(e.evento)).length,
      clics: ck.reduce((n, e) => n + cuenta(e), 0), primerClic: primera(ck),
      enlaces: [...new Set([...ck.map((e) => e.url).filter(Boolean), ...(f.urlClic ? [f.urlClic] : [])])],
      fila: f,
    })
  }
  if (porPersona) personas = juntarPorPersona(personas)
  personas.sort((a, b) => ORDEN_GRUPO[a.grupo] - ORDEN_GRUPO[b.grupo] || String(b.primerClic ?? b.primeraApertura ?? '').localeCompare(String(a.primerClic ?? a.primeraApertura ?? '')) || a.correo.localeCompare(b.correo))
  const conteos = Object.fromEntries(Object.keys(GRUPOS_QA).map((g) => [g, personas.filter((p) => p.grupo === g).length]))
  // Empresas y ejecutivos (solo identidad exacta): cuántas personas abrieron (real) y cuántas hicieron clic.
  const sumar = (clave) => {
    const m = new Map()
    for (const p of personas.filter((x) => x.tipo === 'exacta' && x[clave])) {
      for (const k of String(p[clave]).split(' · ')) {
        const g = m.get(k) ?? { nombre: k, pais: p.pais, personas: 0, abrieron: 0, clics: 0 }
        g.personas++
        if (p.grupo === 'clic' || p.grupo === 'abrio') g.abrieron++
        if (p.grupo === 'clic') g.clics++
        m.set(k, g)
      }
    }
    return [...m.values()].filter((g) => g.abrieron > 0).sort((a, b) => b.clics - a.clics || b.abrieron - a.abrieron || a.nombre.localeCompare(b.nombre, 'es'))
  }
  const empresasClic = new Set(personas.filter((p) => p.grupo === 'clic' && p.tipo === 'exacta').map((p) => p.cliente))
  return {
    personas, conteos, total: personas.length,
    identificadas: personas.filter((p) => p.tipo === 'exacta').length,
    empresasConClic: empresasClic.size,
    empresas: sumar('cliente'), ejecutivos: sumar('ejecutivo'),
  }
}

const ORDEN_GRUPO = { clic: 0, abrio: 1, apple: 2, no: 3 }
/**
 * Detalle de un COMERCIAL (17/12/2026, opción B de Keily): la misma persona puede recibir varias campañas; se junta en
 * una sola fila con su mejor resultado y cuántas campañas recibió, abrió y en cuántas dio clic (campanas[]).
 */
export function juntarPorPersona(personas = []) {
  const m = new Map()
  const antes = (a, b) => (!a ? b : !b ? a : a < b ? a : b)
  for (const p of personas) {
    const id = p.fila?.campana_id ?? null
    const x = m.get(p.correo)
    if (!x) { m.set(p.correo, { ...p, filas: [p.fila], campanas: [{ id, grupo: p.grupo }] }); continue }
    if (ORDEN_GRUPO[p.grupo] < ORDEN_GRUPO[x.grupo]) x.grupo = p.grupo
    if (x.tipo !== 'exacta' && p.tipo === 'exacta') Object.assign(x, identidadDe(p.fila))
    x.aperturas += p.aperturas; x.clics += p.clics; x.automaticas += p.automaticas
    x.primeraApertura = antes(x.primeraApertura, p.primeraApertura); x.primerClic = antes(x.primerClic, p.primerClic)
    x.enlaces = [...new Set([...x.enlaces, ...p.enlaces])]
    x.filas.push(p.fila); x.campanas.push({ id, grupo: p.grupo })
  }
  return [...m.values()].map((x) => ({ ...x, fila: x.filas[0], recibio: x.campanas.length,
    abrioEn: x.campanas.filter((c) => c.grupo === 'clic' || c.grupo === 'abrio').length, clicEn: x.campanas.filter((c) => c.grupo === 'clic').length }))
}

/** Filtro de la tabla: grupo, texto (correo, cliente o ejecutivo) y solo identificados. */
export function filtrarPersonas(personas = [], { grupo = 'clic', texto = '', soloIdentificados = false } = {}) {
  const q = String(texto).trim().toLowerCase()
  return personas.filter((p) => (grupo === 'todos' || p.grupo === grupo) && (!soloIdentificados || p.tipo === 'exacta')
    && (!q || [p.correo, p.cliente, p.ejecutivo].some((x) => String(x ?? '').toLowerCase().includes(q))))
}
