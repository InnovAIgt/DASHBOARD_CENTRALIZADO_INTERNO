/**
 * Canales de marketing · Mailing: los envíos a CORREOS DE PRUEBA se descuentan también de los totales de Brevo
 * (opción B de Keily, 16/12/2026; docs/marketing/v2/DECISIONES.md).
 *
 * Brevo sí contó esos envíos (enviados, entregados o rebotes). Para que el dashboard no los muestre en ningún número,
 * a los totales de cada campaña se les resta lo que pasó con cada correo de prueba (según sus eventos guardados):
 * enviados, entregados, rebote temporal o duro, aperturas y clics. Luego se recalculan «Sin confirmación», las tasas y
 * el semáforo. Cada campaña guarda cuántos se descontaron (totales.pruebasExcluidas), para la nota «puede diferir de
 * Brevo». Lo mismo con los correos internos de RED (red.com.gt, red.com.sv; 16/12/2026). Si un envío fue SOLO a esos
 * correos, es una prueba: queda oculto como las demás (esPrueba) con sus totales de Brevo. La lista de qué es prueba está en server/clientes/registrosPrueba.js.
 */
import { esCorreoExcluido } from '../clientes/registrosPrueba.js'
import { clasificarEnvio, indiceMotivos, semaforoEntrega, tasas } from './reglas.js'

const CAMPO_ESTADO = { entregado: 'entregados', rebote_temporal: 'reboteTemporal', rebote_permanente: 'rebotePermanente' }

/** Eventos de correos de prueba → Map campaña → {enviados, entregados, reboteTemporal, rebotePermanente, aperturas, clics}. */
export function descuentosPorCampana(eventos = []) {
  const dePrueba = eventos.filter((e) => esCorreoExcluido(e?.correo))
  const indice = indiceMotivos(dePrueba)
  const grupos = new Map()
  for (const e of dePrueba) {
    const k = `${Number(e.campana_id)}|${String(e.correo).trim().toLowerCase()}`
    grupos.set(k, [...(grupos.get(k) ?? []), e])
  }
  const out = new Map()
  for (const lista of grupos.values()) {
    const id = Number(lista[0].campana_id)
    const d = out.get(id) ?? { enviados: 0, entregados: 0, reboteTemporal: 0, rebotePermanente: 0, aperturas: 0, aperturasApple: 0, clics: 0 }
    const tipos = new Set(lista.map((e) => e.evento))
    d.enviados += 1
    const campo = CAMPO_ESTADO[clasificarEnvio(lista, indice).final.estado]
    if (campo) d[campo] += 1
    if (tipos.has('opened') || tipos.has('unique_opened')) d.aperturas += 1
    if (tipos.has('apple_mpp') || tipos.has('proxy_open')) d.aperturasApple += 1
    if (tipos.has('click')) d.clics += 1
    out.set(id, d)
  }
  return out
}

/** Campañas con los envíos de prueba descontados de sus totales (las demás quedan igual). */
export function descontarPruebas(campanas = [], eventos = []) {
  const descuentos = descuentosPorCampana(eventos)
  if (!descuentos.size) return campanas
  return campanas.map((c) => {
    const d = descuentos.get(Number(c.id))
    if (!d || !c.totales) return c
    if (c.estado === 'enviada' && c.totales.enviados > 0 && d.enviados >= c.totales.enviados) return { ...c, esPrueba: true }
    const t = { ...c.totales }
    for (const [k, v] of Object.entries(d)) t[k] = Math.max(0, (Number(t[k]) || 0) - v)
    const resto = t.enviados - t.entregados - t.reboteTemporal - t.rebotePermanente
    t.sinConfirmacion = Math.max(0, resto)
    t.sinConfirmacionAjustado = resto < 0
    t.pruebasExcluidas = d.enviados
    return { ...c, totales: t, tasas: tasas(t), semaforo: semaforoEntrega(t.entregados, t.enviados) }
  })
}
