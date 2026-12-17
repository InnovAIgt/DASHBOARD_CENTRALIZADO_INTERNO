// Canales de marketing · Redes sociales · VENTANA DE DETALLE (mockup_redes_completo): al hacer clic en una tarjeta,
// fila, barra, plataforma, marca, publicación o grupo de edad se abre una ventana al centro con su detalle. Se cierra
// con X, Esc o clic afuera. Dentro se puede ir a otro detalle (por ejemplo, de la lista de leads a la ficha de un
// cliente) y volver con «‹ Volver».
//
// Un detalle es un objeto con datos (lo arman las funciones de datos/redesDetalle.js):
//   { etiqueta, titulo, chips: [texto], kpis: [{t, v, c, sub}], bloques: [{t, filas: [{l, v, n, c, sub, ir}]}],
//     tabla: {columnas: [texto], filas: [{celdas: [nodo], ir}]}, nota, acciones: [{texto, alHacer}],
//     sub (línea bajo el título), cuerpo (contenido propio, por ejemplo la ventana de una segmentación; si es una
//     función, recibe { ir } para abrir otro detalle con «Volver»), ancho, pie }
// «ir» = otro detalle que se abre al hacer clic (con «Volver»).
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { AlertasCalidad, CalidadGrafica } from './CalidadMensajes.jsx'

const Contexto = createContext({ abrir: () => {} })

/** Envuelve la pantalla de Redes: guarda la pila de detalles abiertos y dibuja la ventana. */
export function ProveedorDetalle({ children }) {
  const [pila, setPila] = useState([])
  const abrir = useCallback((d) => setPila(d ? [d] : []), [])
  const ir = useCallback((d) => setPila((p) => [...p, d]), [])
  const volver = useCallback(() => setPila((p) => p.slice(0, -1)), [])
  const cerrar = useCallback(() => setPila([]), [])
  const valor = useMemo(() => ({ abrir }), [abrir])
  return <Contexto.Provider value={valor}>
    {children}
    {pila.length > 0 && <VentanaDetalle d={pila.at(-1)} puedeVolver={pila.length > 1} onVolver={volver} onIr={ir} onCerrar={cerrar} />}
  </Contexto.Provider>
}

/** abrir(detalle): abre la ventana con ese detalle. */
export const useDetalle = () => useContext(Contexto).abrir

/**
 * Props para que un elemento abra un detalle con clic o con Enter/Espacio (accesible). No trae className: el elemento
 * agrega «mkv2-redes-clic» a sus propias clases.
 */
export function clicDetalle(abrir, armar) {
  return {
    role: 'button', tabIndex: 0,
    onClick: (e) => { e.stopPropagation(); abrir(armar()) },
    onKeyDown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); abrir(armar()) } },
  }
}

/**
 * Gráficas de las ventanas de detalle (16/12/2026, David pidió menos barras): un bloque con «grafica» se dibuja como
 * dona (reparto), columnas (pocas categorías en orden), línea (día a día) o lista de publicaciones (las que se analizan).
 * Usa las mismas filas {l, v, n, c, sub, tip, ir} que las barras.
 */
const DIAS_SEMANA = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']
const DIA_LARGO = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo']
const nSemana = (fecha) => (new Date(`${fecha}T12:00:00`).getDay() + 6) % 7
const fmt = (v) => Math.round(v).toLocaleString('en-US')

/** Calendario del mes (17/12/2026): cada día con su alcance, color contra el promedio y sus publicaciones. */
function Calendario({ filas }) {
  const prom = filas.reduce((s, f) => s + f.n, 0) / Math.max(1, filas.length)
  const mejor = filas.find((f) => f.destacado) ?? filas[0]
  const conPub = filas.filter((f) => f.pubs > 0), sinPub = filas.filter((f) => !f.pubs)
  const media = (q) => q.reduce((s, f) => s + f.n, 0) / Math.max(1, q.length)
  const dif = conPub.length && sinPub.length && media(sinPub) > 0 ? (media(conPub) / media(sinPub) - 1) * 100 : null
  const porDia = DIAS_SEMANA.map((_, i) => { const q = filas.filter((f) => nSemana(f.fecha) === i); return q.length ? media(q) : 0 })
  const diaTop = porDia.indexOf(Math.max(...porDia))
  const nivel = (v) => (v >= prom * 1.25 ? 'is-alto' : v >= prom ? 'is-arriba' : v >= prom * 0.75 ? 'is-abajo' : 'is-bajo')
  const vacios = filas.length ? nSemana(filas[0].fecha) : 0
  return <div className="mkv2-det-cal">
    <div className="mkv2-det-cal-lectura">
      <span className="is-oro">🏆 Mejor día: <b>{DIA_LARGO[nSemana(mejor.fecha)]} {mejor.l}</b> · {fmt(mejor.n)} personas</span>
      <span>📊 Promedio: <b>{fmt(prom)}</b> por día</span>
      <span>📅 Los <b>{DIA_LARGO[diaTop]}</b> son los que más alcanzan</span>
      {dif !== null && <span className={dif >= 0 ? 'is-bien' : 'is-mal'}>📝 Los días con publicación alcanzan <b>{dif >= 0 ? `${Math.round(dif)} % más` : `${Math.round(-dif)} % menos`}</b> que los días sin publicar</span>}
    </div>
    <div className="mkv2-det-cal-grid" role="grid" aria-label="Alcance de cada día del mes">
      {DIAS_SEMANA.map((d, i) => <span key={d} className={`mkv2-det-cal-cab ${i === diaTop ? 'is-top' : ''}`}>{d}</span>)}
      {Array.from({ length: vacios }, (_, i) => <span key={`v${i}`} />)}
      {filas.map((f, i) => <span key={f.fecha} role="gridcell" className={`mkv2-det-cal-dia ${nivel(f.n)} ${f.destacado ? 'is-mejor' : ''}`} style={{ animationDelay: `${i * 18}ms` }}
        data-tip={`${DIA_LARGO[nSemana(f.fecha)]} ${f.l}: ${fmt(f.n)} personas (${f.n >= prom ? '+' : ''}${Math.round((f.n / prom - 1) * 100)} % contra el promedio)${f.pubs ? ` · ${f.pubs} ${f.pubs === 1 ? 'publicación' : 'publicaciones'}` : ' · sin publicaciones'}`}>
        <small>{f.fecha.slice(8, 10)}{f.destacado ? ' 🏆' : ''}</small>
        <b>{fmt(f.n)}</b>
        {f.pubs > 0 && <em>📝 {f.pubs}</em>}
      </span>)}
    </div>
    <div className="mkv2-det-cal-ley">
      <span><i className="is-alto" />Muy arriba del promedio</span><span><i className="is-arriba" />Arriba</span>
      <span><i className="is-abajo" />Abajo</span><span><i className="is-bajo" />Muy abajo</span><span>📝 = publicaciones ese día</span>
    </div>
  </div>
}

function GraficaBloque({ b, onIr }) {
  const filas = b.filas
  const tot = filas.reduce((x, f) => x + (Number(f.n) || 0), 0) || 1
  const max = Math.max(1, ...filas.map((f) => Number(f.n) || 0))
  const clic = (f) => (f.ir ? { role: 'button', tabIndex: 0, onClick: () => onIr(f.ir), onKeyDown: (e) => { if (e.key === 'Enter') onIr(f.ir) } } : {})
  if (b.grafica === 'dona') {
    let acum = 0
    const arcos = filas.map((f) => { const ini = acum; acum += (Number(f.n) || 0) / tot; return { f, ini, fin: acum } })
    const punto = (t, r) => [60 + r * Math.sin(2 * Math.PI * t), 60 - r * Math.cos(2 * Math.PI * t)]
    const arco = (a) => { const [x1, y1] = punto(a.ini, 50), [x2, y2] = punto(Math.min(a.fin, a.ini + 0.9999), 50); return `M ${x1} ${y1} A 50 50 0 ${a.fin - a.ini > 0.5 ? 1 : 0} 1 ${x2} ${y2}` }
    return <div className="mkv2-det-dona">
      <svg viewBox="0 0 120 120" role="img" aria-label={b.t}>
        <circle cx="60" cy="60" r="50" fill="none" stroke="rgba(255,255,255,.05)" strokeWidth="16" />
        <defs><filter id="mkv2-det-brillo" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.4" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter></defs>
        <circle cx="60" cy="60" r="38" fill="rgba(255,255,255,.025)" />
        {arcos.map((a, i) => <path key={i} d={arco(a)} fill="none" stroke={a.f.c} strokeWidth="14" strokeLinecap="round" filter="url(#mkv2-det-brillo)" className="mkv2-det-dona-arco" style={{ animationDelay: `${i * 120}ms` }}><title>{`${a.f.l}: ${a.f.v}`}</title></path>)}
        <text x="60" y="58" textAnchor="middle" className="mkv2-det-dona-num">{b.centro ?? ''}</text>
        <text x="60" y="73" textAnchor="middle" className="mkv2-det-dona-sub">{b.centroSub ?? ''}</text>
      </svg>
      <div className="mkv2-det-dona-ley">{filas.map((f, i) => <div key={i} className={f.ir ? 'mkv2-redes-clic' : ''} {...clic(f)} style={{ '--c': f.c }}>
        <i /><span className="mkv2-una-linea" data-tip={f.tip ?? f.l}>{f.l}{f.sub && <small>{f.sub}</small>}</span><b>{f.v}</b>
        <em className="mkv2-det-dona-parte"><u style={{ width: `${((Number(f.n) || 0) / tot) * 100}%` }} /></em></div>)}</div>
    </div>
  }
  if (b.grafica === 'columnas') {
    const mayor = filas.reduce((m, f) => ((Number(f.n) || 0) > (Number(m?.n) || 0) ? f : m), null)
    return <div className="mkv2-det-cols">
      {filas.map((f, i) => <div key={i} className={`mkv2-det-col ${f.ir ? 'mkv2-redes-clic' : ''} ${f === mayor ? 'is-mayor' : ''}`} {...clic(f)} data-tip={`${f.l}: ${f.v}`} style={{ '--c': f.c }}>
        <b>{f === mayor && '★ '}{f.v}</b><span><i style={{ height: `${Math.max(3, ((Number(f.n) || 0) / max) * 100)}%`, animationDelay: `${i * 80}ms` }} /></span><small className="mkv2-una-linea">{f.l}</small></div>)}
    </div>
  }
  // Puntos contra la meta (17/12/2026): cada campaña es un punto sobre una regla; a la izquierda de la línea = más barata
  // que la meta (verde), a la derecha = más cara (ámbar/rojo). Se ve de un vistazo quién cumple.
  if (b.grafica === 'meta') {
    const tope = Math.max(...filas.map((f) => Number(f.n) || 0), b.meta ?? 0) * 1.12 || 1
    const x = (v) => `${((Number(v) || 0) / tope) * 100}%`
    return <div className="mkv2-det-meta">
      {filas.map((f, i) => {
        const bien = b.meta ? (Number(f.n) || 0) <= b.meta : null
        return <div key={i} className={`mkv2-det-meta-fila ${f.ir ? 'mkv2-redes-clic' : ''}`} {...clic(f)} data-tip={`${f.l}\n${f.v}${f.sub ? `\n${f.sub}` : ''}`}>
          <span className="mkv2-det-meta-nom"><b className="mkv2-una-linea">{f.l}</b><small>{f.sub}</small></span>
          <span className="mkv2-det-meta-regla">
            {b.meta ? <i className="mkv2-det-meta-marca" style={{ left: x(b.meta) }}>{i === 0 && <span>meta {b.metaTxt}</span>}</i> : null}
            <i className="mkv2-det-meta-tallo" style={{ width: x(f.n), background: `linear-gradient(90deg, transparent, ${f.c})` }} />
            <i className={`mkv2-det-meta-punto ${bien === true ? 'is-bien' : bien === false ? 'is-mal' : ''}`} style={{ left: x(f.n), '--c': f.c, animationDelay: `${i * 90}ms` }} />
          </span>
          <b className={`mkv2-det-meta-v ${bien === true ? 'is-bien' : bien === false ? 'is-mal' : ''}`}>{f.v}</b>
        </div>
      })}
    </div>
  }
  if (b.grafica === 'calendario') return <Calendario filas={filas} />
  // 17/12/2026: calidad de los mensajes (ventana «Mensajes»): gráfica interactiva y alertas en tarjetas.
  if (b.grafica === 'calidad') return <CalidadGrafica calidad={b.calidad} mesEnCurso={b.mesEnCurso} />
  if (b.grafica === 'alertas') return <AlertasCalidad filas={filas} />
  if (b.grafica === 'linea') {
    const W = 600, H = 150, n = filas.length
    const x = (i) => (n < 2 ? W / 2 : 8 + (i / (n - 1)) * (W - 16)), y = (v) => H - 18 - ((Number(v) || 0) / max) * (H - 34)
    const linea = filas.map((f, i) => `${i ? 'L' : 'M'} ${x(i).toFixed(1)} ${y(f.n).toFixed(1)}`).join(' ')
    const prom = tot / Math.max(1, n)
    const color = b.color ?? '#2fb8c4'
    return <div className="mkv2-det-linea">
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label={b.t}>
        <defs><linearGradient id={`g-${b.t.length}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={color} stopOpacity=".45" /><stop offset="1" stopColor={color} stopOpacity="0" /></linearGradient></defs>
        <line x1="0" x2={W} y1={y(prom)} y2={y(prom)} className="mkv2-det-linea-prom" />
        <path d={`${linea} L ${x(n - 1)} ${H - 18} L ${x(0)} ${H - 18} Z`} fill={`url(#g-${b.t.length})`} />
        <path d={linea} fill="none" stroke={color} strokeWidth="2.5" className="mkv2-det-linea-trazo" vectorEffect="non-scaling-stroke" />
        {filas.map((f, i) => <circle key={i} cx={x(i)} cy={y(f.n)} r={f.destacado ? 5 : 3} fill={f.destacado ? '#f0c341' : color} vectorEffect="non-scaling-stroke"><title>{`${f.l}: ${f.v}`}</title></circle>)}
      </svg>
      <div className="mkv2-det-linea-eje">{filas.map((f, i) => <span key={i}>{i % Math.ceil(n / 10) === 0 ? f.l : ''}</span>)}</div>
      {b.leyenda && <p className="mkv2-det-linea-ley">{b.leyenda}</p>}
    </div>
  }
  // 17/12/2026: galería de publicaciones (imagen + cada métrica en verde/rojo contra el promedio del grupo).
  if (b.grafica === 'galeria') return <>
    <div className="mkv2-det-gal">
      {filas.map((f, i) => <article key={i} className={`mkv2-det-gal-pub ${f.ir ? 'mkv2-redes-clic' : ''}`} style={{ '--c': f.c, animationDelay: `${Math.min(i, 12) * 40}ms` }} {...clic(f)}>
        <span className="mkv2-det-gal-img">
          {f.img ? <img src={f.img} alt="" loading="lazy" referrerPolicy="no-referrer" onError={(e) => { e.currentTarget.style.display = 'none' }} /> : null}
          <small>Sin imagen</small>
          <em className={`mkv2-det-gal-puesto ${f.puesto <= 3 ? `is-${f.puesto}` : ''}`}>{f.puesto}</em>
          <span className={`mkv2-rp-red-chip is-${f.red}`}>{f.red === 'fb' ? 'f' : 'IG'}</span>
          {f.puntaje != null && <b className={`mkv2-det-gal-nota ${f.puntaje >= 100 ? 'is-arriba' : 'is-abajo'}`} data-tip="100 = igual al promedio (alcance, interacciones y tasa)">{f.puntaje}</b>}
        </span>
        <span className="mkv2-det-gal-cuerpo">
          <b className="mkv2-det-gal-t" data-tip={f.tip ?? f.l}>{f.l}</b>
          <small>{f.sub}</small>
          <span className="mkv2-det-gal-mets">{(f.metricas ?? []).map((m) => <span key={m.t} className={`is-${m.nivel}`} data-tip={m.tip}><small>{m.t}</small><b>{m.v}</b></span>)}</span>
        </span>
      </article>)}
      {!filas.length && <p className="mkv2-nota">{b.vacio ?? 'Sin publicaciones'}</p>}
    </div>
    {filas.length > 0 && <p className="mkv2-det-gal-ley"><span><i className="is-alto" />muy arriba del promedio</span><span><i className="is-arriba" />arriba</span><span><i className="is-abajo" />abajo</span><span><i className="is-bajo" />muy abajo</span><span>El número grande = puntaje (100 = promedio)</span></p>}
  </>
  if (b.grafica === 'pubs') return <div className="mkv2-det-pubs">
    <div className="mkv2-det-pubs-cab"><span>#</span><span>{b.cabecera ?? 'Publicación'}</span>{(b.columnas ?? []).map((c) => <span key={c} className="num">{c}</span>)}</div>
    {filas.map((f, i) => <div key={i} className={`mkv2-det-pub ${f.ir ? 'mkv2-redes-clic' : ''}`} {...clic(f)}>
      <span className="mkv2-det-pub-n">{i + 1}</span>
      <span className="mkv2-det-pub-t"><i style={{ background: f.c }} /><span><b className="mkv2-una-linea" data-tip={f.tip ?? f.l}>{f.l}</b><small>{f.sub}</small></span></span>
      {(f.cols ?? []).map((c, j) => <span key={j} className="num">{j === 0 ? <><em className="mkv2-det-pub-barra"><i style={{ width: `${((Number(f.n) || 0) / max) * 100}%`, background: f.c }} /></em>{c}</> : c}</span>)}
    </div>)}
  </div>
  return null
}

export function VentanaDetalle({ d, puedeVolver, onVolver, onIr, onCerrar }) {
  const caja = useRef(null)
  useEffect(() => {
    const tecla = (e) => { if (e.key === 'Escape') onCerrar() }
    document.addEventListener('keydown', tecla)
    caja.current?.focus()
    return () => document.removeEventListener('keydown', tecla)
  }, [onCerrar, d])
  const maxDe = (filas) => Math.max(1, ...filas.map((f) => Number(f.n) || 0))
  return <div className="mkv2-modal-fondo" onMouseDown={(e) => { if (e.target === e.currentTarget) onCerrar() }}>
    <div className={`mkv2-modal mkv2-redes-det ${d.ancho ? 'is-ancha' : ''}`} role="dialog" aria-modal="true" aria-labelledby="mkv2-redes-det-titulo" tabIndex={-1} ref={caja}>
      <div className="mkv2-modal-cabeza">
        <div className="mkv2-redes-det-cabeza">
          {puedeVolver && <button type="button" className="mkv2-redes-det-volver" onClick={onVolver}>‹ Volver</button>}
          {d.etiqueta && <span className="mkv2-redes-det-etiqueta">{d.etiqueta}</span>}
          <h3 id="mkv2-redes-det-titulo">{d.titulo}</h3>
          {d.sub && <p className="mkv2-redes-det-sub">{d.sub}</p>}
          {d.chips?.length > 0 && <div className="mkv2-seg-chips is-det">{d.chips.filter(Boolean).map((c) => <span key={c} className="mkv2-seg-chip">{c}</span>)}</div>}
        </div>
        <button type="button" className="mkv2-redes-det-cerrar" onClick={onCerrar} aria-label="Cerrar"><X size={15} /></button>
      </div>
      {d.imagen?.src && <figure className="mkv2-redes-det-anuncio">
        <img src={d.imagen.src} alt="Vista previa del anuncio" loading="lazy" referrerPolicy="no-referrer" onError={(e) => { e.currentTarget.closest('figure').style.display = 'none' }} />
        <figcaption><b>El anuncio</b><small>Imagen del anuncio que más gastó en esta campaña</small>
          {d.imagen.enlace && <a className="fv2-pildora" href={d.imagen.enlace} target="_blank" rel="noopener noreferrer">Ver el anuncio en Facebook ↗</a>}</figcaption>
      </figure>}
      {typeof d.cuerpo === 'function' ? d.cuerpo({ ir: onIr }) : d.cuerpo}
      {d.kpis?.length > 0 && <div className="mkv2-redes-det-kpis">
        {d.kpis.map((k) => <div key={k.t} className={`mkv2-redes-det-kpi ${k.ir ? 'mkv2-redes-clic' : ''}`} style={{ '--c': k.c ?? 'var(--fv2-borde-fuerte)' }}
          {...(k.ir ? { role: 'button', tabIndex: 0, onClick: () => onIr(k.ir), onKeyDown: (e) => { if (e.key === 'Enter') onIr(k.ir) } } : {})}>
          <small>{k.t}{k.ir ? ' · ver ›' : ''}</small><b>{k.v}</b>{k.sub && <em>{k.sub}</em>}
        </div>)}
      </div>}
      {d.bloques?.length > 0 && <div className="mkv2-redes-det-bloques">
        {d.bloques.map((b) => <section key={b.t} className={`mkv2-redes-det-bloque ${b.ancho ? 'is-ancho' : ''}`}>
          <h4>{b.t}</h4>
          {b.grafica && b.filas.length ? <GraficaBloque b={b} onIr={onIr} /> : b.filas.length ? b.filas.map((f, i) => <div key={`${f.l}-${i}`} className={`mkv2-redes-det-fila ${f.ir ? 'mkv2-redes-clic' : ''}`}
            {...(f.ir ? { role: 'button', tabIndex: 0, onClick: () => onIr(f.ir), onKeyDown: (e) => { if (e.key === 'Enter') onIr(f.ir) } } : {})}>
            <span className="mkv2-redes-det-fila-l"><span className="mkv2-una-linea" data-tip={f.tip ?? f.l}>{f.l}</span>{f.sub && <small>{f.sub}</small>}</span>
            <b>{f.v}</b>
            {f.n !== undefined && <span className="mkv2-redes-det-barra"><i style={{ width: `${((Number(f.n) || 0) / maxDe(b.filas)) * 100}%`, background: f.c ?? 'var(--mkv2-apertura)' }} /></span>}
          </div>) : <p className="mkv2-redes-vacio is-gris">{b.vacio ?? 'Sin datos'}</p>}
        </section>)}
      </div>}
      {d.tabla && <div className="fv2-tabla-caja mkv2-redes-det-tabla"><table className="fv2-tabla mkv2-tabla">
        <thead><tr>{d.tabla.columnas.map((c, i) => <th key={c} className={i ? 'num' : ''}>{c}</th>)}</tr></thead>
        <tbody>{d.tabla.filas.length ? d.tabla.filas.map((f, i) => <tr key={i} className={f.ir ? 'mkv2-redes-clic' : ''}
          {...(f.ir ? { tabIndex: 0, onClick: () => onIr(f.ir), onKeyDown: (e) => { if (e.key === 'Enter') onIr(f.ir) } } : {})}>
          {f.celdas.map((c, j) => <td key={j} className={j ? 'num' : ''}>{c}</td>)}</tr>)
          : <tr><td colSpan={d.tabla.columnas.length} className="fv2-tabla-vacia">{d.tabla.vacio ?? 'Sin datos'}</td></tr>}</tbody>
      </table></div>}
      {d.texto && <p className="mkv2-redes-det-texto">{d.texto}</p>}
      {d.acciones?.length > 0 && <div className="mkv2-redes-det-acciones">
        {d.acciones.map((a) => <button key={a.texto} type="button" className="fv2-pildora" onClick={() => { a.alHacer(); onCerrar() }}>{a.texto}</button>)}
      </div>}
      {d.nota && <p className="mkv2-redes-det-nota">{d.nota}</p>}
      {d.pie && <p className="mkv2-redes-det-pie">{d.pie}</p>}
    </div>
  </div>
}
