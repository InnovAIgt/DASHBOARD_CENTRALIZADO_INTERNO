// Canales de marketing · Redes sociales · VENTANA DE UNA MARCA (15/12/2026, mockup_redes_resumen_clic_marca). Una sola
// ventana para el Resumen (clic en marca o semana) y Publicaciones (clic en día o semana): muestra el día, la semana o el
// mes según el clic y se puede ampliar o filtrar sin cerrarla. Los cálculos están en datos/ventanaMarca.js (no cambian
// metas ni conteos). «Detalle ›» abre encima la ventana de la publicación que ya existía (DetallePublicacion.jsx).
import { useEffect, useMemo, useRef, useState } from 'react'
import { Eye, Heart, MousePointerClick, Play, Target, X } from 'lucide-react'
import { numero, pct } from '../../datos/calculos.js'
import { FORMATOS, MARCAS, nombreMes, PAISES, REDES } from '../../datos/redes.js'
import { pctClic, publicacionesPorImpacto } from '../../datos/mejorPublicacion.js'
import { leadsDePublicacion } from '../../datos/redesLeads.js'
import { textoReunion } from '../../datos/leadsReunion.js'
import { comparar, promedioMes } from '../../datos/rendimientoPublicaciones.js'
import { bloquesDelPeriodo, columnaDeDia, consejoDe, ganoRed, leadsDeVarias, marcaDelMes, publicacionesDelPeriodo, totalesDe, vecesPromedio } from '../../datos/ventanaMarca.js'
import { useDetalle } from './Detalle.jsx'
import { ImagenPub } from './DetallePublicacion.jsx'
import './ventanaMarca.css'

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']
const s = (n, uno, varios) => (n === 1 ? uno : varios)
const mesCorto = (mes) => MESES[Number(mes.slice(5, 7)) - 1].slice(0, 3)
const diaSemana = (mes, dia) => { const [a, m] = mes.split('-').map(Number); return DIAS[new Date(Date.UTC(a, m - 1, dia)).getUTCDay()] }
const textoDia = (mes, dia) => `${diaSemana(mes, dia)} ${dia} ${mesCorto(mes)}`
const mayuscula = (t) => t.charAt(0).toUpperCase() + t.slice(1)
const hora12 = (p) => {
  const t = p.horaMinuto ?? (p.hora != null ? `${p.hora}:00` : null)
  if (!t) return null
  const [h, m] = String(t).split(':')
  return `${Number(h) % 12 || 12}:${m} ${Number(h) < 12 ? 'a. m.' : 'p. m.'}`
}
const Red = ({ red }) => <span className={`mkv2-vm-red is-${red}`} aria-hidden="true">{red === 'fb' ? 'f' : '◎'}</span>

function Tarjeta5({ Icono, color, v, t, tip }) {
  return <div className="mkv2-vm-kpi" style={{ '--c': color }} data-tip={tip}><span className="mkv2-vm-icono"><Icono size={17} aria-hidden="true" /></span><div><b>{v}</b><small>{t}</small></div></div>
}

/** Una columna de la línea de semanas; clic = filtra (otra vez = todo el mes). */
function Semana({ c, mes, activa, onClick }) {
  const futura = c.estado === 'futura'
  const flot = c.id === 'flot'
  const estado = futura ? 'Aún no llega' : c.resultado === 'cumplio' ? 'Cumplió' : flot ? 'Opcionales'
    : c.resultado === 'falto' ? `Faltó ${c.faltan}` : c.faltan ? `${s(c.faltan, 'Le falta', 'Le faltan')} ${c.faltan}` : 'Cumplió'
  const clase = futura ? 'is-futura' : estado === 'Cumplió' ? 'is-cumplio' : c.resultado === 'falto' ? 'is-falto' : c.estado === 'en_curso' ? 'is-curso' : ''
  return <button type="button" className={`mkv2-vm-semana ${clase} ${activa ? 'is-activa' : ''}`} disabled={futura} aria-pressed={activa} onClick={onClick}>
    <small>{c.corto} · {c.estado === 'en_curso' ? 'HOY' : `${c.desde}–${c.hasta} ${mesCorto(mes)}`}</small>
    <b>{futura ? '—' : numero(c.hechas)} <em>de {c.meta}</em></b>
    <span className="mkv2-vm-rayas" aria-hidden="true">{Array.from({ length: c.meta }, (_, i) => <i key={i} className={!futura && i < c.hechas ? 'is-hecha' : ''} />)}</span>
    <strong>{estado}</strong>
  </button>
}

/** Número con ▲▼ frente al promedio del mes; null = la red no lo da. */
function Dato({ v, texto = numero, prom, clase = '' }) {
  if (v == null) return <td className={clase}><span className="mkv2-vm-noda">no da</span></td>
  const c = vecesPromedio(comparar(v, prom))
  return <td className={clase}><b>{texto(v)}</b>{c && <i className={`is-${c.dir}`}>{c.texto}</i>}</td>
}

function Pieza({ pieza, mes, prom, leadsMes, leadsListos, mejor, onDetalle }) {
  const p = pieza[0]
  const redes = pieza.map((x) => REDES[x.red] ?? x.red)
  const dias = [...new Set(pieza.map((x) => Number(String(x.fecha).slice(8, 10))))]
  const total = totalesDe(pieza, leadsListos ? leadsMes : [])
  const leads = leadsListos ? leadsDeVarias(leadsMes, pieza) : []
  const g = ganoRed(pieza)
  const celdaLeads = (n, promedio) => (leadsListos ? <Dato v={n} prom={promedio} clase="is-leads" />
    : <td className="is-leads"><span className="mkv2-vm-noda" data-tip="Leads de Prospekt por conectar">—</span></td>)
  return <article className="mkv2-vm-pieza">
    {mejor && <span className="mkv2-vm-mejor" data-tip="La que trajo más leads de esta marca en el mes (en empate, más clics): la misma regla de «Rendimiento de publicaciones»">⭐ Mejor del mes</span>}
    <div className="mkv2-vm-foto"><ImagenPub p={pieza.find((x) => x.imagen) ?? p} /><div>{pieza.map((x) => <Red key={x.id} red={x.red} />)}</div></div>
    <div className="mkv2-vm-info">
      <p className="mkv2-vm-titulo" title={p.texto || p.titulo}>{p.texto || p.titulo}</p>
      <small>{[dias.map((d) => mayuscula(textoDia(mes, d))).join(' y '), hora12(p), FORMATOS[p.formato] ?? p.formato, `publicada en ${redes.join(' e ')}`].filter(Boolean).join(' · ')}</small>
      <div className="mkv2-vm-tabla-caja"><table className="mkv2-vm-tabla">
        <thead><tr><th aria-label="Red" /><th>Alcance</th><th>Vistas</th><th>Clics</th><th>% clic</th><th>Interacc.</th><th>Leads</th><th aria-label="Detalle" /></tr></thead>
        <tbody>
          {pieza.map((x) => <tr key={x.id}>
            <td><Red red={x.red} />{REDES[x.red] ?? x.red}</td>
            <Dato v={x.alcance} prom={prom?.alcance} /><Dato v={x.vistas} prom={prom?.vistas} />
            <Dato v={x.red === 'ig' ? null : x.clics} prom={prom?.clics} /><Dato v={pctClic(x)} texto={pct} prom={prom?.pctClic} />
            <Dato v={x.interacciones} prom={prom?.interacciones} />{celdaLeads(leadsDePublicacion(leadsMes, x.id).length, prom?.leads)}
            <td><button type="button" className="mkv2-vm-detalle" onClick={() => onDetalle(x)}>Detalle ›</button></td>
          </tr>)}
          {pieza.length > 1 && <tr className="is-total"><td>Total</td><Dato v={total.alcance} /><Dato v={total.vistas} /><Dato v={total.clics} />
            <Dato v={total.pctClic} texto={pct} /><Dato v={total.interacciones} />{celdaLeads(total.leads)}<td /></tr>}
        </tbody>
      </table></div>
      {(g || leads.length > 0) && <div className="mkv2-vm-pie">
        {g && <span>🏆 {g.empate ? <>Facebook e Instagram <b>empataron</b> en {g.campo}</>
          : <>{REDES[g.gana]} le ganó a {REDES[g.pierde]}: <b>{g.veces ? `${g.veces.toLocaleString('es-GT', { maximumFractionDigits: 1 })}× más ${g.campo}` : `${numero(g.valor)} ${g.campo} contra 0`}</b></>}</span>}
        {leads.slice(0, 3).map((l, i) => <span key={l.codigo ?? i}>🎯 Lead: {[l.nombre || 'Sin nombre', l.asesor,
          textoReunion(l) === 'Sin reunión agendada' ? 'sin reunión' : `reunión ${textoReunion(l)}`].filter(Boolean).join(' · ')}</span>)}
        {leads.length > 3 && <span>+{numero(leads.length - 3)} {s(leads.length - 3, 'lead', 'leads')} más</span>}
      </div>}
    </div>
  </article>
}

/** Aviso rayado: rojo si ya pasó, ámbar si es el actual; los flotantes son opcionales (nunca en rojo). */
function SinPublicaciones({ titulo, pasado, opcional, resto }) {
  return <div className={`mkv2-vm-vacio ${opcional ? 'is-gris' : pasado ? 'is-rojo' : 'is-ambar'}`}>{pasado ? '📭' : '⏳'} <span>
    <b>{titulo}{pasado ? ':' : ' (hoy):'}</b> {pasado ? 'sin publicaciones' : 'todavía no hay publicaciones'}{resto}</span></div>
}

/**
 * inicio = { tipo: 'mes' } | { tipo: 'semana', col: 1–4 | 'flot' } | { tipo: 'dia', dia }. items = publicaciones del mes con
 * los filtros de la tabla; itemsDetalle = las del promedio (las mismas de la ventana de una publicación).
 * leadsMarca = leads calificados de la marca en el mes (el número de la tabla del Resumen).
 */
export function VentanaMarca({ marca, inicio, items, itemsDetalle = items, mes, hoy, red = '', leadsMes = [], leadsListos = false, leadsMarca, detalleDe, onMas = null, onCerrar }) {
  const [periodo, setPeriodo] = useState(inicio)
  const abrirDetalle = useDetalle()
  const caja = useRef(null)
  const cerrar = useRef(onCerrar)
  useEffect(() => { cerrar.current = onCerrar })
  useEffect(() => {
    // En captura: si el detalle de una publicación está abierto encima, Esc cierra solo ese.
    const tecla = (e) => { if (e.key === 'Escape' && !document.querySelector('.mkv2-redes-det')) cerrar.current() }
    document.addEventListener('keydown', tecla, true)
    caja.current?.focus()
    return () => document.removeEventListener('keydown', tecla, true)
  }, [])
  const m = useMemo(() => marcaDelMes(items, mes, hoy, marca), [items, mes, hoy, marca])
  const lista = useMemo(() => publicacionesPorImpacto(itemsDetalle, (id) => (leadsListos ? leadsDePublicacion(leadsMes, id).length : 0)), [itemsDetalle, leadsMes, leadsListos])
  const prom = useMemo(() => promedioMes(lista), [lista])
  const mejor = lista.find((p) => p.marca === marca)?.id
  const pubs = publicacionesDelPeriodo(items, mes, marca, m, periodo)
  const bloques = bloquesDelPeriodo(pubs, m, periodo)
  const t = totalesDe(pubs, leadsMes)
  const enMes = periodo.tipo === 'mes'
  const esDia = periodo.tipo === 'dia'
  const colActiva = esDia ? columnaDeDia(m, periodo.dia) : enMes ? null : m.columnas.find((c) => c.id === periodo.col)
  const consejo = consejoDe(m)
  const cumplida = !m.faltan
  const tono = m.atrasada && !cumplida ? 'rojo' : 'verde'
  const nombre = MARCAS[marca].corto
  const rango = (c) => `${c.desde}–${c.hasta} ${mesCorto(mes)}`
  const diaHoy = m.situacion === 'en_curso' ? Number(String(hoy).slice(8, 10)) : null
  const noDa = (v) => (v == null ? (pubs.length ? 'no da' : '0') : numero(v))
  const faltanPubs = `${numero(m.faltan)} ${s(m.faltan, 'publicación', 'publicaciones')}`
  const restoVacio = (col, pasado) => (col.id === 'flot' ? ' · son opcionales'
    : pasado || !col.faltan ? '' : ` · ${s(col.faltan, 'falta', 'faltan')} ${col.faltan} en la semana, a más tardar el ${diaSemana(mes, col.hasta)} ${col.hasta}`)
  return <div className="mkv2-modal-fondo mkv2-vm-fondo" onMouseDown={(e) => { if (e.target === e.currentTarget) onCerrar() }}>
    <div className={`mkv2-modal mkv2-vm is-${tono}`} role="dialog" aria-modal="true" aria-labelledby="mkv2-vm-titulo" tabIndex={-1} ref={caja}>
      <header className="mkv2-vm-cabeza">
        <div className="mkv2-vm-anillo" style={{ '--p': `${Math.min(100, m.porcentaje)}%` }}><div><b>{numero(m.hechas)}</b><small>de {m.meta}</small></div></div>
        <div>
          <span className="mkv2-vm-marca"><i style={{ background: MARCAS[marca].color }} />{nombre} · {PAISES[MARCAS[marca].pais]}</span>
          <h3 id="mkv2-vm-titulo">{nombreMes(mes)}</h3>
          <p>Lleva <b>{m.porcentaje} %</b> de la meta{cumplida ? ' · meta del mes cumplida'
            : m.situacion === 'cerrado' ? <> · el mes cerró y faltaron <b>{faltanPubs}</b></>
              : <> · {s(m.faltan, 'falta', 'faltan')} <b>{faltanPubs}</b>{m.diasQuedan == null ? '' : m.diasQuedan ? ` en ${m.diasQuedan} ${s(m.diasQuedan, 'día', 'días')}` : ' y hoy es el último día'}</>}</p>
          <div className="mkv2-vm-etiquetas">
            <span className="is-estado">{tono === 'rojo' ? '⚠ Atrasada' : '✓ Al día'}</span>
            <span>{m.actual ? (m.actual.id === 'flot' ? 'Días flotantes' : `Semana ${m.actual.id} de 4`) : m.situacion === 'cerrado' ? 'Mes cerrado' : 'Mes por empezar'}</span>
            <span>{red ? `Solo ${REDES[red]}` : 'Facebook + Instagram'}</span>
          </div>
        </div>
        <button type="button" className="mkv2-x" onClick={onCerrar} aria-label="Cerrar"><X size={16} /></button>
      </header>
      <div className="mkv2-vm-cuerpo">
        <nav className="mkv2-vm-viendo" aria-label="Periodo que se está viendo">
          <span>Viendo: <b>{esDia ? textoDia(mes, periodo.dia) : colActiva ? `${colActiva.titulo.toLowerCase()} (${rango(colActiva)})` : 'todo el mes'}</b></span>
          {esDia && colActiva && <button type="button" onClick={() => setPeriodo({ tipo: 'semana', col: colActiva.id })}>{colActiva.id === 'flot' ? 'Ver los flotantes ›' : 'Ver toda la semana ›'}</button>}
          {!enMes && <button type="button" onClick={() => setPeriodo({ tipo: 'mes' })}>Ver todo el mes ›</button>}
        </nav>
        <div className="mkv2-vm-kpis">
          <Tarjeta5 Icono={Eye} color="#2bb5c4" v={noDa(t.alcance)} t="alcance" tip="Suma del alcance de las publicaciones de este periodo (no es el alcance de la cuenta)" />
          <Tarjeta5 Icono={Play} color="#8b7cf0" v={noDa(t.vistas)} t="vistas" />
          <Tarjeta5 Icono={Heart} color="#ff7ab8" v={noDa(t.interacciones)} t="interacciones" />
          <Tarjeta5 Icono={MousePointerClick} color="#4f8fd8" v={noDa(t.clics)} t="clics" tip="Solo Facebook: Instagram no da clics por publicación" />
          <Tarjeta5 Icono={Target} color="#e0485f" v={leadsListos ? numero(enMes && leadsMarca != null ? leadsMarca : t.leads) : '—'}
            t={leadsListos ? `leads calificados${enMes ? '' : ' (estimado)'}` : 'leads por conectar'}
            tip={enMes ? 'Leads calificados de la marca en el mes: el mismo número de la tabla del Resumen' : 'Leads estimados de las publicaciones de este periodo, cada lead una vez'} />
        </div>
        <div className="mkv2-vm-semanas" role="group" aria-label="Filtrar por semana">
          {m.columnas.map((c) => <Semana key={c.id} c={c} mes={mes} activa={colActiva?.id === c.id}
            onClick={() => setPeriodo(colActiva?.id === c.id && !esDia ? { tipo: 'mes' } : { tipo: 'semana', col: c.id })} />)}
        </div>
        {bloques.map(({ col, pubs: suyas, piezas }) => {
          if (!suyas.length) {
            const pasado = esDia ? periodo.dia !== diaHoy : col.estado === 'terminada'
            return <SinPublicaciones key={col.id} titulo={esDia ? mayuscula(textoDia(mes, periodo.dia)) : col.titulo} pasado={pasado} opcional={col.id === 'flot'} resto={restoVacio(col, pasado)} />
          }
          return <section key={col.id} className="mkv2-vm-bloque">
            <h4>{esDia ? textoDia(mes, periodo.dia) : `${col.titulo} · ${rango(col)}`} · {numero(piezas.length)} {s(piezas.length, 'pieza', 'piezas')}
              {piezas.length === 1 && suyas.length === 2 ? ' en 2 redes' : suyas.length !== piezas.length ? ` · ${numero(suyas.length)} publicaciones` : ''}</h4>
            {piezas.map((g) => <Pieza key={g.map((p) => p.id).join('|')} pieza={g} mes={mes} prom={prom} leadsMes={leadsMes} leadsListos={leadsListos}
              mejor={g.some((p) => p.id === mejor)} onDetalle={(p) => abrirDetalle(detalleDe(p))} />)}
          </section>
        })}
        {consejo?.tipo === 'cumplida' && <div className="mkv2-vm-consejo is-verde">🎉 <span>¡Felicidades! <b>{nombre}</b> ya llegó a la meta de <b>{m.meta}</b> publicaciones del mes.</span></div>}
        {consejo?.tipo === 'ritmo' && <div className="mkv2-vm-consejo">🚀 <span>Para llegar a <b>{m.meta}</b>, {nombre} necesita {consejo.soloFlotantes
          ? <><b>{faltanPubs}</b> en los días que quedan del mes.</>
          : <>unas <b>{consejo.porSemana} {s(consejo.porSemana, 'publicación', 'publicaciones')} por semana</b> lo que resta del mes.</>}</span></div>}
        <p className="mkv2-vm-nota">▲▼ = veces el promedio por publicación del mes. Los leads por publicación son <b>estimados</b>: las del mismo día y país comparten sus leads,
          así que un lead puede salir en las dos redes (en el total cuenta una vez) y la suma de las semanas puede no dar el total del mes. Instagram no da clics.
          {onMas && <> <button type="button" onClick={onMas}>Alcance de las cuentas, seguidores y filtro de la marca ›</button></>}</p>
      </div>
    </div>
  </div>
}
