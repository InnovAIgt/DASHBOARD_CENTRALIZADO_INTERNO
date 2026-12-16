// Canales de marketing · Mailing · «Correos por corregir» con rebotes POR PERSONA (15/12/2026, mockups de Keily
// «correos por corregir» y «ejecutivo abierto»). Partes: 4 tarjetas, ejecutivos (exacta · posible · sin identificar)
// con su ventana y el aviso dinámico, listado de UNA fila por correo y «Otros rebotes» (no son correos mal escritos).
// Por defecto NO se envía nada: el aviso se copia o se baja como borrador .eml. «Enviar aviso» solo funciona si el
// servidor está en modo «prueba» o «activo» (MAILING_AVISOS_MODO; server/mailing/avisos.js). «Avisado» se guarda
// solo en este navegador.
import { useCallback, useEffect, useMemo, useState } from 'react'
import { ChevronDown, Download, X } from 'lucide-react'
import { empresasDe, fechaCorta, numero, paginar, pct } from '../../datos/calculos.js'
import { textosCampana } from '../../datos/campana.js'
import { correoValido, iniciales } from '../../datos/correoEjecutivo.js'
import { aCsv, descargarCsv } from '../../datos/csv.js'
import { armarAviso, asuntoAviso, emlAviso, HORAS_PLAZO, textoAviso } from '../../datos/avisoCorreo.js'
import {
  avisadosDe, corregidosDe, cuentasCorregidos, cumplimientoEjecutivo, ordenCumplimiento, textoCumplimiento, diaMes, ejecutivosAlDia, ejecutivosConPersonas, estadoPersona, ESTADOS, etiquetaMotivo, filtrarPersonas, FILTROS_ESTADO,
  GRUPOS, MUCHAS_CAMPANAS, OTROS, paisesDe, porCliente, textoEstado, textoMotivo,
} from '../../datos/rebotes.js'
import { CeldaEmpresas, textoEmpresas } from './empresas.jsx'
import { guardarLibreta, leerLibreta } from './Ejecutivos.jsx'
import { VentanaClave } from './Cargos.jsx'
import { enviarAviso, MODO_APAGADO, modoAvisos, textoConfirmar } from '../../datos/avisosEnvio.js'
import { permisoActual } from '../../datos/edicion.js'
import { Aviso, Tarjeta } from './piezas.jsx'

const hoy = () => new Date().toISOString().slice(0, 10)
const nombreArchivo = (t) => String(t).replace(/[^a-zA-ZÀ-ſ0-9]+/g, '_')
const s = (n, uno, varios) => (n === 1 ? uno : varios)

// ---- «Avisado» e historial: SOLO en este navegador (no hay tabla en la base; ver PENDIENTES.md) ----
const CLAVE_AVISOS = 'mkv2-avisos-rebotes'
const CLAVE_CC = 'mkv2-correo-marketing'
export const leerAvisos = () => { try { return JSON.parse(localStorage.getItem(CLAVE_AVISOS) || '{}') || {} } catch { return {} } }
const guardarAvisos = (a) => {
  try { localStorage.setItem(CLAVE_AVISOS, JSON.stringify(a)) } catch { /* solo en memoria */ }
  // Fuera del render (se llama dentro de setState): avisa a las demás partes de la pantalla.
  try { setTimeout(() => window.dispatchEvent(new Event('mkv2-avisos')), 0) } catch { /* sin ventana */ }
}

/** Fecha del último aviso de cada correo (de este navegador); se actualiza al marcar o enviar un aviso. */
export function useAvisados() {
  const [avisos, setAvisos] = useState(leerAvisos)
  useEffect(() => {
    const cambio = () => setAvisos(leerAvisos())
    window.addEventListener('mkv2-avisos', cambio)
    return () => window.removeEventListener('mkv2-avisos', cambio)
  }, [])
  return useMemo(() => avisadosDe(avisos), [avisos])
}

/** Píldora del estado: 🔴 Pendiente (+24 h) · 🟡 Avisado dd/mm · 🟢 Corregido dd/mm · ✅ Confirmado · ⚪ Quitado. */
export function PillEstado({ e }) {
  if (!e) return null
  return <span className={`mkv2-pc-estado is-${e.clave}${e.vencido ? ' is-vencido' : ''}`} data-tip={e.nota ?? undefined}>{ESTADOS[e.clave]?.icono} {textoEstado(e)}</span>
}
const leerCc = () => { try { return localStorage.getItem(CLAVE_CC) || '' } catch { return '' } }
const guardarCc = (v) => { try { localStorage.setItem(CLAVE_CC, v) } catch { /* solo en memoria */ } }

/** Cierra con Esc. */
function useEsc(cerrar) {
  useEffect(() => {
    const tecla = (e) => { if (e.key === 'Escape') cerrar() }
    document.addEventListener('keydown', tecla)
    return () => document.removeEventListener('keydown', tecla)
  }, [cerrar])
}

/** Rayitas de campañas con rebote (rojas desde 3). */
export function Rayitas({ n }) {
  return <span className={`mkv2-pc-rayitas ${n >= MUCHAS_CAMPANAS ? 'is-muchas' : ''}`} aria-hidden="true">
    {Array.from({ length: Math.min(n, 8) }, (_v, i) => <i key={i} />)}{n > 8 && <b>+{n - 8}</b>}
  </span>
}

/** Etiqueta de color del motivo + lo que dijo Brevo (o «según su rebote del dd/mm»). */
export function Motivo({ p, corto = false }) {
  const g = GRUPOS[p.grupo] ?? GRUPOS.sin_motivo
  return <span className="mkv2-pc-motivo">
    <span className={`mkv2-pc-etiqueta is-${p.grupo}`} data-tip={corto ? `${etiquetaMotivo(p)}\n${textoMotivo(p)}` : undefined}>{g.icono} {corto ? g.etiqueta : etiquetaMotivo(p)}</span>
    {!corto && <small data-tip={textoMotivo(p)}>{textoMotivo(p)}</small>}
  </span>
}

const ultimoTexto = (p) => `${fechaCorta(p.ultimo.fecha)} · #${p.ultimo.campana_id}`
const ultimoTip = (p, campanaDe) => textosCampana(campanaDe(p.ultimo.campana_id), p.ultimo.campana_id).unaLinea

// ---------------- 1. Las 4 tarjetas ----------------

export function TarjetasRebote({ r, t }) {
  const rebotesBrevo = (t.reboteTemporal ?? 0) + (t.rebotePermanente ?? 0)
  const k = cuentasCorregidos(r.corregidos ?? [])
  const avance = r.porCorregir.length + k.total ? (100 * k.total) / (r.porCorregir.length + k.total) : 0
  return <div className="mkv2-pc-kpis">
    <div className="mkv2-pc-kpi is-rojo" data-tip={`Correos por corregir: ${numero(r.porCorregir.length)} pendientes (y avisados), cada correo una vez.\nSolo «Correo no existe» y «Dominio no existe».\nYa corregidos en el Store: ${numero(k.total)} (${numero(k.esteMes)} este mes).`}>
      <small>Correos por corregir</small>
      <strong>{numero(r.porCorregir.length)}</strong>
      <span>pendientes · <b className="is-verde">{numero(k.esteMes)} ya {s(k.esteMes, 'corregido', 'corregidos')}</b> este mes</span>
      <span className="mkv2-pc-avance" aria-hidden="true"><i style={{ width: `${avance}%` }} /></span>
      <span><b className="is-rojo">✉ {numero(r.noExiste)}</b> no existen · <b className="is-ambar">🌐 {numero(r.dominio)}</b> dominio</span>
    </div>
    <div className="mkv2-pc-kpi" data-tip={`Personas distintas que rebotaron: ${numero(r.personas)}.\nBrevo cuenta ${numero(rebotesBrevo)} rebotes porque una misma persona puede rebotar en varias campañas.`}>
      <small>Personas con rebote</small>
      <strong>{numero(r.personas)}</strong>
      <span>{numero(rebotesBrevo)} rebotes en total · una persona puede rebotar en varias campañas{k.total ? <> · <b className="is-verde">{numero(k.total)} ya {s(k.total, 'corregida', 'corregidas')}</b></> : null}</span>
    </div>
    <div className="mkv2-pc-kpi is-ambar" data-tip={`Personas con rebote en ${MUCHAS_CAMPANAS} campañas o más: ${numero(r.tresOMas)}.\nSe les sigue enviando y siguen rebotando.`}>
      <small>Rebotaron en {MUCHAS_CAMPANAS}+ campañas</small>
      <strong>{numero(r.tresOMas)}</strong>
      <span>se les sigue enviando</span>
    </div>
    <div className="mkv2-pc-kpi is-verde" data-tip={`Tasa de entrega: ${numero(t.entregados)} de ${numero(t.enviados)} enviados (${pct(t.tasas?.entrega)}). Igual que en Brevo.`}>
      <small>Tasa de entrega</small>
      <strong>{pct(t.tasas?.entrega)}</strong>
      <span>igual que Brevo</span>
    </div>
  </div>
}

// ---------------- 2. Ejecutivos ----------------

/** Barra de cumplimiento: verde ≥80 %, ámbar 50–79 %, rojo <50 %. */
export function BarraCumplimiento({ c }) {
  return <span className={`mkv2-pc-cumple is-${c.tono}`} data-tip="Corregidos ÷ (corregidos + pendientes + avisados). Los «quitados» no cuentan como corregidos.">
    <span className="mkv2-pc-cumple-barra" aria-hidden="true"><i style={{ width: `${c.porcentaje ?? 0}%` }} /></span>
    <small>{textoCumplimiento(c)}</small>
  </span>
}

function TarjetaEjecutivo({ g, c, onAbrir }) {
  if (g.tipo === 'aldia') {
    return <button type="button" className="mkv2-pc-ejecutivo is-aldia" onClick={onAbrir} data-tip={`${g.ejecutivo}: sin correos por corregir`}>
      <span className="mkv2-avatar" aria-hidden="true">{iniciales(g.ejecutivo)}</span>
      <span className="mkv2-pc-ejecutivo-datos">
        <strong>{g.ejecutivo}</strong>
        <small>{[g.paises.join(' / '), 'sin correos por corregir'].filter(Boolean).join(' · ')}</small>
        {c && <BarraCumplimiento c={c} />}
      </span>
      <span className="mkv2-pc-ejecutivo-num" aria-hidden="true">✓</span>
      <span className="mkv2-ejecutivo-abrir">Abrir ›</span>
    </button>
  }
  const total = g.personas.length || 1
  const lugar = g.tipo === 'sin' ? 'Sin ejecutivo en la cartera' : `${g.paises.join(' / ') || '—'} · ${numero(g.campanas)} ${s(g.campanas, 'campaña', 'campañas')} con rebote`
  return <button type="button" className={`mkv2-pc-ejecutivo is-${g.tipo}`} onClick={onAbrir}
    data-tip={`${g.ejecutivo}: ${numero(g.personas.length)} correos por corregir (${numero(g.noExiste)} no existen · ${numero(g.dominio)} dominio)${g.tipo === 'posible' ? '\nPosible por dominio: confirmar antes de corregir.' : ''}`}>
    <span className="mkv2-avatar" aria-hidden="true">{iniciales(g.tipo === 'sin' ? 'Sin identificar' : g.ejecutivo)}</span>
    <span className="mkv2-pc-ejecutivo-datos">
      <strong>{g.ejecutivo}</strong>
      <small>{lugar}{g.tipo === 'posible' ? ' · confirmar' : ''}</small>
      <span className="mkv2-pc-barrita" aria-hidden="true"><i className="is-rojo" style={{ width: `${(100 * g.noExiste) / total}%` }} /><i className="is-ambar" style={{ width: `${(100 * g.dominio) / total}%` }} /></span>
      <small>{numero(g.noExiste)} no {s(g.noExiste, 'existe', 'existen')} · {numero(g.dominio)} dominio</small>
      {c && <BarraCumplimiento c={c} />}
    </span>
    <span className="mkv2-pc-ejecutivo-num">{numero(g.personas.length)}</span>
    <span className="mkv2-ejecutivo-abrir">Abrir ›</span>
  </button>
}

const csvResumenEjecutivos = (grupos, correoDe, cumple) => aCsv([
  { label: 'Ejecutivo de ventas', valor: (g) => g.ejecutivo },
  { label: 'Grupo', valor: (g) => ({ exacta: 'Coincidencia exacta', posible: 'Posible (por dominio)', sin: 'Sin identificar', aldia: 'Al día' }[g.tipo]) },
  { label: 'País', valor: (g) => g.paises.join(' / ') },
  { label: 'Correos por corregir', valor: (g) => g.personas.length },
  { label: 'Correo no existe', valor: (g) => g.noExiste },
  { label: 'Dominio no existe', valor: (g) => g.dominio },
  { label: 'Campañas con rebote', valor: (g) => g.campanas },
  { label: 'Clientes afectados', valor: (g) => g.clientes },
  { label: 'Cumplimiento %', valor: (g) => cumple(g).porcentaje ?? '' },
  { label: 'Corregidos', valor: (g) => cumple(g).corregidos },
  { label: 'Pendientes y avisados', valor: (g) => cumple(g).abiertos },
  { label: 'Corregidos a tiempo', valor: (g) => cumple(g).aTiempo ?? 'Sin registro de avisos' },
  { label: 'Correo del ejecutivo', valor: (g) => correoDe(g) || 'No configurado' },
], grupos)

export function EjecutivosRebote({ personas, corregidos = [], cruce, campanaDe }) {
  const grupos = useMemo(() => { const g = ejecutivosConPersonas(personas); return { ...g, alDia: ejecutivosAlDia(g, corregidos) } }, [personas, corregidos])
  const [libreta, setLibreta] = useState(leerLibreta)
  const [abierto, setAbierto] = useState(null)
  const [verMas, setVerMas] = useState(false)
  const [orden, setOrden] = useState('correos')
  const avisados = useAvisados()
  const cerrar = useCallback(() => setAbierto(null), [])
  const todos = [...grupos.exacta, ...grupos.posible, ...grupos.sin, ...grupos.alDia]
  const cumplimientos = useMemo(() => new Map(todos.map((g) => [g.clave, cumplimientoEjecutivo(g, corregidos, avisados)])), [grupos, corregidos, avisados]) // eslint-disable-line react-hooks/exhaustive-deps
  const cumple = (g) => cumplimientos.get(g.clave)
  const ordenar = (lista) => (orden === 'cumplimiento' ? [...lista].sort(ordenCumplimiento(cumple)) : lista)
  const elegido = todos.find((g) => g.clave === abierto)
  const correoDe = (g) => libreta[g.ejecutivo] || g.correoEjecutivo || ''
  const guardarCorreo = (nombre, correo) => setLibreta((l) => {
    const nueva = { ...l }
    if (correo) nueva[nombre] = correo
    else delete nueva[nombre]
    guardarLibreta(nueva)
    return nueva
  })
  const resumen = () => descargarCsv(`RED_Intelfon_Resumen_Correcciones_Por_Ejecutivo_${hoy()}`, csvResumenEjecutivos(todos, correoDe, cumple))
  const VISIBLES = 6
  const bloque = (titulo, lista, clase = '') => {
    const ordenada = ordenar(lista)
    const mostrar = verMas ? ordenada : ordenada.slice(0, VISIBLES)
    return <>
      <div className={`mkv2-subtitulo-bloque ${clase}`}>{titulo} · {clase === 'is-verde' ? `${numero(lista.length)} ${s(lista.length, 'ejecutivo', 'ejecutivos')}` : `${numero(lista.reduce((n, g) => n + g.personas.length, 0))} correos`}</div>
      {lista.length
        ? <div className="mkv2-ejecutivos3">
          {mostrar.map((g) => <TarjetaEjecutivo key={g.clave} g={g} c={cumple(g)} onAbrir={() => setAbierto(g.clave)} />)}
          {!verMas && lista.length > VISIBLES && <button type="button" className="mkv2-pc-ejecutivo is-mas" onClick={() => setVerMas(true)}>+{numero(lista.length - VISIBLES)} ejecutivos más</button>}
        </div>
        : <p className="mkv2-nota">Ninguno con los filtros actuales.</p>}
    </>
  }
  return <Tarjeta titulo="Correos pendientes por ejecutivo de ventas" sub="Abre un ejecutivo para ver sus correos por cliente y preparar el aviso."
    acciones={<>
      <div className="mkv2-segmento" role="group" aria-label="Ordenar ejecutivos">
        <button type="button" className={orden === 'correos' ? 'is-activo' : ''} onClick={() => setOrden('correos')}>Más correos</button>
        <button type="button" className={orden === 'cumplimiento' ? 'is-activo' : ''} onClick={() => setOrden('cumplimiento')}>Menor cumplimiento</button>
      </div>
      <button type="button" className="fv2-pildora" onClick={resumen} disabled={!todos.length}><Download size={13} />Resumen por ejecutivo (CSV)</button>
    </>}>
    {cruce && cruce !== 'ok' && <Aviso titulo="Pendiente del cruce" texto="No se pudo leer Cumplimiento de Clientes: todos los correos quedan en «Sin identificar» hasta que responda." />}
    {bloque('Coincidencia exacta', grupos.exacta)}
    {bloque('Posible (por dominio)', grupos.posible, 'is-ambar')}
    {bloque('Sin identificar', grupos.sin)}
    {grupos.alDia.length > 0 && bloque('Al día', grupos.alDia, 'is-verde')}
    <p className="mkv2-nota mkv2-pc-leyenda"><i className="is-rojo" /> Correo no existe · <i className="is-ambar" /> Dominio no existe · borde punteado = posible cliente por dominio (confirmar antes de corregir). Cada correo cuenta una vez por ejecutivo.</p>
    {elegido && <VentanaEjecutivo key={elegido.clave} g={elegido} correoInicial={correoDe(elegido)} onGuardarCorreo={guardarCorreo} onCerrar={cerrar} campanaDe={campanaDe} corregidos={corregidos} />}
  </Tarjeta>
}

// ---------------- 3. Ventana de un ejecutivo ----------------

/** Copia el diseño con formato (o, si el navegador no deja, seleccionándolo). */
async function copiarDiseno(html, texto) {
  try {
    if (!navigator.clipboard || !window.ClipboardItem) throw new Error('sin portapapeles con formato')
    await navigator.clipboard.write([new ClipboardItem({ 'text/html': new Blob([html], { type: 'text/html' }), 'text/plain': new Blob([texto], { type: 'text/plain' }) })])
    return true
  } catch {
    const tmp = document.createElement('div')
    tmp.innerHTML = html
    tmp.contentEditable = 'true'
    tmp.style.cssText = 'position:fixed;left:-10000px;top:0;width:640px;background:white'
    document.body.appendChild(tmp)
    const rango = document.createRange()
    rango.selectNodeContents(tmp)
    const sel = window.getSelection()
    sel.removeAllRanges()
    sel.addRange(rango)
    const ok = document.execCommand('copy')
    sel.removeAllRanges()
    tmp.remove()
    return ok
  }
}

export function VentanaEjecutivo({ g, correoInicial, onGuardarCorreo, onCerrar, campanaDe, corregidos = [] }) {
  const sin = g.tipo === 'sin'
  const alDia = g.tipo === 'aldia' // corrigió todo: solo se ve su lista de corregidos, sin aviso
  const [para, setPara] = useState(correoInicial)
  const [cc, setCc] = useState(leerCc)
  const [marcados, setMarcados] = useState(() => new Set(g.personas.map((p) => p.correo)))
  const [filtro, setFiltro] = useState(alDia ? 'corregidos' : 'todos')
  const [aviso, setAviso] = useState('')
  const [avisos, setAvisos] = useState(leerAvisos)
  // Envío por el servidor: APAGADO salvo que MAILING_AVISOS_MODO diga «prueba» o «activo».
  const [modo, setModo] = useState(MODO_APAGADO)
  const [enviando, setEnviando] = useState(false)
  const [pedirClave, setPedirClave] = useState(false)
  useEffect(() => { let vivo = true; modoAvisos().then((m) => { if (vivo) setModo(m) }); return () => { vivo = false } }, [])
  useEsc(onCerrar)
  const historial = avisos[g.ejecutivo] ?? []
  const elegidos = g.personas.filter((p) => marcados.has(p.correo))
  const datosAviso = { ejecutivo: g.ejecutivo, personas: elegidos, horas: HORAS_PLAZO }
  const html = useMemo(() => armarAviso({ ejecutivo: g.ejecutivo, personas: g.personas.filter((p) => marcados.has(p.correo)), horas: HORAS_PLAZO }), [g, marcados])
  const avisados = useAvisados()
  const suyosCorregidos = useMemo(() => corregidosDe(corregidos, g.ejecutivo), [corregidos, g.ejecutivo])
  const visibles = g.personas.filter((p) => (filtro === 'pendientes' ? ['pendiente', 'quitado'].includes(estadoPersona(p, avisados).clave) : filtro !== 'corregidos'))
  const clientes = porCliente(visibles)
  const nClientes = porCliente(g.personas).length
  const ultimo = historial.reduce((a, h) => (!a || h.fecha > a ? h.fecha : a), null)

  const marcar = (correo) => setMarcados((m) => { const n = new Set(m); if (n.has(correo)) n.delete(correo); else n.add(correo); return n })
  const marcarCliente = (cl, si) => setMarcados((m) => { const n = new Set(m); for (const p of cl.personas) { if (si) n.add(p.correo); else n.delete(p.correo) } return n })
  const guardarPara = () => {
    const v = para.trim()
    if (v && !correoValido(v)) { setAviso('Escribe una dirección de correo válida para el ejecutivo.'); return false }
    onGuardarCorreo(g.ejecutivo, v)
    return true
  }
  const guardarCopia = () => {
    const v = cc.trim()
    if (v && !correoValido(v)) { setAviso('Escribe una dirección válida para la copia (CC).'); return }
    guardarCc(v)
  }
  const copiar = async () => {
    if (!elegidos.length) { setAviso('Marca al menos un correo para el aviso.'); return }
    const ok = await copiarDiseno(html, textoAviso(datosAviso))
    setAviso(ok ? 'Diseño copiado. Abre un correo nuevo en Outlook, pégalo, revisa y envíalo tú.' : 'No se pudo copiar. Usa «Borrador para Outlook (.eml)».')
  }
  const eml = () => {
    if (!elegidos.length) { setAviso('Marca al menos un correo para el aviso.'); return }
    if (!guardarPara() || !correoValido(para)) { setAviso('Escribe el correo del ejecutivo (Para) para preparar el borrador.'); return }
    const url = URL.createObjectURL(new Blob([emlAviso({ ...datosAviso, para: para.trim(), cc: correoValido(cc) ? cc.trim() : '' })], { type: 'message/rfc822' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `Aviso_correos_por_corregir_${nombreArchivo(g.ejecutivo)}_${hoy()}.eml`
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 4000)
    setAviso('Borrador preparado. Ábrelo en Outlook, revisa y pulsa Enviar. No se envió nada.')
  }
  const marcarAvisado = () => {
    if (!elegidos.length) { setAviso('Marca al menos un correo.'); return }
    const nuevo = { fecha: new Date().toISOString(), correos: elegidos.map((p) => p.correo) }
    setAvisos((a) => { const n = { ...a, [g.ejecutivo]: [nuevo, ...(a[g.ejecutivo] ?? [])].slice(0, 30) }; guardarAvisos(n); return n })
    setAviso(`Marcado como avisado: ${numero(elegidos.length)} ${s(elegidos.length, 'correo', 'correos')} (guardado solo en este navegador).`)
  }
  // «activo» usa SOLO el correo del ejecutivo según la cartera (con el reemplazo de ejecutivos), nunca el de «Para».
  const sinCorreoCartera = modo === 'activo' && !correoValido(g.correoEjecutivo ?? '')
  const enviarAhora = async () => {
    if (!elegidos.length) { setAviso('Marca al menos un correo para el aviso.'); return }
    if (!permisoActual()) { setPedirClave(true); return }
    if (!window.confirm(textoConfirmar(elegidos.length, g.ejecutivo, modo))) return
    setEnviando(true)
    setAviso('')
    try {
      const r = await enviarAviso({ ejecutivo: g.ejecutivo, tipo: g.tipo, correos: elegidos.map((p) => p.correo) })
      const n = r?.cantidad ?? elegidos.length
      if (modo === 'activo') {
        const nuevo = { fecha: new Date().toISOString(), correos: elegidos.map((p) => p.correo) }
        setAvisos((a) => { const m = { ...a, [g.ejecutivo]: [nuevo, ...(a[g.ejecutivo] ?? [])].slice(0, 30) }; guardarAvisos(m); return m })
      }
      setAviso(modo === 'prueba'
        ? `Prueba enviada SOLO al correo de prueba (${numero(n)} ${s(n, 'correo', 'correos')}). El ejecutivo no recibió nada.`
        : `Aviso enviado a ${g.ejecutivo}: ${numero(n)} ${s(n, 'correo', 'correos')}.${r?.omitidos ? ` ${numero(r.omitidos)} ya se habían avisado hace poco y no se repitieron.` : ''}`)
    } catch (err) {
      if (err.status === 401) { setPedirClave(true); return }
      setAviso(err.message || 'No se pudo enviar el aviso.')
    } finally {
      setEnviando(false)
    }
  }
  const notaEnvio = modo === 'prueba'
    ? 'Modo prueba: «Enviar prueba» llega SOLO al correo de prueba, nunca al ejecutivo.'
    : modo === 'activo'
      ? (sinCorreoCartera ? 'Falta el correo del ejecutivo en la cartera: no se puede enviar.' : '«Enviar aviso» va al correo del ejecutivo según la cartera (no al de «Para»), con copia a Marketing.')
      : 'Envío automático apagado. No se envía nada automáticamente: usa «Copiar diseño» o el borrador .eml.'
  const estado = (p) => <PillEstado e={estadoPersona(p, avisados)} />

  return <div className="mkv2-modal-fondo" onMouseDown={(e) => { if (e.target === e.currentTarget) onCerrar() }}>
    <div className={`mkv2-modal mkv2-pc-ventana is-${g.tipo}`} role="dialog" aria-modal="true" aria-labelledby="mkv2-pc-titulo">
      <div className="mkv2-pc-ventana-cabeza">
        <span className="mkv2-avatar" aria-hidden="true">{iniciales(sin ? 'Sin identificar' : g.ejecutivo)}</span>
        <div>
          <strong id="mkv2-pc-titulo">{g.ejecutivo}</strong>
          <small>{g.paises.join(' / ') || '—'} · {correoValido(para) ? para : 'correo del ejecutivo sin configurar'}{g.tipo === 'posible' ? ' · posible por dominio' : ''}</small>
        </div>
        {alDia ? <span className="mkv2-pc-chip is-verde">✓ Al día</span> : <>
          <span className="mkv2-pc-chip is-rojo">{numero(g.personas.length)} {s(g.personas.length, 'correo', 'correos')} por corregir</span>
          <span className={`mkv2-pc-chip ${ultimo ? 'is-verde' : 'is-ambar'}`}>{ultimo ? `Avisado ${diaMes(ultimo)}` : 'Aviso pendiente'}</span>
        </>}
        <button type="button" className="mkv2-x" onClick={onCerrar} aria-label="Cerrar"><X size={16} /></button>
      </div>
      {sin && <div className="mkv2-alerta-ambar">Estos correos no tienen ejecutivo en la cartera: no se puede preparar un aviso hasta identificar al responsable.</div>}
      {g.tipo === 'posible' && <div className="mkv2-alerta-ambar">Posible cliente por dominio: estos correos no están en la cartera; su dominio coincide con clientes de este ejecutivo. El aviso pide confirmar antes de corregir.</div>}
      <div className={`mkv2-pc-ventana-cuerpo ${sin || alDia ? 'is-solo' : ''}`}>
        <div className="mkv2-pc-izquierda">
          {!alDia && <div className="mkv2-pc-numeritos">
            <span><strong className="is-rojo">{numero(g.personas.length)}</strong>por corregir</span>
            <span><strong>{numero(g.noExiste)}</strong>no existe</span>
            <span><strong className="is-ambar">{numero(g.dominio)}</strong>dominio</span>
            <span><strong>{numero(nClientes)}</strong>clientes afectados</span>
          </div>}
          <BarraCumplimiento c={cumplimientoEjecutivo(g, corregidos, avisados)} />
          {!alDia && <div className="mkv2-pc-chips" role="group" aria-label="Filtrar correos">
            {[['todos', 'Todos'], ['pendientes', 'Pendientes'], ['corregidos', `Corregidos · ${numero(suyosCorregidos.length)}`]].map(([id, txt]) =>
              <button key={id} type="button" className={`mkv2-pc-filtro ${filtro === id ? 'is-activo' : ''}`} aria-pressed={filtro === id} onClick={() => setFiltro(id)}>{txt}</button>)}
          </div>}
          {filtro === 'corregidos' && <ListaCorregidosMini lista={suyosCorregidos} />}
          <div className="mkv2-pc-clientes">
            {clientes.map((cl) => {
              const todosMarcados = cl.personas.every((p) => marcados.has(p.correo))
              return <div key={`${cl.pais}|${cl.codigo}|${cl.cliente}`} className="mkv2-pc-cliente">
                <div className="mkv2-pc-cliente-cabeza">
                  {!sin && <input type="checkbox" checked={todosMarcados} onChange={(e) => marcarCliente(cl, e.target.checked)} aria-label={`Incluir todos los correos de ${cl.cliente}`} />}
                  <strong>🏢 {cl.cliente}</strong>
                  <small>{[cl.codigo, cl.pais].filter(Boolean).join(' · ')} · {numero(cl.personas.length)} {s(cl.personas.length, 'correo', 'correos')}</small>
                </div>
                {cl.personas.map((p) => <label key={p.correo} className="mkv2-pc-correo">
                  {!sin && <input type="checkbox" checked={marcados.has(p.correo)} onChange={() => marcar(p.correo)} aria-label={`Incluir ${p.correo} en el aviso`} />}
                  <span className="mkv2-pc-correo-datos"><strong>{p.correo}</strong><small>{p.cargo}</small></span>
                  <Motivo p={p} corto />
                  <span className="mkv2-pc-campanas" data-tip={`${p.nCampanas} ${s(p.nCampanas, 'campaña', 'campañas')} con rebote · último ${ultimoTip(p, campanaDe)}`}><b>{p.nCampanas}</b><Rayitas n={p.nCampanas} /></span>
                  {estado(p)}
                </label>)}
              </div>
            })}
            {!clientes.length && filtro !== 'corregidos' && <p className="mkv2-nota">Ninguno con este filtro.</p>}
          </div>
        </div>
        {!sin && !alDia && <div className="mkv2-pc-derecha">
          <div className="mkv2-pc-campos">
            <label><span>Para</span><input className="mkv2-control" type="email" value={para} onChange={(e) => { setPara(e.target.value); setAviso('') }} onBlur={guardarPara} placeholder="correo del ejecutivo" /></label>
            <label><span>CC</span><input className="mkv2-control" type="email" value={cc} onChange={(e) => { setCc(e.target.value); setAviso('') }} onBlur={guardarCopia} placeholder="correo de Marketing (se recuerda)" /></label>
            <div className="mkv2-pc-asunto"><span>Asunto</span><strong>{elegidos.length ? asuntoAviso(elegidos) : 'Marca al menos un correo'}</strong></div>
          </div>
          <div className="mkv2-acciones">
            <button type="button" className="fv2-pildora" onClick={copiar} disabled={!elegidos.length}>▤ Copiar diseño</button>
            <button type="button" className="fv2-pildora mkv2-boton-rojo" onClick={eml} disabled={!elegidos.length}><Download size={13} />Borrador para Outlook (.eml)</button>
            <button type="button" className="fv2-pildora" onClick={marcarAvisado} disabled={!elegidos.length}>✔ Marcar como avisado</button>
            <button type="button" className="fv2-pildora mkv2-boton-rojo" onClick={enviarAhora} disabled={modo === MODO_APAGADO || enviando || sinCorreoCartera || !elegidos.length}
              data-tip={modo === MODO_APAGADO ? 'Envío automático apagado' : undefined}>✉ {enviando ? 'Enviando…' : modo === 'prueba' ? 'Enviar prueba' : 'Enviar aviso'}</button>
          </div>
          <p className="mkv2-pc-nota-envio">{notaEnvio} Solo entran los {numero(elegidos.length)} {s(elegidos.length, 'correo marcado', 'correos marcados')}.</p>
          {aviso && <p className="mkv2-correo-aviso" role="status">{aviso}</p>}
          {pedirClave && <VentanaClave para="Para enviar el aviso (queda registrado quién lo envió)." onCerrar={() => setPedirClave(false)} onListo={() => { setPedirClave(false); enviarAhora() }} />}
          <div className="mkv2-pc-vista-caja"><iframe className="mkv2-pc-vista" title="Vista previa del aviso" srcDoc={html} sandbox="" /></div>
          <div className="mkv2-pc-historial">
            <strong>Historial</strong>
            {historial.length
              ? <ul>{historial.slice(0, 5).map((h) => <li key={h.fecha}>{fechaCorta(h.fecha)} · avisado de {numero(h.correos.length)} {s(h.correos.length, 'correo', 'correos')}</li>)}</ul>
              : <small>Todavía no hay avisos marcados en este navegador.</small>}
          </div>
        </div>}
      </div>
    </div>
  </div>
}

/** Corregidos de un ejecutivo (filtro «Corregidos» de su ventana). */
function ListaCorregidosMini({ lista }) {
  if (!lista.length) return <p className="mkv2-nota">Ningún correo de este ejecutivo se ha corregido en el Store todavía.</p>
  return <div className="mkv2-pc-clientes">
    {lista.map((p) => <div key={p.correo} className="mkv2-pc-correo is-corregido">
      <span className="mkv2-pc-correo-datos">
        <strong>{p.correccion.cliente}</strong>
        <small>{[p.correccion.codigo, p.correccion.cargo].filter(Boolean).join(' · ')}</small>
      </span>
      <span className="mkv2-cg-cambio"><s>{p.correo}</s> → <b>{p.correccion.nuevo}</b></span>
      <PillEstado e={estadoPersona(p)} />
    </div>)}
  </div>
}

// ---------------- 4. Listado (una fila por persona) ----------------

const columnasCsv = (campanaDe) => [
  { label: 'Correo', valor: (p) => p.correo },
  { label: 'País', valor: (p) => paisesDe(p).join(' / ') },
  { label: 'Cliente(s)', valor: (p) => textoEmpresas(p, 'cliente') },
  { label: 'Código(s)', valor: (p) => [...new Set(empresasDe(p).empresas.map((e) => e.codigo))].join(' / ') },
  { label: 'Coincidencia', valor: (p) => ({ exacta: 'Exacta', posible: 'Posible por dominio', sin: 'Sin identificar' }[empresasDe(p).tipo]) },
  { label: 'Ejecutivo', valor: (p) => textoEmpresas(p, 'ejecutivo') },
  { label: 'Motivo', valor: (p) => etiquetaMotivo(p) },
  { label: 'Último motivo (Brevo)', valor: (p) => textoMotivo(p) },
  { label: 'Campañas con rebote', valor: (p) => p.nCampanas },
  { label: 'Campañas (#)', valor: (p) => p.campanas.map((id) => `#${id}`).join(' / ') },
  { label: 'Último rebote', valor: (p) => fechaCorta(p.ultimo.fecha) },
  { label: 'Última campaña', valor: (p) => ultimoTip(p, campanaDe) },
]
export const exportarPersonas = (nombre, lista, campanaDe, estadoDe = null) => descargarCsv(`${nombre}_${hoy()}`,
  aCsv([...columnasCsv(campanaDe), ...(estadoDe ? [{ label: 'Estado', valor: (p) => textoEstado(estadoDe(p)) }] : [])], lista))

/** Tabla de personas (listado, «Otros rebotes» y detalle de las tarjetas de rebote). Sin onEventos no hay «Ver eventos». */
export function TablaPersonas({ lista, campanaDe, onEventos, vacio, estadoDe = null }) {
  return <div className="fv2-tabla-caja">
    <table className={`fv2-tabla mkv2-tabla mkv2-pc-tabla${estadoDe ? ' con-estado' : ''}`}>
      <thead><tr><th scope="col">Correo</th><th scope="col">Cliente</th><th scope="col">Ejecutivo</th><th scope="col">Motivo</th><th scope="col">Campañas con rebote</th><th scope="col">Último rebote</th>{estadoDe && <th scope="col">Estado</th>}{onEventos && <th scope="col">Detalle</th>}</tr></thead>
      <tbody>
        {lista.map((p) => {
          const { tipo, empresas } = empresasDe(p)
          return <tr key={p.correo}>
            <td className="mkv2-celda-correo"><strong className="mkv2-texto-fuerte">{p.correo}</strong><small className="mkv2-pc-sub">{paisesDe(p).join(' / ') || '—'}</small></td>
            <td className="mkv2-celda-media">{tipo === 'sin' ? <span className="fv2-tenue">{p.clientes === null ? 'Pendiente del cruce' : 'Sin identificar'}</span>
              : <span className={`mkv2-cliente-celda ${tipo === 'posible' ? 'is-posible' : ''}`} data-tip={empresas.map((e) => `${e.cliente} (${e.pais}-${e.codigo})`).join(' · ')}>
                <strong>{empresas[0].cliente}{empresas.length > 1 ? ` +${empresas.length - 1}` : ''}</strong>
                <small>{empresas[0].codigo}{tipo === 'posible' ? ' · posible por dominio' : ''}</small></span>}</td>
            <td className="mkv2-celda-media"><CeldaEmpresas fila={p} campo="ejecutivo" /></td>
            <td className="mkv2-celda-media"><Motivo p={p} /></td>
            <td><span className="mkv2-pc-campanas"><b>{p.nCampanas}</b><Rayitas n={p.nCampanas} /></span></td>
            <td><span className="mkv2-pc-ultimo" data-tip={ultimoTip(p, campanaDe)}>{ultimoTexto(p)}</span></td>
            {estadoDe && <td><PillEstado e={estadoDe(p)} /></td>}
            {onEventos && <td><button type="button" className="fv2-pildora mkv2-ver-eventos" onClick={() => onEventos(p)}>Ver eventos</button></td>}
          </tr>
        })}
        {!lista.length && <tr><td colSpan={6 + (onEventos ? 1 : 0) + (estadoDe ? 1 : 0)} className="fv2-tabla-vacia mkv2-vacio-fila">{vacio}</td></tr>}
      </tbody>
    </table>
  </div>
}

export function ListadoPersonas({ personas, corregidos = [], campanaDe, onEventos, ocultos, Buscador, Paginacion }) {
  const avisados = useAvisados()
  const [estado, setEstado] = useState('pendientes')
  // Todos (pendientes, avisados, corregidos, confirmados y quitados) con su estado.
  const estados = useMemo(() => new Map([...personas, ...corregidos].map((p) => [p.correo, estadoPersona(p, avisados)])), [personas, corregidos, avisados])
  const estadoDe = useCallback((p) => estados.get(p.correo), [estados])
  const enEstado = (id) => { const f = FILTROS_ESTADO.find((x) => x.id === id); return [...personas, ...corregidos].filter((p) => !f.claves || f.claves.includes(estados.get(p.correo)?.clave)) }
  const base = useMemo(() => enEstado(estado), [personas, corregidos, estados, estado]) // eslint-disable-line react-hooks/exhaustive-deps
  const [chip, setChip] = useState('')
  const [texto, setTexto] = useState('')
  const [todos, setTodos] = useState(false)
  const [pagina, setPagina] = useState(1)
  const [tamano, setTamano] = useState(25)
  const lista = useMemo(() => filtrarPersonas(base, { chip, texto }, campanaDe), [base, chip, texto, campanaDe])
  const cuenta = (c) => filtrarPersonas(base, { chip: c }).length
  const chips = [['', `Todos · ${numero(base.length)}`], ['no_existe', `✉ Correo no existe · ${numero(cuenta('no_existe'))}`], ['dominio', `🌐 Dominio no existe · ${numero(cuenta('dominio'))}`], ['GT', `GT · ${numero(cuenta('GT'))}`], ['SV', `SV · ${numero(cuenta('SV'))}`]]
  const p = paginar(lista, pagina, tamano)
  const filas = todos ? p.filas : lista.slice(0, 5)
  return <Tarjeta titulo="Listado de correos por corregir" sub="Una fila por correo. El estado se actualiza solo: el dashboard revisa el Store de clientes y las campañas siguientes."
    acciones={<>
      <Buscador valor={texto} onCambio={(v) => { setTexto(v); setPagina(1) }} placeholder="Buscar correo, cliente o ejecutivo" />
      <button type="button" className="fv2-pildora" onClick={() => exportarPersonas('correos-por-corregir', lista, campanaDe, estadoDe)} disabled={!lista.length}><Download size={13} />Exportar lista</button>
    </>}>
    <div className="mkv2-pc-chips is-estados" role="group" aria-label="Filtrar por estado">
      {FILTROS_ESTADO.map((f) => <button key={f.id} type="button" className={`mkv2-pc-filtro ${estado === f.id ? 'is-activo' : ''}`} aria-pressed={estado === f.id}
        onClick={() => { setEstado(f.id); setPagina(1) }}>{f.icono} {f.etiqueta} <b>{numero(enEstado(f.id).length)}</b></button>)}
    </div>
    <div className="mkv2-pc-chips" role="group" aria-label="Filtrar el listado">
      {chips.map(([id, txt]) => <button key={id || 'todos'} type="button" className={`mkv2-pc-filtro ${chip === id ? 'is-activo' : ''}`} aria-pressed={chip === id} onClick={() => { setChip(id); setPagina(1) }}>{txt}</button>)}
    </div>
    <TablaPersonas lista={filas} campanaDe={campanaDe} onEventos={onEventos} estadoDe={estadoDe}
      vacio={ocultos ? 'Los correos están ocultos.' : personas.length ? 'Sin resultados con este filtro.' : 'No hay correos por corregir con los filtros actuales.'} />
    {todos
      ? <Paginacion p={p} onPagina={setPagina} tamano={tamano} onTamano={(t) => { setTamano(t); setPagina(1) }} />
      : lista.length > 5 && <div className="mkv2-pc-ver-todos"><span>Mostrando 5 de {numero(lista.length)}</span><button type="button" className="fv2-pildora" onClick={() => setTodos(true)}>Ver todos <ChevronDown size={13} /></button></div>}
    <p className="mkv2-nota">Cuando un correo se corrige en el Store, sale de «Pendientes» y pasa a «Corregidos»; si el correo nuevo vuelve a rebotar, regresa a «Pendientes». Aquí solo están los correos que <strong>no existen</strong> o cuyo <strong>dominio no existe</strong>. Si Brevo solo dijo «hard bounce», se usa el motivo del rebote anterior de esa persona («según su rebote del dd/mm»).</p>
  </Tarjeta>
}

// ---------------- 5. Otros rebotes ----------------

export function OtrosRebotes({ otros, campanaDe, onEventos }) {
  const [abierto, setAbierto] = useState('')
  const lista = abierto ? otros[abierto] : []
  return <Tarjeta titulo="Otros rebotes · no son correos mal escritos" sub="No van al aviso de los ejecutivos. Clic en una tarjeta para ver su lista.">
    <div className="mkv2-pc-otros">
      {OTROS.map((id) => <button key={id} type="button" className={`mkv2-pc-otro is-${id} ${abierto === id ? 'is-activo' : ''}`} aria-pressed={abierto === id}
        onClick={() => setAbierto((a) => (a === id ? '' : id))}>
        <span className="mkv2-pc-otro-cabeza"><span>{GRUPOS[id].icono} {id === 'temporal' ? 'Temporales' : id === 'bloqueo' ? 'Bloqueados por filtro' : GRUPOS[id].etiqueta}</span><strong>{numero(otros[id].length)}</strong></span>
        <small>{GRUPOS[id].que}</small>
        <span className="mkv2-enlace">{abierto === id ? 'Ocultar lista' : 'Ver lista'} ›</span>
      </button>)}
    </div>
    {abierto && <>
      <div className="mkv2-pc-otros-barra">
        <strong>{abierto === 'temporal' ? 'Temporales' : abierto === 'bloqueo' ? 'Bloqueados por filtro' : GRUPOS[abierto].etiqueta} · {numero(lista.length)} {s(lista.length, 'persona', 'personas')}</strong>
        <button type="button" className="fv2-pildora" onClick={() => exportarPersonas(`otros-rebotes-${abierto}`, lista, campanaDe)} disabled={!lista.length}><Download size={13} />Exportar</button>
      </div>
      <TablaPersonas lista={lista} campanaDe={campanaDe} onEventos={onEventos} vacio="Ninguna persona en este grupo con los filtros actuales." />
    </>}
  </Tarjeta>
}
