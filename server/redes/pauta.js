/**
 * Canales de marketing · Redes sociales · «Indicadores de pauta» del Resumen (pedido de Keily, 16/12/2026). SOLO LECTURA.
 *
 *   GET /api/marketing/redes/pauta?mes=AAAA-MM&pais=&marca=&red=   → conteos de Meta Ads insights del mes y del mismo
 *   período del mes anterior, por país (cuenta publicitaria), campaña y semana (1–7, 8–14…).
 *
 * Los filtros se le piden a META, no se suman filas: el alcance (y la frecuencia) no se puede sumar por anuncio porque
 * una persona se repetiría. país = su cuenta publicitaria; marca = solo los anuncios de su página; red = el desglose
 * publisher_platform. SIN campañas de reclutamiento (reclutamiento.js), igual que la tarjeta Inversión: también se le pide a
 * Meta que las deje fuera, para que el alcance sea el correcto.
 * Solo se piden números crudos (nunca ctr, cpc, cpm ni frequency ya calculados por Meta).
 * El dinero de Guatemala (quetzales) se pasa a US$ (moneda.js). Los porcentajes se calculan en datos/indicadoresPauta.js.
 */
import { CUADRO_MARCAS, cuadroListo, cuentasDelCuadro, marcaPorCuenta } from './cuadroMarcas.js'
import { rangoDias } from './detalleAnuncios.js'
import { ErrorMeta, llamarMeta, llamarMetaTodo } from './meta.js'
import { filasEnUsd, tipoCambio } from './moneda.js'
import { esReclutamiento } from './reclutamiento.js'
import { CACHE_CON_AVISOS_MS, vidaCache } from './rutas.js'
import { ESTADOS_ANUNCIO, mesAnterior, paginaDelAnuncio } from './transformar.js'

const CAMPOS = 'spend,impressions,reach,clicks,inline_link_clicks'
// Al filtrar por campaña, Meta omite las archivadas si no se piden (16/12/2026: faltaban US$ 1.61).
const ESTADOS_CAMPANA = ['ACTIVE', 'PAUSED', 'ARCHIVED', 'DELETED', 'IN_PROCESS', 'WITH_ISSUES']
const PLATAFORMA = { fb: 'facebook', ig: 'instagram' }
const CABECERAS = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, s-maxage=600, stale-while-revalidate=300' }
const SIN_CACHE = { ...CABECERAS, 'Cache-Control': 'no-store' }
const responder = (status, cuerpo, cabeceras = CABECERAS) => ({ status, headers: cabeceras, body: JSON.stringify(cuerpo) })
const cache = new Map()
export const vaciarCachePauta = () => cache.clear()

/** Mismo período del mes anterior: si el mes está en curso, del 1 al mismo día; si ya cerró, el mes completo. */
export function rangoAnterior(mes, hoy) {
  const ant = mesAnterior(mes)
  const completo = rangoDias(ant)
  if (!String(hoy).startsWith(mes)) return completo
  const mismoDia = `${ant}-${String(hoy).slice(8, 10)}`
  return { since: completo.since, until: mismoDia < completo.until ? mismoDia : completo.until }
}

const conteos = (f) => ({ gastado: Number(f.spend) || 0, impresiones: Number(f.impressions) || 0, alcance: Number(f.reach) || 0,
  clics: Number(f.clicks) || 0, clicsEnlace: Number(f.inline_link_clicks) || 0 })

/**
 * Filtro de Meta para quedarse con los anuncios de una marca: la lista más corta entre «estos» y «todos menos estos».
 * Con los estados escritos: al filtrar, Meta omite los archivados si no se piden (visto el 16/12/2026: faltaban 389 impresiones).
 */
export function filtroMarca(ads, marca, marcaDe) {
  const suyos = []
  const otros = []
  for (const a of ads) (marcaDe.get(paginaDelAnuncio(a)) === marca ? suyos : otros).push(String(a.id))
  if (!suyos.length) return null
  if (!otros.length) return []
  return [suyos.length <= otros.length ? { field: 'ad.id', operator: 'IN', value: suyos } : { field: 'ad.id', operator: 'NOT_IN', value: otros },
    { field: 'ad.effective_status', operator: 'IN', value: ESTADOS_ANUNCIO }]
}

async function leerCuenta(c, { rango, anterior, marca, red, marcaDe, op }) {
  const act = `/act_${c.id}`
  const [cuenta, ads] = await Promise.all([
    llamarMeta(act, { fields: 'currency' }, op),
    marca ? llamarMetaTodo(`${act}/ads`, { fields: 'id,creative{actor_id,object_story_spec{page_id,instagram_user_id},effective_object_story_id,instagram_user_id}', limit: 200, effective_status: ESTADOS_ANUNCIO }, op) : [],
  ])
  const filtering = marca ? filtroMarca(ads, marca, marcaDe) : []
  const moneda = String(cuenta.currency ?? '').toUpperCase() || 'USD'
  const tc = tipoCambio(moneda, op.env)
  if (tc === null) throw new ErrorMeta('otro', `La cuenta está en ${moneda} y no hay tipo de cambio para pasarla a US$.`)
  if (filtering === null) return { pais: c.pais, moneda, actual: null, anterior: null, campanas: [], semanas: [] } // la marca no tiene anuncios
  const pedir = async (time_range, extra, filtros = filtering) => {
    const filas = await llamarMetaTodo(`${act}/insights`, { time_range, limit: 500, fields: CAMPOS, ...(filtros.length ? { filtering: filtros } : {}), ...(red ? { breakdowns: 'publisher_platform' } : {}), ...extra }, op)
    return filasEnUsd(red ? filas.filter((f) => f.publisher_platform === PLATAFORMA[red]) : filas, tc)
  }
  // Primero las campañas de los dos períodos: así se sabe cuáles son de reclutamiento y se dejan fuera de los totales.
  const porCampana = { level: 'campaign', fields: `campaign_id,campaign_name,${CAMPOS}` }
  const [campanas, campanasAnt] = await Promise.all([pedir(rango, porCampana), pedir(anterior, porCampana)])
  const fuera = [...new Set([...campanas, ...campanasAnt].filter((f) => esReclutamiento(f.campaign_name)).map((f) => String(f.campaign_id)))]
  const sinReclutamiento = fuera.length ? [...filtering, { field: 'campaign.id', operator: 'NOT_IN', value: fuera },
    { field: 'campaign.effective_status', operator: 'IN', value: ESTADOS_CAMPANA }] : filtering
  const [mes, ant, semanas] = await Promise.all([
    pedir(rango, { level: 'account' }, sinReclutamiento),
    pedir(anterior, { level: 'account' }, sinReclutamiento),
    pedir(rango, { level: 'account', time_increment: 7 }, sinReclutamiento),
  ])
  return {
    pais: c.pais, moneda, actual: mes[0] ? conteos(mes[0]) : null, anterior: ant[0] ? conteos(ant[0]) : null,
    campanas: campanas.filter((f) => !fuera.includes(String(f.campaign_id))).map((f) => ({ id: String(f.campaign_id), nombre: f.campaign_name ?? 'Sin nombre', pais: c.pais, ...conteos(f) })),
    semanas: semanas.map((f) => ({ desde: f.date_start, hasta: f.date_stop, pais: c.pais, ...conteos(f) })),
  }
}

/** @param {{method: string, query?: {mes?: string, pais?: string, marca?: string, red?: string}, env?: object, fetchFn?: Function, ahora?: () => Date, cuadro?: object}} p */
export async function responderPauta({ method, query = {}, env = process.env, fetchFn = fetch, ahora = () => new Date(), cuadro = CUADRO_MARCAS }) {
  if (method !== 'GET') return responder(405, { error: 'Solo GET' }, SIN_CACHE)
  const hoy = new Date(ahora().getTime() - 6 * 3600 * 1000).toISOString().slice(0, 10)
  const mes = query.mes ? String(query.mes) : hoy.slice(0, 7)
  const [pais, marca, red] = ['pais', 'marca', 'red'].map((k) => String(query[k] ?? ''))
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(mes) || mes > hoy.slice(0, 7)) return responder(400, { error: 'mes debe tener la forma AAAA-MM y no ser futuro' }, SIN_CACHE)
  if ((pais && !['GT', 'SV'].includes(pais)) || (marca && !cuadro[marca]) || (red && !PLATAFORMA[red])) return responder(400, { error: 'Filtro desconocido' }, SIN_CACHE)
  if (!String(env?.META_TOKEN ?? '').trim()) return responder(200, { fuente: 'sin_token', aviso: 'Todavía no hay token de Meta.' }, SIN_CACHE)
  if (!cuadroListo(cuadro)) return responder(503, { error: 'Falta el cuadro de cuentas de Meta.' }, SIN_CACHE)

  const clave = [mes, pais, marca, red].join('|')
  const guardado = cache.get(clave)
  const vida = guardado?.cuerpo.avisos.length ? CACHE_CON_AVISOS_MS : vidaCache(mes, ahora().getTime())
  if (guardado && ahora().getTime() - guardado.en < vida) return responder(200, guardado.cuerpo)

  // Una cuenta publicitaria sirve a todas las marcas de su país (la de El Salvador: RED SV y DATA RED, anotada solo en la
  // primera); la marca se separa después por la página de cada anuncio. Cada cuenta se lee una sola vez.
  const cuentas = [...new Map(cuentasDelCuadro(cuadro).filter((c) => c.red === 'ads' && (!pais || c.pais === pais) && (!marca || c.pais === cuadro[marca].pais)).map((c) => [c.id, c])).values()]
  const rango = rangoDias(mes, hoy)
  const anterior = rangoAnterior(mes, hoy)
  const op = { env, fetchFn }
  const r = await Promise.allSettled(cuentas.map((c) => leerCuenta(c, { rango, anterior, marca, red, marcaDe: marcaPorCuenta(cuadro), op })))
  const errores = r.filter((x) => x.status === 'rejected').map((x) => x.reason)
  if (cuentas.length && errores.length === cuentas.length) {
    if (guardado) return responder(200, { ...guardado.cuerpo, avisos: ['Meta no respondió ahora: se muestran los datos guardados.'] })
    const e = errores[0] instanceof ErrorMeta ? errores[0] : new ErrorMeta('otro', 'No se pudieron leer los indicadores de Meta.')
    console.error(`[Redes pauta] ${e.tipo}: ${e.message}`)
    return responder(e.tipo === 'limite' ? 429 : 502, { error: e.message, tipo: e.tipo }, SIN_CACHE)
  }
  const bien = r.filter((x) => x.status === 'fulfilled').map((x) => x.value)
  const avisos = r.flatMap((x, i) => (x.status === 'rejected' ? [`${cuentas[i].pais === 'GT' ? 'Guatemala' : 'El Salvador'}: ${x.reason?.message ?? 'no se pudo leer'}`] : []))
  const cuerpo = {
    fuente: 'meta', actualizado: ahora().toISOString(), hoy, mes, rango, rangoAnterior: anterior, avisos,
    paises: cuentas.map((c, i) => (r[i].status === 'fulfilled' ? { pais: c.pais, moneda: r[i].value.moneda, actual: r[i].value.actual, anterior: r[i].value.anterior } : { pais: c.pais, moneda: null, actual: null, anterior: null, error: true })),
    campanas: bien.flatMap((x) => x.campanas), semanas: bien.flatMap((x) => x.semanas),
  }
  cache.set(clave, { en: ahora().getTime(), cuerpo })
  return responder(200, cuerpo)
}
