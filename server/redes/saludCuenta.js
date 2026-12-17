/**
 * Canales de marketing · Redes sociales · «Estado de la cuenta» (17/12/2026, pedido de David; lo que el bot
 * «RED — Meta Ads Intelligence» lee y el dashboard no tenía). SOLO LECTURA de Meta, por cuenta publicitaria:
 *
 *   1. Cambios en la cuenta:   GET /act_<id>/activities         (quién cambió qué y cuándo; últimos 100)
 *   2. Recomendaciones de Meta: GET /act_<id>/recommendations    (y el puntaje de oportunidad 0–100 si Meta lo da,
 *                               con GET /act_<id>?fields=business + GET /<business>/recommendations)
 *   3. Anuncios con problemas:  GET /act_<id>/ads con effective_status DISAPPROVED, WITH_ISSUES o PENDING_REVIEW
 *                               (issues_info y ad_review_feedback dicen por qué)
 *
 * Cada parte se lee por separado: si Meta niega una (permiso), las otras siguen y `errores` dice cuál falló.
 * POR CONFIRMAR con una consulta de prueba (y el «sí» de Keily): permisos del token para /activities y
 * /recommendations, y el formato real de extra_data y body.
 */

export const ESTADOS_PROBLEMA = ['DISAPPROVED', 'WITH_ISSUES', 'PENDING_REVIEW']
const CAMPOS_ACTIVIDAD = 'event_type,translated_event_type,event_time,actor_name,object_name,object_type,extra_data'
// configured_status, campaign y adset con su estado: para separar los anuncios que siguen activos de los viejos (17/12/2026).
const CAMPOS_PROBLEMA = 'id,name,effective_status,configured_status,updated_time,campaign{name,effective_status},adset{effective_status},issues_info,ad_review_feedback,creative{thumbnail_url,image_url}'

/** Hora de Guatemala (UTC−6) «AAAA-MM-DD HH:MM» de una fecha de Meta. */
export function horaGt(fecha) {
  const t = Date.parse(fecha)
  if (!Number.isFinite(t)) return null
  return new Date(t - 6 * 3600 * 1000).toISOString().slice(0, 16).replace('T', ' ')
}

/** Texto corto de un valor de extra_data (número, texto u objeto). */
function valorCorto(v) {
  if (v === null || v === undefined || v === '') return null
  if (typeof v === 'object') return v.value != null ? valorCorto(v.value) : v.name ?? null
  return String(v).slice(0, 80)
}

/** Un cambio de /activities, en limpio. extra_data viene como texto JSON con old_value / new_value. */
export function cambioDeActividad(a = {}) {
  let extra = a.extra_data
  if (typeof extra === 'string') { try { extra = JSON.parse(extra) } catch { extra = null } }
  const tipo = String(a.event_type ?? '')
  return {
    fecha: horaGt(a.event_time),
    tipo,
    texto: a.translated_event_type || tipo.replace(/_/g, ' '),
    quien: a.actor_name ?? null,
    objeto: a.object_name ?? null,
    tipoObjeto: a.object_type ?? null,
    antes: valorCorto(extra?.old_value),
    despues: valorCorto(extra?.new_value),
    // Presupuestos y pujas vienen en centavos de la moneda de la cuenta.
    enCentavos: /budget|bid|spend_cap/i.test(tipo),
  }
}

/** Una recomendación de /recommendations, en limpio. */
export function recomendacion(r = {}) {
  const body = typeof r.body === 'string' ? r.body : r.body?.text ?? r.body?.message ?? null
  return {
    tipo: r.type ?? r.recommendation_name ?? null,
    texto: body,
    mejora: r.lift_estimate ?? null,
    puntos: r.opportunity_score_lift != null ? Number(r.opportunity_score_lift) : null,
    objetos: Array.isArray(r.object_ids) ? r.object_ids.length : 0,
    enlace: typeof r.url === 'string' && r.url.startsWith('https://') ? r.url : null,
  }
}

/** Un anuncio con problemas: por qué está rechazado o con problemas. */
export function anuncioConProblema(ad = {}) {
  const motivos = []
  for (const i of ad.issues_info ?? []) motivos.push(i.error_summary || i.error_message || null)
  const global = ad.ad_review_feedback?.global ?? {}
  for (const [k, v] of Object.entries(global)) motivos.push(typeof v === 'string' && v ? v : k.replace(/_/g, ' '))
  return {
    id: String(ad.id ?? ''),
    nombre: ad.name ?? 'Sin nombre',
    campana: ad.campaign?.name ?? null,
    estado: ad.effective_status ?? null,
    // Activo = el anuncio, su conjunto y su campaña están encendidos: el problema le pega a algo que hoy corre.
    activo: ad.configured_status === 'ACTIVE' && (ad.campaign?.effective_status ?? 'ACTIVE') === 'ACTIVE' && (ad.adset?.effective_status ?? 'ACTIVE') === 'ACTIVE',
    actualizado: horaGt(ad.updated_time),
    motivos: [...new Set(motivos.filter(Boolean))].slice(0, 4),
    miniatura: ad.creative?.thumbnail_url || ad.creative?.image_url || null,
  }
}

/** Lee el estado de UNA cuenta publicitaria. `llamar(ruta, params)` = una página; `llamarTodo` = todas las páginas. */
export async function leerEstadoCuenta({ cuentaId, marca, pais, llamar, llamarTodo, rango = null }) {
  const act = `/act_${cuentaId}`
  const errores = {}
  const parte = async (nombre, fn) => { try { return await fn() } catch (e) { errores[nombre] = e?.message ?? 'no se pudo leer'; return null } }
  const [actividades, recs, problemas, negocio] = await Promise.all([
    // Con el rango del mes (since/until): sin él, Meta da solo lo más reciente y un mes pasado sale vacío. Si Meta no
    // acepta el rango, se pide sin él (17/12/2026: el mes salía con 0 cambios).
    parte('cambios', () => (rango
      ? llamar(`${act}/activities`, { fields: CAMPOS_ACTIVIDAD, limit: 200, since: rango.since, until: rango.until }).catch(() => llamar(`${act}/activities`, { fields: CAMPOS_ACTIVIDAD, limit: 100 }))
      : llamar(`${act}/activities`, { fields: CAMPOS_ACTIVIDAD, limit: 100 }))),
    parte('recomendaciones', () => llamar(`${act}/recommendations`, {})),
    parte('problemas', () => llamarTodo(`${act}/ads`, { fields: CAMPOS_PROBLEMA, effective_status: ESTADOS_PROBLEMA, limit: 100 })),
    // El puntaje 0–100 solo viene en la consulta del negocio: si no hay acceso, se omite sin aviso.
    llamar(act, { fields: 'business' }).catch(() => null),
  ])
  let puntaje = null
  if (negocio?.business?.id) {
    const porNegocio = await llamar(`/${negocio.business.id}/recommendations`, {}).catch(() => null)
    const mia = (porNegocio?.data ?? []).find((x) => String(x.ad_account_id ?? '').replace(/^act_/, '') === String(cuentaId))
    if (mia?.opportunity_score != null) puntaje = Number(mia.opportunity_score)
  }
  const listaRecs = (recs?.data ?? []).flatMap((x) => (Array.isArray(x.recommendations) ? x.recommendations : [x])).map(recomendacion)
  return {
    cuenta: String(cuentaId), marca, pais,
    puntaje,
    cambios: (actividades?.data ?? []).map(cambioDeActividad).map((c) => ({ ...c, marca, pais })),
    recomendaciones: listaRecs.map((r) => ({ ...r, marca, pais })),
    problemas: (problemas ?? []).map(anuncioConProblema).map((p) => ({ ...p, marca, pais })),
    errores,
  }
}

/** Junta el estado de varias cuentas en uno (cada fila lleva su marca y país). */
export function juntarEstados(estados = []) {
  return {
    cuentas: estados.map((e) => ({ cuenta: e.cuenta, marca: e.marca, pais: e.pais, puntaje: e.puntaje, errores: e.errores })),
    cambios: estados.flatMap((e) => e.cambios).sort((a, b) => String(b.fecha).localeCompare(String(a.fecha))),
    recomendaciones: estados.flatMap((e) => e.recomendaciones).sort((a, b) => (b.puntos ?? 0) - (a.puntos ?? 0)),
    problemas: estados.flatMap((e) => e.problemas),
  }
}
