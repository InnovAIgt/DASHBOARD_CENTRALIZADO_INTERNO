// Canales de marketing · Redes sociales · «RENDIMIENTO DE PUBLICACIONES · <mes>» (15/12/2026, mockup v8). Junta en una
// sola sección lo que antes eran «¿Qué publicación funcionó mejor?», «Leads calificados por publicación» y «Detalle de
// cada publicación»:
//   · filtros propios de red (Todas / Facebook / Instagram; solo afectan a esta sección) y de orden (Leads / Clics / Vistas);
//   · top 3 en una franja de 3 tarjetas horizontales del mismo tamaño (v9 compacto, 15/12/2026): imagen de 92 px con
//     medalla 1-2-3 y red; borde dorado solo para la ganadora real por leads; la nota de empate va en el encabezado;
//   · 4 destacadas en renglones delgados: más clics, más alcance, más interacciones y «Requiere atención» (el peor);
//   · «Todas las publicaciones»: la tabla de siempre (orden por columna, «Total del mes», «Mejor de», «Recién publicada»)
//     con miniatura de 40 px y la red, filas bajas, 5 visibles y «Ver todas».
// El ranking, los leads estimados y los totales son los mismos de siempre (mejorDelMes, totalesDetalle). Clic en
// cualquier publicación = ventana de detalle nueva (DetallePublicacion.jsx).
import { useMemo, useState } from 'react'
import { ArrowDown, ArrowUpDown, Trophy } from 'lucide-react'
import { numero, pct } from '../../datos/calculos.js'
import { dinero, MARCAS, nombreMes, REDES, tituloLimpio, TIPOS_PAUTA } from '../../datos/redes.js'
import { resumenPauta } from '../../datos/pautaPublicacion.js'
import { leadsDePublicacion } from '../../datos/redesLeads.js'
import { mejorDelMes, pctClic, porImpacto, recienPublicada, totalesDetalle } from '../../datos/mejorPublicacion.js'
import { destacadas, filtrarRed, leadsDeRed, notaEmpate, ORDENES, ordenarPor, REDES_FILTRO, top3 } from '../../datos/rendimientoPublicaciones.js'
import { resumenPorMes } from '../../datos/compararMeses.js'
import { textoMeses } from './BarraRedes.jsx'
import { Tarjeta } from '../mailing/piezas.jsx'
import { clicDetalle, useDetalle } from './Detalle.jsx'
import { ImagenPub, NOTA_ESTIMADO } from './DetallePublicacion.jsx'

const fechaCorta = (f) => `${String(f).slice(8, 10)}/${String(f).slice(5, 7)}`
const TEXTO_RECIEN = 'Recién publicada: Meta todavía no da todos sus números (puede tardar hasta 48 h).'
const VISIBLES = 5
const Punto = ({ marca }) => <span className="mkv2-redes-punto" style={{ background: MARCAS[marca]?.color }} />

function Segmentado({ etiqueta, opciones, valor, onElegir }) {
  return <div className="mkv2-rp-seg" role="group" aria-label={etiqueta}>
    <span>{etiqueta}</span>
    {opciones.map((o) => <button key={o.id} type="button" className={valor === o.id ? 'is-activo' : ''} aria-pressed={valor === o.id} onClick={() => onElegir(o.id)}>{o.etiqueta}</button>)}
  </div>
}

/* ---------------------------------------------------------------- Miniatura con la red */

/** Imagen pequeña con el ícono de la red en la esquina de abajo (40 px en la tabla y las destacadas). */
const Mini = ({ p }) => <span className="mkv2-rp-mini">
  <ImagenPub p={p} className="is-mini" /><span className={`mkv2-rp-red-chip is-${p.red}`} aria-label={REDES[p.red] ?? p.red}>{p.red === 'fb' ? 'f' : 'IG'}</span>
</span>

/* ---------------------------------------------------------------- Top 3 (v9 compacto: tarjetas horizontales) */

const unidad = (n, uno, varios) => (Number(n) === 1 ? uno : varios)

function TarjetaTop({ p, puesto, esGanadora, hoy, leadsListos, abrir, detalleDe }) {
  const pc = pctClic(p)
  return <article className={`mkv2-rp-top mkv2-redes-clic ${esGanadora ? 'is-oro' : ''}`} {...clicDetalle(abrir, () => detalleDe(p))}
    aria-label={`Puesto ${puesto}${esGanadora ? ' (#1 del mes)' : ''}: ${tituloLimpio(p.titulo)}`}>
    <span className="mkv2-rp-top-img">
      <ImagenPub p={p} className="is-top" />
      <span className={`mkv2-rp-medalla2 is-${puesto}`} data-tip={esGanadora ? '#1 del mes: la que trajo más leads calificados (estimado)' : undefined}>{puesto}</span>
      <span className={`mkv2-rp-red-chip is-${p.red} is-top`} aria-label={REDES[p.red] ?? p.red}>{p.red === 'fb' ? 'f' : 'IG'}</span>
    </span>
    <span className="mkv2-rp-top-cuerpo">
      <span className="mkv2-rp-top-meta"><Punto marca={p.marca} /><b>{MARCAS[p.marca]?.corto}</b> · {fechaCorta(p.fecha)}
        {p.mejorDeMarca && <em className="mkv2-v7-mejor-de">Mejor de {MARCAS[p.marca]?.corto}</em>}
        {recienPublicada(p, hoy) && <em className="mkv2-v7-recien" data-tip={TEXTO_RECIEN}>Recién publicada</em>}</span>
      <b className="mkv2-rp-top-titulo" data-tip={p.titulo}>{tituloLimpio(p.titulo)}</b>
      <span className="mkv2-rp-top-nums">
        <span data-tip={NOTA_ESTIMADO}><b className="is-leads">{leadsListos ? numero(p.leads) : '—'}</b> {unidad(p.leads, 'lead', 'leads')}</span>
        <span><b>{p.vistas != null ? numero(p.vistas) : '—'}</b> vistas</span>
        <span data-tip={p.red === 'ig' ? 'Instagram no da clics por publicación' : 'Clics ÷ vistas × 100'}><b>{pc === null ? '—' : pct(pc)}</b> clic</span>
        <span><b>{p.alcance != null ? numero(p.alcance) : '—'}</b> alcance</span>
      </span>
    </span>
  </article>
}

/* ---------------------------------------------------------------- 4 destacadas (renglones delgados) */

function Destacada({ d, leadsListos, abrir, detalleDe, soloIg }) {
  const p = d.pub
  const peor = d.id === 'peor'
  const valor = !p ? '—' : peor ? (leadsListos ? numero(p.leads) : '—') : numero(p[d.campo])
  const tip = !p ? undefined : peor ? `${valor} ${unidad(p.leads, 'lead', 'leads')} · ${numero(p.alcance)} de alcance` : `${valor} ${d.campo}`
  return <div className={`mkv2-rp-dest ${p ? 'mkv2-redes-clic' : ''} ${peor ? 'is-atencion' : ''}`} {...(p ? clicDetalle(abrir, () => detalleDe(p)) : {})}>
    {p ? <Mini p={p} /> : <span className="mkv2-rp-mini is-vacia" />}
    <span className="mkv2-rp-dest-t"><small>{peor ? '⚠ ' : ''}{d.etiqueta}</small>
      <b data-tip={p?.titulo}>{p ? `${tituloLimpio(p.titulo)} · ${MARCAS[p.marca]?.corto ?? ''}` : d.id === 'clics' && soloIg ? 'Instagram no da clics por publicación' : 'Sin datos todavía'}</b></span>
    <strong data-tip={tip}>{valor}</strong>
  </div>
}

/* ---------------------------------------------------------------- Todas las publicaciones */

const TIP_PROMO = (x) => `Se promocionó con ${x.campanas.length === 1 ? '1 campaña' : `${x.campanas.length} campañas`} (${x.tipos.map((t) => TIPOS_PAUTA[t] ?? t).join(' y ') || 'pauta'}): ${numero(x.mensajes)} mensajes${x.costo != null ? ` · ${dinero(x.costo, x.moneda)} por mensaje` : ''}. Clic para ver el detalle.`

const COLS = [
  { id: 'leads', label: 'Leads', tip: NOTA_ESTIMADO, leads: true },
  { id: 'vistas', label: 'Vistas', tip: 'En redes no hay aperturas como en el correo: lo equivalente son las vistas (veces que se vio la publicación)' },
  { id: 'clics', label: 'Clics', tip: 'Instagram no da clics por publicación' },
  { id: 'pctClic', label: '% clic', tip: 'Clics ÷ vistas × 100: de cada 100 que la vieron, cuántos hicieron clic (solo Facebook)' },
  { id: 'alcance', label: 'Alcance', tenue: true }, { id: 'interacciones', label: 'Interacc.', tenue: true },
]

function TodasPublicaciones({ m, ordenInicial, hoy, leadsListos, motivoLeads, totalLeads, abrir, detalleDe, varios = false }) {
  const [orden, setOrden] = useState(ordenInicial === 'leads' ? 'impacto' : ordenInicial)
  const [todas, setTodas] = useState(false)
  const lista = useMemo(() => (orden === 'impacto' ? m.lista
    : [...m.lista].sort((a, b) => (Number(orden === 'pctClic' ? pctClic(b) : b[orden]) || 0) - (Number(orden === 'pctClic' ? pctClic(a) : a[orden]) || 0) || porImpacto(a, b))), [m.lista, orden])
  const total = useMemo(() => totalesDetalle(m.lista, totalLeads), [m.lista, totalLeads])
  const maxPct = Math.max(0, ...m.lista.map((p) => pctClic(p) ?? 0))
  const visibles = todas ? lista : lista.slice(0, VISIBLES)
  const promo = useMemo(() => {
    const r = resumenPauta(m.lista)
    const porMoneda = {}
    for (const p of m.lista) if (p.pauta) porMoneda[p.pauta.moneda] = (porMoneda[p.pauta.moneda] ?? 0) + p.pauta.gastado
    return { ...r, porMoneda, monedas: Object.keys(porMoneda).sort((a, b) => (a === 'GTQ' ? -1 : b === 'GTQ' ? 1 : 0)) }
  }, [m.lista])
  return <div className="mkv2-rp-todas">
    <div className="mkv2-rp-todas-cabeza">
      <span className="mkv2-v7-etiqueta">Todas las publicaciones</span>
      <span className="mkv2-v7-cuenta">{numero(visibles.length)} de {numero(lista.length)} · {orden === 'impacto' ? 'por impacto (leads → clics)' : `por ${COLS.find((c) => c.id === orden)?.label.toLowerCase()}`}</span>
      {promo.promocionadas > 0 && <span className="mkv2-v7-promo is-resumen" data-tip="Publicaciones de Facebook que también se pautaron este mes (sin reclutamiento). Instagram no se puede ligar.">
        💰 {numero(promo.promocionadas)} {promo.promocionadas === 1 ? 'promocionada' : 'promocionadas'} · {promo.monedas.map((m) => dinero(promo.porMoneda[m], m)).join(' + ')} · {numero(promo.mensajes)} mensajes</span>}
    </div>
    <div className="fv2-tabla-caja mkv2-v7-scroll">
      <table className="fv2-tabla mkv2-tabla mkv2-v7-detalle mkv2-rp-tabla">
        <thead><tr>
          <th scope="col"><button type="button" className={`mkv2-orden ${orden === 'impacto' ? 'is-activa' : ''}`} onClick={() => setOrden('impacto')} data-tip="Ordenar por impacto">#</button></th>
          <th scope="col">Publicación</th>
          {COLS.map((c) => {
            const Flecha = orden === c.id ? ArrowDown : ArrowUpDown
            return <th key={c.id} scope="col" className={`num ${c.leads ? 'mkv2-v7-th-leads' : ''} ${c.tenue ? 'mkv2-v7-tenue' : ''}`} data-tip={c.tip} aria-sort={orden === c.id ? 'descending' : undefined}>
              <button type="button" className={`mkv2-orden ${orden === c.id ? 'is-activa' : ''}`} onClick={() => setOrden(c.id)}>{c.label}<Flecha size={12} aria-hidden="true" /></button></th>
          })}
        </tr></thead>
        <tbody>
          {visibles.map((p, i) => {
            const pc = pctClic(p)
            return <tr key={p.id} className="mkv2-redes-clic" tabIndex={0} onClick={() => abrir(detalleDe(p))} onKeyDown={(e) => { if (e.key === 'Enter') abrir(detalleDe(p)) }}>
              <td><span className={`mkv2-v7-pos-circulo ${i === 0 && orden === 'impacto' && m.ganadora?.id === p.id ? 'is-oro' : ''}`}>{i + 1}</span></td>
              <td className="mkv2-v7-pub"><div className="mkv2-rp-fila-pub">
                <Mini p={p} />
                <span><b data-tip={p.titulo}>{tituloLimpio(p.titulo)}</b>
                  <span className="mkv2-v7-pub-meta"><span><Punto marca={p.marca} />{MARCAS[p.marca]?.corto} · {REDES[p.red] ?? p.red} ·</span>
                    <span data-tip={p.hora != null ? `Hora de Guatemala/El Salvador: ${p.horaMinuto ?? `${String(p.hora).padStart(2, '0')}:00`}` : undefined}>{fechaCorta(p.fecha)}</span>
                    {varios && <em className="mkv2-rp-mes-chip">{nombreMes(String(p.fecha).slice(0, 7)).slice(0, 3)}</em>}
                    {p.mejorDeMarca && <em className="mkv2-v7-mejor-de">Mejor de {MARCAS[p.marca]?.corto}</em>}
                    {recienPublicada(p, hoy) && <em className="mkv2-v7-recien" data-tip={TEXTO_RECIEN}>Recién publicada</em>}
                    {p.pauta && <em className="mkv2-v7-promo" data-tip={TIP_PROMO(p.pauta)}>💰 Promocionada · {dinero(p.pauta.gastado, p.pauta.moneda)}</em>}</span></span>
              </div></td>
              <td className="num" data-tip={leadsListos ? NOTA_ESTIMADO : motivoLeads}>{leadsListos
                ? <span className={`mkv2-rp-pastilla ${p.leads ? '' : 'is-cero'}`}>{numero(p.leads)}</span>
                : <span className="mkv2-redes-por-conectar">por conectar</span>}</td>
              <td className="num">{p.vistas ? numero(p.vistas) : '—'}</td>
              <td className="num" data-tip={p.red === 'ig' ? 'Instagram no da clics por publicación' : undefined}>{p.red === 'ig' || p.clics == null ? '—' : numero(p.clics)}</td>
              <td className="num">{pc === null ? '—' : <span className="mkv2-rp-pct">{pct(pc)}<span className="mkv2-v7-barra is-chica"><i style={{ width: `${maxPct ? (pc / maxPct) * 100 : 0}%`, background: '#d98b1f' }} /></span></span>}</td>
              <td className="num mkv2-v7-tenue">{p.alcance ? numero(p.alcance) : '—'}</td>
              <td className="num mkv2-v7-tenue">{p.interacciones ? numero(p.interacciones) : '—'}</td>
            </tr>
          })}
          {!lista.length && <tr><td colSpan={8} className="fv2-tabla-vacia">Sin publicaciones con estos filtros</td></tr>}
        </tbody>
        {lista.length > 0 && <tfoot><tr className="mkv2-v7-total-fila">
          <td /><td><b>{varios ? 'Total' : 'Total del mes'}</b> <small className="fv2-tenue">{numero(lista.length)} publicaciones</small></td>
          <td className="num" data-tip="Leads calificados de Redes del mes según Prospekt (exactos; con una red elegida, los estimados a esa red). No es la suma de la columna: las publicaciones del mismo día comparten sus leads."><b className="mkv2-v7-total-leads">{leadsListos ? numero(total.leads) : '—'}</b></td>
          <td className="num"><b>{numero(total.vistas)}</b></td><td className="num"><b>{numero(total.clics)}</b></td>
          <td className="num"><b>{total.pctClic === null ? '—' : pct(total.pctClic)}</b></td>
          <td className="num mkv2-v7-tenue">{numero(total.alcance)}</td><td className="num mkv2-v7-tenue">{numero(total.interacciones)}</td>
        </tr></tfoot>}
      </table>
    </div>
    {lista.length > VISIBLES && <button type="button" className="fv2-pildora mkv2-redes-ver" onClick={() => setTodas((x) => !x)}>{todas ? 'Ver menos' : `Ver todas (${numero(lista.length)})`}</button>}
  </div>
}

/* ---------------------------------------------------------------- La sección */

/**
 * items = publicaciones del mes con los filtros de la pantalla (país, marca, red, formato). leadsMes = leads de Redes
 * del mes (Prospekt). redGlobal = la red elegida arriba en la barra (si hay, el filtro propio no se muestra).
 */
export function RendimientoPublicaciones({ items, mes, meses = [], hoy, leadsMes, leadsListos, motivoLeads, redGlobal = '', detalleDe }) {
  const abrir = useDetalle()
  const [red, setRed] = useState('todas')
  const [orden, setOrden] = useState('leads')
  // 17/12/2026: con varios meses marcados, «Todos» compara los meses y cada botón deja ver uno solo.
  const lista = useMemo(() => [...new Set(meses.length ? meses : [mes])].sort(), [meses, mes])
  const varios = lista.length > 1
  const [mesVista, setMesVista] = useState('todos')
  const vista = varios && lista.includes(mesVista) ? mesVista : 'todos'
  const delMes = (x) => vista === 'todos' || String(x.fecha ?? '').startsWith(vista)
  const itemsVista = useMemo(() => items.filter(delMes), [items, vista]) // eslint-disable-line react-hooks/exhaustive-deps
  const leadsDeVista = useMemo(() => (leadsMes ?? []).filter(delMes), [leadsMes, vista]) // eslint-disable-line react-hooks/exhaustive-deps
  const redVista = redGlobal || red
  const conRed = useMemo(() => filtrarRed(itemsVista, redVista), [itemsVista, redVista])
  // Total de leads: con la red de la barra de arriba (o sin red) = los del mes exactos, igual que siempre; solo el filtro
  // propio de la sección usa los estimados a esa red.
  const leadsVista = useMemo(() => (leadsListos ? leadsDeRed(leadsDeVista, itemsVista, redGlobal ? 'todas' : red) : []), [leadsListos, leadsDeVista, itemsVista, redGlobal, red])
  const m = useMemo(() => ({ ...mejorDelMes(conRed, (id) => leadsDePublicacion(leadsMes, id).length, { hoy, totalLeads: leadsVista.length }), hoy }), [conRed, leadsMes, hoy, leadsVista])
  const ordenada = useMemo(() => ordenarPor(m.lista, orden), [m.lista, orden])
  const empate = useMemo(() => notaEmpate(ordenada, orden), [ordenada, orden])
  const tres = useMemo(() => top3(m.lista, orden), [m.lista, orden])
  const ganadoraId = m.ganadora && m.ganadora.leads > 0 ? m.ganadora.id : null
  // «¿Qué mes fue mejor?»: con todas las publicaciones de los meses marcados (con la red elegida).
  const porMes = useMemo(() => {
    if (!varios) return null
    const todas = mejorDelMes(filtrarRed(items, redVista), (id) => leadsDePublicacion(leadsMes, id).length, { hoy }).lista
    return resumenPorMes(todas, lista)
  }, [varios, items, redVista, leadsMes, hoy, lista])
  const maxLeadsMes = porMes ? Math.max(0, ...porMes.filas.map((f) => f.leads ?? 0)) : 0
  const nombreVista = vista === 'todos' ? textoMeses(lista) : nombreMes(vista)
  const deQue = !varios ? 'del mes' : vista === 'todos' ? `de los ${lista.length} meses` : `de ${nombreMes(vista).split(' ')[0].toLowerCase()}`

  return <Tarjeta titulo={`Rendimiento de publicaciones · ${varios ? nombreVista : nombreMes(mes)}`}
    sub={`Gana la que trajo más leads calificados (estimado); en empate, la de más clics.${varios ? ' Con varios meses: arriba, cuál mes fue mejor; tocá un mes para ver solo ese.' : ''} Clic en cualquier publicación para ver su detalle.`}
    acciones={<div className="mkv2-rp-filtros">
      {varios && <Segmentado etiqueta="Mes" opciones={[{ id: 'todos', etiqueta: 'Todos' }, ...lista.map((x) => ({ id: x, etiqueta: nombreMes(x).slice(0, 3) }))]} valor={vista} onElegir={setMesVista} />}
      {!redGlobal && <Segmentado etiqueta="Red" opciones={REDES_FILTRO} valor={red} onElegir={setRed} />}
      <Segmentado etiqueta="Ordenar por" opciones={ORDENES} valor={orden} onElegir={setOrden} />
    </div>}>
    {porMes && <div className="mkv2-rp-meses" aria-label="¿Qué mes fue mejor?" style={{ '--n': porMes.filas.length }}>
      {porMes.filas.map((f) => <div key={f.mes} role="button" tabIndex={0} className={`mkv2-rp-mes ${f.mes === porMes.ganador ? 'is-ganador' : ''} ${vista === f.mes ? 'is-activo' : ''}`}
        onClick={() => setMesVista(vista === f.mes ? 'todos' : f.mes)} onKeyDown={(e) => { if (e.key === 'Enter') setMesVista(vista === f.mes ? 'todos' : f.mes) }}
        data-tip={vista === f.mes ? 'Clic para volver a ver todos los meses' : 'Clic para ver solo este mes'}>
        <span className="mkv2-rp-mes-cabeza">{nombreMes(f.mes)}{f.mes === porMes.ganador && <em data-tip="El que trajo más leads (estimado); en empate, más clics">🏆 Mejor mes</em>}</span>
        {/* 17/12/2026 (Keily: «se mira muy cruda»): barra de leads contra el mejor mes y cada número en su cajita con ícono. */}
        {leadsListos && <span className="mkv2-rp-mes-barra" data-tip={`${numero(f.leads)} leads de ${numero(maxLeadsMes)} del mejor mes`}>
          <i style={{ width: `${maxLeadsMes ? (f.leads / maxLeadsMes) * 100 : 0}%` }} /></span>}
        <span className="mkv2-rp-mes-nums">
          <span className="is-leads" data-tip={NOTA_ESTIMADO}><i aria-hidden="true">🎯</i><b>{leadsListos ? numero(f.leads) : '—'}</b>leads</span>
          <span><i aria-hidden="true">📝</i><b>{numero(f.publicaciones)}</b>publicaciones</span>
          <span><i aria-hidden="true">👁</i><b>{numero(f.vistas)}</b>vistas</span>
          <span><i aria-hidden="true">🖱</i><b>{numero(f.clics)}</b>clics</span>
          <span data-tip="Clics ÷ vistas de Facebook × 100"><i aria-hidden="true">📈</i><b>{f.pctClic === null ? '—' : pct(f.pctClic)}</b>% clic</span>
          <span><i aria-hidden="true">👥</i><b>{numero(f.alcance)}</b>alcance</span>
        </span>
        {f.mejor ? <span className="mkv2-rp-mes-mejor mkv2-redes-clic" role="button" tabIndex={0}
          onClick={(e) => { e.stopPropagation(); abrir(detalleDe(f.mejor)) }} onKeyDown={(e) => { if (e.key === 'Enter') { e.stopPropagation(); abrir(detalleDe(f.mejor)) } }}>
          <Mini p={f.mejor} /><span><small>La mejor del mes</small><b data-tip={f.mejor.titulo}>{tituloLimpio(f.mejor.titulo)}</b></span>
        </span> : <span className="mkv2-rp-mes-mejor"><span><small>Sin publicaciones este mes</small></span></span>}
      </div>)}
    </div>}
    {!m.lista.length ? <p className="mkv2-redes-vacio is-gris">Sin publicaciones con estos filtros</p> : <>
      <div className="mkv2-rp-top3">
        <div className="mkv2-rp-top3-cabeza">
          <h3><Trophy size={15} aria-hidden="true" /> Top 3 {deQue}</h3>
          <span>{empate && <span className="mkv2-rp-empate">● {empate}</span>}{empate ? ' · ' : ''}clic para ver el detalle</span>
        </div>
        <div className="mkv2-rp-tops">
          {tres.map((p, i) => <TarjetaTop key={p.id} p={p} puesto={i + 1} esGanadora={p.id === ganadoraId} hoy={hoy}
            leadsListos={leadsListos} abrir={abrir} detalleDe={detalleDe} />)}
        </div>
        <div className="mkv2-rp-dests">
          {destacadas(m).map((d) => <Destacada key={d.id} d={d} leadsListos={leadsListos} abrir={abrir} detalleDe={detalleDe} soloIg={m.lista.every((p) => p.red === 'ig')} />)}
        </div>
      </div>
      <TodasPublicaciones key={`${orden}-${redVista}-${vista}`} m={m} ordenInicial={orden} hoy={hoy} leadsListos={leadsListos} motivoLeads={motivoLeads}
        totalLeads={leadsVista.length} abrir={abrir} detalleDe={detalleDe} varios={varios && vista === 'todos'} />
    </>}
  </Tarjeta>
}
