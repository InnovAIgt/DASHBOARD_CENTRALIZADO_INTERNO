// Canales de marketing · Redes sociales · ANUNCIOS (pedido de Ismael; mockup_redes_completo). Todo con DATOS REALES de
// Meta: indicadores y tabla por campaña (/anuncios, con el objetivo y el texto promocionado) y, del mes elegido,
// presupuestos (barras de costo por mensaje con la meta), ¿dónde se vieron y dónde escribieron? (Plataformas.jsx), segmentaciones, ¿cuándo nos escriben? y
// edad y sexo (/anuncios-detalle, por anuncio). Sin reclutamiento (va aparte). Un grupo con menos de 5 mensajes dice
// «pocos datos» y nunca sale como ganador. Todo lo que se puede tocar abre la ventana de detalle. Nunca se mezclan monedas.
import { Fragment, useMemo, useState } from 'react'
import { numero, pct } from '../../datos/calculos.js'
import {
  filtrarDetalle, formulariosDe, horariosAnuncios, horasDe, indicadoresAnuncios, MIN_MENSAJES, monedaPrincipal, objetivoTexto, piramideEdadSexo,
  DIAS_LARGOS, horarioPublicaciones, mejoresHorario, MIN_PUBLICACIONES, nombreConTexto, plataformasDe, presupuestosDe, recomendacionHorario, segmentosDe, textoDias,
} from '../../datos/anunciosFase2.js'
import { COLOR_TIPO, dinero, filtrarRedes, MARCAS, TIPOS_PAUTA, nombreCampana, nombreMes, separarReclutamiento, totalesAnuncios } from '../../datos/redes.js'
import { detalleCampana, detalleCostoLead, detalleListaLeads } from '../../datos/redesDetalle.js'
import { detalleHora, detallePauta } from '../../datos/detalleGraficas.js'
import { costoPorLead, leadsDelMes, leadsDePublicacion } from '../../datos/redesLeads.js'
import { campanasConDias, leadsDeFila, leadsPorCampana, REGLA_LEADS_CAMPANA, textoLeadsEst } from '../../datos/leadsCampana.js'
import { DIAS, META_COSTO_MENSAJE } from '../../datos/redesVista.js'
import { detalleDelPais, metasConQuetzales, tipoCambioGtq } from '../../datos/monedaPais.js'
import { useDetalleAnuncios } from '../../datos/useRedesDatos.js'
import { EstadoCuenta } from './EstadoCuenta.jsx'
import { Aviso, COLOR_MAILING, Tarjeta } from '../mailing/piezas.jsx'
import { clicDetalle, useDetalle } from './Detalle.jsx'
import { ventanaSegmento } from './DetalleSegmento.jsx'
import { TarjetaPresupuestos, ventanaCampana } from './Presupuestos.jsx'
import { PildoraCosto, TarjetaCompacta, TarjetaRedes } from './piezasRedes.jsx'
import { TarjetaPlataformas } from './Plataformas.jsx'
import { ThOrden, useOrden } from './ordenTabla.jsx'
import { Target } from 'lucide-react'
import { chipsCompactos, lecturaSegmentaciones } from '../../datos/anunciosCompacto.js'

const PAIS_DE = Object.fromEntries(Object.entries(MARCAS).map(([k, v]) => [k, v.pais]))
const ROSA = '#d6589b'

/**
 * Pautas normales vs ADS (16/12/2026, pedido de David): la pauta del mes separada por cómo se creó (botón «Promocionar»
 * o Administrador de anuncios), con inversión, mensajes, costo por mensaje y leads estimados de cada tipo.
 */
function TarjetaPautaAds({ campanas, d, meta, est, leadsEstDe, abrir, mes }) {
  const lados = ['pauta', 'ads'].map((k) => {
    const l = campanas.filter((a) => a.tipo === k)
    const g = l.reduce((n, a) => n + a.gastado, 0), m = l.reduce((n, a) => n + a.mensajes, 0)
    const leads = est ? l.reduce((n, a) => n + (leadsEstDe(String(a.id).split('-')[1], a.gastado) ?? 0), 0) : null
    return { k, n: new Set(l.map((a) => a.campana)).size, g, m, costo: m >= MIN_MENSAJES ? g / m : null, leads }
  })
  const G = lados.reduce((n, x) => n + x.g, 0) || 1
  const [P, A] = lados
  const lectura = P.costo !== null && A.costo !== null
    ? `${A.costo <= P.costo ? 'Los ADS' : 'La pauta normal'} traen mensajes ${Math.round(Math.abs(1 - Math.min(A.costo, P.costo) / Math.max(A.costo, P.costo)) * 100)} % más baratos; la pauta normal se lleva ${Math.round((P.g / G) * 100)} % del dinero.`
    : 'Uno de los dos tipos tiene menos de 5 mensajes: todavía no se puede comparar el costo.'
  const ganador = P.costo !== null && A.costo !== null && P.costo !== A.costo ? (A.costo < P.costo ? 'ads' : 'pauta') : null
  const filas = [
    { t: 'Inversión', vP: P.g, vA: A.g, fmt: d, neutro: true }, // gastar más no es «ganar»
    { t: 'Mensajes', vP: P.m, vA: A.m, fmt: numero },
    { t: 'Costo por mensaje', vP: P.costo, vA: A.costo, fmt: d, menor: true },
    { t: 'Leads (estimado)', vP: P.leads === null ? null : Math.round(P.leads), vA: A.leads === null ? null : Math.round(A.leads), fmt: numero },
    { t: 'Costo por lead', vP: P.leads ? P.g / P.leads : null, vA: A.leads ? A.g / A.leads : null, fmt: d, menor: true },
  ]
  // Ventanas de detalle (17/12/2026, David: «al cliquearlo que muestre bien el detalle»): cada lado = sus campañas;
  // cada fila del centro = esa medida campaña por campaña, con los dos tipos juntos.
  const leadsDe = (a) => (est ? leadsEstDe(String(a.id).split('-')[1], a.gastado) ?? 0 : null)
  const costoTxt = (a) => (a.mensajes ? `${d(a.gastado / a.mensajes)} por mensaje` : 'sin mensajes')
  const notaTipo = 'Pauta normal = campañas creadas con el botón «Promocionar» de una publicación; ADS = campañas armadas en el Administrador de anuncios. Se distingue con el dato de Meta de la publicación promocionada (por confirmar con datos reales).'
  const campanaIr = (a) => detalleCampana(a, { meta })
  const detalleTipo = (x) => {
    const l = campanas.filter((a) => a.tipo === x.k)
    const otro = x.k === 'pauta' ? A : P
    const porMarca = [...l.reduce((m, a) => m.set(a.marca, (m.get(a.marca) ?? 0) + a.gastado), new Map())].sort((a, b) => b[1] - a[1])
    return {
      etiqueta: 'Pautas normales vs ADS', titulo: `${TIPOS_PAUTA[x.k]} · ${d(x.g)}`, chips: [mes ? nombreMes(mes) : null, x.k === 'pauta' ? 'botón «Promocionar»' : 'Administrador de anuncios'], ancho: true,
      kpis: [
        { t: 'Inversión', v: d(x.g), c: COLOR_TIPO[x.k], sub: `${Math.round((x.g / G) * 100)} % del mes` },
        { t: 'Mensajes', v: numero(x.m), c: '#18935f', sub: `${Math.round((x.m / Math.max(1, P.m + A.m)) * 100)} % de los mensajes` },
        { t: 'Costo por mensaje', v: x.costo === null ? '—' : d(x.costo), c: '#d98b1f', sub: x.costo !== null && otro.costo !== null ? `${TIPOS_PAUTA[otro.k]}: ${d(otro.costo)}` : 'pocos datos' },
        { t: 'Leads (estimado)', v: x.leads === null ? '—' : numero(Math.round(x.leads)), c: '#d6589b', sub: x.leads ? `${d(x.g / x.leads)} por lead` : x.leads === null ? 'por conectar' : 'sin leads' },
        { t: 'Campañas', v: numero(x.n), c: '#7fb0f0' },
      ],
      bloques: [
        { t: 'Costo por mensaje de cada campaña', grafica: 'meta', meta, metaTxt: meta ? d(meta) : '', ancho: true, vacio: 'Sin campañas', filas: l.filter((a) => a.mensajes).sort((a, b) => a.gastado / a.mensajes - b.gastado / b.mensajes)
          .map((a) => ({ l: nombreCampana(a.campana), tip: a.campana, v: d(a.gastado / a.mensajes), n: a.gastado / a.mensajes, c: meta && a.gastado / a.mensajes <= meta ? '#18935f' : '#d98b1f', sub: `${MARCAS[a.marca]?.corto ?? 'Sin página'} · ${numero(a.mensajes)} mensajes`, ir: campanaIr(a) })) },
        { t: 'Inversión por marca', grafica: 'dona', centro: d(x.g), centroSub: 'inversión', filas: porMarca.map(([m, g]) => ({ l: MARCAS[m]?.corto ?? 'Sin página', v: `${d(g)} · ${Math.round((g / Math.max(1, x.g)) * 100)} %`, n: g, c: MARCAS[m]?.color ?? COLOR_TIPO[x.k] })) },
        { t: 'Mensajes por campaña', grafica: 'columnas', filas: [...l].sort((a, b) => b.mensajes - a.mensajes).slice(0, 8).map((a) => ({ l: nombreCampana(a.campana), v: numero(a.mensajes), n: a.mensajes, c: COLOR_TIPO[x.k], ir: campanaIr(a) })) },
        { t: 'Sus campañas', grafica: 'pubs', cabecera: 'Campaña', ancho: true, columnas: ['Inversión', 'Mensajes', 'Leads'], filas: [...l].sort((a, b) => b.gastado - a.gastado).map((a) => ({ l: nombreCampana(a.campana), tip: a.campana, n: a.gastado, c: COLOR_TIPO[x.k],
          sub: `${MARCAS[a.marca]?.corto ?? 'Sin página'} · ${costoTxt(a)}`, cols: [d(a.gastado), numero(a.mensajes), leadsDe(a) === null ? '—' : numero(Math.round(leadsDe(a)))], ir: campanaIr(a) })) },
      ],
      nota: notaTipo,
    }
  }
  const detalleFila = (f) => {
    const valor = { 'Inversión': (a) => a.gastado, 'Mensajes': (a) => a.mensajes, 'Costo por mensaje': (a) => (a.mensajes ? a.gastado / a.mensajes : null),
      'Leads (estimado)': (a) => leadsDe(a), 'Costo por lead': (a) => { const n = leadsDe(a); return n ? a.gastado / n : null } }[f.t]
    const lista = campanas.filter((a) => a.tipo && valor(a) !== null && valor(a) !== undefined).sort((a, b) => (f.menor ? valor(a) - valor(b) : valor(b) - valor(a)))
    return {
      etiqueta: 'Pautas normales vs ADS', titulo: f.t, chips: [mes ? nombreMes(mes) : null, f.menor ? 'menor es mejor' : null], ancho: true,
      kpis: [P, A].map((x) => ({ t: TIPOS_PAUTA[x.k], v: (x.k === 'pauta' ? f.vP : f.vA) === null ? '—' : f.fmt(x.k === 'pauta' ? f.vP : f.vA), c: COLOR_TIPO[x.k] })),
      bloques: [
        ...(f.neutro || !f.menor ? [{ t: 'Reparto entre los dos tipos', grafica: 'dona', centro: f.fmt((f.vP ?? 0) + (f.vA ?? 0)), centroSub: f.t.toLowerCase(),
          filas: [P, A].map((x) => { const v = (x.k === 'pauta' ? f.vP : f.vA) ?? 0; return { l: TIPOS_PAUTA[x.k], v: `${f.fmt(v)} · ${Math.round((v / Math.max(1e-9, (f.vP ?? 0) + (f.vA ?? 0))) * 100)} %`, n: v, c: COLOR_TIPO[x.k] } }) }] : []),
        { t: `${f.t} por campaña`, ...(f.t === 'Costo por mensaje' ? { grafica: 'meta', meta, metaTxt: meta ? d(meta) : '' } : {}), ancho: !(f.neutro || !f.menor), vacio: 'Sin datos', filas: lista.map((a) => ({ l: nombreCampana(a.campana), tip: a.campana, v: f.fmt(valor(a)), n: valor(a), c: COLOR_TIPO[a.tipo],
          sub: `${TIPOS_PAUTA[a.tipo]} · ${MARCAS[a.marca]?.corto ?? 'Sin página'}`, ir: campanaIr(a) })) },
      ],
      nota: notaTipo,
    }
  }
  return <TarjetaCompacta color={COLOR_TIPO.ads} icono={<Target size={15} />} titulo="Pautas normales vs ADS" sub="La pauta del mes separada por cómo se creó · usá el filtro Tipo para ver solo una" lectura={lectura}>
    {/* Cara a cara (16/12/2026, David: «más profesional»): a los lados cada tipo con su costo por mensaje y su parte de
        la inversión; al centro, métrica por métrica, quién gana (en costo gana el más bajo). */}
    <div className="mkv2-tipo-vs">
      {[P, null, A].map((x, i) => x === null
        ? <div key="centro" className="mkv2-tipo-centro">
          {filas.map((f) => {
            const gana = f.neutro || f.vP === null || f.vA === null || f.vP === f.vA ? null : (f.menor ? f.vP < f.vA : f.vP > f.vA) ? 'pauta' : 'ads'
            const top = Math.max(f.vP ?? 0, f.vA ?? 0) || 1
            return <div key={f.t} className="mkv2-tipo-fila mkv2-redes-clic" {...clicDetalle(abrir, () => detalleFila(f))} data-tip={`${f.t}: clic para verla campaña por campaña`}>
              <span className={`mkv2-tipo-val ${gana === 'pauta' ? 'is-gana' : ''}`} style={{ '--c': COLOR_TIPO.pauta }}>{gana === 'pauta' && '👑 '}{f.vP === null ? '—' : f.fmt(f.vP)}</span>
              <span className="mkv2-tipo-medio">
                <span className="mkv2-tipo-bar is-izq"><i style={{ width: `${((f.vP ?? 0) / top) * 100}%`, background: COLOR_TIPO.pauta, opacity: gana === 'ads' ? 0.45 : 1 }} /></span>
                <small>{f.t}</small>
                <span className="mkv2-tipo-bar"><i style={{ width: `${((f.vA ?? 0) / top) * 100}%`, background: COLOR_TIPO.ads, opacity: gana === 'pauta' ? 0.45 : 1 }} /></span>
              </span>
              <span className={`mkv2-tipo-val is-der ${gana === 'ads' ? 'is-gana' : ''}`} style={{ '--c': COLOR_TIPO.ads }}>{f.vA === null ? '—' : f.fmt(f.vA)}{gana === 'ads' && ' 👑'}</span>
            </div>
          })}
        </div>
        : <div key={x.k} {...clicDetalle(abrir, () => detalleTipo(x))} data-tip={`${TIPOS_PAUTA[x.k]}: clic para ver sus campañas`} className={`mkv2-tipo-heroe mkv2-redes-clic ${i === 2 ? 'is-der' : ''} ${ganador === x.k ? 'is-ganador' : ''}`} style={{ '--c': COLOR_TIPO[x.k], '--p': `${(x.g / G) * 100}` }}>
          <div className="mkv2-tipo-anillo" data-tip={`${Math.round((x.g / G) * 100)} % de la inversión del mes`}><b>{Math.round((x.g / G) * 100)}%</b><small>de la inversión</small></div>
          <div className="mkv2-tipo-heroe-txt">
            <span className="mkv2-tipo-chip">{TIPOS_PAUTA[x.k]}{ganador === x.k && <em>más rentable</em>}</span>
            <b>{x.costo === null ? '—' : d(x.costo)}<small> / mensaje</small></b>
            <span>{x.k === 'pauta' ? 'Botón «Promocionar»' : 'Administrador de anuncios'} · {numero(x.n)} {x.n === 1 ? 'campaña' : 'campañas'}</span>
            {x.costo !== null && meta ? <span className={`mkv2-tipo-meta ${x.costo <= meta ? 'is-ok' : 'is-mal'}`}>{x.costo <= meta ? '✓ dentro de la meta' : `▲ ${d(x.costo - meta)} sobre la meta`}</span> : null}
          </div>
        </div>)}
    </div>
  </TarjetaCompacta>
}

/**
 * Segmentaciones ganadoras compacta: cada público en una cajita (medalla discreta: aro dorado el 1, plateado el 2;
 * nombre; chips en una línea; costo y mensajes a la derecha). Pocos datos plegados. Intereses completos y conjunto:
 * solo en la ventana de detalle (clic).
 */
function Segmentaciones({ segmentos: todosSeg, moneda, meta, textoDe, abrir, armar, aviso = null, nota = null }) {
  const d = (v) => dinero(v, moneda)
  // ADS contra pauta normal (16/12/2026): pestañas por tipo y un «VS» arriba. Si Meta no dijo el tipo, se ve como antes.
  const conTipo = todosSeg.some((s) => s.campanaInfo?.tipo)
  const [tipoSeg, setTipoSeg] = useState('ads')
  const segmentos = conTipo ? todosSeg.filter((s) => s.campanaInfo?.tipo === tipoSeg) : todosSeg
  const sumaTipo = (k) => { const l = todosSeg.filter((s) => s.campanaInfo?.tipo === k); const g = l.reduce((n, s) => n + s.gastado, 0), m = l.reduce((n, s) => n + s.mensajes, 0); return { n: l.length, ganadoras: l.filter((s) => !s.pocos).length, g, m, c: m >= MIN_MENSAJES ? g / m : null } }
  const T = conTipo ? { ads: sumaTipo('ads'), pauta: sumaTipo('pauta') } : null
  const totalMsj = T ? T.ads.m + T.pauta.m : 0
  const gana = T && T.ads.c !== null && T.pauta.c !== null ? (T.ads.c <= T.pauta.c ? 'ads' : 'pauta') : null
  const ganadoras = segmentos.filter((s) => !s.pocos)
  const msjTipo = segmentos.reduce((n, s) => n + s.mensajes, 0) || 1
  const pocas = segmentos.filter((s) => s.pocos)
  const nombre = (s) => nombreConTexto({ texto: textoDe(s), campana: s.campana, objetivo: s.campanaInfo?.objetivo })
  const fila = (s, n) => {
    const nom = nombre(s)
    const chips = chipsCompactos(s, MARCAS[s.marca]?.corto)
    return <div key={s.id} className={`mkv2-tc-seg mkv2-redes-clic ${s.pocos ? 'is-tenue' : ''} ${!s.pocos && n === 1 ? 'is-primero' : ''}`} {...clicDetalle(abrir, () => armar(s, n))}
      style={{ '--c': COLOR_TIPO[s.campanaInfo?.tipo] ?? '#3fcf8e' }}
      data-tip={`${nom.tip}\n${nom.sub ?? ''}\n${chips.join(' · ')}\nClic para ver el detalle`}>
      <span className={`mkv2-tc-medalla ${!s.pocos && n === 1 ? 'is-oro' : !s.pocos && n === 2 ? 'is-plata' : ''}`}>{n}</span>
      <span className="mkv2-tc-seg-nom"><b className="mkv2-una-linea">{nom.titulo}</b>
        <span className="mkv2-tc-chips">{chips.map((c) => <span key={c}>{c}</span>)}</span>
        {!s.pocos && <span className="mkv2-tc-seg-parte" data-tip="Su parte de los mensajes de este tipo"><i style={{ width: `${(s.mensajes / msjTipo) * 100}%` }} /><small>{pct((s.mensajes / msjTipo) * 100)} de los mensajes</small></span>}</span>
      <span className="mkv2-tc-seg-der"><PildoraCosto costo={s.costo} mensajes={s.mensajes} pocos={s.pocos} meta={meta} formato={d} />
        <small>{numero(s.mensajes)} {s.mensajes === 1 ? 'mensaje' : 'mensajes'}</small></span>
    </div>
  }
  return <TarjetaCompacta aviso={aviso} nota={nota} color="#3fcf8e" icono={<Target size={15} />} titulo="Segmentaciones ganadoras" sub={`Públicos con ${MIN_MENSAJES}+ mensajes · clic para ver el detalle`}
    lectura={lecturaSegmentaciones(segmentos, (s) => nombre(s).titulo, d)}>
    {/* El «VS» de costo por tipo ya está en «Pautas normales vs ADS»: aquí solo se elige qué tipo ver (16/12/2026). */}
    {T && <div className="mkv2-tc-tipos" role="tablist" aria-label="Tipo de pauta">
      {['ads', 'pauta'].map((k) => {
        const mejorK = todosSeg.filter((x) => x.campanaInfo?.tipo === k && !x.pocos).sort((x, y) => x.costo - y.costo)[0]
        return <button key={k} type="button" role="tab" aria-selected={tipoSeg === k} className={tipoSeg === k ? 'is-activo' : ''} style={{ '--c': COLOR_TIPO[k] }} onClick={() => setTipoSeg(k)}>
          <small><i className="mkv2-redes-punto" style={{ background: COLOR_TIPO[k] }} />{TIPOS_PAUTA[k]}</small>
          <b>{numero(T[k].ganadoras)} {T[k].ganadoras === 1 ? 'ganadora' : 'ganadoras'}</b>
          <span>{mejorK ? `mejor: ${d(mejorK.costo)} por mensaje` : 'sin públicos con 5+ mensajes'}</span>
        </button>
      })}
    </div>}
    {!segmentos.length ? <p className="mkv2-redes-vacio is-gris">Sin conjuntos con resultados en este mes</p> : <>
      {ganadoras.length ? ganadoras.map((s, i) => fila(s, i + 1)) : <p className="mkv2-redes-vacio is-gris">Aún no hay suficientes datos este mes</p>}
      {pocas.length > 0 && <details className="mkv2-tc-pocos">
        <summary>{numero(pocas.length)} {pocas.length === 1 ? 'público' : 'públicos'} con pocos datos <small>(menos de {MIN_MENSAJES} mensajes)</small></summary>
        {pocas.map((s, i) => fila(s, ganadoras.length + i + 1))}
      </details>}
    </>}
  </TarjetaCompacta>
}

/** Aviso de un recuadro del detalle: «Cargando…» o el error de Meta con «Reintentar» (null si está listo). */
const avisoDe = (det, recuadro) => {
  if (det.cargando) return <p className="mkv2-redes-vacio is-gris">Cargando datos de Meta…</p>
  const error = det.error || det.detalle?.errores?.[recuadro]
  return error ? <Aviso titulo="No se pudo leer este recuadro de Meta" texto={error} onReintentar={det.reintentar} /> : null
}
const notaDe = (det, recuadro) => (det.detalle?.guardados?.includes(recuadro) ? <p className="mkv2-nota">Meta no respondió ahora: se muestran los datos guardados.</p> : null)

/**
 * Recuadros del detalle: cargando, error con «Reintentar» o el contenido. «recuadro» = cuál es; si SOLO su consulta falló,
 * solo él muestra el error (los demás cargan). Si sale de una copia anterior, lo dice abajo.
 */
function Estado({ det, recuadro, children }) {
  if (det.cargando) return <p className="mkv2-redes-vacio is-gris">Cargando datos de Meta…</p>
  const error = det.error || det.detalle?.errores?.[recuadro]
  if (error) return <Aviso titulo="No se pudo leer este recuadro de Meta" texto={error} onReintentar={det.reintentar} />
  return <>{children}{det.detalle?.guardados?.includes(recuadro) && <p className="mkv2-nota">Meta no respondió ahora: se muestran los datos guardados.</p>}</>
}


/**
 * ¿Cuándo publicar? (16/12/2026, pedido de David): con las publicaciones del mes, el mejor día, la mejor hora y el mapa
 * día × hora por promedio de interacciones por publicación. Mismo estilo que la vista de la pauta.
 */
function CuandoPublicar({ pubs, abrir }) {
  const h = horarioPublicaciones(pubs)
  const hh = (n) => `${String(n).padStart(2, '0')}:00`
  const r1 = (v) => numero(Math.round(v))
  if (!h.total) return <p className="mkv2-redes-vacio is-gris">Sin publicaciones con hora en este mes</p>
  const maxD = Math.max(1, ...h.dias.map((d) => d.prom))
  const maxC = Math.max(1, ...h.matriz.flat().map((c) => c.prom))
  const detCelda = (c, titulo) => ({ etiqueta: '¿Cuándo publicar?', titulo, chips: ['publicaciones del mes'],
    kpis: [{ t: 'Publicaciones', v: numero(c.n), c: '#2fb8c4' }, { t: 'Interacciones', v: numero(c.inter), c: '#9085e9' }, { t: 'Promedio por publicación', v: c.pocos ? 'pocos datos' : r1(c.prom), c: '#18935f' }],
    bloques: [{ t: 'Publicaciones', filas: pubs.filter((p) => (c.dia === undefined || (new Date(Date.parse(`${p.fecha}T12:00:00Z`)).getUTCDay() + 6) % 7 === c.dia) && (c.franja === undefined || Math.floor(Number(p.hora) / 2) === c.franja))
      .sort((a, b) => (b.interacciones ?? 0) - (a.interacciones ?? 0)).slice(0, 12).map((p) => ({ l: p.titulo || 'Sin texto', v: numero(p.interacciones ?? 0), n: p.interacciones ?? 0, c: '#9085e9', sub: `${p.fecha} · ${hh(p.hora)}` })) }] })
  // Promedio del mes y horas que se usaron (solo esas columnas van en el mapa).
  const promMes = h.total ? h.dias.reduce((x, d) => x + d.inter, 0) / h.total : 0
  const cols = h.franjas.filter((f) => f.n).map((f) => f.franja)
  const celdas = h.matriz.flat().filter((c) => c.n && !c.pocos)
  const peor = [...celdas].sort((a, b) => a.prom - b.prom)[0]
  const enMalas = h.matriz.flat().filter((c) => c.n && promMes && c.prom < promMes * 0.9).reduce((x, c) => x + c.n, 0)
  const lecturaMapa = !h.mejorCelda ? '' : [
    `Lo que mejor funciona es publicar los ${DIAS_LARGOS[h.mejorCelda.dia]} de ${hh(h.mejorCelda.desde)} a ${hh(h.mejorCelda.hasta)}: ${pct((h.mejorCelda.prom / promMes - 1) * 100)} más interacciones que el promedio.`,
    peor && peor !== h.mejorCelda && peor.prom < promMes ? `Lo que menos rinde: ${DIAS_LARGOS[peor.dia]} de ${hh(peor.desde)} a ${hh(peor.hasta)} (${pct((1 - peor.prom / promMes) * 100)} menos).` : '',
    enMalas ? `${numero(enMalas)} de ${numero(h.total)} publicaciones (${pct((enMalas / h.total) * 100)}) salieron en horarios que rinden menos que el promedio: moverlas a los horarios en verde.` : '',
  ].filter(Boolean).join(' ')
  const mejor = [
    { t: 'Mejor día', c: '#2fb8c4', x: h.mejorDia, v: (x) => x.nombre.replace(/^./, (l) => l.toUpperCase()), det: (x) => detCelda({ ...x, franja: undefined }, x.nombre) },
    { t: 'Mejor hora', c: '#9085e9', x: h.mejorFranja, v: (x) => `${hh(x.desde)} a ${hh(x.hasta)}`, det: (x) => detCelda({ ...x, dia: undefined }, `${hh(x.desde)} a ${hh(x.hasta)} · toda la semana`) },
    { t: 'Mejor combinación', c: '#18935f', x: h.mejorCelda, v: (x) => `${DIAS[x.dia]} ${hh(x.desde)}–${hh(x.hasta)}`, det: (x) => detCelda(x, `${DIAS[x.dia]} · ${hh(x.desde)} a ${hh(x.hasta)}`) },
  ]
  return <div className="mkv2-redes-cuando">
    <div className="mkv2-redes-recomendacion">
      <small>Recomendación para publicar</small>
      {/* Se recomienda la mejor combinación real (día y hora en que sí se publicó), no mejor día + mejor hora por separado. */}
      {h.mejorCelda ? <><b>Publicar los {DIAS_LARGOS[h.mejorCelda.dia]}, de {hh(h.mejorCelda.desde)} a {hh(h.mejorCelda.hasta)}</b>
        <span>Es el horario en que cada publicación recibió más interacciones en promedio. Calculado con {numero(h.total)} publicaciones del mes.</span></>
        : <><b>Aún no hay suficientes publicaciones este mes</b><span>Se necesita al menos {MIN_PUBLICACIONES} publicaciones en el mismo día u hora para comparar.</span></>}
    </div>
    <div className="mkv2-redes-mejores">
      {mejor.map((m) => <div key={m.t} className={`mkv2-redes-mini-kpi ${m.x ? 'mkv2-redes-clic' : ''}`} style={{ '--c': m.c }} {...(m.x ? clicDetalle(abrir, () => m.det(m.x)) : {})}>
        <small>{m.t}</small><b>{m.x ? m.v(m.x) : '—'}</b><span>{m.x ? `${r1(m.x.prom)} interacciones por publicación · ${numero(m.x.n)} pub.` : 'pocos datos'}</span></div>)}
    </div>
    <div className="mkv2-duo mkv2-redes-cuando-abajo">
      <div>
        <h4 className="mkv2-redes-subtitulo">Por día de la semana <small className="fv2-tenue">(promedio por publicación)</small></h4>
        {h.dias.map((d) => <div key={d.dia} className={`mkv2-redes-dia-fila ${d.n ? 'mkv2-redes-clic' : ''}`} {...(d.n ? clicDetalle(abrir, () => detCelda({ ...d, franja: undefined }, d.nombre)) : {})}>
          <span>{DIAS[d.dia]}</span><span className="mkv2-redes-det-barra"><i style={{ width: `${(d.prom / maxD) * 100}%`, background: d.pocos ? 'rgba(144,133,233,.45)' : '#9085e9' }} /></span><b>{d.n ? r1(d.prom) : '—'}</b>
        </div>)}
      </div>
      <div>
        <h4 className="mkv2-redes-subtitulo">Cuántas se publicaron</h4>
        {h.dias.map((d) => <div key={d.dia} className="mkv2-redes-dia-fila"><span>{DIAS[d.dia]}</span><span className="mkv2-redes-det-barra"><i style={{ width: `${(d.n / Math.max(1, ...h.dias.map((x) => x.n))) * 100}%`, background: '#5b6b84' }} /></span><b>{numero(d.n)}</b></div>)}
      </div>
    </div>
    {/* Mapa día × hora (16/12/2026, David: «que se entienda y sirva a la empresa»): cada casilla dice cuántas
        interacciones trae en promedio una publicación a esa hora y cuánto rinde contra el promedio del mes (verde = más,
        rojo = menos). Solo se muestran las horas en que se publicó algo. */}
    <div>
      <h4 className="mkv2-redes-subtitulo">¿A qué hora rinde más publicar? <small className="fv2-tenue">(interacciones promedio por publicación · clic para ver cuáles)</small></h4>
      <div className="mkv2-redes-pubmapa" style={{ '--cols': cols.length }}>
        <span />{cols.map((b) => <span key={b} className="mkv2-redes-pubmapa-h">{hh(b * 2)}<br /><small>a {hh(b * 2 + 2)}</small></span>)}
        {h.matriz.map((fila, di) => <Fragment key={di}><span className="mkv2-redes-pubmapa-d">{DIAS[di]}</span>
          {cols.map((b) => {
            const c = fila[b]
            if (!c.n) return <span key={b} className="mkv2-redes-pubmapa-c is-vacia" data-tip={`${DIAS[di]} ${hh(c.desde)}–${hh(c.hasta)}\nNo se publicó a esta hora`} />
            const dif = promMes ? (c.prom / promMes - 1) * 100 : 0
            const tono = c.pocos ? 'is-pocos' : dif >= 10 ? 'is-arriba' : dif <= -10 ? 'is-abajo' : 'is-igual'
            const fuerza = Math.min(1, Math.abs(dif) / 80)
            return <span key={b} className={`mkv2-redes-pubmapa-c mkv2-redes-clic ${tono} ${h.mejorCelda === c ? 'is-mejor' : ''}`} style={{ '--f': (0.25 + 0.75 * fuerza).toFixed(2) }}
              {...clicDetalle(abrir, () => detCelda(c, `${DIAS[di]} · ${hh(c.desde)} a ${hh(c.hasta)}`))}
              data-tip={`${DIAS[di]} ${hh(c.desde)}–${hh(c.hasta)}\n${numero(c.n)} publicaciones · ${r1(c.prom)} interacciones c/u\n${dif >= 0 ? '+' : ''}${pct(dif)} contra el promedio del mes${c.pocos ? '\nPocos datos (menos de ' + MIN_PUBLICACIONES + ')' : ''}`}>
              {h.mejorCelda === c && <i>★</i>}<b>{r1(c.prom)}</b><small>{c.pocos ? `${c.n} pub. · pocos` : `${dif >= 0 ? '+' : ''}${Math.round(dif)} % · ${c.n} pub.`}</small></span>
          })}</Fragment>)}
      </div>
      <div className="mkv2-redes-leyenda mkv2-redes-pubmapa-ley">
        <span><i className="is-arriba" /> Rinde más que el promedio ({r1(promMes)} por publicación)</span>
        <span><i className="is-igual" /> Parecido al promedio (±10 %)</span>
        <span><i className="is-abajo" /> Rinde menos</span>
        <span><i className="is-pocos" /> Pocos datos</span>
        <span><i className="is-vacia" /> No se publicó</span>
        <span>★ Mejor horario</span>
      </div>
      {lecturaMapa && <p className="mkv2-redes-lectura"><b>Lectura:</b> {lecturaMapa}</p>}
    </div>
  </div>
}

/** ¿Cuándo nos escriben?: recomendación, mejor día / mejor hora / más barato, 4 momentos del día, días de la semana, top 3 y el mapa día × hora. */
function CuandoEscriben({ horasDet, dd, zona, abrir }) {
  const h = horariosAnuncios(horasDet)
  const rec = recomendacionHorario(horasDet)
  const mapa = horasDe(horasDet)
  const mejor = mejoresHorario(horasDet)
  const hh = (n) => `${String(n).padStart(2, '0')}:00`
  const maxMom = Math.max(1, ...h.momentos.map((m) => m.mensajes))
  const maxDia = Math.max(1, ...h.dias.map((d) => d.mensajes))
  const maxHora = Math.max(1, ...mapa.matriz.flat())
  const mejorMom = rec?.momento.k
  const detMomento = (m) => ({ etiqueta: '¿Cuándo nos escriben?', titulo: `${m.nombre} (${m.horas})`, chips: [`hora de ${zona}`],
    kpis: [{ t: 'Mensajes', v: numero(m.mensajes), c: '#2fb8c4' }, { t: 'Costo por mensaje', v: m.pocos ? 'pocos datos' : dd(m.costo), c: '#d98b1f' }, { t: 'Gasto', v: dd(m.gastado), c: '#5b6b84' }],
    bloques: [{ t: 'Por día de la semana', filas: DIAS.map((nombre, d) => { const q = horasDet.filter((x) => x.dia === d && m.franjas.includes(x.franja)); const n = q.reduce((s, x) => s + x.mensajes, 0); return { l: nombre, v: numero(n), n, c: '#2fb8c4' } }) }] })
  const detDia = (d) => ({ etiqueta: '¿Cuándo nos escriben?', titulo: d.nombre.replace(/^./, (l) => l.toUpperCase()), chips: [`hora de ${zona}`],
    kpis: [{ t: 'Mensajes', v: numero(d.mensajes), c: '#2fb8c4' }, { t: 'Costo por mensaje', v: d.pocos ? 'pocos datos' : dd(d.costo), c: '#d98b1f' }],
    bloques: [{ t: 'Por momento del día', filas: h.momentos.map((m) => { const q = horasDet.filter((x) => x.dia === d.dia && m.franjas.includes(x.franja)); const n = q.reduce((s, x) => s + x.mensajes, 0); return { l: `${m.nombre} (${m.horas})`, v: numero(n), n, c: '#2fb8c4' } }) }] })
  const detHora = (dia, franjas, titulo) => detalleHora(horasDet, { dia, franjas, titulo, dias: DIAS, zona, dinero: dd, minimo: MIN_MENSAJES })
  if (!h.total) return <p className="mkv2-redes-vacio is-gris">Sin mensajes en este mes</p>
  return <div className="mkv2-redes-cuando">
    <div className="mkv2-redes-recomendacion">
      <small>Recomendación</small>
      {rec ? <><b>Pautar {textoDias(rec.dias)}, de {String(rec.momento.desde).padStart(2, '0')}:00 a {String(rec.momento.hasta).padStart(2, '0')}:00</b>
        <span>Es cuando llegan más mensajes ({numero(rec.mensajes)}){rec.costo !== null ? ` a ${dd(rec.costo)} c/u` : ''}. Calculado con los mensajes del mes.</span></>
        : <><b>Aún no hay suficientes datos este mes</b><span>Ningún momento del día tiene {MIN_MENSAJES} mensajes o más.</span></>}
    </div>
    {/* Mejor día, mejor hora y la combinación más barata (16/12/2026, pedido de David). Clic = su detalle. */}
    <div className="mkv2-redes-mejores">
      <div className={`mkv2-redes-mini-kpi ${mejor.dia ? 'mkv2-redes-clic' : ''}`} style={{ '--c': '#2fb8c4' }} {...(mejor.dia ? clicDetalle(abrir, () => detDia(mejor.dia)) : {})}>
        <small>Mejor día</small><b>{mejor.dia ? DIAS_LARGOS[mejor.dia.dia].replace(/^./, (l) => l.toUpperCase()) : '—'}</b>
        <span>{mejor.dia ? `${numero(mejor.dia.mensajes)} mensajes · ${dd(mejor.dia.costo)} c/u` : 'pocos datos'}</span></div>
      <div className={`mkv2-redes-mini-kpi ${mejor.franja ? 'mkv2-redes-clic' : ''}`} style={{ '--c': '#9085e9' }} {...(mejor.franja ? clicDetalle(abrir, () => detHora(null, [mejor.franja.franja], `${hh(mejor.franja.desde)} a ${hh(mejor.franja.hasta)} · toda la semana`)) : {})}>
        <small>Mejor hora</small><b>{mejor.franja ? `${hh(mejor.franja.desde)} a ${hh(mejor.franja.hasta)}` : '—'}</b>
        <span>{mejor.franja ? `${numero(mejor.franja.mensajes)} mensajes · ${dd(mejor.franja.costo)} c/u` : 'pocos datos'}</span></div>
      <div className={`mkv2-redes-mini-kpi ${mejor.barato ? 'mkv2-redes-clic' : ''}`} style={{ '--c': '#18935f' }} {...(mejor.barato ? clicDetalle(abrir, () => detHora(mejor.barato.dia, [mejor.barato.franja], `${DIAS[mejor.barato.dia]} · ${hh(mejor.barato.desde)} a ${hh(mejor.barato.hasta)}`)) : {})}>
        <small>Más barato</small><b>{mejor.barato ? `${DIAS[mejor.barato.dia]} ${hh(mejor.barato.desde)}–${hh(mejor.barato.hasta)}` : '—'}</b>
        <span>{mejor.barato ? `${dd(mejor.barato.costo)} por mensaje · ${numero(mejor.barato.mensajes)} msj` : `ninguna hora con ${MIN_MENSAJES}+ mensajes`}</span></div>
    </div>
    <div className="mkv2-redes-momentos">
      {h.momentos.map((m) => <div key={m.k} className={`mkv2-redes-momento mkv2-redes-clic ${m.k === mejorMom ? 'is-mejor' : ''} ${m.pocos ? 'is-pocos' : ''}`} {...clicDetalle(abrir, () => detMomento(m))}>
        <b>{m.nombre}</b><small>{m.horas}</small>
        <strong>{numero(m.mensajes)}</strong>
        <span className="mkv2-redes-momento-barra"><i style={{ height: `${(m.mensajes / maxMom) * 100}%` }} /></span>
        <em>{m.pocos ? 'pocos datos' : `${dd(m.costo)} c/u`}</em>
      </div>)}
    </div>
    <div className="mkv2-duo mkv2-redes-cuando-abajo">
      <div>
        <h4 className="mkv2-redes-subtitulo">Por día de la semana</h4>
        {h.dias.map((d) => <div key={d.dia} className="mkv2-redes-dia-fila mkv2-redes-clic" {...clicDetalle(abrir, () => detDia(d))}>
          <span>{DIAS[d.dia]}</span><span className="mkv2-redes-det-barra"><i style={{ width: `${(d.mensajes / maxDia) * 100}%`, background: '#2fb8c4' }} /></span><b>{numero(d.mensajes)}</b>
        </div>)}
      </div>
      <div>
        <h4 className="mkv2-redes-subtitulo">Los 3 mejores momentos</h4>
        {h.top.map((c, i) => <div key={`${c.dia}-${c.momento.k}`} className="mkv2-redes-li mkv2-redes-clic" {...clicDetalle(abrir, () => detHora(c.dia, c.momento.franjas, `${DIAS[c.dia]} · ${c.momento.nombre.toLowerCase()} (${c.momento.horas})`))}>
          <span className={`mkv2-redes-li-n ${i === 0 ? 'is-oro' : ''}`}>{i + 1}</span>
          <span className="mkv2-redes-li-t"><b>{DIAS[c.dia]} · {c.momento.nombre.toLowerCase()} ({c.momento.desde}–{c.momento.hasta} h)</b></span>
          <span className="mkv2-redes-li-v">{numero(c.mensajes)} msj{c.pocos && <small>pocos datos</small>}</span>
        </div>)}
      </div>
    </div>
    <div>
      <h4 className="mkv2-redes-subtitulo">Mapa por día y hora <small className="fv2-tenue">(mensajes por franja de 2 h · borde dorado = la casilla con más mensajes · borde verde = la más barata)</small></h4>
      <div className="mkv2-redes-heat">
        <span />{Array.from({ length: 12 }, (_, b) => <span key={b} className="mkv2-redes-heat-h">{b * 2}h</span>)}
        {mapa.matriz.map((fila, di) => <Fragment key={di}><span className="mkv2-redes-heat-d">{DIAS[di]}</span>
          {fila.map((v, b) => <span key={b} className={`mkv2-redes-heat-c ${v > 0 ? 'mkv2-redes-clic' : ''} ${mapa.mejor?.dia === di && mapa.mejor?.franja === b ? 'is-mejor' : ''} ${mejor.barato?.dia === di && mejor.barato?.franja === b ? 'is-barato' : ''}`} {...(v > 0 ? clicDetalle(abrir, () => detHora(di, [b], `${DIAS[di]} · ${b * 2}:00 a ${b * 2 + 2}:00`)) : {})} style={{ background: `rgba(47,184,196,${(0.08 + 0.92 * (v / maxHora)).toFixed(2)})` }}
            data-tip={`${DIAS[di]} ${b * 2}:00–${b * 2 + 2}:00\n${numero(v)} mensajes${v > 0 && v < MIN_MENSAJES ? '\nPocos datos' : ''}${v > 0 ? '\nClic para ver el detalle' : ''}`} />)}</Fragment>)}
      </div>
    </div>
  </div>
}

/** Público: pirámide de edad y sexo (hombres a la izquierda, mujeres a la derecha), costo por grupo y frase de lectura. */
function Piramide({ edadSexo, dd, abrir }) {
  const p = piramideEdadSexo(edadSexo)
  if (!p.filas.length) return <p className="mkv2-redes-vacio is-gris">Sin mensajes en este mes</p>
  const detFila = (f) => ({ etiqueta: 'Edad y sexo', titulo: `${f.edad} años`,
    kpis: [{ t: 'Hombres', v: numero(f.hombres.mensajes), c: '#3b82e0', sub: f.hombres.pocos ? 'pocos datos' : `${dd(f.hombres.costo)} c/u` },
      { t: 'Mujeres', v: numero(f.mujeres.mensajes), c: '#d64f9a', sub: f.mujeres.pocos ? 'pocos datos' : `${dd(f.mujeres.costo)} c/u` },
      { t: 'Total', v: numero(f.mensajes), c: '#5b6b84', sub: `${dd(f.gastado)} gastado` }],
    texto: `Costo por mensaje del grupo: ${f.pocos ? 'pocos datos (menos de 5 mensajes)' : dd(f.costo)}.` })
  // Un sexo completo (clic en su total): sus edades con costo.
  const detSexo = (k, nombre, color) => ({ etiqueta: 'Edad y sexo', titulo: `${nombre} · ${numero(p[k].mensajes)} mensajes`,
    kpis: [{ t: 'Mensajes', v: numero(p[k].mensajes), c: color, sub: `${Math.round(p[k].pct)} % del total` }, { t: 'Costo por mensaje', v: p[k].pocos ? 'pocos datos' : dd(p[k].costo), c: '#d98b1f' }, { t: 'Gasto', v: dd(p[k].gastado), c: '#5b6b84' }],
    bloques: [{ t: 'Por edad', filas: p.filas.map((f) => ({ l: `${f.edad} años`, v: numero(f[k].mensajes), n: f[k].mensajes, c: color, sub: f[k].pocos ? `pocos datos · ${dd(f[k].gastado)} gastado` : `${dd(f[k].costo)} por mensaje · ${dd(f[k].gastado)} gastado` })) }] })
  const filaBarata = p.barato && p.filas.find((f) => f.hombres === p.barato || f.mujeres === p.barato)
  const barra = (g, lado) => <span className={`mkv2-redes-pir-lado is-${lado}`}>
    <i className={g.pocos ? 'is-pocos' : ''} style={{ width: `${(g.mensajes / p.max) * 100}%` }}>{g.mensajes > 0 && <b>{numero(g.mensajes)}</b>}</i>
  </span>
  return <div className="mkv2-redes-pir">
    <div className="mkv2-redes-pir-totales">
      <div className="mkv2-redes-clic" {...clicDetalle(abrir, () => detSexo('hombres', 'Hombres', '#3b82e0'))} style={{ '--c': '#3b82e0' }}><small>Hombres</small><b>{numero(p.hombres.mensajes)}</b><span>{Math.round(p.hombres.pct)} % · {p.hombres.pocos ? 'pocos datos' : `${dd(p.hombres.costo)} c/u`}</span></div>
      <div className="mkv2-redes-clic" {...clicDetalle(abrir, () => detSexo('mujeres', 'Mujeres', '#d64f9a'))} style={{ '--c': '#d64f9a' }}><small>Mujeres</small><b>{numero(p.mujeres.mensajes)}</b><span>{Math.round(p.mujeres.pct)} % · {p.mujeres.pocos ? 'pocos datos' : `${dd(p.mujeres.costo)} c/u`}</span></div>
      <div {...(filaBarata ? { className: 'mkv2-redes-clic', ...clicDetalle(abrir, () => detFila(filaBarata)) } : {})} style={{ '--c': '#18935f' }}><small>Más barato</small><b>{p.barato ? `${p.barato.edad} ${p.barato.sexo}` : '—'}</b><span>{p.barato ? `${dd(p.barato.costo)} por mensaje` : 'pocos datos'}</span></div>
    </div>
    <div className="mkv2-redes-pir-cabeza"><span>Hombres</span><span /><span>Mujeres</span><span>c/u</span></div>
    {p.filas.map((f) => <div key={f.edad} className="mkv2-redes-pir-fila mkv2-redes-clic" {...clicDetalle(abrir, () => detFila(f))}>
      {barra(f.hombres, 'izq')}<span className="mkv2-redes-pir-edad">{f.edad}</span>{barra(f.mujeres, 'der')}
      <small className={p.barato && (p.barato === f.hombres || p.barato === f.mujeres) ? 'mkv2-redes-sem is-verde' : ''}>{f.pocos ? 'pocos datos' : dd(f.costo)}</small>
    </div>)}
    <p className="mkv2-redes-esc"><i style={{ background: '#3b82e0' }} /> Hombres · <i style={{ background: '#d64f9a' }} /> Mujeres · <i className="is-rayado" /> Rayado = pocos datos (menos de {MIN_MENSAJES})</p>
    {p.frase && <p className="mkv2-redes-lectura"><b>Lectura:</b> {p.frase}</p>}
  </div>
}

export function AnunciosRedes({ datos, filtros, leadsRedes = null }) {
  const det = useDetalleAnuncios(filtros.mes)
  return <AnunciosVista datos={datos} filtros={filtros} det={det} leadsRedes={leadsRedes} />
}

/** La vista, separada del pedido de datos (se prueba dibujándola con datos inventados). */
export function AnunciosVista({ datos, filtros, det, leadsRedes = null }) {
  const abrir = useDetalle()
  const [vistaCuando, setVistaCuando] = useState('publicar')
  const f = { ...filtros, red: '', formato: '', estado: '' }
  // Reclutamiento aparte: no entra en los indicadores ni en la tabla de marketing (DECISIONES.md, 24/11/2026).
  const { marketing: todos, reclutamiento } = useMemo(() => separarReclutamiento(filtrarRedes(datos.anuncios, f)), [datos.anuncios, f.pais, f.marca, f.mes]) // eslint-disable-line react-hooks/exhaustive-deps
  const tRec = totalesAnuncios(reclutamiento)
  const notaRec = tRec.campanas > 0 && <p className="mkv2-nota" data-tip={reclutamiento.map((a) => `${a.campana}: ${dinero(a.gastado, a.moneda)}`).join('\n')}>
    <b>Reclutamiento (aparte):</b> {tRec.porMoneda.map((m) => dinero(m.gastado, m.moneda)).join(' · ')} en {numero(tRec.campanas)} {tRec.campanas === 1 ? 'campaña' : 'campañas'} · no cuenta en estos indicadores.</p>
  // Tipo de pauta (16/12/2026): pauta normal o ADS, del filtro de la barra.
  const deTipo = (x) => !filtros.tipo || (x.tipo ?? x.campanaInfo?.tipo) === filtros.tipo
  const { moneda, campanas, otras } = monedaPrincipal(todos.filter(deTipo))
  const k = indicadoresAnuncios(campanas)
  const d = (v) => dinero(v, moneda)
  const tcGtq = tipoCambioGtq(datos.tiposCambio, datos.anuncios)
  const metas = metasConQuetzales(META_COSTO_MENSAJE, tcGtq)
  const meta = metas[moneda] ?? null

  // Detalle del mes elegido, con los mismos filtros de marca, país y red.
  const dtBase = detalleDelPais(filtrarDetalle(det.detalle, filtros, PAIS_DE), filtros.pais, tcGtq)
  const dt = dtBase && filtros.tipo ? { ...dtBase, segmentos: dtBase.segmentos.filter(deTipo), presupuestos: dtBase.presupuestos.filter(deTipo) } : dtBase
  const monedaDet = dt?.moneda ?? moneda
  const dd = (v) => dinero(v, monedaDet)
  const plataformas = plataformasDe(dt?.ubicaciones)
  const segmentos = segmentosDe(dt?.segmentos, monedaDet)
  const pres = presupuestosDe(dt?.presupuestos, monedaDet)
  const formularios = formulariosDe(dt?.formularios)
  const zona = dt?.zonaHoraria ? `${dt.zonaHoraria.replace('America/', '').replace('_', ' ')} (UTC−6)` : 'El Salvador (UTC−6)'

  // Leads de Redes del mes (Prospekt, exactos por origen y país) para el costo por lead.
  const listos = leadsRedes?.fuente === 'prospekt'
  const leads = listos ? leadsDelMes(leadsRedes.leads, filtros.mes, { pais: filtros.pais, marca: filtros.marca }) : []
  // Costo por lead por país: gasto de cada país (SV y GT, en US$, sin reclutamiento) ÷ sus leads.
  const cpl = costoPorLead({ anuncios: campanas, leads })
  const textoCplPais = ['GT', 'SV'].filter((p) => !filtros.pais || filtros.pais === p)
    .map((p) => `${p} ${cpl.porPais[p].costo === null ? '—' : d(cpl.porPais[p].costo)}`).join(' · ')
  // Leads ESTIMADOS por campaña: todos los leads del mes (sin filtro de marca) repartidos entre las campañas del mismo
  // país activas ese día, según sus mensajes (datos/leadsCampana.js). Con TODAS las campañas del detalle (sin filtros).
  const presTodas = det.detalle?.presupuestos ?? []
  const est = listos && det.detalle && !det.detalle.errores?.leadsCampana ? leadsPorCampana(campanasConDias(presTodas), leadsDelMes(leadsRedes.leads, filtros.mes, {})) : null
  const gastoCampana = (id) => presTodas.filter((x) => x.campanaId === String(id)).reduce((n, x) => n + x.gastado, 0)
  const leadsEstDe = (id, gasto) => leadsDeFila(est, id, gasto, gastoCampana(id))

  // Texto de la publicación promocionada: el de la creatividad o, si es una publicación existente, su título.
  const textoDe = (a) => a.texto || (a.publicacion ? datos.publicaciones.find((p) => p.id === `fb-${a.publicacion}`)?.titulo : null) || null
  // Ventana de una campaña: la completa (Presupuestos) si el detalle del mes la trae; si no, la sencilla.
  const metaDet = metas[monedaDet] ?? null
  const mesAnt = datos.meses[datos.meses.indexOf(filtros.mes) + 1]
  const costoAnterior = (campanaId, marca) => {
    const q = datos.anuncios.filter((a) => a.mes === mesAnt && !a.reclutamiento && String(a.id).split('-')[1] === String(campanaId) && (a.marca || '') === (marca || ''))
    const g = q.reduce((n, a) => n + a.gastado, 0)
    const m = q.reduce((n, a) => n + a.mensajes, 0)
    return m > 0 ? g / m : null
  }
  // Imagen del anuncio (17/12/2026): la de la fila de la campaña en /anuncios (anuncio de mayor gasto).
  const imagenDe = (campanaId) => { const a = datos.anuncios.find((x) => x.mes === filtros.mes && String(x.id).split('-')[1] === String(campanaId) && x.miniatura); return a ? { src: a.miniatura, enlace: a.vistaPrevia ?? null } : null }
  const ventanaDe = (p) => ({ ...ventanaCampana({ c: p, todas: pres, moneda: monedaDet, meta: metaDet, leadsEst: leadsEstDe(p.campanaId, p.gastado),
    mes: filtros.mes, hoy: datos.hoy, anterior: costoAnterior(p.campanaId, p.marca), textoDe }), imagen: imagenDe(p.campanaId) })
  const abrirCampana = (p) => abrir(ventanaDe(p))
  // Fila de la tabla de campañas (ruta /anuncios, id «ad-<campaña>-<marca>-<mes>») → su campaña del detalle del mes.
  const detCampana = (a) => {
    const p = pres.find((x) => x.campanaId === String(a.id).split('-')[1] && (x.marca || 'sin') === (a.marca || 'sin'))
    return p ? ventanaDe(p) : detalleCampana(a, { moneda, objetivo: objetivoTexto(a.objetivo), texto: textoDe(a), meta })
  }
  const abrirFila = (a) => abrir(detCampana(a))

  // Marca filtrada (o la única marca del país filtrado) sin NINGÚN anuncio en la cuenta conectada, en ningún mes.
  const marcasFiltro = Object.keys(MARCAS).filter((m) => (!filtros.marca || m === filtros.marca) && (!filtros.pais || MARCAS[m].pais === filtros.pais))
  const conAnuncios = (m) => (datos.marcasConAnuncios ? datos.marcasConAnuncios.includes(m) : datos.anuncios.some((a) => a.marca === m))
  const sinCuenta = (filtros.marca || filtros.pais) && marcasFiltro.length === 1 && !conAnuncios(marcasFiltro[0]) ? MARCAS[marcasFiltro[0]] : null
  if (!todos.length) return <Tarjeta titulo="Anuncios">
    <p className="mkv2-redes-vacio is-gris">{sinCuenta
      ? `${sinCuenta.corto} no tiene anuncios en las cuentas publicitarias conectadas (El Salvador en US$ y Guatemala en quetzales). Si pauta desde otra cuenta, hay que conectarla.`
      : 'Sin campañas de marketing en este mes con estos filtros.'}</p>{notaRec}</Tarjeta>

  const kpisPauta = [
    { t: 'Impresiones', v: numero(k.impresiones), c: '#3987e5' },
    { t: 'Alcance', v: numero(k.alcance), c: '#2fb8c4', sub: k.frecuencia ? `frecuencia ${k.frecuencia.toFixed(1)}` : '' },
    { t: 'Clics', v: numero(k.clics), c: '#9085e9', sub: `CTR ${pct(k.ctr)} · CPC ${d(k.cpc)}` },
    { t: 'Mensajes', v: numero(k.mensajes), c: COLOR_MAILING.entregados, sub: `${d(k.costoMensaje)} c/u` },
    { t: 'Inversión', v: d(k.gastado), c: '#5b6b84' },
  ]
  const porCampana = (titulo, campo, formato) => ({ etiqueta: 'Anuncios', titulo, chips: [nombreMes(filtros.mes), 'sin reclutamiento'], ancho: true, kpis: kpisPauta,
    bloques: [detallePauta(campo, { anuncios: campanas, moneda, formato }).bloques[1], { t: 'Por campaña', filas: [...campanas].sort((a, b) => b[campo] - a[campo]).map((a) => ({ l: nombreCampana(a.campana), tip: a.campana, v: formato(a[campo]), n: a[campo], c: MARCAS[a.marca]?.color, sub: MARCAS[a.marca]?.corto ?? 'Sin página', ir: detCampana(a) })) }] })
  const detConversiones = () => ({ ...porCampana(`Conversiones · ${numero(k.mensajes + formularios)}`, 'mensajes', numero),
    kpis: [{ t: 'Mensajes', v: numero(k.mensajes), c: COLOR_MAILING.entregados, sub: `${d(k.costoMensaje)} c/u` }, { t: 'Formularios', v: numero(formularios), c: '#3987e5', sub: 'solo el conteo de Meta' }, { t: 'Inversión', v: d(k.gastado), c: '#5b6b84' }],
    nota: 'Conversiones = conversaciones y formularios que abrieron los anuncios (no son ventas). Por campaña se muestran los mensajes.' })
  return <>
    <p className="mkv2-redes-fase-nota"><span className="mkv2-redes-fase">Fase 2</span> Datos reales de Meta del mes elegido; el gasto se reparte por la página de cada anuncio. Un grupo con menos de {MIN_MENSAJES} mensajes dice «pocos datos» y no se elige como el mejor.{otras.length ? ` Se muestran las campañas en ${moneda}; hay otras en ${otras.join(', ')} que no se suman.` : ''}</p>
    {notaRec}
    <div className="mkv2-redes-kpis mkv2-redes-kpis7">
      <TarjetaRedes titulo="Impresiones" color="#3987e5" valor={numero(k.impresiones)} sub="veces que se vieron" tip="Clic para ver el detalle" onClick={() => abrir(porCampana(`Impresiones · ${numero(k.impresiones)}`, 'visualizaciones', numero))} />
      <TarjetaRedes titulo="Alcance" color="#2fb8c4" valor={numero(k.alcance)} sub={<>frecuencia <b>{k.frecuencia ? k.frecuencia.toFixed(1) : '—'}</b></>} tip="Suma del alcance de cada anuncio · clic para ver el detalle" onClick={() => abrir(porCampana(`Alcance · ${numero(k.alcance)}`, 'alcance', numero))} />
      <TarjetaRedes titulo="Clics" color="#9085e9" valor={numero(k.clics)} sub={<>CTR <b>{pct(k.ctr)}</b> · CPC {d(k.cpc)}</>} tip="Clic para ver el detalle" onClick={() => abrir(porCampana(`Clics · ${numero(k.clics)}`, 'clics', numero))} />
      <TarjetaRedes titulo="Mensajes" color={COLOR_MAILING.entregados} valor={numero(k.mensajes)} sub={<><b>{d(k.costoMensaje)}</b> c/u</>} tip="Clic para ver el detalle" onClick={() => abrir(porCampana(`Mensajes · ${numero(k.mensajes)}`, 'mensajes', numero))} />
      {formularios > 0
        ? <TarjetaRedes titulo="Conversiones" color={COLOR_MAILING.duro} valor={numero(k.mensajes + formularios)} sub={`${numero(k.mensajes)} mensajes + ${numero(formularios)} formularios`}
          tip="Mensajes y formularios de Meta (no son ventas). Formularios: solo el conteo de Meta, sin leer su contenido. Clic para ver el detalle."
          onClick={() => abrir(detConversiones())} />
        : <TarjetaRedes titulo="Conversiones" color={COLOR_MAILING.duro} valor={numero(k.mensajes)} sub="mensajes" tip="Conversaciones iniciadas por los anuncios (no son ventas). Sin formularios en el mes. Clic para ver el detalle." onClick={() => abrir(detConversiones())} />}
      <TarjetaRedes titulo="Leads" color={ROSA} valor={listos ? numero(leads.length) : '—'} sub={listos ? <><em className="mkv2-redes-exacto">de Redes</em> {cpl.costo === null ? 'sin leads' : `${d(cpl.costo)} c/u`}</> : <span className="mkv2-redes-por-conectar">por conectar</span>}
        tip={listos ? `Leads calificados de Redes del mes (Prospekt): ${numero(leads.length)} (GT ${numero(cpl.porPais.GT.leads)} · SV ${numero(cpl.porPais.SV.leads)})
Costo por lead por país: ${textoCplPais} (inversión de cada país ÷ sus leads)
Clic para ver el detalle` : leadsRedes?.error || 'Leads de Prospekt por conectar'}
        onClick={listos ? () => abrir({ ...detalleCostoLead({ anuncios: campanas, moneda, leads, filtros }), acciones: [], kpis: [...detalleCostoLead({ anuncios: campanas, moneda, leads, filtros }).kpis, { t: 'Ver la lista', v: numero(leads.length), c: ROSA, sub: 'leads del mes', ir: detalleListaLeads(leads, 'Leads calificados de Redes', datos.publicaciones) }] }) : undefined} />
      <TarjetaRedes titulo="Inversión" color="#5b6b84" valor={d(k.gastado)} sub={`${numero(new Set(campanas.map((c) => c.campana)).size)} campañas`} tip={`Gasto total en ${moneda} (sin reclutamiento) · clic para ver el detalle`} onClick={() => abrir(porCampana(`Inversión · ${d(k.gastado)}`, 'gastado', d))} />
    </div>

    {!filtros.tipo && campanas.some((a) => a.tipo) && <TarjetaPautaAds campanas={campanas} d={d} meta={meta} est={est} leadsEstDe={leadsEstDe} abrir={abrir} mes={filtros.mes} />}

    <div className="mkv2-redes-tres mkv2-redes-fila-ads mkv2-tc-fila">
      <TarjetaPresupuestos pres={pres} moneda={monedaDet} meta={metaDet} textoDe={textoDe} alAbrir={abrirCampana} abrir={abrir}
        aviso={avisoDe(det, 'presupuestos')} nota={notaDe(det, 'presupuestos')} />
      <TarjetaPlataformas plataformas={plataformas} moneda={monedaDet} meta={metaDet} mes={filtros.mes} abrir={abrir}
        aviso={avisoDe(det, 'ubicaciones')} nota={notaDe(det, 'ubicaciones')} />
      <Segmentaciones segmentos={segmentos} moneda={monedaDet} meta={metaDet} textoDe={textoDe} abrir={abrir}
        aviso={avisoDe(det, 'segmentos')} nota={notaDe(det, 'segmentos')}
        armar={(s, n) => ventanaSegmento({ seg: s, n, ganadora: !s.pocos, todos: segmentos, moneda: monedaDet, meta: metaDet,
          leadsDePub: (id) => leadsDePublicacion(leads, id), mes: filtros.mes, hoy: datos.hoy, textoDe })} />
    </div>

    <div className="mkv2-duo mkv2-redes-duo-ads">
      <Tarjeta titulo={vistaCuando === 'publicar' ? '¿Cuándo publicar?' : '¿Cuándo nos escriben?'}
        sub={vistaCuando === 'publicar' ? `Publicaciones del mes por día y hora · interacciones promedio por publicación · hora de ${zona}` : `Mensajes de la pauta por momento del día y día de la semana · hora de ${zona}`}
        acciones={<div className="mkv2-tc-vistas" role="tablist" aria-label="Publicar o pautar">
          {[['publicar', 'Publicar'], ['pautar', 'Pauta (mensajes)']].map(([k, t]) => <button key={k} type="button" role="tab" aria-selected={vistaCuando === k} className={vistaCuando === k ? 'is-activo' : ''} onClick={() => setVistaCuando(k)}>{t}</button>)}
        </div>}>
        {vistaCuando === 'publicar'
          ? <CuandoPublicar pubs={filtrarRedes(datos.publicaciones, { ...filtros, formato: '', estado: 'publicada' }).filter((p) => p.hora !== null && p.hora !== undefined)} abrir={abrir} />
          : <Estado det={det} recuadro="horas"><CuandoEscriben horasDet={dt?.horas ?? []} dd={dd} zona={zona} abrir={abrir} /></Estado>}
      </Tarjeta>
      <Tarjeta titulo="Público: edad y sexo" sub="Mensajes por grupo · costo por mensaje · clic en una fila para ver el detalle">
        <Estado det={det} recuadro="edadSexo"><Piramide edadSexo={dt?.edadSexo ?? []} dd={dd} abrir={abrir} /></Estado>
      </Tarjeta>
    </div>

    <Tarjeta titulo={`Campañas · ${numero(new Set(campanas.map((c) => c.campana)).size)}`} sub={`En ${moneda} · debajo del nombre, el objetivo y el texto promocionado · clic en una campaña para ver su detalle`}>
      <TablaCampanas campanas={campanas} d={d} meta={meta} est={est} leadsEstDe={leadsEstDe} textoDe={textoDe} abrirFila={abrirFila} />
      <NotaLeadsCampana est={est} listos={listos} filtros={filtros} cargando={leadsRedes?.cargando} />
    </Tarjeta>
    <EstadoCuenta mes={filtros.mes} filtros={filtros} anuncios={datos.anuncios} />
  </>
}

/**
 * Tabla de campañas (sacada tal cual del componente de arriba, 08/12/2026) con orden por columna: el primer clic ordena de
 * mayor a menor. Sin columna elegida, como siempre: de la que más gastó a la que menos.
 */
function TablaCampanas({ campanas, d, meta, est, leadsEstDe, textoDe, abrirFila }) {
  const o = useOrden()
  const nombre = (a) => nombreConTexto({ texto: textoDe(a), campana: a.campana, objetivo: a.objetivo }).titulo
  const leadsDe = (a) => leadsEstDe(String(a.id).split('-')[1], a.gastado)
  const valores = {
    campana: nombre, tipo: (a) => TIPOS_PAUTA[a.tipo] ?? '', marca: (a) => MARCAS[a.marca]?.corto ?? 'Sin página', gastado: (a) => a.gastado, alcance: (a) => a.alcance, clics: (a) => a.clics,
    cpc: (a) => (a.clics ? a.gastado / a.clics : null), mensajes: (a) => a.mensajes, costo: (a) => (a.mensajes > 0 ? a.gastado / a.mensajes : null),
    leads: (a) => (est ? leadsDe(a) : null), costoLead: (a) => { const n = est ? leadsDe(a) : 0; return n > 0 ? a.gastado / n : null },
  }
  const filas = o.ordenar([...campanas].sort((a, b) => b.gastado - a.gastado), valores)
  const COLS = [['campana', 'Campaña'], ['tipo', 'Tipo'], ['marca', 'Marca'], ['gastado', 'Gastado'], ['alcance', 'Alcance'], ['clics', 'Clics'], ['cpc', 'CPC'], ['mensajes', 'Mensajes'], ['costo', 'Costo c/u']]
  return <div className="fv2-tabla-caja"><table className="fv2-tabla mkv2-tabla mkv2-redes-campanas">
        <thead><tr>{COLS.map(([id, h], i) => <ThOrden key={id} id={id} o={o} className={i > 2 ? 'num' : ''}>{h}</ThOrden>)}
          <ThOrden id="leads" o={o} className="num" tip={REGLA_LEADS_CAMPANA}>Leads <em className="mkv2-redes-estimado">estimado</em></ThOrden>
          <ThOrden id="costoLead" o={o} className="num" tip={`Costo por lead = gastado ÷ leads estimados.
${REGLA_LEADS_CAMPANA}`}>Costo por lead</ThOrden></tr></thead>
        <tbody>{filas.map((a) => {
          const costo = a.mensajes > 0 ? a.gastado / a.mensajes : null
          const pocos = a.mensajes < MIN_MENSAJES
          const nom = nombreConTexto({ texto: textoDe(a), campana: a.campana, objetivo: a.objetivo })
          const nLeads = leadsEstDe(String(a.id).split('-')[1], a.gastado)
          return <tr key={a.id} className={`mkv2-redes-clic ${pocos ? 'is-pocos' : ''}`} tabIndex={0} onClick={() => abrirFila(a)} onKeyDown={(e) => { if (e.key === 'Enter') abrirFila(a) }}>
            <td className="mkv2-celda-campana">{a.miniatura && <img className="mkv2-redes-mini-anuncio" src={a.miniatura} alt="" loading="lazy" referrerPolicy="no-referrer" onError={(e) => { e.currentTarget.style.display = 'none' }} />}<b className="mkv2-una-linea" data-tip={nom.tip}>{nom.titulo}</b>
              {nom.sub && <small className="mkv2-una-linea mkv2-redes-campana-sub" data-tip={a.campana}>{nom.sub}</small>}</td>
            <td>{a.tipo ? <span className={`mkv2-tc-pildora mkv2-tipo-${a.tipo}`}>{a.tipo === 'ads' ? 'ADS' : 'Pauta'}</span> : '—'}</td>
            <td>{MARCAS[a.marca]?.corto ?? 'Sin página'}</td><td className="num">{d(a.gastado)}
              {a.monedaOriginal && <small className="mkv2-redes-original" data-tip="Cuenta de Guatemala en quetzales, pasada a US$ con el tipo de cambio por confirmar">{dinero(a.gastadoOriginal, a.monedaOriginal)}</small>}</td>
            <td className="num">{numero(a.alcance)}</td><td className="num">{numero(a.clics)}</td>
            <td className="num">{d(a.clics ? a.gastado / a.clics : null)}</td><td className="num">{numero(a.mensajes)}</td>
            <td className="num">{pocos ? <span className="mkv2-redes-pocos">pocos datos</span> : <span className={`mkv2-redes-sem ${costo !== null && meta ? (costo <= meta ? 'is-verde' : 'is-amarillo') : ''}`}>{d(costo)}</span>}</td>
            <td className="num mkv2-redes-rosa" data-tip={REGLA_LEADS_CAMPANA}>{est ? textoLeadsEst(nLeads) : '—'}</td>
            <td className="num">{nLeads > 0 ? d(a.gastado / nLeads) : '—'}</td></tr>
        })}</tbody>
      </table></div>
}

/** Debajo de la tabla: la regla del estimado, los leads de GT «sin campaña conectada» y los de días sin campaña activa. */
function NotaLeadsCampana({ est, listos, filtros, cargando }) {
  if (!listos) return <p className="mkv2-nota">Leads por campaña: {cargando ? 'cargando leads de Prospekt…' : 'leads de Prospekt por conectar'}.</p>
  if (!est) return <p className="mkv2-nota">Leads por campaña: Meta no dio el gasto día por día de las campañas; se reintenta en unos minutos.</p>
  const ver = (pais) => !filtros.pais || filtros.pais === pais
  const gt = ver('GT') ? est.sinCampanaConectada.GT ?? 0 : 0
  const sv = ver('SV') ? est.sinCampanaActiva.SV ?? 0 : 0
  return <p className="mkv2-nota"><b>Leads por campaña:</b> {REGLA_LEADS_CAMPANA}
    {gt > 0 && <> <b>Guatemala:</b> {numero(gt)} {gt === 1 ? 'lead' : 'leads'} · sin campaña conectada (su cuenta publicitaria no se puede leer).</>}
    {sv > 0 && <> <b>El Salvador:</b> {numero(sv)} {sv === 1 ? 'lead' : 'leads'} en días sin campaña activa.</>}</p>
}
