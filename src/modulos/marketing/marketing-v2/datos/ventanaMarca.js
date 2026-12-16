// Canales de marketing · Redes sociales · ventana de una MARCA (15/12/2026, mockup_redes_resumen_clic_marca): lo que se ve
// depende del clic: un día, una semana o todo el mes. Sin pantalla ni red; se prueba con node --test.
// Metas y conteos salen de tablaSemanal (publicacionesSemana.js): aquí no se cambia ninguno.
import { META_PUBLICACIONES_MES, publicacionesDeColumna, tablaSemanal } from './publicacionesSemana.js'
import { totalesDetalle } from './mejorPublicacion.js'
import { leadsDePublicacion } from './redesLeads.js'
import { gruposDelDia } from './diaPublicaciones.js'

const num = (v) => Number(v) || 0
const diaDe = (p) => Number(String(p.fecha).slice(8, 10))
const porFecha = (a, b) => String(a.fecha).slice(0, 10).localeCompare(String(b.fecha).slice(0, 10))
  || String(a.horaMinuto ?? a.hora ?? '').localeCompare(String(b.horaMinuto ?? b.hora ?? '')) || String(a.id).localeCompare(String(b.id))

/**
 * La marca en el mes: hechas de 14, estado y sus columnas (semanas 1–4 y flotantes).
 * diasQuedan = días después de hoy (null si el mes ya cerró o no ha empezado); situacion = 'cerrado' | 'en_curso' | 'futuro'.
 */
export function marcaDelMes(items, mes, hoy, marca) {
  const f = tablaSemanal(items, mes, hoy, [marca]).filas[0]
  const [a, m] = mes.split('-').map(Number)
  const ultimo = new Date(Date.UTC(a, m, 0)).getUTCDate()
  const mesHoy = String(hoy ?? '').slice(0, 7)
  const situacion = mes === mesHoy ? 'en_curso' : mes < mesHoy ? 'cerrado' : 'futuro'
  const columnas = [...f.semanas.map((s) => ({ ...s, id: s.n, titulo: `Semana ${s.n}`, corto: `S${s.n}` })),
    ...(f.flotantes ? [{ ...f.flotantes, id: 'flot', titulo: 'Flotantes', corto: 'Flot.', faltan: Math.max(0, f.flotantes.meta - f.flotantes.hechas) }] : [])]
  return { marca, hechas: f.hechas, meta: META_PUBLICACIONES_MES, faltan: f.faltan, atrasada: f.atrasada, columnas, situacion,
    porcentaje: Math.round((f.hechas / META_PUBLICACIONES_MES) * 100), actual: columnas.find((c) => c.estado === 'en_curso') ?? null,
    diasQuedan: situacion === 'en_curso' ? ultimo - Number(String(hoy).slice(8, 10)) : null }
}

/**
 * Ritmo para llegar a 14: lo que falta ÷ semanas que quedan (contando la actual), hacia arriba. Si solo quedan los días
 * flotantes, cuenta como una. { tipo: 'cumplida' } si ya llegó; null si el mes cerró sin llegar (ya no hay consejo).
 */
export function consejoDe(m) {
  if (!m.faltan) return { tipo: 'cumplida' }
  if (m.situacion === 'cerrado') return null
  const semanas = m.columnas.filter((c) => c.id !== 'flot' && c.estado !== 'terminada').length
  return { tipo: 'ritmo', semanas, porSemana: Math.ceil(m.faltan / (semanas || 1)), soloFlotantes: !semanas }
}

/** Columna (semana o flotantes) en la que cae un día. */
export const columnaDeDia = (m, dia) => m.columnas.find((c) => dia >= c.desde && dia <= c.hasta) ?? null

/** Publicadas de la marca en el periodo: { tipo: 'mes' } | { tipo: 'semana', col } | { tipo: 'dia', dia }. */
export function publicacionesDelPeriodo(items, mes, marca, m, periodo) {
  const col = periodo.tipo === 'semana' ? m.columnas.find((c) => c.id === periodo.col) : null
  const [desde, hasta] = periodo.tipo === 'dia' ? [periodo.dia, periodo.dia] : col ? [col.desde, col.hasta] : [1, 31]
  return publicacionesDeColumna(items, mes, marca, desde, hasta).sort(porFecha)
}

const suma = (pubs, campo) => { const con = pubs.filter((p) => p[campo] != null); return con.length ? con.reduce((s, p) => s + num(p[campo]), 0) : null }

/** Leads calificados de la marca en el mes, como en la tabla del Resumen: RED GT = todos los de Guatemala; en El Salvador, los de su marca. */
export const leadsDeMarca = (leads = [], marca) => leads.filter((l) => (marca === 'gt' ? l.pais === 'GT' : l.marca === marca)).length

/** Leads estimados de varias publicaciones, cada lead UNA vez (las del mismo día y país comparten sus leads). */
export const leadsDeVarias = (leads, pubs) => [...new Set(pubs.flatMap((p) => leadsDePublicacion(leads, p.id)))]

/**
 * Totales de varias publicaciones. null = la red no da ese dato. Clics y % clic: solo Facebook (Instagram no los da), con
 * la misma fórmula del detalle (totalesDetalle).
 */
export function totalesDe(pubs = [], leads = []) {
  const fb = pubs.filter((p) => p.red === 'fb')
  const clics = suma(fb, 'clics')
  return { alcance: suma(pubs, 'alcance'), vistas: suma(pubs, 'vistas'), interacciones: suma(pubs, 'interacciones'),
    clics, pctClic: clics == null ? null : totalesDetalle(fb).pctClic, leads: leadsDeVarias(leads, pubs).length }
}

/** Publicaciones agrupadas por columna y por pieza (la misma pieza en FB e IG = un grupo de 2). Solo columnas con algo o vacías ya llegadas. */
export function bloquesDelPeriodo(pubs, m, periodo) {
  const cols = periodo.tipo === 'mes' ? m.columnas : [periodo.tipo === 'semana' ? m.columnas.find((c) => c.id === periodo.col) : columnaDeDia(m, periodo.dia)]
  return cols.filter((c) => c && (c.estado !== 'futura' || pubs.some((p) => diaDe(p) >= c.desde && diaDe(p) <= c.hasta))).map((col) => {
    const suyas = pubs.filter((p) => diaDe(p) >= col.desde && diaDe(p) <= col.hasta)
    return { col, pubs: suyas, piezas: gruposDelDia(suyas).grupos }
  })
}

/** Qué red ganó (por vistas; si alguna no las da, por alcance). null si no es un par. */
export function ganoRed(pieza = []) {
  if (pieza.length !== 2) return null
  const campo = pieza.every((p) => p.vistas != null) ? 'vistas' : pieza.every((p) => p.alcance != null) ? 'alcance' : null
  if (!campo) return null
  const [a, b] = [...pieza].sort((x, y) => num(y[campo]) - num(x[campo]))
  const [va, vb] = [num(a[campo]), num(b[campo])]
  return { campo, gana: a.red, pierde: b.red, empate: va === vb, veces: vb ? va / vb : null, valor: va }
}

/** «▲ 2.8×» · «▼ 0.5×» · «≈ 1×» frente al promedio del mes (de comparar()). */
export function vecesPromedio(c) {
  if (!c) return null
  const n = c.veces > 0 && c.veces < 0.05 ? '<0.1' : c.veces.toLocaleString('es-GT', { maximumFractionDigits: 1 })
  return { dir: c.dir, texto: `${{ arriba: '▲', abajo: '▼', igual: '≈' }[c.dir]} ${n}×` }
}
