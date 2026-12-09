// Canales de marketing · Redes sociales · «Publicaciones hechas por semana · meta 3 por marca» (mockup_redes_v7;
// reunión con el ingeniero y Eduardo, 08/12/2026). Sin pantalla ni red; se prueba con node --test.
//
// Marketing NO programa publicaciones: aquí solo se cuentan las HECHAS (estado 'publicada'). Facebook e Instagram
// cuentan por separado (una pieza en las dos redes = 2), sin historias (decisión de Keily, 08/12/2026).
// Semanas fijas del mes: 1–7, 8–14, 15–21, 22–28 (meta 3 cada una, acumulado 3 · 6 · 9 · 12) y «Flotantes» del 29 al
// fin de mes (2 opcionales, nunca en rojo). 3 × 4 + 2 = 14 al mes por marca.
import { hechasYProgramadas, MARCAS } from './redes.js'

export const META_PUBLICACIONES_MES = 14
export const META_SEMANAL = 3
export const FLOTANTES = 2
const SEMANAS = [[1, 7], [8, 14], [15, 21], [22, 28]]

const diasDelMes = (mes) => { const [a, m] = String(mes).split('-').map(Number); return a && m ? new Date(Date.UTC(a, m, 0)).getUTCDate() : 31 }

/**
 * Columnas del mes con su estado respecto a hoy (AAAA-MM-DD, hora de Guatemala/El Salvador):
 * 'terminada' (ya pasó), 'en_curso' (hoy cae en ella) o 'futura'. Un mes ya cerrado tiene todo terminado.
 * Flotantes: null si el mes no tiene día 29 (febrero de 28 días).
 */
export function columnasDelMes(mes, hoy) {
  const ultimo = diasDelMes(mes)
  const mesHoy = String(hoy ?? '').slice(0, 7)
  const diaHoy = mesHoy === mes ? Number(String(hoy).slice(8, 10)) : null
  const estado = (desde, hasta) => {
    if (!mesHoy || mes < mesHoy) return 'terminada'
    if (mes > mesHoy) return 'futura'
    return hasta < diaHoy ? 'terminada' : desde <= diaHoy ? 'en_curso' : 'futura'
  }
  const semanas = SEMANAS.map(([desde, hasta], i) => ({ n: i + 1, desde, hasta, meta: META_SEMANAL, metaAcumulada: META_SEMANAL * (i + 1), estado: estado(desde, hasta) }))
  const flotantes = ultimo >= 29 ? { desde: 29, hasta: ultimo, meta: FLOTANTES, estado: estado(29, ultimo) } : null
  return { semanas, flotantes }
}

/** ¿En qué columna cae un día del mes? 0–3 = semana, 4 = flotantes. */
const columnaDe = (dia) => (dia >= 29 ? 4 : Math.floor((dia - 1) / 7))

/**
 * Una fila por marca. items = publicaciones del mes ya filtradas (país, marca, red); solo cuentan las publicadas.
 * Cada semana: hechas, acumulado, estado y resultado ('cumplio' | 'falto' | 'en_curso' | 'futura').
 * La marca está «atrasada» si el acumulado de la ÚLTIMA semana terminada es menor que su meta acumulada (3 · 6 · 9 · 12).
 */
export function tablaSemanal(items = [], mes, hoy, marcas = Object.keys(MARCAS)) {
  const cols = columnasDelMes(mes, hoy)
  const publicadas = items.filter((p) => p.estado === 'publicada' && String(p.fecha).slice(0, 7) === mes)
  const filas = marcas.map((marca) => {
    const conteo = [0, 0, 0, 0, 0]
    for (const p of publicadas.filter((x) => x.marca === marca)) conteo[columnaDe(Number(String(p.fecha).slice(8, 10)))]++
    let acumulado = 0
    const semanas = cols.semanas.map((s, i) => {
      acumulado += conteo[i]
      const hechas = conteo[i]
      const resultado = s.estado === 'terminada' ? (hechas >= s.meta ? 'cumplio' : 'falto') : s.estado
      return { ...s, hechas, acumulado, resultado, faltan: Math.max(0, s.meta - hechas) }
    })
    const flotantes = cols.flotantes ? { ...cols.flotantes, hechas: conteo[4], resultado: cols.flotantes.estado === 'futura' ? 'futura' : conteo[4] >= FLOTANTES ? 'cumplio' : 'opcional' } : null
    const terminadas = semanas.filter((s) => s.estado === 'terminada')
    const ultima = terminadas.at(-1)
    const atrasada = Boolean(ultima && ultima.acumulado < ultima.metaAcumulada)
    const hechas = conteo.reduce((n, v) => n + v, 0)
    return { marca, semanas, flotantes, hechas, meta: META_PUBLICACIONES_MES, faltan: Math.max(0, META_PUBLICACIONES_MES - hechas), atrasada }
  })
  // Fila «Todas»: por columna, hechas de todas las marcas de cuántas pedía la meta (las futuras, null).
  const todas = {
    semanas: cols.semanas.map((s, i) => (s.estado === 'futura' ? null : { hechas: filas.reduce((n, f) => n + f.semanas[i].hechas, 0), meta: s.meta * filas.length })),
    flotantes: cols.flotantes && cols.flotantes.estado !== 'futura' ? { hechas: filas.reduce((n, f) => n + (f.flotantes?.hechas ?? 0), 0), meta: FLOTANTES * filas.length } : null,
    hechas: filas.reduce((n, f) => n + f.hechas, 0),
    meta: META_PUBLICACIONES_MES * filas.length,
  }
  return { ...cols, filas, todas, atrasadas: filas.filter((f) => f.atrasada).length }
}

/**
 * Tabla del Resumen «Publicaciones hechas por país y marca · meta 14 al mes» (08/12/2026, reemplaza a «hechas y
 * programadas»: Marketing no programa). Reusa los conteos de siempre (hechasYProgramadas: Facebook e Instagram hechas)
 * y la meta de tablaSemanal (atrasada = acumulado de la última semana terminada por debajo de 3 · 6 · 9 · 12), así la
 * tabla del Resumen y la de semanas siempre coinciden.
 * @returns {Array<{pais, nombre, marcas: Array<{marca, fbHechas, igHechas, hechas, meta, faltan, atrasada}>, total: {fbHechas, igHechas, hechas, meta}}>}
 */
export function hechasConMeta(items = [], mes, hoy, marcas = Object.keys(MARCAS)) {
  const tabla = tablaSemanal(items, mes, hoy, marcas)
  const semanal = Object.fromEntries(tabla.filas.map((f) => [f.marca, f]))
  // Columnas de la marca (semanas 1–4 y flotantes) con el resultado de la tabla de semanas (08/12/2026: el Resumen dice en
  // qué semana se hizo cada publicación). Flotantes = null si el mes no tiene día 29.
  const columnas = (f) => [...(f?.semanas ?? []), f?.flotantes ? { ...f.flotantes, n: 'flot' } : null]
  // Total del país: hechas por columna sumando sus marcas (sin resultado: solo el número).
  const columnasTotal = (fs) => [...tabla.semanas.map((s, i) => ({ ...s, hechas: fs.reduce((n, f) => n + (f?.semanas[i]?.hechas ?? 0), 0), meta: s.meta * fs.length, resultado: s.estado === 'futura' ? 'futura' : 'total' })),
    tabla.flotantes ? { ...tabla.flotantes, n: 'flot', hechas: fs.reduce((n, f) => n + (f?.flotantes?.hechas ?? 0), 0), meta: FLOTANTES * fs.length, resultado: tabla.flotantes.estado === 'futura' ? 'futura' : 'total' } : null]
  return hechasYProgramadas(items.filter((p) => String(p.fecha).slice(0, 7) === mes), marcas).map((p) => ({
    pais: p.pais,
    nombre: p.nombre,
    marcas: p.marcas.map((x) => ({ marca: x.marca, fbHechas: x.fbHechas, igHechas: x.igHechas, hechas: x.hechas,
      meta: META_PUBLICACIONES_MES, faltan: Math.max(0, META_PUBLICACIONES_MES - x.hechas), atrasada: Boolean(semanal[x.marca]?.atrasada),
      semanas: columnas(semanal[x.marca]) })),
    total: { fbHechas: p.total.fbHechas, igHechas: p.total.igHechas, hechas: p.total.hechas, meta: META_PUBLICACIONES_MES * p.marcas.length,
      semanas: columnasTotal(p.marcas.map((x) => semanal[x.marca])) },
  }))
}

/** Publicadas de una marca en una columna (para la ventana de detalle al hacer clic en una celda). */
export function publicacionesDeColumna(items = [], mes, marca, desde, hasta) {
  return items.filter((p) => p.estado === 'publicada' && String(p.fecha).slice(0, 7) === mes && (!marca || p.marca === marca)
    && Number(String(p.fecha).slice(8, 10)) >= desde && Number(String(p.fecha).slice(8, 10)) <= hasta)
}
