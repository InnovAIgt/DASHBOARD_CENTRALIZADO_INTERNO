// Canales de marketing · Redes sociales · RESUMEN (mockup_redes_completo). Orden: tarjetas → tabla de hechas y
// programadas por país y marca (con Leads) → píldoras → «Leads de Redes» → contenido. Todo se puede tocar: abre la
// ventana de detalle (Detalle.jsx). Comparaciones contra el MISMO PERÍODO del mes anterior si el mes está en curso.
// El dinero nunca suma monedas; el reclutamiento va aparte. caso = A (plan) | B (programadas de Facebook) | C (sin).
import { Fragment, useMemo, useState } from 'react'
import { numero, pct } from '../../datos/calculos.js'
import {
  alcancePorMarca, alcancePorSemana, COLOR_RED, dinero, filtrarRedes, FORMATOS, MARCAS, mesActualGt, metricasCuentas, nombreCampana, nombreMes, porRedFormato, REDES,
  resumenPublicaciones, seguidores, separarReclutamiento, serieSemanal, TEXTO_IG_SIN_PROGRAMADAS, tituloLimpio, totalesAnuncios,
} from '../../datos/redes.js'
import { detalleCampana, detalleCostoLead, detalleIndicador, detalleMarca, detallePublicacion } from '../../datos/redesDetalle.js'
import { detalleAlcance, detalleLeads, detalleNoCalificados, detallePauta, detallePublicaciones } from '../../datos/detalleGraficas.js'
import { costoPorLead, enProceso, esCerrado, leadsDelMes, leadsPorMarca, resumenLeadsRedes, TEXTO_CERRADOS } from '../../datos/redesLeads.js'
import { dineroDePais, metasConQuetzales, tipoCambioGtq } from '../../datos/monedaPais.js'
import { diaDeCorte, loImportante, META_COSTO_MENSAJE, mismoPeriodo, pautaPorCampana, programadoVsPublicado, topPublicaciones, variacion } from '../../datos/redesVista.js'
import { COLOR_MAILING, COLOR_SEMAFORO, Numero, Tarjeta } from '../mailing/piezas.jsx'
import { clicDetalle, useDetalle } from './Detalle.jsx'
import { useDetallePublicacion } from './DetallePublicacion.jsx'
import { AnioRedes } from './Anio.jsx'
import { HistoricoRedes } from './Historico.jsx'
import { useAnioRedes } from '../../datos/useRedesDatos.js'
import { avisoSinLeads, tarjetasPorPais } from '../../datos/tarjetasPais.js'
import { columnasDelMes, hechasConMeta, publicacionesDeColumna } from '../../datos/publicacionesSemana.js'
import { avisoSinReunion, tieneReunion } from '../../datos/leadsReunion.js'
import { leadsDeMarca } from '../../datos/ventanaMarca.js'
import { TarjetasPais } from './Seguimiento.jsx'
import { Bandera } from '../../../flujo-ventas-v2/pantalla/comunes.jsx'
import { VentanaMarca } from './VentanaMarca.jsx'
import { IndicadoresPauta } from './IndicadoresPauta.jsx'
import { Anillo, BarrasCosto, BarrasProgramado, BarrasSemana, DonaRedes, PildoraImportante, TarjetaRedes } from './piezasRedes.jsx'

const TEXTO_SEMAFORO = { verde: 'Cumplió', amarillo: 'Casi', rojo: 'Bajo' }
const COLOR_ESTADO = { publicada: COLOR_MAILING.entregados, no_publicada: COLOR_MAILING.duro, programada: '#5b6b84' }
const ETIQUETA_ESTADO = { publicada: 'Salieron', no_publicada: 'No salieron', programada: 'Por venir' }
const TONOS = { rojo: COLOR_MAILING.duro, verde: COLOR_MAILING.entregados, amarillo: COLOR_MAILING.temporal, morado: '#9085e9' }
const ROSA = '#d6589b'
const colorSem = (s) => COLOR_SEMAFORO[s] ?? COLOR_MAILING.gris
const COLORES_FORMATO = { fb: ['#3b82e0', '#6aa1ea', '#97bff2', '#c3dcf8'], ig: ['#d64f9a', '#e27bb5', '#eda6cf', '#f7d0e7'] }
export const POR_CONECTAR = 'por conectar'

/** Píldora del semáforo de cumplimiento. */
export function PildoraSem({ semaforo, cumplimiento }) {
  if (!semaforo) return <span className="fv2-tenue">sin programadas</span>
  return <span className={`mkv2-redes-sem is-${semaforo}`}>{TEXTO_SEMAFORO[semaforo]} · {Math.round(cumplimiento)} %</span>
}

/** ▲ / ▼ con su %; inverso = bajar es bueno (costos). */
export function Variacion({ v, inverso = false }) {
  if (v === null || v === undefined || !Number.isFinite(v) || Math.abs(v) < 0.5) return null
  const bueno = inverso ? v < 0 : v > 0
  return <b className={bueno ? 'is-sube' : 'is-baja'}>{v > 0 ? '▲' : '▼'} {Math.abs(v).toFixed(0)} %</b>
}

const dineroPorMoneda = (porMoneda, campo) => porMoneda.map((m) => dinero(m[campo], m.moneda)).join(' · ') || '—'

/** Número de leads, o «por conectar» mientras Prospekt no responde (con el motivo en el globo). */
const Leads = ({ listos, n, motivo }) => (listos ? <>{numero(n)}</> : <span className="mkv2-redes-por-conectar" data-tip={motivo || 'Leads de Prospekt por conectar'}>{POR_CONECTAR}</span>)

/**
 * Lo principal que pidió el ingeniero: publicaciones HECHAS por país y marca (RED GT = Guatemala; RED SV y DATA RED =
 * El Salvador) con la META de 14 al mes y los LEADS calificados de Redes. 08/12/2026: reemplaza a «hechas y programadas»
 * (Marketing no programa). «Al día / Atrasada» sale del mismo cálculo que la tabla de semanas (datos/publicacionesSemana.js).
 * Clic en una marca o en una de sus semanas = ventana de la marca (VentanaMarca.jsx).
 */
export function TablaHechasMeta({ items, mes, hoy, marcas, filtros, leads, alAbrirMarca, alAbrirSemana, detalleDe = detallePublicacion }) {
  const abrir = useDetalle()
  const paises = hechasConMeta(items, mes, hoy, marcas)
  const cols = columnasDelMes(mes, hoy)
  const encabezados = [...cols.semanas.map((s) => ({ ...s, corto: `S${s.n}` })), cols.flotantes ? { ...cols.flotantes, n: 'flot', corto: 'Flot.' } : null]
  const mesCorto = nombreMes(mes).split(' ')[0].slice(0, 3).toLowerCase()
  const pm = leads.listos ? leadsPorMarca(leads.delMes) : null
  const celdaLeads = (n, extra = '') => <td className="num mkv2-redes-leads-celda"><Leads listos={leads.listos} n={n} motivo={leads.motivo} />{extra && <small> {extra}</small>}</td>
  const barra = (x, rojo) => <span className="mkv2-v7-meta-celda"><b>{numero(x.hechas)}<small> de {numero(x.meta)}</small></b>
    <span className="mkv2-v7-barra"><i className={rojo ? 'is-rojo' : ''} style={{ width: `${Math.min(100, x.meta ? (x.hechas / x.meta) * 100 : 0)}%` }} /></span></span>
  const tipMeta = `Meta: 3 por semana (acumulado 3 · 6 · 9 · 12) + 2 flotantes = 14 al mes por marca. Facebook e Instagram cuentan por separado, sin historias.${filtros.red ? ' Con el filtro de red se cuenta solo esa red; la meta no cambia.' : ''}`
  const TEXTO = { cumplio: 'cumplió', falto: 'faltó', en_curso: 'semana en curso', futura: 'todavía no llega', opcional: 'opcionales', total: '' }
  // Una cajita por semana: número de hechas, color del resultado; clic = sus publicaciones (no abre el detalle de la marca).
  const celdaSemana = (s, marcasFila, nombre) => {
    if (!s) return <td className="mkv2-v7-sem-td"><span className="mkv2-v7-sem is-futura" data-tip="Este mes no tiene días flotantes">—</span></td>
    const titulo = s.n === 'flot' ? 'Flotantes' : `Semana ${s.n}`
    const tip = `${nombre} · ${titulo} · ${s.desde}–${s.hasta} ${mesCorto} · ${s.resultado === 'futura' ? 'todavía no llega' : `${numero(s.hechas)} de ${numero(s.meta)}${TEXTO[s.resultado] ? ` · ${TEXTO[s.resultado]}` : ''}`}${s.resultado === 'futura' ? '' : ' · clic para ver sus publicaciones'}`
    const clase = `mkv2-v7-sem is-${s.resultado === 'cumplio' && s.n === 'flot' ? 'cumplio' : s.resultado}`
    if (s.resultado === 'futura') return <td className="mkv2-v7-sem-td"><span className={clase} data-tip={tip}>·</span></td>
    const abrirSemana = (e) => {
      e.stopPropagation()
      if (!nombre.startsWith('Total')) { alAbrirSemana(marcasFila[0], s.n); return } // la fila «Total» sigue con su lista
      const pubs = publicacionesDeColumna(items, mes, '', s.desde, s.hasta).filter((p) => marcasFila.includes(p.marca)).sort((a, b) => a.fecha.localeCompare(b.fecha))
      abrir({ etiqueta: 'Publicaciones hechas', titulo: `${nombre} · ${titulo} · ${numero(pubs.length)}`, chips: [`Días ${s.desde}–${s.hasta}`, nombreMes(mes)],
        bloques: [{ t: 'Publicaciones', vacio: 'No hubo publicaciones en esos días', filas: pubs.map((p) => ({ l: tituloLimpio(p.titulo), tip: p.titulo, v: `${p.fecha.slice(8, 10)}/${p.fecha.slice(5, 7)}`,
          c: MARCAS[p.marca]?.color, sub: `${MARCAS[p.marca]?.corto} · ${REDES[p.red]} · ${FORMATOS[p.formato] ?? p.formato}`, ir: detalleDe(p) })) }],
        nota: 'Facebook e Instagram cuentan por separado: una pieza publicada en las dos redes son 2 publicaciones. Las historias no cuentan.' })
    }
    return <td className="mkv2-v7-sem-td"><button type="button" className={clase} data-tip={tip} aria-label={tip} onClick={abrirSemana}
      onKeyDown={(e) => { if (e.key === 'Enter') e.stopPropagation() }}>{numero(s.hechas)}</button></td>
  }
  return <div className="fv2-tabla-caja"><table className="fv2-tabla mkv2-tabla mkv2-redes-hechas mkv2-v7-hechas-meta">
    <thead>
      <tr><th scope="col">País</th><th scope="col">Marca</th>
        {encabezados.map((s, i) => <th key={i} scope="col" className={`mkv2-v7-sem-th ${s?.estado === 'en_curso' ? 'is-hoy' : ''}`}
          data-tip={s ? `${s.n === 'flot' ? 'Flotantes (opcionales, nunca en rojo)' : `Semana ${s.n}`} · ${s.desde}–${s.hasta} ${mesCorto} · meta ${s.meta}` : 'Este mes no tiene días flotantes'}>
          {s ? <><span>{s.corto}</span><small>{s.desde}–{s.hasta}</small></> : <><span>Flot.</span><small>—</small></>}</th>)}
        <th scope="col" className="num">Total hechas</th>
        <th scope="col" className="num" data-tip={tipMeta}>Meta del mes</th>
        <th scope="col" data-tip="Atrasada = el acumulado de las semanas terminadas está por debajo de 3 · 6 · 9 · 12 (las 2 flotantes son opcionales). Igual que en Publicaciones.">Estado</th>
        <th scope="col" className="num mkv2-redes-leads-th" data-tip="Leads calificados con origen «PostIAlo Redes Sociales» (Prospekt), por país y mes. En El Salvador, la marca sale de la publicación estimada; si no se sabe, «sin marca».">Leads calificados</th></tr>
    </thead>
    <tbody>
      {paises.map((p) => <Fragment key={p.pais}>
        {p.marcas.map((x, i) => <tr key={x.marca} className={`mkv2-redes-clic ${filtros.marca === x.marca ? 'is-marcada' : ''}`} tabIndex={0}
          onClick={() => alAbrirMarca(x.marca)} onKeyDown={(e) => { if (e.key === 'Enter') alAbrirMarca(x.marca) }} data-tip={`${MARCAS[x.marca].nombre} · clic para ver el detalle`}>
          {i === 0 && <th scope="rowgroup" rowSpan={p.marcas.length + (p.marcas.length > 1 ? 1 : 0)} data-tip={p.nombre} onClick={(e) => e.stopPropagation()}><span className="mkv2-redes-pais">{p.pais}</span>{p.nombre}</th>}
          <td><span className="mkv2-redes-punto" style={{ background: MARCAS[x.marca].color }} /><b>{MARCAS[x.marca].corto}</b>
            {!x.hechas && <small className="mkv2-redes-sin-datos"> Sin publicaciones este mes</small>}</td>
          {x.semanas.map((s, j) => <Fragment key={j}>{celdaSemana(s, [x.marca], MARCAS[x.marca].corto)}</Fragment>)}
          <td className="num" data-tip={`Facebook ${numero(x.fbHechas)} · Instagram ${numero(x.igHechas)}`}><b>{numero(x.hechas)}</b></td>
          <td className="num" data-tip={x.faltan ? `Faltan ${numero(x.faltan)} en el mes` : 'Meta del mes cumplida'}>{barra(x, x.atrasada)}</td>
          <td><em className={`mkv2-v7-estado ${x.atrasada ? 'is-rojo' : 'is-verde'}`}>{x.atrasada ? 'Atrasada' : 'Al día'}</em></td>
          {celdaLeads(p.pais === 'GT' && pm ? pm.gt + (pm.sinMarca.GT ?? 0) : pm?.[x.marca] ?? 0)}
        </tr>)}
        {p.marcas.length > 1 && <tr className="mkv2-redes-subtotal"><td>Total {p.nombre}</td>
          {p.total.semanas.map((s, j) => <Fragment key={j}>{celdaSemana(s, p.marcas.map((y) => y.marca), `Total ${p.nombre}`)}</Fragment>)}
          <td className="num" data-tip={`Facebook ${numero(p.total.fbHechas)} · Instagram ${numero(p.total.igHechas)}`}><b>{numero(p.total.hechas)}</b></td>
          <td className="num">{barra(p.total, false)}</td>
          <td />
          {celdaLeads(pm ? p.marcas.reduce((n, x) => n + (pm[x.marca] ?? 0), 0) + (pm.sinMarca[p.pais] ?? 0) : 0, pm?.sinMarca[p.pais] ? `(${numero(pm.sinMarca[p.pais])} sin marca)` : '')}</tr>}
      </Fragment>)}
      {!paises.length && <tr><td colSpan={12} className="fv2-tabla-vacia">Sin marcas con estos filtros</td></tr>}
    </tbody>
  </table></div>
}

/** Bloque «Leads de Redes»: del post al cliente (embudo) y leads del mes. */
function LeadsDeRedes({ leads, alcance, mensajes, anuncios, moneda, abrir, items, filtros, verAlcance, verMensajes, tcGtq = null }) {
  const r = leads.listos ? resumenLeadsRedes(leads.delMes) : null
  const pasos = [
    { k: 'Alcance', sub: 'vieron el contenido', v: alcance ?? 0, c: '#2fb8c4', fuente: 'Meta', ver: verAlcance },
    { k: 'Mensajes', sub: 'escribieron por la pauta', v: mensajes, c: '#9085e9', fuente: 'Meta', ver: verMensajes },
    { k: 'Leads calificados', sub: 'origen Redes', v: r?.total, c: ROSA, fuente: 'Prospekt', lista: leads.delMes },
    { k: 'En proceso', sub: 'etapas 2 a 5', v: r?.enProceso, c: '#d9a520', fuente: 'Prospekt', lista: leads.delMes?.filter(enProceso) },
    { k: TEXTO_CERRADOS, sub: 'etapa 6 · Prospekt no separa ganados y perdidos', v: r?.cerrados, c: '#18935f', fuente: 'Prospekt', lista: leads.delMes?.filter(esCerrado) },
  ]
  // Las barras no van a escala con el alcance: se dibujan en escala logarítmica para que se vean todas.
  const escala = (v) => (v > 0 ? Math.log10(v + 1) / Math.log10(Math.max(...pasos.map((p) => p.v ?? 0), 1) + 1) : 0)
  // Costo por lead por país: inversión de cada país (SV y GT en US$, sin reclutamiento) ÷ sus leads.
  const cpl = costoPorLead({ anuncios, leads: leads.delMes })
  // Todos los pasos abren su detalle: los de Meta, su reparto; los de Prospekt, la lista con su resumen.
  const detallePaso = (p) => p.ver ?? (leads.listos ? () => detalleLeads(p.lista, p.k, items) : null)
  const PAISES_NOMBRE = { GT: 'Guatemala', SV: 'El Salvador' }
  const mesNoCal = leads.noCalificados?.porMesPais?.[filtros.mes] ?? null
  const calidadPais = ['GT', 'SV'].filter((p) => !filtros.pais || filtros.pais === p).map((p) => {
    const lista = (leads.delMes ?? []).filter((l) => l.pais === p)
    const noCal = mesNoCal ? mesNoCal[p] ?? 0 : null
    return { pais: p, nombre: PAISES_NOMBRE[p], lista, total: lista.length, cerrados: lista.filter(esCerrado).length, proceso: lista.filter(enProceso).length,
      noCal, tasa: noCal !== null && lista.length + noCal > 0 ? (lista.length / (lista.length + noCal)) * 100 : null, costo: cpl.porPais[p].costo,
      mensajes: anuncios.filter((a) => a.pais === p).reduce((n, a) => n + (Number(a.mensajes) || 0), 0) }
  })
  const lecturaCalidad = (() => {
    const [a, b] = calidadPais
    if (!a || !b || !leads.listos) return ''
    const masMsj = a.mensajes >= b.mensajes ? a : b
    if (a.tasa === null || b.tasa === null) return `${masMsj.nombre} trae más mensajes. Falta el país de los no calificados para comparar qué país califica mejor.`
    const califica = a.tasa >= b.tasa ? a : b
    return masMsj === califica ? `${masMsj.nombre} trae más mensajes y además califica mejor (${pct(califica.tasa)}).`
      : `${masMsj.nombre} trae más mensajes, pero ${califica.nombre} califica mejor (${pct(califica.tasa)} contra ${pct((califica === a ? b : a).tasa)}). Medir por calificados, no solo por mensajes.`
  })()
  const gastoTotal = cpl.gasto
  const noCalMes = leads.noCalificados?.porMes ? leads.noCalificados.porMes[filtros.mes] ?? 0 : null
  const totalLeads = r?.total !== undefined && noCalMes !== null ? r.total + noCalMes : null
  const costosEmbudo = [
    { t: 'Costo por mensaje', v: mensajes ? dinero(gastoTotal / mensajes, moneda) : '—', sub: 'inversión ÷ mensajes', c: '#9085e9' },
    { t: 'Costo por cerrado', v: !r?.cerrados ? '—' : dinero(gastoTotal / r.cerrados, moneda), sub: 'inversión ÷ cerrados', c: '#18935f' },
    { t: 'Inversión', v: dinero(gastoTotal, moneda), sub: 'sin reclutamiento', c: '#5b6b84' },
  ]
  const lecturaEmbudo = alcance > 0 && mensajes ? `De cada 1,000 personas que vieron el contenido, ${numero(Math.round((mensajes / alcance) * 1000))} escribieron${r?.total ? ` y ${numero(Math.round((r.total / alcance) * 1000 * 10) / 10)} terminaron como lead calificado` : ''}.` : ''
  return <>
    <h2 className="mkv2-redes-seccion">Leads de Redes</h2>
    <div className="mkv2-redes-leads">
      <Tarjeta titulo="Del post al cliente" sub="Cuántos avanzan en cada paso · clic en un paso para ver su detalle">
        {/* Embudo con forma de embudo (16/12/2026, pedido de David): cada paso más angosto que el anterior, el número a
            la derecha y entre pasos el % que pasa al siguiente. El ancho es por orden, no por valor (el alcance es enorme). */}
        <div className="mkv2-redes-embudo-caja">
        <div className="mkv2-redes-embudo-v2">
          {pasos.map((p, i) => {
            const antes = pasos[i - 1]
            const paso = i > 0 && antes.v > 0 && p.v !== undefined && p.v !== null ? (p.v / antes.v) * 100 : null
            return <Fragment key={p.k}>
              {i > 0 && <span className="mkv2-redes-embudo-pasa" data-tip={`De ${antes.k.toLowerCase()} a ${p.k.toLowerCase()}`}>{paso === null ? '—' : `↓ ${pct(paso)} pasa`}</span>}
              <div className={`mkv2-redes-embudo-tramo ${detallePaso(p) ? 'mkv2-redes-clic' : ''}`} style={{ '--c': p.c, '--ancho': `${100 - i * 13}%` }}
                {...(detallePaso(p) ? clicDetalle(abrir, detallePaso(p)) : {})} data-tip={`${p.k} · ${p.sub} (${p.fuente})${detallePaso(p) ? '\nClic para ver el detalle' : ''}`}>
                <span>{p.k} <em className={`is-${p.fuente === 'Meta' ? 'meta' : 'prospekt'}`}>{p.fuente}</em></span>
                <b>{p.v === undefined || p.v === null ? <Leads listos={false} motivo={leads.motivo} /> : numero(p.v)}</b>
              </div>
            </Fragment>
          })}
        </div>
        <div className="mkv2-redes-embudo-lado">
        {lecturaEmbudo && <p className="mkv2-redes-lectura"><b>Lectura:</b> {lecturaEmbudo}</p>}
        <div className="mkv2-redes-embudo-costos">
          {costosEmbudo.map((c) => <div key={c.t} className="mkv2-redes-mini-kpi" style={{ '--c': c.c }}><small>{c.t}</small><b>{c.v}</b><span>{c.sub}</span></div>)}
        </div>
        </div>
        </div>
      </Tarjeta>
      {/* «Leads del mes» y «Calidad de los leads» decían casi lo mismo (16/12/2026, David pidió dejar una sola): queda
          Calidad de los leads, al lado del embudo, con los totales del mes arriba y el detalle por país abajo. */}
      <Tarjeta titulo="Calidad de los leads" sub="Origen «PostIAlo Redes Sociales» · sin pruebas (LDTEST) · Prospekt no dice de qué campaña vino cada lead"
        acciones={<span className="mkv2-redes-calidad-origen">{nombreMes(filtros.mes)}</span>}>
        <div className="mkv2-redes-calidad2-total">
          <div className={`mkv2-redes-mini-kpi ${leads.listos ? 'mkv2-redes-clic' : ''}`} style={{ '--c': ROSA }}
            {...(leads.listos ? clicDetalle(abrir, () => detalleLeads(leads.delMes, 'Leads calificados de Redes', items)) : {})}>
            <small>Calificados <em className="mkv2-redes-exacto">exacto</em></small><b><Leads listos={leads.listos} n={r?.total} motivo={leads.motivo} /></b>
            <span>{totalLeads ? `${pct((r.total / totalLeads) * 100)} de ${numero(totalLeads)} leads` : 'de Redes'}</span></div>
          <div className={`mkv2-redes-mini-kpi ${leads.noCalificados?.porMes ? 'mkv2-redes-clic' : ''}`} style={{ '--c': '#e5484d' }}
            {...(leads.noCalificados?.porMes ? clicDetalle(abrir, () => detalleNoCalificados(leads.noCalificados.porMes, filtros.mes)) : {})}>
            <small>No calificados</small><b>{noCalMes === null ? '—' : numero(noCalMes)}</b>
            <span>{totalLeads ? `${pct((noCalMes / totalLeads) * 100)} · todos los orígenes` : 'todos los orígenes'}</span></div>
          <div className={`mkv2-redes-mini-kpi ${leads.listos ? 'mkv2-redes-clic' : ''}`} style={{ '--c': '#18935f' }}
            {...(leads.listos ? clicDetalle(abrir, () => detalleLeads(leads.delMes.filter(esCerrado), TEXTO_CERRADOS, items)) : {})}>
            <small>{TEXTO_CERRADOS}</small><b><Leads listos={leads.listos} n={r?.cerrados} motivo={leads.motivo} /></b>
            <span>{r?.total ? `${pct((r.cerrados / r.total) * 100)} de los calificados` : ''}</span></div>
          <div className={`mkv2-redes-mini-kpi ${leads.listos ? 'mkv2-redes-clic' : ''}`} style={{ '--c': '#d9a520' }}
            {...(leads.listos ? clicDetalle(abrir, () => detalleCostoLead({ anuncios, moneda, leads: leads.delMes, filtros })) : {})}>
            <small>Costo por calificado</small><b>{!leads.listos ? <Leads listos={false} motivo={leads.motivo} /> : cpl.costo === null ? 'Sin leads' : dinero(cpl.costo, moneda)}</b>
            <span>inversión ÷ calificados</span></div>
        </div>
        {leads.listos && <div className="mkv2-redes-calidad2">
          {calidadPais.map((c) => <div key={c.pais} className="mkv2-redes-calidad2-pais">
            <div className="mkv2-redes-calidad2-cabeza"><b><Bandera pais={c.pais} />{c.nombre}</b>
              <span data-tip="Calificados de Redes ÷ (calificados de Redes + no calificados del país)">{c.tasa === null ? 'sin no calificados por país' : `${pct(c.tasa)} de calificados`}</span></div>
            <div className="mkv2-redes-calidad2-kpis">
              <div className="mkv2-redes-mini-kpi mkv2-redes-clic" style={{ '--c': '#3fcf8e' }} {...clicDetalle(abrir, () => detalleLeads(c.lista, `Leads calificados · ${c.nombre}`, items))}>
                <small>Calificados</small><b style={{ color: '#3fcf8e' }}>{numero(c.total)}</b><span>{numero(c.cerrados)} cerrados · {numero(c.proceso)} en proceso</span></div>
              <div className="mkv2-redes-mini-kpi" style={{ '--c': '#e5484d' }}><small>No calificados</small><b style={{ color: '#ff7b7f' }}>{c.noCal === null ? '—' : numero(c.noCal)}</b><span>todos los orígenes</span></div>
              <div className="mkv2-redes-mini-kpi" style={{ '--c': '#f0c341' }}><small>Costo por calificado</small><b style={{ color: '#f0c341' }}>{c.costo === null ? '—' : filtros.pais ? dinero(c.costo, moneda) : dineroDePais(c.costo, c.pais, tcGtq)}</b><span>inversión del país ÷ sus calificados</span></div>
            </div>
            {[['Mensajes', c.mensajes, '#2fb8c4', 'Meta'], ['Calificados de Redes', c.total, ROSA, 'Prospekt'], ['En proceso', c.proceso, '#d9a520', 'Prospekt'], [TEXTO_CERRADOS, c.cerrados, '#18935f', 'Prospekt']].map(([t, v, col, f]) =>
              <div key={t} className="mkv2-redes-calidad2-fila"><span>{t} <em className={`is-${f === 'Meta' ? 'meta' : 'prospekt'}`}>{f}</em></span>
                <span className="mkv2-redes-calidad2-barra"><i style={{ width: `${Math.max(v > 0 ? 3 : 0, (v / Math.max(1, c.mensajes, c.total)) * 100)}%`, background: col }} /></span><b>{numero(v)}</b></div>)}
          </div>)}
        </div>}
        {lecturaCalidad && <p className="mkv2-redes-lectura is-ambar"><b>Lectura:</b> {lecturaCalidad}</p>}
        {leads.listos && avisoSinReunion(leads.delMes) && <p className="mkv2-v7-aviso is-reunion mkv2-redes-clic"
          {...clicDetalle(abrir, () => detalleLeads(leads.delMes.filter((l) => !tieneReunion(l)), 'Calificados sin reunión agendada', items))}
          data-tip="Clic para ver cuáles son. Según el ingeniero, «calificado» = el cliente agendó una reunión con fecha y hora. No cambia el conteo: solo se avisa.">{avisoSinReunion(leads.delMes)}</p>}
      </Tarjeta>
    </div>
  </>
}

export function ResumenRedes({ datos, items, filtros, filtrar, irA, caso, leadsRedes = null }) {
  const abrir = useDetalle()
  const [lista, setLista] = useState('top')
  // «Mes elegido» o «Año» (enero → mes actual). El año se pide a Meta SOLO cuando se elige esta opción.
  const [vista, setVista] = useState('mes')
  const [ventana, setVentana] = useState(null) // ventana de una marca: { marca, inicio }
  const mesActual = mesActualGt()
  const anio = useAnioRedes(mesActual, vista === 'anio')
  const selectorVista = <div className="mkv2-tc-vistas mkv2-redes-vista" role="tablist" aria-label="Ver el mes o el año">
    <button type="button" role="tab" aria-selected={vista === 'mes'} className={vista === 'mes' ? 'is-activo' : ''} onClick={() => setVista('mes')}>{nombreMes(filtros.mes)}</button>
    <button type="button" role="tab" aria-selected={vista === 'anio'} className={vista === 'anio' ? 'is-activo' : ''} onClick={() => setVista('anio')}>Histórico</button>
  </div>
  const f = { ...filtros, formato: '', estado: '' }
  const base = useMemo(() => filtrarRedes(items, f), [items, f.pais, f.marca, f.red, f.mes]) // eslint-disable-line react-hooks/exhaustive-deps
  const corte = diaDeCorte(filtros.mes, datos.hoy)
  // Comparación contra el mes anterior al elegido (en enero, diciembre 2025) solo si Meta dio datos de ese mes.
  const mesAntPedido = datos.meses[datos.meses.indexOf(filtros.mes) + 1]
  const mesAnt = mesAntPedido && (items.some((x) => String(x.fecha).startsWith(mesAntPedido)) || datos.anuncios.some((a) => a.mes === mesAntPedido)
    || datos.cuentas.some((c) => (c.metricas?.[mesAntPedido]?.alcanceDiario ?? 0) > 0)) ? mesAntPedido : null
  const baseAnt = mesAnt ? mismoPeriodo(filtrarRedes(items, { ...f, mes: mesAnt }), corte) : null
  const textoAnt = mesAnt ? (corte ? `vs 1–${corte} ${nombreMes(mesAnt).split(' ')[0].slice(0, 3).toLowerCase()}` : 'vs mes anterior') : ''
  const r = resumenPublicaciones(base)
  const rAnt = baseAnt ? resumenPublicaciones(baseAnt) : null
  const marcas = Object.keys(MARCAS).filter((m) => (!filtros.pais || MARCAS[m].pais === filtros.pais) && (!filtros.marca || m === filtros.marca))
  const cuentas = filtrarRedes(datos.cuentas, { ...f, mes: '' })
  // Anuncios: el reclutamiento NO cuenta en inversión, mensajes ni costo por mensaje; se muestra aparte con su gasto.
  const { marketing: anuncios, reclutamiento } = separarReclutamiento(filtrarRedes(datos.anuncios, { ...f, red: '' }))
  const anunciosAnt = mesAnt ? separarReclutamiento(filtrarRedes(datos.anuncios, { ...f, red: '', mes: mesAnt })).marketing : []
  const tRec = totalesAnuncios(reclutamiento)
  const gtSinPauta = marcas.includes('gt') && !filtrarRedes(datos.anuncios, { ...f, red: '', marca: 'gt' }).length
  // Alcance de las cuentas: suma del alcance de cada día, y el mismo período del mes anterior con el MISMO cálculo.
  const mc = metricasCuentas(cuentas, filtros.mes)
  const mcAnt = mesAnt ? metricasCuentas(cuentas, mesAnt, corte) : null
  const alcMarca = alcancePorMarca(cuentas, filtros.mes, null, marcas)
  const alcMarcaAnt = mesAnt ? alcancePorMarca(cuentas, mesAnt, corte, marcas) : null
  const alcTotal = Object.values(alcMarca).reduce((n, v) => n + v, 0)
  const t = totalesAnuncios(anuncios)
  const tAnt = totalesAnuncios(anunciosAnt)
  const unaMoneda = t.porMoneda.length === 1 ? t.porMoneda[0] : null
  const moneda = unaMoneda?.moneda ?? 'USD'
  // Cada país en su moneda (17/12/2026): meta en Q cuando se ve Guatemala; costos de un país en su moneda con «Todos».
  const tcGtq = tipoCambioGtq(datos.tiposCambio, datos.anuncios)
  const metasR = metasConQuetzales(META_COSTO_MENSAJE, tcGtq)
  const costoAnt = unaMoneda ? tAnt.porMoneda.find((m) => m.moneda === unaMoneda.moneda)?.costoMensaje ?? null : null
  const conPlan = caso !== 'C'
  const redes = filtros.red ? [filtros.red] : ['fb', 'ig']
  const importante = loImportante(base, anuncios, marcas).filter((x) => conPlan || x.tipo !== 'cumplimiento')
  const nFb = base.filter((p) => p.estado === 'publicada' && p.red === 'fb').length
  const masFb = nFb >= r.publicadas - nFb
  const noSalieron = base.filter((p) => p.estado === 'no_publicada')
  const top = topPublicaciones(base)
  const pauta = pautaPorCampana(anuncios)
  const pvp = programadoVsPublicado(base, marcas)
  const hayProgramadas = conPlan && pvp.some((x) => x.programadas > 0)

  // Leads de Redes (Prospekt): exactos por país y mes; marca por la publicación estimada.
  const listos = leadsRedes?.fuente === 'prospekt'
  const leads = {
    listos,
    motivo: leadsRedes?.cargando ? 'Cargando leads de Prospekt…' : leadsRedes?.error || 'Leads de Prospekt por conectar',
    delMes: listos ? leadsDelMes(leadsRedes.leads, filtros.mes, f) : [],
    noCalificados: leadsRedes?.noCalificados ?? null,
  }
  const leadsMes = resumenLeadsRedes(leads.delMes)
  const ctx = { items: base, cuentas, mes: filtros.mes, marcas, anuncios, reclutamiento, alcanceMarca: alcMarca, textoAnt, alcanceAnt: mcAnt?.alcanceDiario ?? null }
  const abrirMarca = (m) => abrir({ ...detalleMarca(m, { items: base, cuentas, mes: filtros.mes, alcance: alcMarca[m] ?? 0, alcanceAnt: alcMarcaAnt?.[m] ?? null, textoAnt,
    leads: leads.delMes.filter((l) => (m === 'gt' ? l.pais === 'GT' : l.marca === m)) }), acciones: [{ texto: filtros.marca === m ? 'Ver todas las marcas' : 'Filtrar por esta marca', alHacer: () => filtrar({ marca: filtros.marca === m ? '' : m }) }] })
  // Publicadas: la ventana nueva (15/12/2026, la misma de Publicaciones). Las que «no salieron» siguen con la de antes.
  const detalleDe = useDetallePublicacion({ items: base, leadsMes: leads.delMes, leadsListos: listos, actualizado: datos.actualizado })
  const abrirPub = (p) => abrir(detalleDe(p))
  // Detalle de cada gráfica (datos/detalleGraficas.js): mismos números de la pantalla, repartidos.
  const publicadas = base.filter((p) => p.estado === 'publicada')
  const verPubs = (pubs, titulo, extra = {}) => detallePublicaciones(pubs, { titulo, mes: filtros.mes, detalleDe: (p) => (p.estado === 'publicada' ? detalleDe(p) : detallePublicacion(p)), ...extra })
  const verAlcance = () => detalleAlcance({ cuentas, mes: filtros.mes, items: base, textoAnt, alcanceAnt: mcAnt?.alcanceDiario ?? null, detalleDe })
  const verPauta = (campo) => detallePauta(campo, { anuncios, reclutamiento, moneda, mes: filtros.mes, metas: metasR })
  const verDePais = (campo, pais, nombre) => {
    const pubs = publicadas.filter((p) => p.pais === pais)
    if (campo === 'leads') return detalleLeads(leads.delMes.filter((l) => l.pais === pais), `Leads calificados · ${nombre}`, base)
    if (campo === 'alcance') return detalleAlcance({ cuentas: cuentas.filter((c) => MARCAS[c.marca]?.pais === pais), mes: filtros.mes, items: pubs, detalleDe, lugar: nombre })
    return campo === 'clics' ? verPubs(pubs, `Clics · ${nombre}`, { campo: 'clics', nota: 'Instagram no da clics por publicación.' }) : verPubs(pubs, `Publicaciones · ${nombre}`)
  }

  if (vista === 'anio') {
    // 17/12/2026: «Año» pasa a «Histórico»: arriba GT contra SV en los meses elegidos y alertas; abajo, el año completo.
    return <>{selectorVista}
      {anio.anio && <HistoricoRedes anio={anio.anio} leads={leadsRedes?.leads ?? []} leadsListos={listos} noCalificados={leadsRedes?.noCalificados ?? null}
        filtros={filtros} tcGtq={tcGtq} alElegirMes={(m) => { filtrar({ mes: m }); setVista('mes') }} />}
      <AnioRedes anio={anio} leads={leadsRedes?.leads ?? []} leadsListos={listos} filtros={{ ...filtros, mesActual }}
      alElegirMes={(m) => { filtrar({ mes: m }); setVista('mes') }} /></>
  }

  return <>
    {selectorVista}
    <TarjetasPais tarjetas={tarjetasPorPais({ items, cuentas: datos.cuentas, leads: listos ? leadsRedes.leads : null, mes: filtros.mes, filtros: f })}
      alAbrir={(campo, t) => abrir(verDePais(campo, t.pais, t.nombre))} leadsListos={listos} motivoLeads={leads.motivo} aviso={listos ? avisoSinLeads(leadsRedes.leads, filtros.mes, f) : null} />
    <div className="mkv2-redes-kpis">
      <TarjetaRedes titulo="Publicaciones" color={conPlan ? colorSem(r.semaforo) : COLOR_MAILING.apertura} serie={serieSemanal(base, filtros.mes)}
        valor={<><Numero n={conPlan ? r.cumplidas : r.publicadas} />{conPlan && r.aFecha > 0 && <small> de {numero(r.aFecha)}</small>}</>}
        sub={conPlan ? <><PildoraSem semaforo={r.semaforo} cumplimiento={r.cumplimiento} /> · {numero(r.programadas)} por venir</> : 'publicadas · sin programadas'}
        tip="Clic para ver el detalle" onClick={() => abrir({ ...verPubs(publicadas, 'Publicaciones'), acciones: [{ texto: 'Ver la lista en Publicaciones', alHacer: () => irA('publicaciones') }] })} />
      <TarjetaRedes titulo="Alcance" color="#2fb8c4" serie={serieSemanal(base, filtros.mes, 'alcance')} valor={mc ? <Numero n={mc.alcanceDiario} /> : '—'}
        sub={mcAnt ? <><Variacion v={variacion(mc?.alcanceDiario, mcAnt.alcanceDiario)} /> {textoAnt} · suma diaria</> : 'suma de alcance diario'}
        tip="Suma del alcance de cada día de las cuentas · clic para ver el detalle" onClick={() => abrir(verAlcance())} />
      <TarjetaRedes titulo="Interacciones" color="#9085e9" serie={serieSemanal(base, filtros.mes, 'interacciones')} valor={<Numero n={r.interacciones} />}
        sub={<>tasa <b>{pct(r.tasa)}</b> {rAnt && <Variacion v={variacion(r.tasa, rAnt.tasa)} />}</>} tip="Clic para ver el detalle" onClick={() => abrir(verPubs(publicadas, 'Interacciones', { campo: 'interacciones',
          nota: 'Facebook: reacciones y compartidos (Meta no da los comentarios con este permiso). Instagram: interacciones totales.' }))} />
      <TarjetaRedes titulo="Seguidores" color="#3987e5" valor={<Numero n={seguidores(cuentas)} />}
        sub={`${numero(cuentas.length)} ${cuentas.length === 1 ? 'cuenta' : 'cuentas'}`} tip="Clic para ver el detalle" onClick={() => abrir(detalleIndicador('seguidores', ctx))} />
      <TarjetaRedes titulo="Inversión" color={COLOR_MAILING.duro}
        valor={unaMoneda ? <Numero n={unaMoneda.gastado} formato={(x) => dinero(x, unaMoneda.moneda)} /> : t.porMoneda.length ? <span className="mkv2-redes-monedas">{dineroPorMoneda(t.porMoneda, 'gastado')}</span> : '—'}
        sub={`${numero(t.campanas)} ${t.campanas === 1 ? 'campaña' : 'campañas'}${tRec.campanas ? ' · reclutamiento aparte' : ''}`}
        tip="Sin reclutamiento · clic para ver el detalle" onClick={() => abrir(verPauta('gastado'))} />
      <TarjetaRedes titulo="Mensajes" color={COLOR_MAILING.entregados} valor={<Numero n={t.mensajes} />}
        sub={<><b>{dineroPorMoneda(t.porMoneda, 'costoMensaje')}</b> c/u {unaMoneda && <Variacion v={variacion(unaMoneda.costoMensaje, costoAnt)} inverso />}</>}
        tip="Clic para ver el detalle" onClick={() => abrir(verPauta('mensajes'))} />
    </div>
    <IndicadoresPauta filtros={filtros} />

    <Tarjeta titulo="Publicaciones hechas por país y marca · meta 14 al mes" sub={`${nombreMes(filtros.mes)} · 3 por semana + 2 flotantes = 14 por marca · Facebook e Instagram cuentan por separado · clic en una marca para ver el detalle`}>
      <TablaHechasMeta items={base} mes={filtros.mes} hoy={datos.hoy} marcas={marcas} filtros={filtros} leads={leads} detalleDe={detalleDe}
        alAbrirMarca={(m) => setVentana({ marca: m, inicio: { tipo: 'mes' } })} alAbrirSemana={(m, col) => setVentana({ marca: m, inicio: { tipo: 'semana', col } })} />
      {ventana && <VentanaMarca marca={ventana.marca} inicio={ventana.inicio} items={base} mes={filtros.mes} hoy={datos.hoy} red={filtros.red} leadsMes={leads.delMes} leadsListos={listos}
        leadsMarca={leadsDeMarca(leads.delMes, ventana.marca)} detalleDe={detalleDe} onMas={() => { setVentana(null); abrirMarca(ventana.marca) }} onCerrar={() => setVentana(null)} />}
    </Tarjeta>

    <div className="mkv2-redes-importantes" aria-label="Lo importante del mes">
      {importante.map((x) => <PildoraImportante key={x.tipo}
        color={x.tono === 'marca' ? MARCAS[x.marca]?.color : TONOS[x.tono]} texto={x.tipo === 'top' ? tituloLimpio(x.texto) : x.texto} detalle={x.detalle} tip={x.tip}
        onClick={x.tipo === 'formato' ? () => { filtrar({ formato: x.formato }); irA('publicaciones') } : x.tipo === 'pauta' ? () => irA('anuncios') : x.tipo === 'top' && top[0] ? () => abrirPub(top[0]) : undefined} />)}
      {listos && <PildoraImportante color={ROSA} texto={`${numero(leadsMes.total)} leads calificados de Redes`} detalle={`${numero(leadsMes.cerrados)} cerrados (ganados o perdidos)`}
        tip="Clic para ver la lista" onClick={() => abrir(detalleLeads(leads.delMes, 'Leads calificados de Redes', base))} />}
    </div>

    <LeadsDeRedes leads={leads} alcance={mc?.alcanceDiario} mensajes={t.mensajes} anuncios={unaMoneda ? anuncios.filter((a) => a.moneda === unaMoneda.moneda) : anuncios} moneda={moneda} abrir={abrir} items={base} filtros={f}
      verAlcance={verAlcance} verMensajes={() => verPauta('mensajes')} tcGtq={tcGtq} />

    <h2 className="mkv2-redes-seccion">Contenido</h2>
    <div className="mkv2-redes-tres">
      <Tarjeta titulo="¿Cumplimos lo programado?" sub={caso === 'C' ? 'Sin programadas para comparar' : caso === 'B' ? 'Programadas de Facebook (API) · hasta hoy' : 'Plan del mes · hasta hoy'}>
        {conPlan
          ? <DonaRedes activo={filtros.estado} centro={r.cumplimiento === null ? '—' : <Numero n={r.cumplimiento} formato={(x) => `${Math.round(x)} %`} />} sub="cumplido"
            items={['publicada', 'no_publicada', 'programada'].map((k) => ({ k, l: ETIQUETA_ESTADO[k], v: k === 'publicada' ? r.cumplidas : k === 'no_publicada' ? r.noPublicadas : r.programadas, c: COLOR_ESTADO[k] }))}
            onElegir={(k) => abrir(verPubs(base.filter((p) => p.estado === k && !(k === 'publicada' && p.fueraDePlan)), ETIQUETA_ESTADO[k], {
              acciones: [{ texto: filtros.estado === k ? 'Quitar este filtro' : 'Filtrar en Publicaciones', alHacer: () => { filtrar({ estado: filtros.estado === k ? '' : k }); irA('publicaciones') } }] }))} />
          : <p className="mkv2-redes-nota-caso">No hay programadas de Facebook este mes: se muestra solo lo publicado. {TEXTO_IG_SIN_PROGRAMADAS}.</p>}
      </Tarjeta>
      <Tarjeta titulo="Publicaciones por marca" sub="Publicadas · clic para ver el detalle">
        <DonaRedes activo={filtros.marca} centro={<Numero n={r.publicadas} />} sub="publicadas"
          items={marcas.map((m) => ({ k: m, l: MARCAS[m].corto, v: base.filter((p) => p.estado === 'publicada' && p.marca === m).length, c: MARCAS[m].color }))}
          onElegir={(m) => setVentana({ marca: m, inicio: { tipo: 'mes' } })} />
      </Tarjeta>
      <Tarjeta titulo="Por red y formato" sub="Publicadas · clic para ver el detalle">
        <DonaRedes activo={filtros.red && filtros.formato ? `${filtros.red}|${filtros.formato}` : ''}
          centro={r.publicadas ? `${Math.round(((masFb ? nFb : r.publicadas - nFb) / r.publicadas) * 100)} %` : '—'} sub={masFb ? 'en Facebook' : 'en Instagram'}
          items={porRedFormato(base).map((x) => ({ k: x.clave, l: `${x.red === 'fb' ? 'FB' : 'IG'} · ${FORMATOS[x.formato] ?? x.formato}`, v: x.publicaciones,
            c: COLORES_FORMATO[x.red]?.[Object.keys(FORMATOS).indexOf(x.formato)] ?? COLOR_RED[x.red] }))}
          onElegir={(k) => {
            const [red, formato] = k.split('|')
            const puesto = filtros.red === red && filtros.formato === formato
            abrir(verPubs(publicadas.filter((p) => p.red === red && p.formato === formato), `${REDES[red]} · ${FORMATOS[formato] ?? formato}`, {
              acciones: [{ texto: puesto ? 'Quitar este filtro' : 'Filtrar en Publicaciones', alHacer: () => { filtrar(puesto ? { formato: '' } : { red, formato }); irA('publicaciones') } }] }))
          }} />
      </Tarjeta>
    </div>

    <div className="mkv2-duo">
      {hayProgramadas && <Tarjeta titulo="Programado vs publicado por marca" sub="Gris = programadas a la fecha · color = publicadas (semáforo) · clic para ver el detalle">
        <BarrasProgramado activa={filtros.marca} onElegir={abrirMarca}
          filas={pvp.map((x) => ({ ...x, nombre: MARCAS[x.marca].nombre, corto: MARCAS[x.marca].corto, color: colorSem(x.semaforo) }))} />
      </Tarjeta>}
      <Tarjeta titulo="Alcance por semana" sub="Facebook e Instagram lado a lado · publicaciones del mes · clic en una semana para ver sus publicaciones">
        <BarrasSemana semanas={alcancePorSemana(base, filtros.mes)} redes={redes} corte={corte} onElegir={(s) => {
          const pubs = base.filter((p) => p.estado === 'publicada' && Number(p.fecha.slice(8, 10)) >= s.desde && Number(p.fecha.slice(8, 10)) <= s.hasta && redes.includes(p.red))
          const d = verPubs(pubs, `Días ${s.desde}–${s.hasta}`)
          abrir({ ...d, etiqueta: 'Semana', kpis: [...redes.map((rd) => ({ t: `Alcance ${REDES[rd]}`, v: numero(s[rd]), c: COLOR_RED[rd] })), ...d.kpis.filter((k) => k.t !== 'Alcance')] })
        }} />
      </Tarjeta>
    </div>

    <div className="mkv2-redes-tres mkv2-redes-fila-baja">
      <Tarjeta titulo="¿Qué marca va mejor?" sub={`Alcance (suma diaria de sus cuentas)${alcMarcaAnt ? ` ${textoAnt}` : ''} · el círculo es su parte del alcance · clic para ver el detalle`} className="mkv2-redes-baja">
        <div className="mkv2-redes-marcas">
          {marcas.map((m, i) => {
            const s = resumenPublicaciones(base.filter((p) => p.marca === m))
            const alc = alcMarca[m] ?? 0
            const ant = alcMarcaAnt ? alcMarcaAnt[m] ?? 0 : null
            const parte = alcTotal > 0 ? (alc / alcTotal) * 100 : 0
            const nLeads = leads.delMes.filter((l) => (m === 'gt' ? l.pais === 'GT' : l.marca === m)).length
            return <button type="button" key={m} className={`mkv2-redes-marca ${filtros.marca === m ? 'is-activa' : ''}`} style={{ '--c': MARCAS[m].color, animationDelay: `${i * 0.06}s` }}
              onClick={() => abrirMarca(m)} data-tip={`${MARCAS[m].nombre} (${MARCAS[m].pais}) · clic para ver el detalle`}>
              <Anillo pct={parte} color={MARCAS[m].color} />
              <span className="mkv2-redes-marca-datos">
                <span className="mkv2-redes-marca-cabeza"><b>{MARCAS[m].corto}</b><em>{MARCAS[m].pais}</em></span>
                {s.publicadas === 0 && !alc
                  ? <span className="mkv2-redes-marca-sin">Sin datos para este mes</span>
                  : s.publicadas === 0
                  ? <span className="mkv2-redes-marca-sin">Sin publicaciones este mes<small>alcance de la cuenta: {numero(alc)}</small></span>
                  : <span className="mkv2-redes-marca-cifras">
                    <span><b>{numero(conPlan ? s.cumplidas : s.publicadas)}{conPlan ? `/${numero(s.aFecha)}` : ''}</b><small>publicadas</small></span>
                    <span><b>{numero(alc)} {ant !== null && <Variacion v={variacion(alc, ant)} />}</b><small>alcance</small></span>
                    <span><b className="mkv2-redes-rosa"><Leads listos={listos} n={nLeads} motivo={leads.motivo} /></b><small>leads</small></span>
                  </span>}
              </span>
            </button>
          })}
        </div>
      </Tarjeta>
      <Tarjeta titulo={lista === 'top' || !conPlan ? 'Top 5 publicaciones' : 'Lo que no salió'} sub="Por interacciones · clic para ver el detalle" className="mkv2-redes-baja"
        acciones={conPlan && <div className="mkv2-redes-minitabs">
          <button type="button" className={lista === 'top' ? 'is-activa' : ''} onClick={() => setLista('top')}>Top 5</button>
          <button type="button" className={lista === 'no' ? 'is-activa' : ''} onClick={() => setLista('no')}>No salieron{noSalieron.length ? ` (${noSalieron.length})` : ''}</button>
        </div>}>
        <div className="mkv2-redes-lista mkv2-redes-lista-llena">
          {lista === 'top' || !conPlan
            ? (top.length ? top.map((p, i) => <div key={p.id} className="mkv2-redes-li mkv2-redes-clic" style={{ animationDelay: `${i * 0.05}s` }} data-tip={p.titulo} {...clicDetalle(abrir, () => detalleDe(p))}>
              <span className={`mkv2-redes-li-n ${i === 0 ? 'is-oro' : ''}`}>{i + 1}</span>
              <span className="mkv2-redes-li-t"><b className="mkv2-dos-lineas">{tituloLimpio(p.titulo)}</b><small>{MARCAS[p.marca]?.corto} · <span className={`mkv2-redes-red is-${p.red}`}>{p.red === 'fb' ? 'FB' : 'IG'}</span> · {FORMATOS[p.formato] ?? p.formato}</small></span>
              <span className="mkv2-redes-li-v">{numero(p.interacciones)}<small>{pct(p.alcance ? (p.interacciones / p.alcance) * 100 : null)}</small></span>
            </div>) : <p className="mkv2-redes-vacio is-gris">Sin publicaciones con estos filtros</p>)
            : noSalieron.length
              ? noSalieron.map((p) => <div key={p.id} className="mkv2-redes-li is-no mkv2-redes-clic" data-tip={p.titulo} {...clicDetalle(abrir, () => detallePublicacion(p))}>
                <span className="mkv2-redes-li-n">{Number(p.fecha.slice(8, 10))}</span>
                <span className="mkv2-redes-li-t"><b className="mkv2-dos-lineas">{tituloLimpio(p.titulo)}</b><small>{MARCAS[p.marca]?.corto} · <span className={`mkv2-redes-red is-${p.red}`}>{p.red === 'fb' ? 'FB' : 'IG'}</span> · {p.fecha.slice(8, 10)}/{p.fecha.slice(5, 7)}</small></span>
              </div>)
              : <p className="mkv2-redes-vacio">Todo lo programado salió</p>}
        </div>
      </Tarjeta>
      <Tarjeta titulo="Pauta: costo por mensaje" sub="Gasto ÷ mensajes por campaña · meta por confirmar · clic para ver el detalle" className="mkv2-redes-baja">
        {pauta.length
          ? <BarrasCosto meta={metasR[moneda] ?? null} formato={(v) => dinero(v, moneda)} colorDe={(x) => (x.semaforo ? colorSem(x.semaforo) : COLOR_MAILING.gris)}
            filas={pauta.map((a) => ({ id: a.id, nombre: nombreCampana(a.campana), tip: a.campana, sub: `${MARCAS[a.marca]?.corto ?? 'Sin página'} · ${numero(a.mensajes)} mensajes · ${dinero(a.gastado, a.moneda)}`,
              costo: a.costoMensaje, pocos: a.pocos, semaforo: a.semaforo, onClick: () => abrir(detalleCampana(a, { meta: metasR[a.moneda] })) }))} />
          : <p className="mkv2-redes-vacio is-gris">Sin campañas de marketing en este mes</p>}
        <p className="mkv2-nota">{tRec.campanas > 0 && <>Reclutamiento (aparte): {dineroPorMoneda(tRec.porMoneda, 'gastado')} en {numero(tRec.campanas)} {tRec.campanas === 1 ? 'campaña' : 'campañas'}. </>}
          {gtSinPauta && 'RED GT: sin pauta en este mes.'}</p>
      </Tarjeta>
    </div>
    <p className="mkv2-nota">Redes: <span style={{ color: COLOR_RED.fb }}>■</span> {REDES.fb} · <span style={{ color: COLOR_RED.ig }}>■</span> {REDES.ig}. Fechas en hora de Guatemala y El Salvador (UTC−6). El alcance del Resumen es la suma del alcance diario de las cuentas (una persona puede contarse más de una vez). Leads: exactos por origen «PostIAlo Redes Sociales»; la publicación de cada lead es estimada.</p>
  </>
}
