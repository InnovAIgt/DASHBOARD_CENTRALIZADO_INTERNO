// Canales de marketing · Mailing · RESUMEN DIARIO de correos corregidos para Marketing (15/12/2026; plantilla de
// Keily «resumen_corregidos_marketing», función armarResumen(datos)).
// Se arma solo con los datos del día: corregidos hoy por ejecutivo (viejo tachado → nuevo), confirmados, pendientes de
// más del plazo (datos/plazo.js) por ejecutivo, faltan por corregir, «Qué hacer en Brevo» y los botones al dashboard.
// Compatible con Outlook: solo tablas, estilos en línea, 620 px, sin flex ni variables CSS.
// NUNCA envía nada por sí solo: lo usa server/mailing/resumenDiario.js, que está APAGADO por defecto.
import { esc } from './avisoCorreo.js'
import { HORAS_PLAZO } from './plazo.js'
import { aCsv } from './csv.js'
import { iniciales, LOGO_CORREO } from './correoEjecutivo.js'
import { COLUMNAS_BREVO, mesGuatemala } from './rebotes.js'
import { urlVista } from './vistaInicial.js'

const F = "'Segoe UI',Helvetica,Arial,sans-serif"
const s = (n, uno, varios) => (n === 1 ? uno : varios)
const DIA = new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: 'America/Guatemala' })
/** «2026-12-15» (día de Guatemala) o ''. */
export const diaGuatemala = (v) => { const t = typeof v === 'number' ? v : Date.parse(v); return Number.isFinite(t) ? DIA.format(new Date(t)) : '' }
const horaGuatemala = (v) => { const t = Date.parse(v); return Number.isFinite(t) ? new Date(t).toLocaleTimeString('es-GT', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'America/Guatemala' }) : '' }

/**
 * Datos del resumen a partir de resumenRebotes() (ya con las correcciones aplicadas).
 * @param {{porCorregir: object[], corregidos: object[]}} resumen
 * @param {{ahora?: number, dashboard?: string, pendientesVencidos?: {ejecutivo: string, n: number}[]}} opciones
 */
export function datosResumen(resumen, { ahora = Date.now(), dashboard = '', pendientesVencidos = [] } = {}) {
  // «Hoy» = las últimas 24 horas: el cron corre a las 18:00 de Guatemala y así no se pierde lo corregido en la noche.
  const desde = ahora - 86_400_000
  const mes = mesGuatemala(new Date(ahora).toISOString())
  const todos = resumen?.corregidos ?? []
  const deHoy = todos.filter((p) => { const t = Date.parse(p.correccion?.fecha); return t > desde && t <= ahora })
  return {
    fecha: ahora,
    dashboard,
    corregidos: deHoy.map((p) => ({
      ejecutivo: p.correccion.ejecutivo || 'Sin ejecutivo asignado', pais: p.correccion.pais ?? '', cliente: p.correccion.cliente ?? '',
      codigo: p.correccion.codigo ?? '', cargo: p.correccion.cargo ?? '', viejo: p.correo, nuevo: (p.correccion.nuevos ?? [p.correccion.nuevo]).join(' / '),
      hora: horaGuatemala(p.correccion.fecha), campanas: p.nCampanas ?? 0, estado: p.correccion.estado,
    })),
    personas: deHoy,
    confirmados: todos.filter((p) => p.correccion?.estado === 'confirmado').length,
    porActualizar: todos.filter((p) => p.correccion?.estado === 'corregido').length,
    pendientesVencidos: pendientesVencidos.filter((x) => x.n > 0).sort((a, b) => b.n - a.n),
    totalPorCorregir: resumen?.porCorregir?.length ?? 0,
    totalCorregidosMes: todos.filter((p) => mesGuatemala(p.correccion?.fecha) === mes).length,
  }
}

/** Asunto en singular o plural. */
export const asuntoResumen = (d) => `✅ ${d.corregidos.length} ${s(d.corregidos.length, 'correo corregido', 'correos corregidos')} hoy · actualízalos en Brevo`

/** CSV adjunto (lista para Brevo) con los corregidos de hoy. */
export const csvResumen = (d) => aCsv(COLUMNAS_BREVO, d.personas ?? [])

/** HTML del resumen. */
export function armarResumen(d) {
  const n = d.corregidos.length
  const fecha = new Date(d.fecha).toLocaleDateString('es-GT', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'America/Guatemala' })
  const venc = d.pendientesVencidos.reduce((a, b) => a + b.n, 0)
  const ver = urlVista(d.dashboard)
  const ejecs = [...new Set(d.corregidos.map((c) => c.ejecutivo))]
  const bloques = ejecs.map((e) => {
    const de = d.corregidos.filter((c) => c.ejecutivo === e)
    const paises = [...new Set(de.map((c) => c.pais).filter(Boolean))].join(' / ')
    return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 12px;border:1px solid #e6e8ef;border-left:4px solid #2f8f76;border-radius:12px;background:#ffffff">
   <tr><td colspan="2" style="padding:10px 14px;background:#f6faf8;border-bottom:1px solid #e6efea">
    <span style="display:inline-block;width:26px;height:26px;border-radius:50%;background:#2f8f76;color:#ffffff;font:800 11px/26px ${F};text-align:center;vertical-align:middle">${esc(iniciales(e))}</span>
    <span style="font:800 14px ${F};color:#1d2230;padding-left:6px;vertical-align:middle">${esc(e)}</span>
    <span style="font:12px ${F};color:#7a8194;vertical-align:middle">${paises ? ` · ${esc(paises)}` : ''} · ${de.length} ${s(de.length, 'corregido', 'corregidos')}</span></td></tr>
   ${de.map((c, k) => {
    const borde = k ? 'border-top:1px solid #eef0f5;' : ''
    return `<tr><td style="padding:10px 14px;${borde}vertical-align:top">
     <div style="font:700 13px ${F};color:#1d2230">🏢 ${esc(c.cliente)} <span style="font-weight:400;font-size:11px;color:#9aa0b0">${esc([c.codigo, c.cargo].filter(Boolean).join(' · '))}</span></div>
     <div style="padding-top:6px;font:12.5px ${F};word-break:break-all"><span style="color:#b4233a;text-decoration:line-through">${esc(c.viejo)}</span><span style="color:#9aa0b0;padding:0 6px">→</span><b style="color:#1f7a63">${esc(c.nuevo)}</b></div>
     <div style="font:11px ${F};color:#9aa0b0;padding-top:4px">Había rebotado en ${c.campanas} ${s(c.campanas, 'campaña', 'campañas')}</div></td>
    <td width="90" align="right" style="padding:10px 14px;${borde}vertical-align:top;white-space:nowrap"><span style="display:inline-block;background:#e3f4ee;color:#1f7a63;font:800 11px ${F};border-radius:20px;padding:3px 9px">✓ ${esc(c.hora)}</span></td></tr>`
  }).join('')}
  </table>`
  }).join('')
  const vencHtml = d.pendientesVencidos.length ? `<tr><td bgcolor="#ffffff" style="background:#ffffff;padding:4px 28px 6px">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#fff3f5;border:1px solid #f3c2ca;border-radius:12px"><tr><td style="padding:12px 14px">
   <div style="font:800 13.5px ${F};color:#b4233a">⏰ Siguen pendientes después de ${HORAS_PLAZO} h · ${venc}</div>
   <div style="font:12.5px ${F};color:#6b4a50;padding-top:6px">${d.pendientesVencidos.map((p) => `<b>${esc(p.ejecutivo)}</b> ${p.n}`).join(' &nbsp;·&nbsp; ')}</div>
  </td></tr></table></td></tr>` : ''
  const pasos = [
    ['1', 'Descarga la lista de corregidos (va adjunta a este correo y también está en el dashboard).'],
    ['2', 'En Brevo, busca cada contacto por el correo viejo y cámbialo por el nuevo (o importa la lista).'],
    ['3', 'Listo: en la siguiente campaña el dashboard confirma si ya llegan.'],
  ].map((x) => `<tr><td width="34" valign="top" style="padding:0 0 10px"><span style="display:inline-block;width:24px;height:24px;text-align:center;border-radius:50%;background:#1a1d27;color:#ffffff;font:800 12px/24px ${F}">${x[0]}</span></td><td style="padding:2px 0 10px;font:14px ${F};color:#3a4054">${x[1]}</td></tr>`).join('')
  const botones = ver ? `<tr><td bgcolor="#ffffff" align="center" style="background:#ffffff;padding:8px 28px 26px">
  <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
   <td bgcolor="#2f8f76" style="border-radius:12px"><a href="${esc(ver)}" style="display:inline-block;padding:13px 22px;font:800 14px ${F};color:#ffffff;text-decoration:none;border-radius:12px">⬇ Descargar lista para Brevo</a></td>
   <td width="10"></td>
   <td style="border:2px solid #1a1d27;border-radius:12px"><a href="${esc(ver)}" style="display:inline-block;padding:11px 20px;font:800 14px ${F};color:#1a1d27;text-decoration:none;border-radius:12px">Ver en el dashboard ›</a></td>
  </tr></table></td></tr>` : ''
  const caja = (num, texto, fondo, color, colorTexto) => `<td width="23%" align="center" style="background:${fondo};border-radius:14px;padding:12px 4px"><div style="font:900 26px ${F};color:${color}">${num}</div><div style="font:600 11px ${F};color:${colorTexto}">${texto}</div></td>`

  return `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>Correos corregidos</title></head>
<body style="margin:0;padding:0;background:#eceef4">
<div style="display:none;max-height:0;overflow:hidden">${n} ${s(n, 'correo corregido', 'correos corregidos')} hoy. Actualízalos en Brevo antes de la próxima campaña.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#eceef4"><tr><td align="center" style="padding:28px 12px">
<table role="presentation" width="620" cellpadding="0" cellspacing="0" border="0" style="max-width:620px;width:100%">
 <tr><td bgcolor="#1a1d27" style="background:#1a1d27;border-radius:18px 18px 0 0;padding:22px 28px">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
   <td><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
    <td width="44" style="width:44px"><img src="${LOGO_CORREO}" width="44" height="44" alt="RED" style="display:block;width:44px;height:44px;border:0;outline:none;text-decoration:none"></td>
    <td style="padding-left:10px;font:800 14px ${F};color:#ffffff">RED Intelfon<div style="font:600 11.5px ${F};color:#b7bbc6">Marketing · Resumen del día</div></td></tr></table></td>
   <td align="right" style="font:600 12px ${F};color:#b7bbc6">${esc(fecha)}</td></tr></table>
  <div style="font:800 26px/1.2 ${F};color:#ffffff;padding-top:22px">✅ ${n} ${s(n, 'correo corregido', 'correos corregidos')} hoy</div>
  <div style="font:15px/1.5 ${F};color:#d4d7e0;padding-top:8px">Los ejecutivos actualizaron estos correos en el Store de clientes. <b style="color:#ffffff">Actualízalos en las listas de Brevo</b> antes de la próxima campaña para que ya no reboten.</div>
 </td></tr>
 <tr><td bgcolor="#ffffff" style="background:#ffffff;padding:20px 28px 6px">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
   ${caja(n, 'corregidos hoy', '#e9f6f1', '#1f7a63', '#4f7d70')}<td width="2.6%"></td>
   ${caja(d.confirmados, 'confirmados<br>(ya llegan)', '#f4f5f9', '#1d2230', '#7a8194')}<td width="2.6%"></td>
   ${caja(venc, `pendientes<br>+${HORAS_PLAZO} h`, '#fff0f2', '#c43c50', '#8a5560')}<td width="2.6%"></td>
   ${caja(d.totalPorCorregir, 'faltan por<br>corregir', '#f4f5f9', '#1d2230', '#7a8194')}
  </tr></table>
  <div style="font:12px ${F};color:#7a8194;padding-top:10px;text-align:center">En el mes van <b style="color:#1f7a63">${d.totalCorregidosMes} ${s(d.totalCorregidosMes, 'correo corregido', 'correos corregidos')}</b>.</div>
 </td></tr>
 <tr><td bgcolor="#ffffff" style="background:#ffffff;padding:16px 28px 6px">
  <div style="font:800 12px ${F};color:#9aa0b0;letter-spacing:1px;text-transform:uppercase;padding-bottom:10px">Corregidos hoy, por ejecutivo</div>
  ${bloques}</td></tr>
 ${vencHtml}
 <tr><td bgcolor="#ffffff" style="background:#ffffff;padding:14px 28px 6px">
  <div style="font:800 12px ${F};color:#9aa0b0;letter-spacing:1px;text-transform:uppercase;padding-bottom:10px">Qué hacer en Brevo</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${pasos}</table></td></tr>
 ${botones}
 <tr><td bgcolor="#1a1d27" style="background:#1a1d27;border-radius:0 0 18px 18px;padding:16px 28px;font:11.5px/1.5 ${F};color:#8b909e">
  Resumen automático del <b style="color:#b7bbc6">Dashboard de Canales de marketing</b> · se envía una vez al día solo si hubo correcciones.<br>Los correos se muestran como están en el Store de clientes.</td></tr>
</table></td></tr></table></body></html>`
}

/** Texto simple (para clientes de correo sin HTML). */
export function textoResumen(d) {
  const lineas = [`${d.corregidos.length} ${s(d.corregidos.length, 'correo corregido', 'correos corregidos')} hoy en el Store de clientes. Actualízalos en Brevo.`, '']
  for (const c of d.corregidos) lineas.push(`- ${c.ejecutivo} · ${c.cliente} (${[c.codigo, c.cargo].filter(Boolean).join(' · ')}): ${c.viejo} → ${c.nuevo}`)
  lineas.push('', `Confirmados (ya llegan): ${d.confirmados}`, `Faltan por corregir: ${d.totalPorCorregir}`)
  if (d.pendientesVencidos.length) lineas.push(`Pendientes de más de ${HORAS_PLAZO} h: ${d.pendientesVencidos.map((p) => `${p.ejecutivo} ${p.n}`).join(', ')}`)
  const ver = urlVista(d.dashboard)
  if (ver) lineas.push('', `Ver en el dashboard: ${ver}`)
  return lineas.join('\n')
}
