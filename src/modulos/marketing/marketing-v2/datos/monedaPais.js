/**
 * Canales de marketing · Redes sociales: cada país en su moneda (17/12/2026, pedido de David; cambia la decisión del
 * 25/11/2026 de ver todo en US$).
 *
 * El servidor sigue pasando la pauta de Guatemala a US$ para poder sumar los dos países (server/redes/moneda.js) y manda
 * el tipo de cambio que usó (tiposCambio.GTQ = quetzales por 1 US$). En pantalla:
 *   · filtro País = GT → todo el dinero vuelve a quetzales (Q) con ese mismo tipo de cambio;
 *   · filtro País = SV → US$ (ya lo está);
 *   · «Todos» → los totales de los dos países siguen sumados en US$ («equivalente»), y lo que es de un solo país
 *     (por ejemplo, el costo por calificado de Guatemala) se muestra en su moneda.
 */
import { dinero } from './redes.js'

export const MONEDA_DE_PAIS = { GT: 'GTQ', SV: 'USD' }
const CAMPOS_DINERO = ['gastado', 'presupuesto', 'presupuestoDiario', 'presupuestoTotal']
const LISTAS_DETALLE = ['edadSexo', 'ubicaciones', 'horas', 'segmentos', 'presupuestos']

/** Quetzales por US$: el que mandó el servidor o, si no vino, el que se deduce de una fila con su monto original. */
export function tipoCambioGtq(tiposCambio = {}, filas = []) {
  const tc = Number(tiposCambio?.GTQ)
  if (Number.isFinite(tc) && tc > 0) return tc
  const f = filas.find((x) => x.monedaOriginal === 'GTQ' && Number(x.gastado) > 0 && Number(x.gastadoOriginal) > 0)
  return f ? Number(f.gastadoOriginal) / Number(f.gastado) : null
}

/** Una fila en US$ pasada a quetzales (sin «monto original», que ya sería el mismo). */
export function filaEnQuetzales(fila, tc) {
  const x = { ...fila, moneda: 'GTQ' }
  for (const k of CAMPOS_DINERO) if (fila[k] !== undefined && fila[k] !== null && Number.isFinite(Number(fila[k]))) x[k] = Number(fila[k]) * tc
  delete x.monedaOriginal
  delete x.gastadoOriginal
  return x
}

/** Anuncios del mes para la pantalla: con el filtro GT, las filas de Guatemala en Q; si no, igual que llegaron. */
export function anunciosDelPais(anuncios = [], pais, tc) {
  if (pais !== 'GT' || !tc) return anuncios
  return anuncios.map((a) => (a.pais === 'GT' ? filaEnQuetzales(a, tc) : a))
}

/** Detalle de anuncios ya filtrado por país: con el filtro GT, todas sus listas en Q. */
export function detalleDelPais(dt, pais, tc) {
  if (!dt || pais !== 'GT' || !tc) return dt
  const x = { ...dt, moneda: 'GTQ' }
  for (const k of LISTAS_DETALLE) if (Array.isArray(dt[k])) x[k] = dt[k].map((f) => filaEnQuetzales(f, tc))
  return x
}

/** Metas de costo por mensaje con su equivalente en Q (la meta está en US$ y sigue POR CONFIRMAR). */
export const metasConQuetzales = (metas = {}, tc) => (tc && metas.USD ? { ...metas, GTQ: metas.USD * tc } : metas)

/** Un monto en US$ de un solo país, en la moneda de ese país. */
export const dineroDePais = (usd, pais, tc) => (pais === 'GT' && tc ? dinero(usd === null || usd === undefined ? usd : Number(usd) * tc, 'GTQ') : dinero(usd, 'USD'))
