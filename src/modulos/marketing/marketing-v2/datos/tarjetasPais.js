// Canales de marketing · Redes sociales · tarjetas por país (arriba del Resumen, mockup_redes_v7) y aviso de leads del
// mes. Sin pantalla ni red; se prueba con node --test. Solo REUSA los cálculos que ya existen (filtrarRedes,
// metricasCuentas, leadsDelMes): no cambia ninguno.
//   Guatemala = RED GT · El Salvador = RED SV + DATA RED.
//   Leads calificados (indicador principal) = leads de Prospekt con origen Redes del país y mes (exactos).
//   Publicaciones = hechas (Facebook e Instagram por separado, sin historias).
//   Alcance = el MISMO cálculo de la tarjeta Alcance (suma del alcance diario de las cuentas del país).
//   Clics = clics de las publicaciones del mes (Instagram no da clics por publicación).
import { filtrarRedes, metricasCuentas, nombreMes, PAISES } from './redes.js'
import { leadsDelMes } from './redesLeads.js'

/** Una tarjeta por país (con el filtro de país, solo ese país). leads = null si Prospekt no está listo. */
export function tarjetasPorPais({ items = [], cuentas = [], leads = null, mes, filtros = {} }) {
  const paises = Object.keys(PAISES).filter((p) => !filtros.pais || filtros.pais === p)
  return paises.map((pais) => {
    const f = { ...filtros, pais, mes, formato: '', estado: '' }
    const pubs = filtrarRedes(items, f).filter((p) => p.estado === 'publicada')
    const mc = metricasCuentas(filtrarRedes(cuentas, { ...f, mes: '' }), mes)
    return {
      pais,
      nombre: PAISES[pais],
      leads: leads ? leadsDelMes(leads, mes, { pais, marca: filtros.marca }).length : null,
      publicaciones: pubs.length,
      alcance: mc ? mc.alcanceDiario : null,
      clics: pubs.reduce((n, p) => n + (Number(p.clics) || 0), 0),
    }
  })
}

const fechaCorta = (f) => (f ? `${String(f).slice(8, 10)}/${String(f).slice(5, 7)}` : '')

/**
 * Aviso cuando el mes elegido no tiene leads de Redes en Prospekt (por ejemplo, diciembre al día 8): no es un error del
 * dashboard, es lo que hay en Prospekt. Dice cuándo llegó el último. null si el mes sí tiene leads o si Prospekt no
 * respondió (ese caso ya tiene su propio aviso).
 */
export function avisoSinLeads(leads, mes, filtros = {}) {
  if (!Array.isArray(leads) || leadsDelMes(leads, mes, filtros).length) return null
  const previos = leads.filter((l) => l.fecha && l.fecha < `${mes}-01` && (!filtros.pais || l.pais === filtros.pais)).map((l) => l.fecha).sort()
  const ultimo = previos.at(-1)
  return `Prospekt todavía no tiene leads calificados de Redes en ${nombreMes(mes).toLowerCase()}${filtros.pais ? ` para ${PAISES[filtros.pais]}` : ''}${ultimo ? ` (el último llegó el ${fechaCorta(ultimo)})` : ''}. No es un error del dashboard: se muestra lo que hay en Prospekt.`
}
