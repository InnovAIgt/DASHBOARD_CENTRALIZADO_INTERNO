// Canales de marketing · Redes sociales · Publicaciones (16/12/2026, mockup v13):
//   TablaSemanalCompacta → «Publicaciones hechas por semana» compacta: «4 de 3 · Cumplió» en una línea y debajo un
//                          cuadrito por día (gris sin publicación, azul suave 1, azul fuerte 2 o más, hoy con borde,
//                          futuros apagados). Mismas metas y conteos de tablaSemanal (no cambia ningún número).
//                          Clic en un día o en una semana = ventana de la marca (VentanaMarca.jsx) en ese periodo.
// Pieza NUEVA: la tabla anterior (Seguimiento.jsx · TablaSemanal) no se tocó.
import { useMemo, useState } from 'react'
import { numero } from '../../datos/calculos.js'
import { MARCAS, PAISES, REDES } from '../../datos/redes.js'
import { tablaSemanal } from '../../datos/publicacionesSemana.js'
import { diasDeColumna } from '../../datos/diaPublicaciones.js'
import { leadsDeMarca } from '../../datos/ventanaMarca.js'
import { leadsPorMarca } from '../../datos/redesLeads.js'
import { Tarjeta } from '../mailing/piezas.jsx'
import { VentanaMarca } from './VentanaMarca.jsx'
import './semanasPublicaciones.css'

const MES_CORTO = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
const Punto = ({ marca }) => <span className="mkv2-redes-punto" style={{ background: MARCAS[marca]?.color }} />
const s = (n, uno, varios) => (n === 1 ? uno : varios)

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

function Celda({ col, flotante = false, dias = [], mesCorto, onDia, onSemana }) {
  if (!col) return <td><div className="mkv2-sp-celda is-futura"><span className="mkv2-sp-linea"><b>—</b><em>No aplica</em></span></div></td>
  const e = estadoCelda(col, flotante)
  return <td><div className={`mkv2-sp-celda ${e.clase} ${e.futura ? '' : 'is-clic'}`} data-tip={e.futura ? e.tip : `${e.tip} · clic para ver la semana`} onClick={e.futura ? undefined : onSemana}>
    <span className="mkv2-sp-linea" {...(e.futura ? {} : { role: 'button', tabIndex: 0, onKeyDown: (k) => { if (k.key === 'Enter' || k.key === ' ') { k.preventDefault(); onSemana() } } })}><b>{e.futura ? '—' : numero(col.hechas)}</b><small> de {col.meta}</small><span aria-hidden="true">·</span><em>{e.texto}</em></span>
    <span className="mkv2-sp-dias">
      {dias.map((d) => {
        const clase = `mkv2-sp-dia is-n${d.nivel}${d.hoy ? ' is-hoy' : ''}${d.futuro ? ' is-futuro' : ''}`
        const tip = `${d.dia} ${mesCorto} · ${d.futuro ? 'todavía no llega' : `${d.n} ${s(d.n, 'publicación', 'publicaciones')}`}`
        return d.futuro
          ? <span key={d.dia} className={clase} title={tip}>{d.dia}</span>
          : <button key={d.dia} type="button" className={clase} title={tip} aria-label={tip} onClick={(k) => { k.stopPropagation(); onDia(d.dia) }}>{d.dia}</button>
      })}
    </span>
  </div></td>
}

export function TablaSemanalCompacta({ items, mes, hoy, marcas, filtros, detalleDe, itemsDetalle = items, leadsMes = [], leadsListos = false, motivoLeads = '', onMas }) {
  // 17/12/2026: la tabla pasó al Resumen (reemplaza «hechas por país y marca») y ganó la columna de leads calificados.
  const pm = leadsListos ? leadsPorMarca(leadsMes) : null
  const leadsDe = (m) => (pm ? (pm[m] ?? 0) + (MARCAS[m]?.pais === 'GT' && m === 'gt' ? pm.sinMarca.GT ?? 0 : 0) : 0)
  const sinMarcaSv = pm?.sinMarca.SV ?? 0
  const totalLeads = pm ? marcas.reduce((n, m) => n + leadsDe(m), 0) + (marcas.some((m) => MARCAS[m]?.pais === 'SV') ? sinMarcaSv : 0) : 0
  const celdaLeads = (n, extra) => <td className="num mkv2-redes-leads-celda">{leadsListos ? <b>{numero(n)}</b>
    : <span className="mkv2-redes-por-conectar" data-tip={motivoLeads || 'Leads de Prospekt por conectar'}>por conectar</span>}{extra && <small> {extra}</small>}</td>
  const t = useMemo(() => tablaSemanal(items, mes, hoy, marcas), [items, mes, hoy, marcas])
  const [ventana, setVentana] = useState(null) // { marca, inicio }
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
          <th scope="col" className="num mkv2-redes-leads-th" data-tip="Leads calificados con origen «PostIAlo Redes Sociales» (Prospekt) en el mes. En El Salvador la marca sale de la publicación estimada; si no se sabe, va como «sin marca» en el total.">Leads calificados</th>
        </tr></thead>
        <tbody>
          {t.filas.map((f) => <tr key={f.marca}>
            <th scope="row" className="mkv2-redes-clic" tabIndex={0} data-tip={`${MARCAS[f.marca].nombre} · clic para ver su mes`}
              onClick={() => setVentana({ marca: f.marca, inicio: { tipo: 'mes' } })} onKeyDown={(e) => { if (e.key === 'Enter') setVentana({ marca: f.marca, inicio: { tipo: 'mes' } }) }}><span className="mkv2-v7-marca"><b><Punto marca={f.marca} />{MARCAS[f.marca].corto}</b><small>{PAISES[MARCAS[f.marca].pais]}</small>
              <em className={f.atrasada ? 'is-rojo' : 'is-verde'} data-tip={f.atrasada ? 'El acumulado de las semanas terminadas está por debajo de 3 · 6 · 9 · 12' : 'El acumulado de las semanas terminadas cumple la meta'}>{f.atrasada ? 'Atrasada' : 'Al día'}</em></span></th>
            {f.semanas.map((c) => <Celda key={c.n} col={c} mesCorto={mesCorto} dias={diasDeColumna(items, mes, f.marca, c.desde, c.hasta, hoy)}
              onDia={(d) => setVentana({ marca: f.marca, inicio: { tipo: 'dia', dia: d } })} onSemana={() => setVentana({ marca: f.marca, inicio: { tipo: 'semana', col: c.n } })} />)}
            <Celda col={f.flotantes} flotante mesCorto={mesCorto} dias={f.flotantes ? diasDeColumna(items, mes, f.marca, f.flotantes.desde, f.flotantes.hasta, hoy) : []}
              onDia={(d) => setVentana({ marca: f.marca, inicio: { tipo: 'dia', dia: d } })} onSemana={() => setVentana({ marca: f.marca, inicio: { tipo: 'semana', col: 'flot' } })} />
            <td className="num"><div className="mkv2-sp-mes">
              <span className="mkv2-sp-linea"><b>{numero(f.hechas)}</b><small> / {f.meta}</small><span aria-hidden="true">·</span><em>{f.faltan ? `faltan ${numero(f.faltan)}` : 'cumplida'}</em></span>
              <span className="mkv2-v7-barra"><i className={f.atrasada ? 'is-rojo' : ''} style={{ width: `${Math.min(100, (f.hechas / f.meta) * 100)}%` }} /></span>
            </div></td>
            {celdaLeads(leadsDe(f.marca))}
          </tr>)}
        </tbody>
        <tfoot><tr>
          <td>Todas</td>
          {t.todas.semanas.map((c, i) => <td key={i} className="mkv2-v7-total">{c ? `${numero(c.hechas)} de ${numero(c.meta)}` : '—'}</td>)}
          <td className="mkv2-v7-total">{t.todas.flotantes ? `${numero(t.todas.flotantes.hechas)} de ${numero(t.todas.flotantes.meta)}` : '—'}</td>
          <td className="num">{numero(t.todas.hechas)} de {numero(t.todas.meta)}</td>
          {celdaLeads(totalLeads, sinMarcaSv && marcas.some((m) => MARCAS[m]?.pais === 'SV') ? `(${numero(sinMarcaSv)} SV sin marca)` : '')}
        </tr></tfoot>
      </table>
    </div>
    <p className="mkv2-nota mkv2-sp-leyenda">
      <span><i className="is-cumplio" />cumplió</span><span><i className="is-falto" />faltó</span><span><i className="is-curso" />semana en curso</span>
      <span>Cuadritos = días · <i className="is-n1" />1 publicación <i className="is-n2" />2 o más · <b>clic en un día para ver qué se publicó y cómo le fue</b></span>
    </p>
    {ventana && <VentanaMarca marca={ventana.marca} inicio={ventana.inicio} items={items} itemsDetalle={itemsDetalle} mes={mes} hoy={hoy} red={filtros?.red}
      leadsMes={leadsMes} leadsListos={leadsListos} leadsMarca={leadsDeMarca(leadsMes, ventana.marca)} detalleDe={detalleDe} onMas={onMas ? () => { const m = ventana.marca; setVentana(null); onMas(m) } : undefined} onCerrar={() => setVentana(null)} />}
  </Tarjeta>
}
