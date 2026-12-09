// Canales de marketing · Redes sociales · piezas del mockup_redes_v7 (reunión con el ingeniero y Eduardo, 08/12/2026):
//   TarjetasPais          → arriba del Resumen: Guatemala y El Salvador con leads calificados (grande), publicaciones,
//                           alcance y clics del mes.
//   TablaSemanal          → Publicaciones: «Publicaciones hechas por semana · meta 3 por marca» (reemplaza el calendario).
//   MejorPublicacion      → Publicaciones: «¿Qué publicación funcionó mejor este mes?».
//   DetallePublicaciones  → Publicaciones: «Detalle de cada publicación» (la tabla de siempre, ordenada por impacto).
// Los cálculos están en datos/ (tarjetasPais.js, publicacionesSemana.js, mejorPublicacion.js), probados con node --test.
import { useMemo, useState } from 'react'
import { ArrowDown, ArrowUpDown, ExternalLink } from 'lucide-react'
import { numero, pct } from '../../datos/calculos.js'
import { FORMATOS, MARCAS, nombreMes, PAISES, REDES, tituloLimpio } from '../../datos/redes.js'
import { detallePublicacion } from '../../datos/redesDetalle.js'
import { publicacionesDeColumna, tablaSemanal } from '../../datos/publicacionesSemana.js'
import { marcaRed, mejorDelMes, pctClic, porImpacto, recienPublicada, totalesDetalle } from '../../datos/mejorPublicacion.js'
import { Tarjeta } from '../mailing/piezas.jsx'
import { clicDetalle, useDetalle } from './Detalle.jsx'

const COLOR_PAIS = { GT: MARCAS.gt.color, SV: MARCAS.sv.color }
const MES_CORTO = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
const fechaCorta = (f) => `${String(f).slice(8, 10)}/${String(f).slice(5, 7)}`
/** Título corto para «La mejor en cada cosa» (como el mockup): así siempre se ven la marca y la red. */
const tituloCorto = (t) => { const x = tituloLimpio(t); return x.length > 32 ? `${x.slice(0, 30).trim()}…` : x }
const TEXTO_RECIEN = 'Recién publicada: Meta todavía no da todos sus números (puede tardar hasta 48 h).'

/** Etiqueta de la red (FB azul, IG rosa), como en el mockup. */
const Red = ({ red }) => <span className={`mkv2-v7-red is-${red}`}>{red === 'fb' ? 'FB' : 'IG'}</span>
const Punto = ({ marca }) => <span className="mkv2-redes-punto" style={{ background: MARCAS[marca]?.color }} />

/* ---------------------------------------------------------------- Tarjetas por país (Resumen) */

export function TarjetasPais({ tarjetas, leadsListos, motivoLeads, aviso }) {
  return <>
    <div className="mkv2-v7-paises" style={{ gridTemplateColumns: `repeat(${tarjetas.length}, minmax(0, 1fr))` }}>
      {tarjetas.map((t) => <section key={t.pais} className="mkv2-v7-pais" aria-label={t.nombre}>
        <div className="mkv2-v7-pais-cabeza"><span className="mkv2-v7-pais-punto" style={{ background: COLOR_PAIS[t.pais] }} />{t.nombre}
          {t.pais === 'SV' && <small>RED SV + DATA RED</small>}</div>
        <div className="mkv2-v7-pais-cifras">
          <div data-tip="Leads calificados de Prospekt con origen «PostIAlo Redes Sociales» (exactos), del país y mes">
            <span>Leads calificados</span>
            <b className="mkv2-v7-pais-leads">{leadsListos ? numero(t.leads) : <span className="mkv2-redes-por-conectar" data-tip={motivoLeads}>por conectar</span>}</b></div>
          <div data-tip="Publicaciones hechas en el mes: Facebook e Instagram cuentan por separado (sin historias)"><span>Publicaciones</span><b>{numero(t.publicaciones)}</b></div>
          <div data-tip="Suma del alcance de cada día de las cuentas del país (el mismo cálculo de la tarjeta Alcance): una persona puede contarse más de una vez">
            <span>Alcance</span><b>{t.alcance === null ? '—' : numero(t.alcance)}</b></div>
          <div data-tip="Clics de las publicaciones del mes. Instagram no da clics por publicación: solo cuentan los de Facebook"><span>Clics</span><b>{numero(t.clics)}</b></div>
        </div>
      </section>)}
    </div>
    {aviso && <p className="mkv2-v7-aviso" role="note">{aviso}</p>}
  </>
}

/* ---------------------------------------------------------------- Publicaciones hechas por semana */

function Celda({ col, flotante = false, onClick }) {
  if (!col) return <td><div className="mkv2-v7-celda is-futura"><span className="mkv2-v7-celda-num"><strong>—</strong></span><span>No aplica</span><small>Este mes no tiene días flotantes</small></div></td>
  const futura = col.resultado === 'futura'
  const clase = futura ? 'is-futura' : col.resultado === 'cumplio' ? 'is-cumplio' : col.resultado === 'falto' ? 'is-falto' : col.estado === 'en_curso' ? 'is-curso' : 'is-neutra'
  const estado = futura ? 'Todavía no llega'
    : flotante ? (col.resultado === 'cumplio' ? 'Cumplió' : col.estado === 'en_curso' ? 'Opcionales · en curso' : 'Opcionales')
      : col.resultado === 'cumplio' ? 'Cumplió' : col.resultado === 'falto' ? `Faltó ${col.faltan}` : `${col.faltan === 1 ? 'Le falta' : 'Le faltan'} ${col.faltan} esta semana`
  const abajo = flotante ? 'Opcionales' : futura ? `Acumulado debe ser ${col.metaAcumulada}` : `Acumulado ${col.acumulado} de ${col.metaAcumulada}`
  const contenido = <>
    <span className="mkv2-v7-celda-num"><strong>{futura ? '—' : numero(col.hechas)}</strong><span>de {col.meta}</span></span>
    <span className="mkv2-v7-celda-estado">{estado === 'Cumplió' && flotante && col.estado === 'en_curso' ? 'Cumplió · en curso' : estado}</span>
    <small>{abajo}</small>
  </>
  return <td>{futura || !onClick
    ? <div className={`mkv2-v7-celda ${clase}`}>{contenido}</div>
    : <button type="button" className={`mkv2-v7-celda ${clase}`} onClick={onClick} data-tip="Clic para ver sus publicaciones">{contenido}</button>}</td>
}

export function TablaSemanal({ items, mes, hoy, marcas, filtros, detalleDe = detallePublicacion }) {
  const abrir = useDetalle()
  const t = useMemo(() => tablaSemanal(items, mes, hoy, marcas), [items, mes, hoy, marcas])
  const mesCorto = MES_CORTO[Number(String(mes).slice(5, 7)) - 1] ?? ''
  const abrirCelda = (marca, desde, hasta, titulo) => {
    const pubs = publicacionesDeColumna(items, mes, marca, desde, hasta).sort((a, b) => a.fecha.localeCompare(b.fecha))
    abrir({ etiqueta: 'Publicaciones hechas', titulo: `${marca ? MARCAS[marca].corto : 'Todas las marcas'} · ${titulo} · ${numero(pubs.length)}`,
      chips: [`Días ${desde}–${hasta}`, nombreMes(mes)],
      bloques: [{ t: 'Publicaciones', vacio: 'No hubo publicaciones en esos días', filas: pubs.map((p) => ({ l: tituloLimpio(p.titulo), tip: p.titulo, v: fechaCorta(p.fecha),
        c: MARCAS[p.marca]?.color, sub: `${MARCAS[p.marca]?.corto} · ${REDES[p.red]} · ${FORMATOS[p.formato] ?? p.formato}`, ir: detalleDe(p) })) }],
      nota: 'Facebook e Instagram cuentan por separado: una pieza publicada en las dos redes son 2 publicaciones. Las historias no cuentan.' })
  }
  const hayFiltroRed = Boolean(filtros?.red)
  return <Tarjeta titulo={`Publicaciones hechas por semana · meta ${t.semanas[0].meta} por marca`}
    sub={`${t.semanas[0].meta} por semana (acumulado 3 · 6 · 9 · 12) + 2 flotantes = 14 al mes. Rojo = la semana terminó sin sus 3.${hayFiltroRed ? ` Solo ${REDES[filtros.red]}: la meta no cambia.` : ''}`}
    acciones={<div className="mkv2-v7-resumen">
      <div className={`mkv2-v7-caja ${t.atrasadas ? 'is-rojo' : ''}`}><b>{t.atrasadas} de {t.filas.length}</b><span>{t.filas.length === 1 ? 'marca atrasada' : 'marcas atrasadas'}</span></div>
      <div className="mkv2-v7-caja"><b>{numero(t.todas.hechas)} <small>de {numero(t.todas.meta)}</small></b><span>hechas en el mes</span></div>
    </div>}>
    <div className="fv2-tabla-caja mkv2-v7-scroll">
      <table className="fv2-tabla mkv2-tabla mkv2-v7-semanas">
        <thead><tr>
          <th scope="col">Marca</th>
          {t.semanas.map((s) => <th scope="col" key={s.n} className={s.estado === 'en_curso' ? 'is-hoy' : ''}>
            <span>Semana {s.n}{s.estado === 'en_curso' ? ' · hoy' : ''}</span><small>{s.desde} – {s.hasta} {mesCorto} · meta {s.meta}</small></th>)}
          <th scope="col" className={t.flotantes?.estado === 'en_curso' ? 'is-hoy' : ''}><span>Flotantes{t.flotantes?.estado === 'en_curso' ? ' · hoy' : ''}</span>
            <small>{t.flotantes ? `${t.flotantes.desde} – ${t.flotantes.hasta} ${mesCorto} · meta ${t.flotantes.meta}` : 'sin días flotantes'}</small></th>
          <th scope="col" className="num">Mes</th>
        </tr></thead>
        <tbody>
          {t.filas.map((f) => <tr key={f.marca}>
            <th scope="row"><span className="mkv2-v7-marca"><b><Punto marca={f.marca} />{MARCAS[f.marca].corto}</b><small>{PAISES[MARCAS[f.marca].pais]}</small>
              <em className={f.atrasada ? 'is-rojo' : 'is-verde'} data-tip={f.atrasada ? 'El acumulado de las semanas terminadas está por debajo de 3 · 6 · 9 · 12' : 'El acumulado de las semanas terminadas cumple la meta'}>{f.atrasada ? 'Atrasada' : 'Al día'}</em></span></th>
            {f.semanas.map((s) => <Celda key={s.n} col={s} onClick={() => abrirCelda(f.marca, s.desde, s.hasta, `Semana ${s.n}`)} />)}
            <Celda col={f.flotantes} flotante onClick={f.flotantes ? () => abrirCelda(f.marca, f.flotantes.desde, f.flotantes.hasta, 'Flotantes') : undefined} />
            <td className="num"><div className="mkv2-v7-mes">
              <b>{numero(f.hechas)}<small> / {f.meta}</small></b>
              <span className="mkv2-v7-barra"><i className={f.atrasada ? 'is-rojo' : ''} style={{ width: `${Math.min(100, (f.hechas / f.meta) * 100)}%` }} /></span>
              <small>{f.faltan ? `Faltan ${numero(f.faltan)} en el mes` : 'Meta del mes cumplida'}</small>
            </div></td>
          </tr>)}
        </tbody>
        <tfoot><tr>
          <td>Todas</td>
          {t.todas.semanas.map((s, i) => <td key={i} className="mkv2-v7-total">{s ? `${numero(s.hechas)} de ${numero(s.meta)}` : '—'}</td>)}
          <td className="mkv2-v7-total">{t.todas.flotantes ? `${numero(t.todas.flotantes.hechas)} de ${numero(t.todas.flotantes.meta)}` : '—'}</td>
          <td className="num">{numero(t.todas.hechas)} de {numero(t.todas.meta)}</td>
        </tr></tfoot>
      </table>
    </div>
    <p className="mkv2-nota">Verde = cumplió · rojo = faltó · ámbar = semana en curso que aún no llega. Solo publicaciones hechas (Marketing no programa); Facebook e Instagram cuentan por separado, sin historias. Clic en una semana = sus publicaciones.</p>
  </Tarjeta>
}

/* ---------------------------------------------------------------- ¿Qué publicación funcionó mejor? */

const Cosa = ({ titulo, p, valor, rojo, extra, abrir, detalleDe }) => <div className={`mkv2-v7-cosa ${p ? 'mkv2-redes-clic' : ''}`} {...(p ? clicDetalle(abrir, () => detalleDe(p)) : {})}>
  <span><small>{titulo}</small><b data-tip={p?.titulo}>{p ? `${tituloCorto(p.titulo)} · ${marcaRed(p)}${extra ? ` · ${extra}` : ''}` : 'Sin datos todavía'}</b></span>
  <strong className={rojo ? 'is-rojo' : ''}>{p ? valor : '—'}</strong>
</div>

export function MejorPublicacion({ m, leadsListos, abrirPub, detalleDe = detallePublicacion }) {
  const abrir = useDetalle()
  const g = m.ganadora
  return <Tarjeta titulo="¿Qué publicación funcionó mejor este mes?" sub="Gana la que trajo más leads calificados; en empate, la de más clics.">
    {!g ? <p className="mkv2-redes-vacio is-gris">Sin publicaciones con estos filtros</p> : <>
      <div className="mkv2-v7-mejor">
        <div className="mkv2-v7-uno mkv2-redes-clic" {...clicDetalle(abrir, () => detalleDe(g))}>
          <span className="mkv2-v7-medalla">#1 del mes</span>
          <b className="mkv2-v7-uno-titulo" data-tip={g.titulo}>{tituloLimpio(g.titulo)}</b>
          <span className="mkv2-v7-uno-meta"><Punto marca={g.marca} />{MARCAS[g.marca]?.corto}<Red red={g.red} />{fechaCorta(g.fecha)} · {FORMATOS[g.formato] ?? g.formato}</span>
          <div className="mkv2-v7-uno-cifras">
            <div><strong>{leadsListos ? numero(g.leads) : '—'}</strong><small>leads calificados</small></div>
            <div><b>{numero(g.vistas ?? 0)}</b><small>vistas</small></div>
            <div><b>{numero(g.alcance ?? 0)}</b><small>alcance</small></div>
            <div><b>{g.red === 'ig' ? '—' : numero(g.clics ?? 0)}</b><small>{g.clics === 1 ? 'clic' : 'clics'}</small></div>
          </div>
          <span className="mkv2-v7-uno-frase">{leadsListos ? m.frase : 'Leads de Prospekt por conectar: se ordena por clics.'}</span>
        </div>
        <div className="mkv2-v7-cosas">
          <span className="mkv2-v7-etiqueta">La mejor en cada cosa</span>
          <Cosa titulo="Más clics" p={m.masClics} valor={numero(m.masClics?.clics)} abrir={abrir} detalleDe={detalleDe} />
          <Cosa titulo="Más alcance" p={m.masAlcance} valor={numero(m.masAlcance?.alcance)} abrir={abrir} detalleDe={detalleDe} />
          <Cosa titulo="Más interacciones" p={m.masInteracciones} valor={numero(m.masInteracciones?.interacciones)} abrir={abrir} detalleDe={detalleDe} />
          <Cosa titulo="Peor resultado" p={m.peor} valor={numero(m.peor?.leads)} rojo abrir={abrir} detalleDe={detalleDe}
            extra={m.peor ? `${numero(m.peor.alcance)} de alcance, ${numero(m.peor.leads)} ${m.peor.leads === 1 ? 'lead' : 'leads'}` : ''} />
        </div>
      </div>
      <span className="mkv2-v7-etiqueta">Leads calificados por publicación{leadsListos ? ' (estimado)' : ''}</span>
      <div className="mkv2-v7-barras">
        {m.lista.slice(0, 8).map((p, i) => <div key={p.id} className="mkv2-v7-barra-fila mkv2-redes-clic" role="button" tabIndex={0} onClick={() => abrirPub(p)} onKeyDown={(e) => { if (e.key === 'Enter') abrirPub(p) }}>
          <span className={`mkv2-v7-pos ${i === 0 ? 'is-oro' : ''}`}>{i + 1}</span>
          <span className="mkv2-v7-barra-t"><b data-tip={p.titulo}>{tituloLimpio(p.titulo)}</b><small><Punto marca={p.marca} />{marcaRed(p)}</small></span>
          <span className="mkv2-v7-barra-g"><i className={i === 0 ? 'is-fuerte' : ''} style={{ width: `${m.maxLeads ? (p.leads / m.maxLeads) * 100 : 0}%` }} /></span>
          <span className={`mkv2-v7-barra-v ${p.leads ? '' : 'is-cero'}`}>{leadsListos ? numero(p.leads) : '—'}</span>
        </div>)}
      </div>
      {m.lista.length > 8 && <p className="mkv2-nota">Las 8 primeras de {numero(m.lista.length)}; todas están en «Detalle de cada publicación».</p>}
    </>}
  </Tarjeta>
}

/* ---------------------------------------------------------------- Detalle de cada publicación */

const VISIBLES = 10
const COLS = [
  { id: 'vistas', label: 'Vistas (aperturas)', tip: 'En redes no hay aperturas como en el correo: lo equivalente son las vistas (veces que se vio la publicación)' },
  { id: 'clics', label: 'Clics', tip: 'Instagram no da clics por publicación' },
  { id: 'pctClic', label: '% clic', tip: 'Clics ÷ vistas × 100: de cada 100 que la vieron, cuántos hicieron clic (solo Facebook)' },
  { id: 'leads', label: 'Leads calificados', tip: 'Leads estimados: los de su país en los 7 días siguientes, si fue la publicación más reciente (las del mismo día comparten sus leads)' },
  { id: 'alcance', label: 'Alcance', tenue: true }, { id: 'interacciones', label: 'Interacc.', tenue: true },
]

export function DetallePublicaciones({ m, hoy, leadsListos, motivoLeads, abrirPub }) {
  const [orden, setOrden] = useState('impacto')
  const [todas, setTodas] = useState(false)
  const lista = useMemo(() => (orden === 'impacto' ? m.lista
    : [...m.lista].sort((a, b) => (Number(orden === 'pctClic' ? pctClic(b) : b[orden]) || 0) - (Number(orden === 'pctClic' ? pctClic(a) : a[orden]) || 0) || porImpacto(a, b))), [m.lista, orden])
  const total = useMemo(() => totalesDetalle(m.lista, m.totalLeads), [m.lista, m.totalLeads])
  const visibles = todas ? lista : lista.slice(0, VISIBLES)
  return <Tarjeta titulo="Detalle de cada publicación"
    sub={orden === 'impacto' ? 'De la que más leads calificados trajo a la que menos; en empate, la de más clics. Clic en una fila para ver el detalle.' : `Ordenada por ${COLS.find((c) => c.id === orden)?.label.toLowerCase()} · clic en «#» para volver al orden por impacto.`}
    acciones={<span className="mkv2-v7-cuenta">{numero(visibles.length)} de {numero(lista.length)} publicaciones</span>}>
    <div className="fv2-tabla-caja mkv2-v7-scroll">
      <table className="fv2-tabla mkv2-tabla mkv2-v7-detalle">
        <thead><tr>
          <th scope="col"><button type="button" className={`mkv2-orden ${orden === 'impacto' ? 'is-activa' : ''}`} onClick={() => setOrden('impacto')} data-tip="Ordenar por impacto">#</button></th>
          <th scope="col">Publicación</th>
          {COLS.map((c) => {
            const Flecha = orden === c.id ? ArrowDown : ArrowUpDown
            return <th key={c.id} scope="col" className={`num ${c.id === 'leads' ? 'mkv2-v7-th-leads' : ''} ${c.tenue ? 'mkv2-v7-tenue' : ''}`} data-tip={c.tip} aria-sort={orden === c.id ? 'descending' : undefined}>
              <button type="button" className={`mkv2-orden ${orden === c.id ? 'is-activa' : ''}`} onClick={() => setOrden(c.id)}>{c.label}<Flecha size={12} aria-hidden="true" /></button></th>
          })}
        </tr></thead>
        <tbody>
          {visibles.map((p, i) => <tr key={p.id} className="mkv2-redes-clic" tabIndex={0} onClick={(e) => { if (!e.target.closest('a')) abrirPub(p) }} onKeyDown={(e) => { if (e.key === 'Enter') abrirPub(p) }}>
            <td><span className={`mkv2-v7-pos-circulo ${i === 0 && orden === 'impacto' ? 'is-oro' : ''}`}>{i + 1}</span></td>
            <td className="mkv2-v7-pub"><b data-tip={p.titulo}>{tituloLimpio(p.titulo)}</b>
              <span className="mkv2-v7-pub-meta"><span><Punto marca={p.marca} />{MARCAS[p.marca]?.corto}</span><Red red={p.red} />
                <span data-tip={p.hora != null ? `Hora de Guatemala/El Salvador: ${String(p.hora).padStart(2, '0')}:00` : undefined}>{fechaCorta(p.fecha)}</span>
                {p.mejorDeMarca && <em className="mkv2-v7-mejor-de">Mejor de {MARCAS[p.marca]?.corto}</em>}
                {recienPublicada(p, hoy) && <em className="mkv2-v7-recien" data-tip={TEXTO_RECIEN}>Recién publicada</em>}
                {p.enlace && <a className="mkv2-redes-enlace" href={p.enlace} target="_blank" rel="noopener noreferrer" aria-label="Ver la publicación"><ExternalLink size={12} /></a>}</span></td>
            <td className="num">{p.vistas ? numero(p.vistas) : '—'}</td>
            <td className="num" data-tip={p.red === 'ig' ? 'Instagram no da clics por publicación' : undefined}>{p.red === 'ig' || p.clics == null ? '—' : numero(p.clics)}</td>
            <td className="num">{pctClic(p) === null ? '—' : pct(pctClic(p))}</td>
            <td className="num"><span className="mkv2-v7-leads">
              {leadsListos ? <><span className="mkv2-v7-barra is-chica"><i className="is-leads" style={{ width: `${m.maxLeads ? (p.leads / m.maxLeads) * 100 : 0}%` }} /></span>
                <b className={p.leads ? '' : 'is-cero'}>{numero(p.leads)}</b></> : <span className="mkv2-redes-por-conectar" data-tip={motivoLeads}>por conectar</span>}</span></td>
            <td className="num mkv2-v7-tenue">{p.alcance ? numero(p.alcance) : '—'}</td>
            <td className="num mkv2-v7-tenue">{p.interacciones ? numero(p.interacciones) : '—'}</td>
          </tr>)}
          {!lista.length && <tr><td colSpan={8} className="fv2-tabla-vacia">Sin publicaciones con estos filtros</td></tr>}
        </tbody>
        {lista.length > 0 && <tfoot><tr className="mkv2-v7-total-fila">
          <td /><td><b>Total del mes</b> <small className="fv2-tenue">{numero(lista.length)} publicaciones</small></td>
          <td className="num"><b>{numero(total.vistas)}</b></td><td className="num"><b>{numero(total.clics)}</b></td>
          <td className="num"><b>{total.pctClic === null ? '—' : pct(total.pctClic)}</b></td>
          <td className="num" data-tip="Leads calificados de Redes del mes según Prospekt (exactos). No es la suma de la columna: las publicaciones del mismo día comparten sus leads."><b className="mkv2-v7-total-leads">{leadsListos ? numero(total.leads) : '—'}</b></td>
          <td className="num mkv2-v7-tenue">{numero(total.alcance)}</td><td className="num mkv2-v7-tenue">{numero(total.interacciones)}</td>
        </tr></tfoot>}
      </table>
    </div>
    {lista.length > VISIBLES && <button type="button" className="fv2-pildora mkv2-redes-ver" onClick={() => setTodas((x) => !x)}>{todas ? 'Ver menos' : `Ver las ${numero(lista.length)} publicaciones`}</button>}
  </Tarjeta>
}
