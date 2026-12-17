// Canales de marketing · Redes sociales · RESUMEN (mockup_redes_completo). Orden: tarjetas → tabla de hechas y
// programadas por país y marca (con Leads) → píldoras → «Leads de Redes» → contenido. Todo se puede tocar: abre la
// ventana de detalle (Detalle.jsx). Comparaciones contra el MISMO PERÍODO del mes anterior si el mes está en curso.
// El dinero nunca suma monedas; el reclutamiento va aparte. caso = A (plan) | B (programadas de Facebook) | C (sin).
import { Fragment, useEffect, useMemo, useState } from 'react'
import { numero, pct } from '../../datos/calculos.js'
import {
  alcancePorMarca, COLOR_RED, dinero, filtrarRedes, MARCAS, mesActualGt, metricasCuentas, nombreMes, REDES,
  resumenPublicaciones, seguidores, separarReclutamiento, serieSemanal, tituloLimpio, totalesAnuncios,
} from '../../datos/redes.js'
import { detalleCampana, detalleCostoLead, detalleIndicador, detalleMarca, detallePublicacion } from '../../datos/redesDetalle.js'
import { detalleAlcance, detalleLeads, detalleNoCalificados, detallePauta, detallePublicaciones } from '../../datos/detalleGraficas.js'
import { costoPorLead, enProceso, esCerrado, leadsDelMes, resumenLeadsRedes, TEXTO_CERRADOS } from '../../datos/redesLeads.js'
import { dineroDePais, metasConQuetzales, tipoCambioGtq } from '../../datos/monedaPais.js'
import { diaDeCorte, loImportante, META_COSTO_MENSAJE, mismoPeriodo, programadoVsPublicado, topPublicaciones, variacion } from '../../datos/redesVista.js'
import { Aviso, COLOR_MAILING, COLOR_SEMAFORO, Numero, Tarjeta } from '../mailing/piezas.jsx'
import { clicDetalle, useDetalle } from './Detalle.jsx'
import { useDetallePublicacion } from './DetallePublicacion.jsx'
import { AnioRedes } from './Anio.jsx'
import { CarruselMeses, CompararPaises, MesesMini } from './CompararMeses.jsx'
import { calidadMensajes } from '../../datos/calidadMensajes.js'
import { HallazgosPeriodo } from './PeriodoAnuncios.jsx'
import { hallazgosPeriodo } from '../../datos/periodoAnuncios.js'
import { alertasMarcaUnMes, filasPorMes, totalesFilas } from '../../datos/compararMeses.js'
import { rendimientoPorMarca } from '../../datos/contenidoRedes.js'
import { useAnioRedes } from '../../datos/useRedesDatos.js'
import { avisoSinLeads, tarjetasPorPais } from '../../datos/tarjetasPais.js'
import { avisoSinReunion, tieneReunion } from '../../datos/leadsReunion.js'
import { TarjetasPais } from './Seguimiento.jsx'
import { Bandera } from '../../../flujo-ventas-v2/pantalla/comunes.jsx'
import { TablaSemanalCompacta } from './SemanasPublicaciones.jsx'
import { IndicadoresPauta } from './IndicadoresPauta.jsx'
import { PorRedYFormato, QueMarcaVaMejor } from './ContenidoRedes.jsx'
import { detalleFormato } from '../../datos/contenidoRedes.js'
import { BarrasProgramado, PildoraImportante, TarjetaRedes } from './piezasRedes.jsx'

const TEXTO_SEMAFORO = { verde: 'Cumplió', amarillo: 'Casi', rojo: 'Bajo' }
const TONOS = { rojo: COLOR_MAILING.duro, verde: COLOR_MAILING.entregados, amarillo: COLOR_MAILING.temporal, morado: '#9085e9' }
const ROSA = '#d6589b'
const colorSem = (s) => COLOR_SEMAFORO[s] ?? COLOR_MAILING.gris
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

/**
 * Todo lo de UN mes (los cálculos de siempre del Resumen) y sus partes listas para mostrar. Con varios meses marcados,
 * cada parte se muestra una vez por mes dentro de un carrusel (CompararMeses.jsx).
 */
function usarMes({ datos, items, filtros: filtrosBarra, mes, filtrar, irA, caso, leadsRedes = null, anioDatos = null }) {
  const abrir = useDetalle()
  const filtros = { ...filtrosBarra, mes }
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
  // Alcance de las cuentas: suma del alcance de cada día, y el mismo período del mes anterior con el MISMO cálculo.
  const mc = metricasCuentas(cuentas, filtros.mes)
  const mcAnt = mesAnt ? metricasCuentas(cuentas, mesAnt, corte) : null
  const alcMarca = alcancePorMarca(cuentas, filtros.mes, null, marcas)
  const alcMarcaAnt = mesAnt ? alcancePorMarca(cuentas, mesAnt, corte, marcas) : null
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
  const top = topPublicaciones(base) // para la píldora «la que más gustó» de Lo importante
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
    leads: leads.delMes.filter((l) => (m === 'gt' ? l.pais === 'GT' : l.marca === m)), detalleDe }), acciones: [{ texto: filtros.marca === m ? 'Ver todas las marcas' : 'Filtrar por esta marca', alHacer: () => filtrar({ marca: filtros.marca === m ? '' : m }) }] })
  // Publicadas: la ventana nueva (15/12/2026, la misma de Publicaciones). Las que «no salieron» siguen con la de antes.
  const detalleDe = useDetallePublicacion({ items: base, leadsMes: leads.delMes, leadsListos: listos, actualizado: datos.actualizado })
  const abrirPub = (p) => abrir(detalleDe(p))
  // Detalle de cada gráfica (datos/detalleGraficas.js): mismos números de la pantalla, repartidos.
  const publicadas = base.filter((p) => p.estado === 'publicada')
  const verPubs = (pubs, titulo, extra = {}) => detallePublicaciones(pubs, { titulo, mes: filtros.mes, detalleDe: (p) => (p.estado === 'publicada' ? detalleDe(p) : detallePublicacion(p)), ...extra })
  const verAlcance = () => detalleAlcance({ cuentas, mes: filtros.mes, items: base, textoAnt, alcanceAnt: mcAnt?.alcanceDiario ?? null, detalleDe })
  // 17/12/2026: la ventana «Mensajes» trae la calidad (leads por cada 100 mensajes) de los últimos 6 meses, por país.
  const calidad = () => calidadMensajes(anioDatos, filtros.mes, { leads: listos ? leadsRedes.leads : [], listos, paises: filtros.pais ? [filtros.pais] : ['GT', 'SV'],
    marca: filtros.marca, tc: tcGtq, nombreMes, enCurso: mesActualGt() })
  const verPauta = (campo) => detallePauta(campo, { anuncios, reclutamiento, moneda, mes: filtros.mes, metas: metasR, calidad: campo === 'mensajes' ? calidad() : [], mesEnCurso: mesActualGt() })
  const verDePais = (campo, pais, nombre) => {
    const pubs = publicadas.filter((p) => p.pais === pais)
    if (campo === 'leads') return detalleLeads(leads.delMes.filter((l) => l.pais === pais), `Leads calificados · ${nombre}`, base)
    if (campo === 'alcance') return detalleAlcance({ cuentas: cuentas.filter((c) => MARCAS[c.marca]?.pais === pais), mes: filtros.mes, items: pubs, detalleDe, lugar: nombre })
    return campo === 'clics' ? verPubs(pubs, `Clics · ${nombre}`, { campo: 'clics', nota: 'Instagram no da clics por publicación.' }) : verPubs(pubs, `Publicaciones · ${nombre}`)
  }


  // Alertas de cada marca en este mes: contra el mes anterior (si está en curso, contra el mismo período).
  const marcaDatos = (lista, alc) => Object.fromEntries(rendimientoPorMarca(lista, marcas).map((x) => [x.marca, { publicaciones: x.n, alcance: alc?.[x.marca] ?? 0 }]))
  const alertasMarca = alertasMarcaUnMes(marcaDatos(base, alcMarca), baseAnt && alcMarcaAnt ? marcaDatos(baseAnt, alcMarcaAnt) : null, { textoAnt })
  // Clic en una alerta: su detalle. Alcance = el alcance de las cuentas de esa marca día a día y sus publicaciones;
  // publicaciones = las de este mes, con cuántas hubo en el mes anterior (mismo período si el mes está en curso).
  const verAlerta = (m, a) => {
    const nombre = MARCAS[m]?.nombre ?? m
    const pubs = publicadas.filter((p) => p.marca === m)
    if (a.k === 'alcance') return abrir(detalleAlcance({ cuentas: cuentas.filter((c) => c.marca === m), mes: filtros.mes, items: pubs, detalleDe, lugar: nombre,
      textoAnt, alcanceAnt: alcMarcaAnt?.[m] ?? null }))
    const antes = (baseAnt ?? []).filter((p) => p.marca === m && p.estado === 'publicada')
    return abrir(verPubs(pubs, `Publicaciones de ${nombre} · ${nombreMes(filtros.mes)}`, {
      nota: `${a.texto}. Mes anterior${corte ? ' (mismo período)' : ''}: ${numero(antes.length)} publicaciones${antes.length ? ` — ${antes.slice(0, 6).map((p) => tituloLimpio(p.titulo).slice(0, 40)).join(' · ')}${antes.length > 6 ? ' …' : ''}` : ''}.`,
    }))
  }

  return {
    pais: <TarjetasPais tarjetas={tarjetasPorPais({ items, cuentas: datos.cuentas, leads: listos ? leadsRedes.leads : null, mes: filtros.mes, filtros: f })}
      alAbrir={(campo, t) => abrir(verDePais(campo, t.pais, t.nombre))} leadsListos={listos} motivoLeads={leads.motivo} aviso={listos ? avisoSinLeads(leadsRedes.leads, filtros.mes, f) : null} />,
    kpis: <div className="mkv2-redes-kpis">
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
    </div>,
    indicadores: <IndicadoresPauta filtros={filtros} />,
    semanal: <TablaSemanalCompacta items={base} mes={filtros.mes} hoy={datos.hoy} marcas={marcas} filtros={filtros} detalleDe={detalleDe}
      leadsMes={leads.delMes} leadsListos={listos} motivoLeads={leads.motivo} onMas={abrirMarca} />,
    importantes: <div className="mkv2-redes-importantes" aria-label="Lo importante del mes">
      {importante.map((x) => <PildoraImportante key={x.tipo}
        color={x.tono === 'marca' ? MARCAS[x.marca]?.color : TONOS[x.tono]} texto={x.tipo === 'top' ? tituloLimpio(x.texto) : x.texto} detalle={x.detalle} tip={x.tip}
        onClick={x.tipo === 'formato' ? () => { filtrar({ formato: x.formato }); irA('publicaciones') } : x.tipo === 'pauta' ? () => irA('anuncios') : x.tipo === 'top' && top[0] ? () => abrirPub(top[0]) : undefined} />)}
      {listos && <PildoraImportante color={ROSA} texto={`${numero(leadsMes.total)} leads calificados de Redes`} detalle={`${numero(leadsMes.cerrados)} cerrados (ganados o perdidos)`}
        tip="Clic para ver la lista" onClick={() => abrir(detalleLeads(leads.delMes, 'Leads calificados de Redes', base))} />}
    </div>,
    leads: <LeadsDeRedes leads={leads} alcance={mc?.alcanceDiario} mensajes={t.mensajes} anuncios={unaMoneda ? anuncios.filter((a) => a.moneda === unaMoneda.moneda) : anuncios} moneda={moneda} abrir={abrir} items={base} filtros={f}
      verAlcance={verAlcance} verMensajes={() => verPauta('mensajes')} tcGtq={tcGtq} />,
    contenido: <div className="mkv2-cr-solo">
      <PorRedYFormato items={base} activo={filtros.red && filtros.formato ? `${filtros.red}|${filtros.formato}` : ''}
        onElegir={(k) => {
          const [red, formato] = k.split('|')
          const puesto = filtros.red === red && filtros.formato === formato
          const usado = publicadas.some((p) => p.red === red && p.formato === formato)
          abrir(detalleFormato(k, { items: base, mes: nombreMes(filtros.mes), detalleDe,
            acciones: usado ? [{ texto: puesto ? 'Quitar este filtro' : 'Filtrar en Publicaciones', alHacer: () => { filtrar(puesto ? { formato: '' } : { red, formato }); irA('publicaciones') } }] : [] }))
        }} />
    </div>,
    programado: hayProgramadas && <Tarjeta titulo="Programado vs publicado por marca" sub="Gris = programadas a la fecha · color = publicadas (semáforo) · clic para ver el detalle">
      <BarrasProgramado activa={filtros.marca} onElegir={abrirMarca}
        filas={pvp.map((x) => ({ ...x, nombre: MARCAS[x.marca].nombre, corto: MARCAS[x.marca].corto, color: colorSem(x.semaforo) }))} />
    </Tarjeta>,
    marcas: <QueMarcaVaMejor items={base} marcas={marcas} cuentas={cuentas} mes={filtros.mes} alcMarca={alcMarca} alcMarcaAnt={alcMarcaAnt} textoAnt={textoAnt}
      activa={filtros.marca} onElegir={abrirMarca} alertas={alertasMarca} onAlerta={verAlerta}
      leadsDe={(m) => <Leads listos={listos} n={leads.delMes.filter((l) => (m === 'gt' ? l.pais === 'GT' : l.marca === m)).length} motivo={leads.motivo} />} />,
  }
}

/** Una parte del Resumen de un mes. */
function ParteMes(props) {
  return usarMes(props)[props.parte] || null
}

/** Tarjetas de arriba con varios meses: el total de los meses marcados y cada mes con su ▲▼ (mismos cálculos que con un mes). */
function KpisVariosMeses({ datos, items, filtros, meses }) {
  const f = { ...filtros, formato: '', estado: '' }
  const cuentas = filtrarRedes(datos.cuentas, { ...f, mes: '' })
  const calcular = (m) => {
    const pubs = filtrarRedes(items, { ...f, mes: m })
    const mc = metricasCuentas(cuentas, m)
    const ads = separarReclutamiento(filtrarRedes(datos.anuncios, { ...f, red: '', mes: m })).marketing
    if (!pubs.length && !mc && !ads.length) return null
    const r = resumenPublicaciones(pubs)
    const t = totalesAnuncios(ads)
    return { publicaciones: r.publicadas, alcance: mc?.alcanceDiario ?? 0, interacciones: r.interacciones, inversion: t.porMoneda.length === 1 ? t.porMoneda[0].gastado : t.porMoneda.length ? null : 0,
      mensajes: t.mensajes, moneda: t.porMoneda[0]?.moneda ?? null, monedas: t.porMoneda.length }
  }
  const claves = ['publicaciones', 'alcance', 'interacciones', 'inversion', 'mensajes']
  const filas = filasPorMes(meses, calcular, claves)
  const tot = totalesFilas(filas, claves)
  const monedas = new Set(filas.map((x) => x.moneda).filter(Boolean))
  const moneda = monedas.size === 1 ? [...monedas][0] : null
  const variasMonedas = monedas.size > 1 || filas.some((x) => x.monedas > 1)
  const dineroK = (x) => (x == null ? '—' : dinero(x, moneda ?? 'USD'))
  const n = filas.length
  return <div className="mkv2-redes-kpis mkv2-cm-kpis">
    <TarjetaRedes titulo="Publicaciones" color={COLOR_MAILING.apertura} serie={filas.map((x) => x.publicaciones ?? 0)} valor={<Numero n={tot.publicaciones} />}
      sub={`publicadas en ${n} meses`} extra={<MesesMini filas={filas} k="publicaciones" />} tip="Suma de los meses marcados" />
    <TarjetaRedes titulo="Alcance" color="#2fb8c4" serie={filas.map((x) => x.alcance ?? 0)} valor={<Numero n={tot.alcance} />}
      sub="suma diaria de los meses marcados" extra={<MesesMini filas={filas} k="alcance" />} tip="Suma del alcance de cada día de las cuentas, en los meses marcados" />
    <TarjetaRedes titulo="Interacciones" color="#9085e9" serie={filas.map((x) => x.interacciones ?? 0)} valor={<Numero n={tot.interacciones} />}
      sub="de las publicaciones de los meses marcados" extra={<MesesMini filas={filas} k="interacciones" />} tip="Suma de las interacciones de cada publicación" />
    <TarjetaRedes titulo="Seguidores" color="#3987e5" valor={<Numero n={seguidores(cuentas)} />}
      sub={`${numero(cuentas.length)} ${cuentas.length === 1 ? 'cuenta' : 'cuentas'} · hoy`} tip="Seguidores de hoy (Meta no da los de meses pasados)" />
    <TarjetaRedes titulo="Inversión" color={COLOR_MAILING.duro} serie={filas.map((x) => x.inversion ?? 0)}
      valor={variasMonedas ? '—' : <Numero n={tot.inversion} formato={dineroK} />} sub={variasMonedas ? 'varias monedas: elegí un país' : `${n} meses · sin reclutamiento`}
      extra={!variasMonedas && <MesesMini filas={filas} k="inversion" formato={dineroK} neutro />} tip="Sin reclutamiento · suma de los meses marcados" />
    <TarjetaRedes titulo="Mensajes" color={COLOR_MAILING.entregados} serie={filas.map((x) => x.mensajes ?? 0)} valor={<Numero n={tot.mensajes} />}
      sub={<><b>{variasMonedas || tot.costo === null ? '—' : dineroK(tot.costo)}</b> c/u en los meses marcados</>} extra={<MesesMini filas={filas} k="mensajes" />} tip="Costo por mensaje = inversión ÷ mensajes de todos los meses" />
  </div>
}

/**
 * RESUMEN. Los meses salen de las casillas del filtro «Mes» (filtros.meses). Con 1 mes, el Resumen de siempre. Con
 * varios: las tarjetas de arriba suman los meses y cada gráfica es un carrusel con un panel por mes. «Guatemala contra
 * El Salvador» va siempre (datos de «Año», se piden una vez). Las alertas van solo en «¿Qué marca va mejor?».
 */
export function ResumenRedes(props) {
  const { datos, items, filtros, filtrar, caso, casos = {}, leadsRedes = null } = props
  const meses = [...new Set(filtros.meses?.length ? filtros.meses : [filtros.mes])].sort()
  const varios = meses.length > 1
  const mesActual = mesActualGt()
  const anio = useAnioRedes(mesActual, true)
  const [verAnio, setVerAnio] = useState(false)
  const listos = leadsRedes?.fuente === 'prospekt'
  const tcGtq = tipoCambioGtq(datos.tiposCambio, datos.anuncios)
  // 17/12/2026 (Keily): todos los carruseles van juntos: al cambiar de mes en uno, cambian todos.
  const [mesVista, setMesVista] = useState(filtros.mes)
  useEffect(() => { setMesVista(filtros.mes) }, [filtros.mes, meses.join(',')]) // eslint-disable-line react-hooks/exhaustive-deps
  const irDe = (ir) => {
    if (ir?.mes) setMesVista(ir.mes)
    else if (ir?.pestana && props.irA) { props.irA(ir.pestana); window.scrollTo?.({ top: 0, behavior: 'smooth' }) }
  }
  const parte = (k, etiqueta) => (varios
    ? <CarruselMeses meses={meses} inicial={filtros.mes} mes={mesVista} alCambiar={setMesVista} etiqueta={etiqueta}>{(m) => <ParteMes {...props} anioDatos={anio.anio} caso={casos[m] ?? caso} mes={m} parte={k} />}</CarruselMeses>
    : <ParteMes {...props} anioDatos={anio.anio} mes={filtros.mes} parte={k} />)
  return <>
    {parte('pais', 'Guatemala y El Salvador por mes')}
    {varios ? <KpisVariosMeses datos={datos} items={items} filtros={filtros} meses={meses} /> : parte('kpis')}

    {parte('indicadores', 'Indicadores de pauta por mes')}

    {/* 17/12/2026 (Keily): los hallazgos van arriba, justo debajo de las tarjetas: es el resumen en palabras de lo que
        dicen los números. Clic en un mes = todos los carruseles a ese mes; clic en una campaña = a Anuncios. */}
    <HallazgosPeriodo meses={meses} onIr={irDe} hallazgos={hallazgosPeriodo({ anuncios: datos.anuncios, leads: listos ? leadsRedes.leads : [], meses, tc: tcGtq,
      paises: filtros.pais ? [filtros.pais] : ['GT', 'SV'], filtros: { pais: filtros.pais, marca: filtros.marca }, nombreMes })} />

    {anio.error ? <Aviso titulo="No se pudo leer Guatemala contra El Salvador" texto={anio.error} onReintentar={anio.reintentar} />
      : !anio.anio ? <p className="mkv2-redes-vacio is-gris">Cargando Guatemala contra El Salvador desde Meta… la primera vez puede tardar hasta un minuto.</p>
        : <CompararPaises anio={anio.anio} elegidos={meses} leads={leadsRedes?.leads ?? []} leadsListos={listos} noCalificados={leadsRedes?.noCalificados ?? null}
          filtros={filtros} tcGtq={tcGtq} alElegirMes={(m) => filtrar({ mes: m })} />}


    {parte('semanal', 'Meta por semana, por mes')}
    {parte('importantes', 'Lo importante, por mes')}
    {parte('leads', 'Leads de Redes por mes')}

    <h2 className="mkv2-redes-seccion">Contenido</h2>
    {/* 17/12/2026 (David): sin «¿Cumplimos lo programado?» (no se programa) ni «Publicaciones por marca» (repetía lo de «¿Qué marca va mejor?»). */}
    {parte('contenido', 'Por red y formato, por mes')}
    <ParteMes {...props} mes={filtros.mes} parte="programado" />
    {parte('marcas', '¿Qué marca va mejor?, por mes')}
  <p className="mkv2-nota">Redes: <span style={{ color: COLOR_RED.fb }}>■</span> {REDES.fb} · <span style={{ color: COLOR_RED.ig }}>■</span> {REDES.ig}. Fechas en hora de Guatemala y El Salvador (UTC−6). El alcance del Resumen es la suma del alcance diario de las cuentas (una persona puede contarse más de una vez). Leads: exactos por origen «PostIAlo Redes Sociales»; la publicación de cada lead es estimada.</p>

    <button type="button" className="mkv2-cm-anio" onClick={() => setVerAnio((v) => !v)} aria-expanded={verAnio}>{verAnio ? 'Ocultar el año completo' : 'Ver el año completo'}</button>
    {verAnio && <AnioRedes anio={anio} leads={leadsRedes?.leads ?? []} leadsListos={listos} filtros={{ ...filtros, mesActual }}
      alElegirMes={(m) => { filtrar({ meses: [m] }); window.scrollTo?.({ top: 0, behavior: 'smooth' }) }} />}
  </>
}
