// Canales de marketing · Redes sociales · cuadritos de días de la tabla semanal y ventana del día (16/12/2026,
// mockup v13). Solo agrupa lo que ya cuenta tablaSemanal (publicadas del mes por marca): no cambia ninguna meta.
import { publicacionesDeColumna } from './publicacionesSemana.js'
import { mismaPieza } from './rendimientoPublicaciones.js'

const num = (v) => Number(v) || 0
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

/** Publicadas de una marca en un día, por hora. */
export const publicacionesDelDia = (items = [], mes, marca, dia) => publicacionesDeColumna(items, mes, marca, dia, dia)
  .sort((a, b) => String(a.horaMinuto ?? a.hora ?? '').localeCompare(String(b.horaMinuto ?? b.hora ?? '')) || String(a.id).localeCompare(String(b.id)))

/** Totales del día. Clics: solo Facebook (Instagram no los da) → null si no hay ninguna de Facebook con clics. */
export function resumenDia(pubs = []) {
  const fb = pubs.filter((p) => p.red === 'fb' && p.clics != null)
  return {
    n: pubs.length,
    alcance: pubs.reduce((s, p) => s + num(p.alcance), 0),
    vistas: pubs.reduce((s, p) => s + num(p.vistas), 0),
    clics: fb.length ? fb.reduce((s, p) => s + num(p.clics), 0) : null,
    leads: pubs.reduce((s, p) => s + num(p.leads), 0),
  }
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

/** «▲ 2.9× prom.» · «▼ bajo prom.» · «≈ prom.» (de comparar(); null si no hay con qué comparar). */
export function comparadoCorto(c) {
  if (!c) return null
  if (c.dir === 'arriba') return { dir: 'arriba', texto: `▲ ${c.veces.toLocaleString('es-GT', { maximumFractionDigits: 1 })}× prom.` }
  if (c.dir === 'abajo') return { dir: 'abajo', texto: '▼ bajo prom.' }
  return { dir: 'igual', texto: '≈ prom.' }
}
