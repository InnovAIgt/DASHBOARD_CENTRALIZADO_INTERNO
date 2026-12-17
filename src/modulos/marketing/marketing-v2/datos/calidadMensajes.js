// Canales de marketing · Redes sociales · CALIDAD DE LOS MENSAJES (17/12/2026, pedido de Keily, idea del bot
// «RED Marketing Intelligence 360»). De cada 100 mensajes de la pauta (Meta, sin reclutamiento), cuántos terminaron en
// lead calificado de Redes (Prospekt), por país y mes. Va dentro de la ventana «Mensajes» del embudo del Resumen.
// Usa el año de Redes (/api/marketing/redes/anio) para tener varios meses hacia atrás.
import { mesAntes, mesDePais, PAISES_HIST } from './historico.js'

const r1 = (v) => (v == null ? '—' : (Math.round(v * 10) / 10).toLocaleString('es-GT', { minimumFractionDigits: 1, maximumFractionDigits: 1 }))
const cambio = (a, b) => (b > 0 && a != null ? ((a - b) / b) * 100 : null)
/** Mínimo de mensajes para que un mes cuente (con menos, el porcentaje no dice nada). */
export const MIN_MENSAJES_CALIDAD = 20

/**
 * Por país: los últimos `meses` meses hasta `mes` (los que hay en el año), cada uno con mensajes, leads, inversión
 * (cada país en su moneda), tasa = leads ÷ mensajes × 100 y costo por lead; el mes actual, el anterior, el mejor y
 * las alertas en palabras. Devuelve [] si no hay leads de Prospekt (`listos` falso).
 */
export function calidadMensajes(anio, mes, { leads = [], listos = true, paises = ['GT', 'SV'], marca = '', tc = null, meses = 6, nombreMes = (m) => m, enCurso = '' } = {}) {
  if (!listos || !anio) return []
  const disp = new Set(anio.meses ?? [])
  const lista = []
  for (let m = mes, i = 0; i < meses; i++, m = mesAntes(m)) if (disp.has(m)) lista.unshift(m)
  const corto = (m) => nombreMes(m).split(' ')[0].toLowerCase()
  return paises.map((pais) => {
    const filas = lista.map((m) => {
      const x = mesDePais(anio, m, pais, { leads, marca, tc })
      return { mes: m, mensajes: x.mensajes, leads: x.leads, inversion: x.inversion,
        tasa: x.mensajes > 0 ? (x.leads / x.mensajes) * 100 : null, costoLead: x.leads > 0 ? x.inversion / x.leads : null }
    })
    const actual = filas.find((f) => f.mes === mes) ?? null
    const anterior = filas[filas.indexOf(actual) - 1] ?? null
    const validos = filas.filter((f) => f.tasa != null && f.mensajes >= MIN_MENSAJES_CALIDAD)
    const mejor = [...validos].sort((a, b) => b.tasa - a.tasa)[0] ?? null
    const alertas = []
    // Mes en curso: Prospekt sigue calificando leads, así que se avisa que el número todavía puede subir.
    const ojo = actual?.mes === enCurso ? ` Ojo: ${corto(enCurso)} va en curso y todavía pueden entrar leads.` : ''
    if (actual && anterior && actual.mensajes >= MIN_MENSAJES_CALIDAD && anterior.mensajes >= MIN_MENSAJES_CALIDAD) {
      const ct = cambio(actual.tasa, anterior.tasa)
      if (ct != null && Math.abs(ct) >= 30) {
        alertas.push({ tipo: 'calidad', bien: ct > 0, texto: `La calidad ${ct > 0 ? 'subió' : 'bajó'}: de ${r1(anterior.tasa)} a ${r1(actual.tasa)} leads por cada 100 mensajes (${corto(anterior.mes)} → ${corto(actual.mes)}).${ct > 0 ? '' : ojo}` })
      }
      const ci = cambio(actual.inversion, anterior.inversion)
      if (ci != null && ci >= 15 && actual.leads < anterior.leads) {
        alertas.push({ tipo: 'inversion', bien: false, texto: `La inversión subió ${Math.round(ci)} % pero los leads bajaron de ${anterior.leads} a ${actual.leads}.${ojo}` })
      }
    }
    if (actual && mejor && mejor.mes !== mes && actual.tasa != null && actual.tasa < mejor.tasa * 0.5) {
      alertas.push({ tipo: 'estudiar', bien: false, texto: `En ${corto(mejor.mes)} era ${r1(mejor.tasa)} de cada 100: ese mes es el que hay que estudiar.` })
    }
    return { pais, nombre: PAISES_HIST.find((p) => p.pais === pais)?.nombre ?? pais, filas, actual, anterior, mejor, alertas }
  })
}

/** Color de un mes contra el mejor: verde (≥ 75 % del mejor), ámbar (≥ 40 %) o rojo. */
export function colorCalidad(tasa, mejor) {
  if (tasa == null || !mejor?.tasa) return '#5b6b84'
  const r = tasa / mejor.tasa
  return r >= 0.75 ? '#2f8f76' : r >= 0.4 ? '#c59600' : '#e0485f'
}

export { r1 as textoTasa }
