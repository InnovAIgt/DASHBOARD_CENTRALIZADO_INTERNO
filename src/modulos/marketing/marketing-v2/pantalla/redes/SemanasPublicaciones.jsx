// Canales de marketing · Redes sociales · Publicaciones (16/12/2026, mockup v13):
//   TablaSemanalCompacta → «Publicaciones hechas por semana» compacta: «4 de 3 · Cumplió» en una línea y debajo un
//                          cuadrito por día (gris sin publicación, azul suave 1, azul fuerte 2 o más, hoy con borde,
//                          futuros apagados). Mismas metas y conteos de tablaSemanal (no cambia ningún número).
//   VentanaDia           → clic en un día: ventana en el centro con el resumen del día, la misma pieza de Facebook e
//                          Instagram lado a lado y, por publicación, sus números frente al promedio del mes, recorrido,
//                          interacciones, lead atribuido, «Ver detalle completo» (la ventana de detalle que ya existe) y
//                          «Abrir en Facebook/Instagram».
// Pieza NUEVA: la tabla anterior (Seguimiento.jsx · TablaSemanal) no se tocó.
import { useEffect, useMemo, useState } from 'react'
import { ExternalLink, X } from 'lucide-react'
import { numero, pct } from '../../datos/calculos.js'
import { FORMATOS, MARCAS, PAISES, REDES } from '../../datos/redes.js'
import { tablaSemanal } from '../../datos/publicacionesSemana.js'
import { publicacionesPorImpacto, pctClic } from '../../datos/mejorPublicacion.js'
import { leadsDePublicacion } from '../../datos/redesLeads.js'
import { textoReunion } from '../../datos/leadsReunion.js'
import { comparar, interaccionesDe, ordenarPor, promedioMes, recorrido } from '../../datos/rendimientoPublicaciones.js'
import { comparadoCorto, diasDeColumna, gruposDelDia, publicacionesDelDia, resumenDia } from '../../datos/diaPublicaciones.js'
import { Tarjeta } from '../mailing/piezas.jsx'
import { useDetalle } from './Detalle.jsx'
import { IconoRed, ImagenPub } from './DetallePublicacion.jsx'
import './semanasPublicaciones.css'

const MES_CORTO = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
const MES_LARGO = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
const DIA_SEMANA = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']
const Punto = ({ marca }) => <span className="mkv2-redes-punto" style={{ background: MARCAS[marca]?.color }} />
const s = (n, uno, varios) => (n === 1 ? uno : varios)
const horaDe = (p) => p.horaMinuto ?? (p.hora != null ? `${String(p.hora).padStart(2, '0')}:00` : null)
const fechaDia = (mes, dia) => { const [a, m] = mes.split('-').map(Number); return `${DIA_SEMANA[new Date(Date.UTC(a, m - 1, dia)).getUTCDay()]} ${dia} de ${MES_LARGO[m - 1]}` }
const horaActualizado = (iso) => { const t = Date.parse(iso); return Number.isFinite(t) ? new Date(t).toLocaleString('es-GT', { timeZone: 'America/Guatemala', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : null }

/** Estado de la celda en una línea (mismos textos y colores de la tabla anterior). */
function estadoCelda(col, flotante) {
  const futura = col.resultado === 'futura'
  const clase = futura ? 'is-futura' : col.resultado === 'cumplio' ? 'is-cumplio' : col.resultado === 'falto' ? 'is-falto' : col.estado === 'en_curso' ? 'is-curso' : 'is-neutra'
  const texto = futura ? 'Aún no llega'
    : flotante ? (col.resultado === 'cumplio' ? (col.estado === 'en_curso' ? 'Cumplió · en curso' : 'Cumplió') : col.estado === 'en_curso' ? 'Opcionales · en curso' : 'Opcionales')
      : col.resultado === 'cumplio' ? 'Cumplió' : col.resultado === 'falto' ? `Faltó ${col.faltan}` : `${col.faltan === 1 ? 'Le falta' : 'Le faltan'} ${col.faltan}`
  const tip = flotante ? 'Días flotantes: opcionales' : futura ? `Acumulado debe ser ${col.metaAcumulada}` : `Acumulado ${col.acumulado} de ${col.metaAcumulada}`
  return { futura, clase, texto, tip }
}

function Celda({ col, flotante = false, dias = [], mesCorto, onDia }) {
  if (!col) return <td><div className="mkv2-sp-celda is-futura"><span className="mkv2-sp-linea"><b>—</b><em>No aplica</em></span></div></td>
  const e = estadoCelda(col, flotante)
  return <td><div className={`mkv2-sp-celda ${e.clase}`} data-tip={e.tip}>
    <span className="mkv2-sp-linea"><b>{e.futura ? '—' : numero(col.hechas)}</b><small> de {col.meta}</small><span aria-hidden="true">·</span><em>{e.texto}</em></span>
    <span className="mkv2-sp-dias">
      {dias.map((d) => {
        const clase = `mkv2-sp-dia is-n${d.nivel}${d.hoy ? ' is-hoy' : ''}${d.futuro ? ' is-futuro' : ''}`
        const tip = `${d.dia} ${mesCorto} · ${d.futuro ? 'todavía no llega' : `${d.n} ${s(d.n, 'publicación', 'publicaciones')}`}`
        return d.futuro
          ? <span key={d.dia} className={clase} title={tip}>{d.dia}</span>
          : <button key={d.dia} type="button" className={clase} title={tip} aria-label={tip} onClick={() => onDia(d.dia)}>{d.dia}</button>
      })}
    </span>
  </div></td>
}

export function TablaSemanalCompacta({ items, mes, hoy, marcas, filtros, detalleDe, itemsDetalle = items, leadsMes = [], leadsListos = false, actualizado = null }) {
  const t = useMemo(() => tablaSemanal(items, mes, hoy, marcas), [items, mes, hoy, marcas])
  const [dia, setDia] = useState(null) // { marca, dia }
  const mesCorto = MES_CORTO[Number(String(mes).slice(5, 7)) - 1] ?? ''
  const hayFiltroRed = Boolean(filtros?.red)
  return <Tarjeta titulo={`Publicaciones hechas por semana · meta ${t.semanas[0].meta} por marca`}
    sub={`${t.semanas[0].meta} por semana (acumulado 3 · 6 · 9 · 12) + 2 flotantes = 14 al mes. Rojo = la semana terminó sin sus 3.${hayFiltroRed ? ` Solo ${REDES[filtros.red]}: la meta no cambia.` : ''}`}
    acciones={<div className="mkv2-v7-resumen">
      <div className={`mkv2-v7-caja ${t.atrasadas ? 'is-rojo' : ''}`}><b>{t.atrasadas} de {t.filas.length}</b><span>{t.filas.length === 1 ? 'marca atrasada' : 'marcas atrasadas'}</span></div>
      <div className="mkv2-v7-caja"><b>{numero(t.todas.hechas)} <small>de {numero(t.todas.meta)}</small></b><span>hechas en el mes</span></div>
    </div>}>
    <div className="fv2-tabla-caja mkv2-v7-scroll">
      <table className="fv2-tabla mkv2-tabla mkv2-v7-semanas mkv2-sp-tabla">
        <thead><tr>
          <th scope="col">Marca</th>
          {t.semanas.map((c) => <th scope="col" key={c.n} className={c.estado === 'en_curso' ? 'is-hoy' : ''}>
            <span>Semana {c.n}{c.estado === 'en_curso' ? ' · hoy' : ''}</span><small>{c.desde} – {c.hasta} {mesCorto} · meta {c.meta}</small></th>)}
          <th scope="col" className={t.flotantes?.estado === 'en_curso' ? 'is-hoy' : ''}><span>Flotantes{t.flotantes?.estado === 'en_curso' ? ' · hoy' : ''}</span>
            <small>{t.flotantes ? `${t.flotantes.desde} – ${t.flotantes.hasta} ${mesCorto} · meta ${t.flotantes.meta}` : 'sin días flotantes'}</small></th>
          <th scope="col" className="num">Mes</th>
        </tr></thead>
        <tbody>
          {t.filas.map((f) => <tr key={f.marca}>
            <th scope="row"><span className="mkv2-v7-marca"><b><Punto marca={f.marca} />{MARCAS[f.marca].corto}</b><small>{PAISES[MARCAS[f.marca].pais]}</small>
              <em className={f.atrasada ? 'is-rojo' : 'is-verde'} data-tip={f.atrasada ? 'El acumulado de las semanas terminadas está por debajo de 3 · 6 · 9 · 12' : 'El acumulado de las semanas terminadas cumple la meta'}>{f.atrasada ? 'Atrasada' : 'Al día'}</em></span></th>
            {f.semanas.map((c) => <Celda key={c.n} col={c} mesCorto={mesCorto} dias={diasDeColumna(items, mes, f.marca, c.desde, c.hasta, hoy)} onDia={(d) => setDia({ marca: f.marca, dia: d })} />)}
            <Celda col={f.flotantes} flotante mesCorto={mesCorto} dias={f.flotantes ? diasDeColumna(items, mes, f.marca, f.flotantes.desde, f.flotantes.hasta, hoy) : []} onDia={(d) => setDia({ marca: f.marca, dia: d })} />
            <td className="num"><div className="mkv2-sp-mes">
              <span className="mkv2-sp-linea"><b>{numero(f.hechas)}</b><small> / {f.meta}</small><span aria-hidden="true">·</span><em>{f.faltan ? `faltan ${numero(f.faltan)}` : 'cumplida'}</em></span>
              <span className="mkv2-v7-barra"><i className={f.atrasada ? 'is-rojo' : ''} style={{ width: `${Math.min(100, (f.hechas / f.meta) * 100)}%` }} /></span>
            </div></td>
          </tr>)}
        </tbody>
        <tfoot><tr>
          <td>Todas</td>
          {t.todas.semanas.map((c, i) => <td key={i} className="mkv2-v7-total">{c ? `${numero(c.hechas)} de ${numero(c.meta)}` : '—'}</td>)}
          <td className="mkv2-v7-total">{t.todas.flotantes ? `${numero(t.todas.flotantes.hechas)} de ${numero(t.todas.flotantes.meta)}` : '—'}</td>
          <td className="num">{numero(t.todas.hechas)} de {numero(t.todas.meta)}</td>
        </tr></tfoot>
      </table>
    </div>
    <p className="mkv2-nota mkv2-sp-leyenda">
      <span><i className="is-cumplio" />cumplió</span><span><i className="is-falto" />faltó</span><span><i className="is-curso" />semana en curso</span>
      <span>Cuadritos = días · <i className="is-n1" />1 publicación <i className="is-n2" />2 o más · <b>clic en un día para ver qué se publicó y cómo le fue</b></span>
    </p>
    {dia && <VentanaDia marca={dia.marca} dia={dia.dia} mes={mes} items={items} itemsDetalle={itemsDetalle} leadsMes={leadsMes} leadsListos={leadsListos}
      actualizado={actualizado} detalleDe={detalleDe} onCerrar={() => setDia(null)} />}
  </Tarjeta>
}

/* ---------------------------------------------------------------- Ventana del día */

function Numero({ t, v, c, rojo = false, sub = null }) {
  const corto = comparadoCorto(c)
  return <div className={`mkv2-sp-kpi${rojo ? ' is-rojo' : ''}`}><small>{t}</small><b>{v}</b>
    {sub ? <em>{sub}</em> : corto ? <em className={`is-${corto.dir}`}>{corto.texto}</em> : null}</div>
}

function TarjetaDia({ p, prom, puesto, leads, leadsListos, actualizado, onDetalle }) {
  const esIg = p.red === 'ig'
  const conLeads = { ...p, leads: leads.length }
  const pasos = recorrido(leadsListos ? conLeads : { ...p, leads: null }, ['vistas', 'alcance', 'clics', 'leads'])
  const inter = interaccionesDe(p)
  const enRed = REDES[p.red] ?? p.red
  const ctr = esIg || p.clics == null ? null : pctClic(p)
  const actual = horaActualizado(actualizado)
  return <article className="mkv2-sp-card">
    <div className="mkv2-sp-arriba">
      <span className="mkv2-sp-img"><ImagenPub p={p} /><IconoRed red={p.red} /></span>
      <div className="mkv2-sp-texto">
        <div className="mkv2-sp-etiquetas">
          {puesto && <span className="is-oro">#{puesto} del mes</span>}
          <span>{enRed}</span>
          {p.formato && <span>{FORMATOS[p.formato] ?? p.formato}</span>}
          {horaDe(p) && <span>{horaDe(p)}</span>}
        </div>
        <p>{p.texto || p.titulo}</p>
      </div>
    </div>
    <div className="mkv2-sp-kpis">
      <Numero t="Alcance" v={p.alcance != null ? numero(p.alcance) : 'sin dato'} c={comparar(p.alcance, prom?.alcance)} />
      <Numero t="Vistas" v={p.vistas != null ? numero(p.vistas) : 'sin dato'} c={comparar(p.vistas, prom?.vistas)} />
      <Numero t="Clics" v={esIg || p.clics == null ? '—' : numero(p.clics)} c={esIg ? null : comparar(p.clics, prom?.clics)} sub={esIg ? 'IG no los da' : null} />
      <Numero t="% clic" v={ctr == null ? '—' : pct(ctr)} c={ctr == null ? null : comparar(ctr, prom?.pctClic)} sub={esIg ? 'IG no los da' : null} />
      <Numero t="Leads" rojo v={leadsListos ? numero(leads.length) : '—'} sub={leadsListos ? 'estimado' : 'por conectar'} />
    </div>
    <div className="mkv2-sp-abajo">
      <div>
        <h5>Recorrido</h5>
        {pasos.map((x) => <div key={x.id} className="mkv2-sp-paso"><span>{x.etiqueta.replace(' (estimado)', '')}</span>
          <span className="mkv2-sp-paso-barra"><i style={{ width: `${Math.max(x.ancho, x.valor ? 3 : 0)}%` }} /></span><b>{numero(x.valor)}</b></div>)}
      </div>
      <div>
        <h5>Interacciones · {numero(inter.total)}</h5>
        <div className="mkv2-sp-inter">
          {inter.partes.map((x) => <span key={x.id}><b className={x.valor == null ? 'is-sin' : ''}>{x.noAplica ? 'no aplica' : x.valor == null ? 'sin dato' : numero(x.valor)}</b><small>{x.etiqueta.toLowerCase()}</small></span>)}
        </div>
        {leadsListos && <>
          <h5 className="mkv2-sp-h5-lead">{leads.length ? (leads.length === 1 ? 'Lead que se le atribuye' : 'Leads que se le atribuyen') : 'Sin leads atribuidos'}</h5>
          {leads.map((l, i) => <div key={l.codigo ?? i} className="mkv2-sp-lead"><b>{l.nombre || 'Sin nombre'}</b>{l.asesor ? ` · ${l.asesor}` : ''}
            <small>llegó {l.fecha ? `${l.fecha.slice(8, 10)}/${l.fecha.slice(5, 7)}${l.hora ? ` · ${l.hora}` : ''}` : '—'} · reunión {textoReunion(l)}</small></div>)}
        </>}
      </div>
    </div>
    <div className="mkv2-sp-acciones">
      <button type="button" className="fv2-pildora mkv2-boton-rojo" onClick={onDetalle}>Ver detalle completo ›</button>
      {p.enlace && <a className="fv2-pildora" href={p.enlace} target="_blank" rel="noopener noreferrer">Abrir en {enRed}<ExternalLink size={13} aria-hidden="true" /></a>}
      {actual && <small>Datos de Meta · actualizado {actual}</small>}
    </div>
  </article>
}

function VentanaDia({ marca, dia, mes, items, itemsDetalle, leadsMes, leadsListos, actualizado, detalleDe, onCerrar }) {
  const abrirDetalle = useDetalle()
  useEffect(() => {
    const tecla = (e) => { if (e.key === 'Escape') onCerrar() }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [onCerrar])
  const leadsDe = (id) => (leadsListos ? leadsDePublicacion(leadsMes, id) : [])
  // Promedio y puestos del mes: los mismos de la ventana de detalle (publicadas del mes con los filtros de la pantalla).
  const lista = useMemo(() => publicacionesPorImpacto(itemsDetalle, (id) => leadsDe(id).length), [itemsDetalle, leadsMes, leadsListos]) // eslint-disable-line react-hooks/exhaustive-deps
  const prom = useMemo(() => promedioMes(lista), [lista])
  const porLeads = useMemo(() => (leadsListos ? ordenarPor(lista, 'leads') : []), [lista, leadsListos])
  const pubs = publicacionesDelDia(items, mes, marca, dia).map((p) => ({ ...p, leads: leadsDe(p.id).length }))
  const r = resumenDia(pubs)
  const { grupos, pares } = gruposDelDia(pubs)
  const puesto = (p) => { const i = porLeads.findIndex((x) => x.id === p.id); return i >= 0 && i < 3 ? i + 1 : null }
  const verDetalle = (p) => { onCerrar(); abrirDetalle(detalleDe(p)) }
  return <div className="mkv2-modal-fondo" onMouseDown={(e) => { if (e.target === e.currentTarget) onCerrar() }}>
    <div className="mkv2-modal mkv2-sp-ventana" role="dialog" aria-modal="true" aria-labelledby="mkv2-sp-titulo">
      <div className="mkv2-sp-cabeza">
        <h3 id="mkv2-sp-titulo">{MARCAS[marca]?.corto} · {fechaDia(mes, dia)}</h3>
        <span>{r.n ? `${numero(r.n)} ${s(r.n, 'publicación', 'publicaciones')} · ${numero(r.vistas)} vistas${leadsListos ? ` · ${numero(r.leads)} ${s(r.leads, 'lead', 'leads')}` : ''}` : 'no se publicó nada este día'}</span>
        <button type="button" className="mkv2-x" onClick={onCerrar} aria-label="Cerrar"><X size={16} /></button>
      </div>
      {!r.n ? <p className="mkv2-redes-vacio is-gris">Ninguna publicación de {MARCAS[marca]?.corto} este día.</p> : <>
        <div className="mkv2-sp-resumen">
          <div><b>{numero(r.n)}</b><span>{s(r.n, 'publicación', 'publicaciones')}</span></div>
          <div><b>{numero(r.alcance)}</b><span>alcance del día</span></div>
          <div><b>{numero(r.vistas)}</b><span>vistas</span></div>
          <div><b>{r.clics == null ? '—' : numero(r.clics)}</b><span>clics{r.clics == null ? ' (IG no los da)' : ''}</span></div>
          {leadsListos && <div className="is-rojo"><b>{numero(r.leads)}</b><span>leads estimados</span></div>}
          {pares > 0 && <div className="is-par">🔁 Misma pieza en Facebook e Instagram · se comparan lado a lado</div>}
        </div>
        <div className="mkv2-sp-grupos">
          {grupos.map((g) => <div key={g.map((p) => p.id).join('|')} className={`mkv2-sp-grupo${g.length === 2 ? ' is-par' : ''}`}>
            {g.map((p) => <TarjetaDia key={p.id} p={p} prom={prom} puesto={puesto(p)} leads={leadsDe(p.id)} leadsListos={leadsListos} actualizado={actualizado} onDetalle={() => verDetalle(p)} />)}
          </div>)}
        </div>
      </>}
    </div>
  </div>
}
