// Canales de marketing · Mailing · aviso DINÁMICO a un ejecutivo con sus correos por corregir (15/12/2026).
// Basado en la plantilla de Keily (armarCorreo): saludo, «⚠ Urgente» si algún correo rebotó en 3+ campañas, 3
// numeritos, plazo con fecha y hora, una tarjeta por cliente, «Qué hacer», botón al Store y pie.
// Compatible con Outlook: solo tablas, estilos en línea, 620 px, sin flex ni variables CSS.
// NUNCA envía nada: arma el HTML, el texto y el borrador .eml que la persona revisa y envía desde su correo.
import { LOGO_CORREO, ENLACE_CORREGIR } from './correoEjecutivo.js'
import { HORAS_PLAZO } from './plazo.js'
import { venceAviso } from './diasHabiles.js'
import { MUCHAS_CAMPANAS, porCliente } from './rebotes.js'

/**
 * Store de Contactos Clientes. El Store no tiene una dirección para abrir un cliente por su código (revisado el
 * 15/12/2026 en InnovAIgt/CumplimientoClientes: las secciones cambian sin cambiar la URL), así que «Corregir ›» abre
 * el inicio. Si algún día existe, se cambia solo aquí.
 */
export const urlCliente = () => ENLACE_CORREGIR
export { HORAS_PLAZO }

const F = "'Segoe UI',Helvetica,Arial,sans-serif"
export const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
const s = (n, uno, varios) => (n === 1 ? uno : varios)
const ETIQUETA = { no_existe: '✉ Correo no existe', dominio: '🌐 Dominio no existe' }

/** «jueves, 17 de diciembre · 8:05 p. m.» (hora de Guatemala). */
export function fechaLimite(horas = HORAS_PLAZO, ahora = Date.now(), pais = 'GT') {
  // 1 día hábil (18/12/2026): el siguiente día hábil a la misma hora; se saltan fines de semana y feriados del país.
  const d = new Date(venceAviso(ahora, pais))
  const dia = d.toLocaleDateString('es-GT', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'America/Guatemala' })
  const hora = d.toLocaleTimeString('es-GT', { hour: 'numeric', minute: '2-digit', timeZone: 'America/Guatemala' })
  return `${dia} · ${hora}`
}

/** País del ejecutivo según sus clientes (para sus feriados). */
export const paisAviso = (personas = []) => personas.flatMap((p) => p.empresas ?? []).map((e) => e.pais).find(Boolean) || 'GT'

/** Números del aviso con los correos MARCADOS. */
export function cuentasAviso(personas = []) {
  const noExiste = personas.filter((p) => p.grupo === 'no_existe').length
  return {
    total: personas.length,
    noExiste,
    dominio: personas.length - noExiste,
    clientes: porCliente(personas).length,
    urgente: personas.some((p) => p.nCampanas >= MUCHAS_CAMPANAS),
    posible: personas.some((p) => !p.clientes?.length),
  }
}

/** Asunto en singular o plural; «URGENTE» si algún correo rebotó en 3+ campañas. */
export function asuntoAviso(personas = [], horas = HORAS_PLAZO) {
  const c = cuentasAviso(personas)
  return `${c.urgente ? 'URGENTE · ' : ''}${c.total} ${s(c.total, 'correo', 'correos')} de tus clientes por corregir · Plazo 1 día hábil`
}

const pildora = (grupo) => grupo === 'no_existe'
  ? `<span style="display:inline-block;background:#fde7ea;color:#b4233a;font:700 11px ${F};border-radius:20px;padding:3px 9px">${ETIQUETA.no_existe}</span>`
  : `<span style="display:inline-block;background:#fff1cc;color:#8a6500;font:700 11px ${F};border-radius:20px;padding:3px 9px">${ETIQUETA.dominio}</span>`

/**
 * HTML del aviso. ejecutivo = nombre completo; personas = SOLO los correos marcados (con «empresas» de ese ejecutivo).
 * @param {{ejecutivo: string, personas: object[], horas?: number, ahora?: number}} p
 */
export function armarAviso({ ejecutivo, personas = [], horas = HORAS_PLAZO, ahora = Date.now() }) {
  const nombre = String(ejecutivo || '').trim().split(/\s+/)[0] || 'equipo'
  const c = cuentasAviso(personas)
  // Tarjetas por cliente (18/12/2026, Keily: «mejora esta parte»): cabeza con inicial, código y cuántos correos;
  // cada correo en su fila con el problema en una pastilla y «Rebotó en N campañas» en texto (sin rayitas).
  const bloques = porCliente(personas).map((cl) => {
    const filas = cl.personas.map((i, k) => {
      const borde = k ? 'border-top:1px solid #eef0f5;' : ''
      const muchas = i.nCampanas >= MUCHAS_CAMPANAS
      return `<tr>
   <td style="padding:12px 16px;${borde}vertical-align:top">
    <div style="font:700 14px ${F};color:#1d2230;word-break:break-all">${esc(i.correo)}</div>
    <div style="font:12px ${F};color:#7a8194;padding-top:3px">${esc(i.cargo)}</div>
    <div style="padding-top:8px">${pildora(i.grupo)}<span style="display:inline-block;font:600 11.5px ${F};color:${muchas ? '#b4233a' : '#7a8194'};padding-left:8px">${muchas ? '⚠ ' : ''}Rebotó en ${i.nCampanas} ${s(i.nCampanas, 'campaña', 'campañas')}</span></div></td></tr>`
    }).join('')
    const codigo = [cl.codigo, cl.pais].filter(Boolean).join(' · ')
    const inicial = esc(String(cl.cliente || '?').trim().charAt(0).toUpperCase())
    return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 14px;border:1px solid #e3e6ee;border-radius:14px;background:#ffffff">
   <tr><td style="padding:12px 16px;background:#f7f8fb;border-bottom:1px solid #eef0f5;border-radius:14px 14px 0 0">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
     <td width="38" valign="middle"><div style="width:30px;height:30px;border-radius:9px;background:#c43c50;color:#ffffff;text-align:center;font:800 14px/30px ${F}">${inicial}</div></td>
     <td valign="middle"><div style="font:800 14.5px ${F};color:#1d2230">${esc(cl.cliente)}</div>
      <div style="font:11.5px ${F};color:#9aa0b0;padding-top:1px">${esc(codigo)}${codigo ? ' · ' : ''}${cl.personas.length} ${s(cl.personas.length, 'correo', 'correos')} por corregir</div></td>
     <td align="right" valign="middle" style="white-space:nowrap"><a href="${esc(urlCliente(cl.codigo))}" target="_blank" style="display:inline-block;font:800 12px ${F};color:#c43c50;text-decoration:none;border:1px solid #f0c3ca;border-radius:8px;padding:6px 11px;background:#ffffff">Corregir ›</a></td></tr></table></td></tr>${filas}</table>`
  }).join('')
  const posible = c.posible
    ? `<tr><td bgcolor="#ffffff" style="background:#ffffff;padding:12px 28px 0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#fff8e6;border:1px dashed #d9a520;border-radius:12px"><tr><td style="padding:10px 14px;font:13px ${F};color:#7a5800"><b>Algunos correos son «posible cliente por dominio»:</b> no están en tu cartera, pero su dominio coincide con un cliente tuyo. Confirma antes de corregir.</td></tr></table></td></tr>`
    : ''
  const pasos = [
    ['1', 'Confirma con tu cliente cuál es su correo correcto.'],
    ['2', 'Actualízalo en el <b>Store de Contactos Clientes</b> (botón de abajo o «Corregir ›» en cada cliente).'],
    ['3', 'Si el correo ya está bien, responde este correo para que Marketing lo revise.'],
  ].map((x) => `<tr><td width="34" valign="top" style="padding:0 0 10px"><span style="display:inline-block;width:24px;height:24px;text-align:center;border-radius:12px;background:#1a1d27;color:#ffffff;font:800 12px/24px ${F}">${x[0]}</span></td><td style="padding:2px 0 10px;font:14px ${F};color:#3a4054">${x[1]}</td></tr>`).join('')
  const hoy = new Date(ahora).toLocaleDateString('es-GT', { timeZone: 'America/Guatemala' })
  return `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>Correos por corregir</title></head>
<body style="margin:0;padding:0;background:#eceef4">
<div style="display:none;max-height:0;overflow:hidden;mso-hide:all">${esc(nombre)}, tienes ${c.total} ${s(c.total, 'correo', 'correos')} que corregir de tu cartera de clientes. Plazo: 1 día hábil.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#eceef4" style="background:#eceef4"><tr><td align="center" style="padding:28px 12px">
<table role="presentation" width="620" cellpadding="0" cellspacing="0" style="width:620px;max-width:620px">
 <tr><td bgcolor="#1a1d27" style="background:#1a1d27;border-radius:18px 18px 0 0;padding:22px 28px">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
   <td><table role="presentation" cellpadding="0" cellspacing="0"><tr>
    <td width="44" style="width:44px"><img src="${LOGO_CORREO}" width="44" height="44" alt="RED" style="display:block;width:44px;height:44px;border:0;outline:none;text-decoration:none"></td>
    <td style="padding-left:10px;font:800 14px ${F};color:#ffffff">RED Intelfon<div style="font:600 11.5px ${F};color:#b7bbc6">Marketing</div></td></tr></table></td>
   <td align="right"><span style="display:inline-block;background:${c.urgente ? '#c43c50' : '#3a3f52'};color:#ffffff;font:800 11px ${F};border-radius:20px;padding:4px 11px">${c.urgente ? '⚠ Urgente' : 'Aviso'}</span></td></tr></table>
  <div style="font:800 26px/1.2 ${F};color:#ffffff;padding-top:22px">Hola ${esc(nombre)} 👋</div>
  <div style="font:16px/1.5 ${F};color:#d4d7e0;padding-top:8px">Tienes <b style="color:#ff8a99">${c.total} ${s(c.total, 'correo', 'correos')} que corregir</b> de tu cartera de clientes. Te los dejamos ordenados por cliente.</div>
 </td></tr>
 <tr><td bgcolor="#ffffff" style="background:#ffffff;padding:22px 28px 6px">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
   <td width="32%" valign="top" bgcolor="#ffffff" style="background:#ffffff;border:1px solid #e3e6ee;border-top:4px solid #c43c50;border-radius:12px;padding:14px 12px"><div style="font:900 28px ${F};color:#c43c50">${c.total}</div><div style="font:700 12px ${F};color:#3a4054;padding-top:2px">${s(c.total, 'correo', 'correos')} por corregir<div style="font:500 11px ${F};color:#9aa0b0;padding-top:2px">en ${c.clientes} ${s(c.clientes, 'cliente', 'clientes')}</div></div></td>
   <td width="2%"></td>
   <td width="32%" valign="top" bgcolor="#ffffff" style="background:#ffffff;border:1px solid #e3e6ee;border-top:4px solid #b4233a;border-radius:12px;padding:14px 12px"><div style="font:900 28px ${F};color:#b4233a">${c.noExiste}</div><div style="font:700 12px ${F};color:#3a4054;padding-top:2px">Correo no existe<div style="font:500 11px ${F};color:#9aa0b0;padding-top:2px">la cuenta no existe</div></div></td>
   <td width="2%"></td>
   <td width="32%" valign="top" bgcolor="#ffffff" style="background:#ffffff;border:1px solid #e3e6ee;border-top:4px solid #d9a400;border-radius:12px;padding:14px 12px"><div style="font:900 28px ${F};color:#d9a400">${c.dominio}</div><div style="font:700 12px ${F};color:#3a4054;padding-top:2px">Dominio no existe<div style="font:500 11px ${F};color:#9aa0b0;padding-top:2px">lo que va después de la @</div></div></td>
  </tr></table></td></tr>
 <tr><td bgcolor="#ffffff" style="background:#ffffff;padding:14px 28px 4px">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#fffaf0;border:1px solid #f3d27a;border-radius:12px"><tr>
   <td width="52" align="center" valign="middle" style="padding:12px 0 12px 14px"><div style="width:36px;height:36px;border-radius:10px;background:#f6c343;text-align:center;font:20px/36px ${F}">⏰</div></td>
   <td valign="middle" style="padding:12px 16px"><div style="font:800 15px ${F};color:#5c4500">Tienes 1 día hábil para corregirlos</div>
    <div style="font:13px ${F};color:#7a6420;padding-top:2px">Fecha límite: <b>${esc(fechaLimite(horas, ahora, paisAviso(personas)))}</b></div></td></tr></table></td></tr>
 ${posible}
 <tr><td bgcolor="#ffffff" style="background:#ffffff;padding:18px 28px 6px">
  <div style="font:800 12px ${F};color:#9aa0b0;letter-spacing:1px;text-transform:uppercase;padding-bottom:10px">Correos a revisar</div>
  ${bloques}</td></tr>
 <tr><td bgcolor="#ffffff" style="background:#ffffff;padding:8px 28px 6px">
  <div style="font:800 12px ${F};color:#9aa0b0;letter-spacing:1px;text-transform:uppercase;padding-bottom:10px">Qué hacer</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${pasos}</table></td></tr>
 <tr><td bgcolor="#ffffff" align="center" style="background:#ffffff;padding:8px 28px 26px">
  <table role="presentation" cellpadding="0" cellspacing="0"><tr><td bgcolor="#c43c50" style="background:#c43c50;border-radius:12px">
   <a href="${esc(ENLACE_CORREGIR)}" target="_blank" style="display:inline-block;padding:14px 30px;font:800 15px ${F};color:#ffffff;text-decoration:none;border-radius:12px">Ir a corregir en el Store de clientes ›</a></td></tr></table>
  <div style="font:12px ${F};color:#9aa0b0;padding-top:10px">Entra con tu usuario del Store. ¿Dudas? Responde a este correo.</div>
 </td></tr>
 <tr><td bgcolor="#1a1d27" style="background:#1a1d27;border-radius:0 0 18px 18px;padding:16px 28px;font:11.5px/1.5 ${F};color:#8b909e">
  Aviso preparado desde el <b style="color:#b7bbc6">Dashboard de Canales de marketing</b> · ${esc(hoy)}<br>Si un correo ya está corregido, ignora esa fila.</td></tr>
</table></td></tr></table></body></html>`
}

/** Texto simple del mismo aviso (parte de texto del .eml y respaldo al copiar). */
export function textoAviso({ ejecutivo, personas = [], horas = HORAS_PLAZO, ahora = Date.now() }) {
  const nombre = String(ejecutivo || '').trim().split(/\s+/)[0] || 'equipo'
  const c = cuentasAviso(personas)
  const lista = porCliente(personas).map((cl) => `${cl.cliente}${cl.codigo ? ` (${cl.codigo})` : ''}\n${cl.personas.map((p) => `  - ${p.correo} · ${p.cargo} · ${ETIQUETA[p.grupo]?.slice(2) ?? ''} · ${p.nCampanas} ${s(p.nCampanas, 'campaña', 'campañas')} con rebote`).join('\n')}`).join('\n\n')
  return `Hola ${nombre}:\n\n${c.urgente ? 'URGENTE. ' : ''}Tienes ${c.total} ${s(c.total, 'correo', 'correos')} que corregir de tu cartera de clientes (${c.noExiste} no ${s(c.noExiste, 'existe', 'existen')} · ${c.dominio} con dominio que no existe).\n\nPlazo: 1 día hábil, antes del ${fechaLimite(horas, ahora, paisAviso(personas))}.\n\n${lista}\n\nQué hacer:\n1. Confirma con tu cliente cuál es su correo correcto.\n2. Actualízalo en el Store de Contactos Clientes: ${ENLACE_CORREGIR}\n3. Si el correo ya está bien, responde este correo para que Marketing lo revise.\n\nEquipo de Marketing · RED Intelfon`
}

const base64 = (texto) => {
  const bytes = new TextEncoder().encode(texto)
  let bin = ''
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(bin)
}
const enLineas = (texto) => base64(texto).match(/.{1,76}/g).join('\r\n')

/** Borrador .eml (X-Unsent: 1: se abre como correo nuevo SIN enviar). Para = ejecutivo; CC = Marketing (si se puso). */
export function emlAviso({ ejecutivo, personas = [], para, cc = '', horas = HORAS_PLAZO, ahora = Date.now() }) {
  const limite = `RED_INTELFON_AVISO_${ahora}`
  const encabezados = [
    `To: ${para}`,
    ...(cc ? [`Cc: ${cc}`] : []),
    `Subject: =?UTF-8?B?${base64(asuntoAviso(personas, horas))}?=`,
    'MIME-Version: 1.0',
    'X-Unsent: 1',
    `Content-Type: multipart/alternative; boundary="${limite}"`,
  ]
  const datos = { ejecutivo, personas, horas, ahora }
  const texto = `--${limite}\r\nContent-Type: text/plain; charset="utf-8"\r\nContent-Transfer-Encoding: base64\r\n\r\n${enLineas(textoAviso(datos))}\r\n`
  const html = `--${limite}\r\nContent-Type: text/html; charset="utf-8"\r\nContent-Transfer-Encoding: base64\r\n\r\n${enLineas(armarAviso(datos))}\r\n`
  return `${encabezados.join('\r\n')}\r\n\r\n${texto}${html}--${limite}--\r\n`
}
