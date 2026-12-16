// Canales de marketing · Mailing · RESULTADOS POR CAMPAÑA, país y mes, y CARGO REAL de cada persona (16/12/2026).
//   Envío   = un correo masivo de Brevo (lo que Brevo llama «campaña»).
//   Campaña = uno o más envíos del mismo mes con el mismo tema, dirigidos a un segmento (cargo + sector) con un objetivo.
// El grupo sale del NOMBRE del envío: se le quitan el cargo, el sector y el día; lo que queda es la campaña. Si alguno
// queda mal, se corrige en AGRUPAR_A_MANO. Los totales son los de Brevo (se suma primero y se divide al final); las
// personas y el país salen del detalle por correo (cartera de Cumplimiento). Sin pantalla ni red; node --test.
import { CARGO_DATA_RED, CARGOS, CARGOS_TODOS, normalizar, porcentaje, semaforoEntrega, SIN_CLASIFICAR } from '../../../../../server/mailing/reglas.js'
import { cumpleEstado, diaGuatemala, empresasDe, sumarTotales } from './calculos.js'
import { objetivoDeCampana } from './objetivo.js'

/** Correcciones a mano: número de envío en Brevo → nombre de la campaña a la que pertenece. Ej.: { 99: 'Dashboard de rondas' } */
export const AGRUPAR_A_MANO = {}

// ---------------- Cargo real de la persona (cartera) ----------------

export const GRUPOS_CARGO = [
  { id: 'GG', nombre: 'Gerente General' },
  { id: 'GF', nombre: 'Gerente Financiero' },
  { id: 'GO', nombre: 'Gerente de Operaciones' },
  { id: 'varios', nombre: 'Más de un cargo' },
  { id: 'datared', nombre: 'DATA RED · fuera de cartera' },
  { id: 'fuera', nombre: 'No está en la cartera' },
  { id: 'otro', nombre: 'Otro cargo' },
]
export const NOMBRE_GRUPO_CARGO = Object.fromEntries(GRUPOS_CARGO.map((g) => [g.id, g.nombre]))

/** Grupo de UNA fila (correo + campaña): cada correo cae en uno solo, así nada se duplica. */
export function grupoCargo(fila, campana) {
  if (!fila?.clientes?.length) return campana?.cargo === CARGO_DATA_RED ? 'datared' : 'fuera'
  const suyos = new Set(fila.clientes.flatMap((e) => e.cargos ?? []))
  const de = CARGOS.filter((c) => suyos.has(c))
  return de.length > 1 ? 'varios' : de[0] ?? 'otro'
}

const contar = (filas, estado) => filas.filter((f) => cumpleEstado(f, estado)).length

/** Análisis por cargo destinatario, por persona: mismos campos que porCargo() (calculos.js). Suma = filas del detalle. */
export function porCargoPersona(filas = [], campanas = []) {
  const porId = new Map(campanas.filter((c) => c.estado === 'enviada').map((c) => [Number(c.id), c]))
  const grupos = new Map(GRUPOS_CARGO.map((g) => [g.id, []]))
  for (const f of filas) { const c = porId.get(Number(f.campana_id)); if (c) grupos.get(grupoCargo(f, c)).push(f) }
  return GRUPOS_CARGO.filter((g) => grupos.get(g.id).length).map((g) => {
    const q = grupos.get(g.id)
    const entregados = contar(q, 'entregado')
    const aperturas = contar(q, 'apertura')
    const clics = contar(q, 'clic')
    return {
      cargo: g.id, nombre: g.nombre, campanas: new Set(q.map((f) => Number(f.campana_id))).size, enviados: q.length, entregados, aperturas, clics,
      reboteTemporal: contar(q, 'rebote_temporal'), rebotePermanente: contar(q, 'rebote_permanente'),
      tasas: { entrega: porcentaje(entregados, q.length), apertura: porcentaje(aperturas, entregados), clic: porcentaje(clics, entregados) },
      semaforo: semaforoEntrega(entregados, q.length),
    }
  })
}

/**
 * Envíos cuyo nombre no dice el cargo: si fueron a la cartera (80 % o más) y cada uno de los tres cargos es al menos el
 * 20 % de sus destinatarios, iban a los tres. Lo elegido a mano siempre gana.
 */
export function conCargoPorDestinatarios(campanas = [], filas = []) {
  const sin = new Set(campanas.filter((c) => c.cargo === SIN_CLASIFICAR).map((c) => Number(c.id)))
  if (!sin.size || !filas.length) return campanas
  const q = new Map()
  for (const f of filas) if (sin.has(Number(f.campana_id))) q.set(Number(f.campana_id), [...(q.get(Number(f.campana_id)) ?? []), f])
  return campanas.map((c) => {
    const suyas = q.get(Number(c.id))
    if (!suyas) return c
    const enCartera = suyas.filter((f) => f.clientes?.length)
    const tiene = (cargo) => enCartera.filter((f) => f.clientes.some((e) => e.cargos?.includes(cargo))).length
    const todos = enCartera.length >= suyas.length * 0.8 && CARGOS.every((x) => tiene(x) >= enCartera.length * 0.2)
    return todos ? { ...c, cargoSugerido: CARGOS_TODOS, cargo: CARGOS_TODOS, cargoPorDestinatarios: true } : c
  })
}

// ---------------- De envíos a campañas ----------------

const MESES = 'enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre'
const SECTORES = [
  ['Comercio y distribución', /comercio(\s+y\s+distribuci[oó]n(es)?)?/i],
  ['Industria', /industrias?\b/i],
  ['Inmobiliaria y condominios', /inmobiliarias?(\s+y\s+condominios?)?/i],
  ['Personas naturales', /personas?\s+naturales?/i],
  ['Servicios', /servicios?\b/i],
  ['Seguridad', /seguridad/i],
  ['Gobierno e instituciones', /gobiernos?(\s+e\s+instituciones(\s+p[uú]blicas)?)?/i],
  ['Transporte y logística', /transportes?(\s+y\s+log[ií]stica)?/i],
  ['Construcción', /construcci[oó]n/i],
]
const CARGO_EN_NOMBRE = [/G\.\s?G\.\s?F\.\s?O\.?/gi, /\bgerente\s+(general|financiero|finaciero|operativo|de\s+finanzas|finanzas|de\s+operaciones|operaciones)\b/gi, /\bG\.\s?[GFO]\b\.?/g, /-\s*G[GFO]\s*(?=-)/g]
const limpio = (t) => t.replace(/\s+/g, ' ').replace(/^[\s\-–·]+|[\s\-–·]+$/g, '').trim()

/** Tema y sector de un envío según su nombre. tema '' = el nombre solo traía cargo y sector. */
export function temaDeEnvio(c) {
  const nombre = String(c?.nombre ?? '')
  // Regla oficial «001-GG-SEGURIDAD-Asunto»: el tema es el asunto.
  if (c?.codigo && c?.sector) return { tema: limpio(nombre.split('-').slice(3).join('-')) || nombre, sector: SECTORES.find(([, p]) => p.test(c.sector))?.[0] ?? c.sector }
  let t = CARGO_EN_NOMBRE.reduce((x, p) => x.replace(p, ' '), nombre)
  // El sector solo se busca donde el nombre termina en el cargo («… Industria- G.G.F.O»): en otros puede ser parte del tema.
  let sector = null
  if (/G\.\s?G\.\s?F\.\s?O/i.test(nombre)) for (const [s, p] of SECTORES) if (p.test(t)) { sector = s; t = t.replace(p, ' '); break }
  t = limpio(t.replace(new RegExp(`\\b(${MESES})\\s+\\d{1,2}\\b`, 'gi'), '$1'))
  if (new RegExp(`^(${MESES})$`, 'i').test(t)) t = `Gerentes ${t.toLowerCase()}`
  return { tema: t, sector }
}

/** País de una fila según su cliente: 'GT' | 'SV' | 'ambos' | '' (no está en la cartera). */
export function paisDeFila(fila) {
  const p = [...new Set(empresasDe(fila).empresas.map((e) => e.pais).filter(Boolean))]
  return p.length > 1 ? 'ambos' : p[0] ?? ''
}

function resultado(filas) {
  const entregados = contar(filas, 'entregado')
  return { enviados: filas.length, entregados, entrega: porcentaje(entregados, filas.length), semaforo: semaforoEntrega(entregados, filas.length) }
}

/** El objetivo de la campaña: el confirmado por Marketing o, si no hay, el que más se repite entre sus envíos. */
function objetivoDe(envios) {
  const o = envios.map((c) => objetivoDeCampana(c))
  const lista = o.some((x) => x.estado === 'confirmado') ? o.filter((x) => x.estado === 'confirmado') : o
  const n = new Map()
  for (const x of lista) n.set(x.objetivo, (n.get(x.objetivo) ?? 0) + 1)
  const objetivo = [...n].sort((a, b) => b[1] - a[1])[0][0]
  return { objetivo, estado: lista.find((x) => x.objetivo === objetivo).estado }
}

/**
 * Campañas del mes (envíos agrupados), la más reciente primero. campanas = envíos de Brevo ya filtrados; filas = detalle
 * por correo (null si no está: sin personas ni países).
 */
export function agruparCampanas(campanas = [], filas = null, aMano = AGRUPAR_A_MANO) {
  const envios = campanas.filter((c) => c.estado === 'enviada').sort((a, b) => Date.parse(a.fecha) - Date.parse(b.fecha))
    .map((c) => ({ c, dia: diaGuatemala(c.fecha) ?? '', ...temaDeEnvio(c), ...(aMano[c.id] ? { tema: aMano[c.id] } : {}) }))
  // «Seguridad- G.G.F.O»: no trae tema; va con los del mismo día y cargo.
  for (const e of envios) if (!e.tema) e.tema = envios.find((x) => x.tema && x.dia === e.dia && x.c.cargo === e.c.cargo)?.tema || e.c.nombre
  const grupos = new Map()
  for (const e of envios) { const k = `${e.dia.slice(0, 7)}|${normalizar(e.tema)}`; grupos.set(k, [...(grupos.get(k) ?? []), e]) }
  const porEnvio = new Map()
  for (const f of filas ?? []) porEnvio.set(Number(f.campana_id), [...(porEnvio.get(Number(f.campana_id)) ?? []), f])
  return [...grupos].map(([clave, lista]) => {
    const suyos = lista.map((e) => e.c)
    const q = filas ? suyos.flatMap((c) => porEnvio.get(Number(c.id)) ?? []) : null
    const cargos = CARGOS.filter((x) => suyos.some((c) => c.cargo === x || c.cargo === CARGOS_TODOS))
    const marca = suyos.every((c) => c.cargo === CARGO_DATA_RED) ? 'DATA RED' : ''
    // DATA RED va a contactos fuera de la cartera: no se les pone país.
    const paisDe = (f) => (marca && !f.clientes?.length ? '' : paisDeFila(f))
    const dePais = (p) => (q ? resultado(q.filter((f) => paisDe(f) === p)) : null)
    const sinPais = q ? q.filter((f) => !['GT', 'SV'].includes(paisDe(f))) : []
    return {
      clave, nombre: lista[0].tema, mes: clave.slice(0, 7), desde: lista[0].dia, hasta: lista.at(-1).dia, ...objetivoDe(suyos),
      marca, cargos, sectores: [...new Set(lista.map((e) => e.sector).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'es')),
      envios: lista.map((e) => ({ ...e.c, sectorEnvio: e.sector })).reverse(), totales: sumarTotales(suyos),
      personas: q ? new Set(q.map((f) => f.correo)).size : null, paises: { GT: dePais('GT'), SV: dePais('SV') }, sinPais: q ? resultado(sinPais) : null,
      porCargo: q ? porCargoPersona(q, suyos) : [],
    }
  }).sort((a, b) => b.hasta.localeCompare(a.hasta) || b.totales.enviados - a.totales.enviados)
}

/** «GG, GF y GO · 8 sectores» · «DATA RED» · «Sin definir». */
export function textoSegmento(g) {
  if (g.marca) return g.marca
  const cargos = g.cargos.length > 1 ? `${g.cargos.slice(0, -1).join(', ')} y ${g.cargos.at(-1)}` : g.cargos[0] ?? 'Sin definir'
  return [cargos, g.sectores.length === 1 ? g.sectores[0] : g.sectores.length ? `${g.sectores.length} sectores` : ''].filter(Boolean).join(' · ')
}
