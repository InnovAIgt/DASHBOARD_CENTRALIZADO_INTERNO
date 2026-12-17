// Canales de marketing · Redes sociales → Anuncios · PROYECCIÓN DEL PRÓXIMO MES (17/12/2026, pedido de Keily, idea del
// bot «RED Marketing Intelligence 360»). Con el presupuesto que se escriba por país, 3 escenarios de mensajes y leads
// calificados usando el rendimiento real de los meses COMPLETOS (el mes en curso no cuenta):
//   - Conservador: se repite el último mes completo.
//   - Base: los 2 últimos meses completos juntos (inversión ÷ leads y ÷ mensajes de los dos).
//   - Optimista: el mejor mes de los últimos 6 (el de menor costo por lead, con al menos 3 leads).
// Cada país en su moneda (GT en Q, SV en US$), sin reclutamiento. No son resultados garantizados.
import { calidadMensajes } from './calidadMensajes.js'
import { mesAntes } from './historico.js'

const num = (v) => Number(v) || 0
const suma = (xs, k) => xs.reduce((n, x) => n + num(x[k]), 0)
/** Mes siguiente («2026-12» → «2027-01»). */
export const mesDespues = (mes) => { const [a, m] = String(mes).split('-').map(Number); return m === 12 ? `${a + 1}-01` : `${a}-${String(m + 1).padStart(2, '0')}` }

/** Costos de un grupo de meses: por lead y por mensaje (null si no hay). */
function costos(filas) {
  const inv = suma(filas, 'inversion'), l = suma(filas, 'leads'), m = suma(filas, 'mensajes')
  return { costoLead: l > 0 ? inv / l : null, costoMensaje: m > 0 ? inv / m : null, meses: filas.map((f) => f.mes) }
}

/** Presupuesto sugerido: lo del último mes completo, redondeado (Q a 50, US$ a 5). */
const redondear = (v, moneda) => { const paso = moneda === 'GTQ' ? 50 : 5; return Math.max(paso, Math.round(num(v) / paso) * paso) }

/**
 * Base de la proyección por país: { pais, nombre, moneda, objetivo (mes a proyectar), presupuesto (sugerido),
 * escenarios: { conservador, base, optimista } cada uno con { costoLead, costoMensaje, meses } }.
 * `enCurso` = mes actual (se proyecta el siguiente). Sin leads de Prospekt devuelve [].
 */
export function baseProyeccion(anio, enCurso, { leads = [], listos = true, paises = ['GT', 'SV'], marca = '', tc = null, nombreMes = (m) => m } = {}) {
  if (!listos || !anio || !enCurso) return []
  const ultimoCompleto = mesAntes(enCurso)
  const objetivo = mesDespues(enCurso)
  return calidadMensajes(anio, ultimoCompleto, { leads, listos, paises, marca, tc, meses: 6, nombreMes }).map((c) => {
    const completos = c.filas.filter((f) => f.mensajes > 0)
    const ultimo = completos.at(-1) ?? null
    const dos = completos.slice(-2)
    const mejor = [...completos].filter((f) => f.leads >= 3 && f.costoLead != null).sort((a, b) => a.costoLead - b.costoLead)[0] ?? null
    const moneda = c.pais === 'GT' ? 'GTQ' : 'USD'
    return {
      pais: c.pais, nombre: c.nombre, moneda, objetivo, ultimoCompleto,
      presupuesto: ultimo ? redondear(ultimo.inversion, moneda) : (moneda === 'GTQ' ? 1000 : 150),
      escenarios: {
        conservador: ultimo ? costos([ultimo]) : null,
        base: dos.length ? costos(dos) : null,
        optimista: mejor ? costos([mejor]) : null,
      },
    }
  })
}

/** Con un presupuesto: mensajes y leads estimados de un escenario (enteros). */
export function estimar(escenario, presupuesto) {
  if (!escenario) return { mensajes: null, leads: null, costoLead: null }
  const p = num(presupuesto)
  return {
    mensajes: escenario.costoMensaje ? Math.round(p / escenario.costoMensaje) : null,
    leads: escenario.costoLead ? Math.round(p / escenario.costoLead) : null,
    costoLead: escenario.costoLead,
  }
}
