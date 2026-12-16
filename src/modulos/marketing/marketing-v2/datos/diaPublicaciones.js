// Canales de marketing · Redes sociales · cuadritos de días de la tabla semanal y piezas iguales en las dos redes (16/12/2026,
// mockup v13). Solo agrupa lo que ya cuenta tablaSemanal (publicadas del mes por marca): no cambia ninguna meta.
import { publicacionesDeColumna } from './publicacionesSemana.js'
import { mismaPieza } from './rendimientoPublicaciones.js'

const diaDe = (p) => Number(String(p.fecha).slice(8, 10))

/**
 * Un cuadrito por día de la columna (desde–hasta): n publicaciones; nivel 0 (gris), 1 (azul suave) o 2 (2 o más);
 * hoy (con borde) y futuro (apagado, sin clic). hoy = AAAA-MM-DD (Guatemala/El Salvador).
 */
export function diasDeColumna(items = [], mes, marca, desde, hasta, hoy) {
  const mesHoy = String(hoy ?? '').slice(0, 7)
  const diaHoy = mesHoy === mes ? Number(String(hoy).slice(8, 10)) : null
  const pubs = publicacionesDeColumna(items, mes, marca, desde, hasta)
  const dias = []
  for (let d = desde; d <= hasta; d++) {
    const n = pubs.filter((p) => diaDe(p) === d).length
    dias.push({ dia: d, n, nivel: n === 0 ? 0 : n === 1 ? 1 : 2, hoy: d === diaHoy, futuro: Boolean(mesHoy) && (mes > mesHoy || (diaHoy != null && d > diaHoy)) })
  }
  return dias
}

/**
 * Grupos para la ventana: si la misma pieza salió en Facebook e Instagram ese día, van juntas (Facebook primero) para
 * verlas lado a lado; las demás, solas. pares = cuántos grupos de 2 hay.
 */
export function gruposDelDia(pubs = []) {
  const usados = new Set()
  const grupos = []
  for (const p of pubs) {
    if (usados.has(p.id)) continue
    const otra = mismaPieza(p, pubs)
    if (otra && !usados.has(otra.id)) {
      usados.add(p.id); usados.add(otra.id)
      grupos.push([p, otra].sort((a) => (a.red === 'fb' ? -1 : 1)))
    } else { usados.add(p.id); grupos.push([p]) }
  }
  return { grupos, pares: grupos.filter((g) => g.length === 2).length }
}
