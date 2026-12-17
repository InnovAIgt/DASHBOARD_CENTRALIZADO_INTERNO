// Canales de marketing · Redes sociales · VARIOS MESES en el Resumen (17/12/2026, pedido de Keily). Los meses se
// marcan en el filtro «Mes» (casillas) de la barra.
//   - CarruselMeses: con varios meses, cada gráfica se vuelve un carrusel con un panel por mes (pestañitas y ◀ ▶).
//   - CompararPaises: Guatemala contra El Salvador mes a mes (lo que era el Histórico), siempre visible, sin alertas.
//   - MesesMini: la fila «Oct · Nov · Dic» de las tarjetas de arriba.
//   - AlertasMarca: el cuadrito de alertas dentro de cada marca en «¿Qué marca va mejor?».
import { useEffect, useMemo, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Globe2 } from 'lucide-react'
import { numero } from '../../datos/calculos.js'
import { dinero, nombreMes } from '../../datos/redes.js'
import { historico, MEDIDAS_HIST, PAISES_HIST } from '../../datos/historico.js'
import { TarjetaCompacta } from './piezasRedes.jsx'
import './compararMeses.css'

export const mesCorto = (mes) => `${nombreMes(mes).slice(0, 3)} ${String(mes).slice(2, 4)}`

/** ▲▼ con color: verde = bueno, rojo = malo. inverso: bajar es bueno (costo). neutro: no se pinta (inversión). */
export function Cambio({ pct, inverso = false, neutro = false }) {
  if (pct == null) return <em className="mkv2-hist-cambio is-sin">—</em>
  if (Math.abs(pct) < 1) return <em className="mkv2-hist-cambio">= igual</em>
  const sube = pct > 0
  const bien = neutro ? null : inverso ? !sube : sube
  return <em className={`mkv2-hist-cambio ${bien === null ? '' : bien ? 'is-bien' : 'is-mal'}`}>{sube ? '▲' : '▼'} {Math.round(Math.abs(pct))} %</em>
}

/** Valor de cada mes elegido con su ▲▼ (para las tarjetas de arriba). */
export function MesesMini({ filas = [], k, formato = numero, inverso = false, neutro = false }) {
  return <span className="mkv2-cm-mini">
    {filas.map((f) => <span key={f.mes} data-tip={`${nombreMes(f.mes)}: ${formato(f[k])}`}>
      <small>{nombreMes(f.mes).slice(0, 3)}</small><b>{formato(f[k])}</b><Cambio pct={f.cambio?.[k]} inverso={inverso} neutro={neutro} />
    </span>)}
  </span>
}

/**
 * Cuadrito de alertas dentro de una marca: cambios fuertes de ese mes contra el anterior, con antes → después.
 * onElegir(alerta) = clic en una alerta para ver su detalle (la tarjeta de la marca no se abre).
 */
export function AlertasMarca({ alertas = [], titulo = 'Alertas', onElegir }) {
  const clic = (a) => (onElegir ? {
    role: 'button', tabIndex: 0, 'data-tip': 'Clic para ver el detalle de esta alerta',
    onClick: (e) => { e.stopPropagation(); onElegir(a) },
    onKeyDown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); onElegir(a) } },
  } : {})
  return <span className={`mkv2-cm-alertas ${alertas.length ? '' : 'is-vacio'}`} aria-label={titulo}>
    <span className="mkv2-cm-alertas-cabeza"><i aria-hidden="true">⚡</i>{titulo}{alertas.length > 0 && <em>{alertas.length}</em>}</span>
    {alertas.length ? alertas.map((a) => <span key={a.k} className={`mkv2-cm-alerta ${a.bien ? 'is-bien' : 'is-mal'} ${onElegir ? 'is-clic' : ''}`} {...clic(a)}>
      <i aria-hidden="true">{a.bien ? '▲' : '▼'}</i><span>{a.texto}</span>{onElegir && <b className="mkv2-cm-alerta-ver" aria-hidden="true">Ver ›</b>}</span>)
      : <span className="mkv2-cm-alerta is-calma"><i aria-hidden="true">✓</i>Sin cambios fuertes contra el mes anterior</span>}
  </span>
}

/**
 * Carrusel de meses: un panel por mes (de izquierda a derecha, viejo → nuevo), con pestañitas y flechas ◀ ▶; se puede
 * correr con el dedo o el trackpad. Abre en el mes `inicial` (el del detalle). Con 1 mes no hay carrusel.
 */
export function CarruselMeses({ meses = [], inicial = '', mes, alCambiar, children, etiqueta = 'Mes' }) {
  // 17/12/2026: con `mes` y `alCambiar` el carrusel va sincronizado con los demás (el mes lo lleva quien lo usa).
  const lista = [...new Set(meses)].sort()
  const pista = useRef(null)
  const auto = useRef(false) // true mientras el carrusel se mueve solo (para no avisar meses intermedios)
  const espera = useRef(null)
  const deseado = mes && lista.includes(mes) ? mes : inicial
  const [actual, setActual] = useState(() => Math.max(0, lista.indexOf(deseado) >= 0 ? lista.indexOf(deseado) : lista.length - 1))
  const clave = lista.join(',')
  const mover = (j, suave) => {
    const el = pista.current
    if (!el) return
    if (Math.round(el.scrollLeft / Math.max(1, el.clientWidth)) !== j) { auto.current = true; el.scrollTo({ left: j * el.clientWidth, behavior: suave ? 'smooth' : 'auto' }) }
    setActual(j)
  }
  const ir = (i) => {
    const j = Math.max(0, Math.min(lista.length - 1, i))
    if (alCambiar) alCambiar(lista[j])
    else mover(j, true)
  }
  const primera = useRef(true)
  useEffect(() => {
    const i = lista.indexOf(deseado)
    mover(i >= 0 ? i : lista.length - 1, !primera.current)
    primera.current = false
  }, [clave, deseado]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => clearTimeout(espera.current), [])
  if (lista.length <= 1) return children(lista[0] ?? inicial)
  // Al deslizar con el dedo o el trackpad: cuando se detiene, ese mes pasa a todos.
  const alCorrer = () => {
    clearTimeout(espera.current)
    espera.current = setTimeout(() => {
      const el = pista.current
      if (!el) return
      const j = Math.round(el.scrollLeft / Math.max(1, el.clientWidth))
      if (auto.current) { auto.current = false; return }
      if (j !== actual) { setActual(j); alCambiar?.(lista[j]) }
    }, 140)
  }
  return <div className="mkv2-cm-carrusel">
    <div className="mkv2-cm-carrusel-barra" role="tablist" aria-label={etiqueta}>
      <button type="button" className="mkv2-cm-flecha" onClick={() => ir(actual - 1)} disabled={actual === 0} aria-label="Mes anterior"><ChevronLeft size={16} /></button>
      {lista.map((m, i) => <button key={m} type="button" role="tab" aria-selected={i === actual} className={`mkv2-cm-pestana ${i === actual ? 'is-activa' : ''}`} onClick={() => ir(i)}>{mesCorto(m)}</button>)}
      <button type="button" className="mkv2-cm-flecha" onClick={() => ir(actual + 1)} disabled={actual === lista.length - 1} aria-label="Mes siguiente"><ChevronRight size={16} /></button>
    </div>
    <div className="mkv2-cm-pista" ref={pista} onScroll={alCorrer}>
      {lista.map((m) => <div key={m} className="mkv2-cm-panel" aria-label={nombreMes(m)}>{children(m)}</div>)}
    </div>
  </div>
}

/** Guatemala contra El Salvador en los meses marcados (antes, el Histórico). Va siempre, aunque sea un solo mes. */
export function CompararPaises({ anio, elegidos = [], leads = [], leadsListos = false, noCalificados = null, filtros = {}, tcGtq = null, alElegirMes }) {
  const [medida, setMedida] = useState('inversion')
  const paises = filtros.pais ? PAISES_HIST.filter((p) => p.pais === filtros.pais) : PAISES_HIST
  const filas = useMemo(() => historico(anio, elegidos, { paises: paises.map((p) => p.pais), leads: leadsListos ? leads : [],
    noCalificados: noCalificados?.porMesPais ?? null, marca: filtros.marca, red: filtros.red, tc: tcGtq }),
  [anio, elegidos, paises.length, filtros.pais, filtros.marca, filtros.red, leads, leadsListos, noCalificados, tcGtq]) // eslint-disable-line react-hooks/exhaustive-deps
  const m = MEDIDAS_HIST.find((x) => x.k === medida)
  const valor = (p, k, v) => (v == null ? '—' : MEDIDAS_HIST.find((x) => x.k === k)?.dinero ? dinero(v, p.moneda) : numero(v))
  const sinLeads = !leadsListos && medida === 'leads'

  return <TarjetaCompacta color="#9085e9" icono={<Globe2 size={15} />} titulo="Guatemala contra El Salvador"
    sub="Los meses marcados en el filtro «Mes» · cada país en su moneda · sin reclutamiento · clic en un mes para ver su detalle">
    <div className="mkv2-tc-vistas" role="tablist" aria-label="Medida">
      {MEDIDAS_HIST.map((x) => <button key={x.k} type="button" role="tab" aria-selected={medida === x.k} className={medida === x.k ? 'is-activo' : ''} onClick={() => setMedida(x.k)}>{x.nombre}</button>)}
    </div>
    <div className={`mkv2-hist-paneles ${paises.length === 1 ? 'is-uno' : ''}`}>
      {paises.map((p) => {
        const serie = filas.map((f) => ({ mes: f.mes, x: f.paises.find((y) => y.pais === p.pais) }))
        const max = Math.max(1, ...serie.map((s) => Number(s.x?.[medida]) || 0))
        const inv = serie.reduce((n, s) => n + (s.x?.inversion ?? 0), 0)
        const msj = serie.reduce((n, s) => n + (s.x?.mensajes ?? 0), 0)
        const total = medida === 'costo' ? (msj ? inv / msj : null) : serie.reduce((n, s) => n + (Number(s.x?.[medida]) || 0), 0)
        return <section key={p.pais} className="mkv2-hist-panel" style={{ '--c': p.color }}>
          <header><b>{p.nombre}</b><small>{p.moneda === 'GTQ' ? 'en quetzales' : 'en dólares'}{p.pais === 'SV' ? ' · RED SV + DATA RED' : ''}</small>
            <span className="mkv2-hist-total">{medida === 'costo' ? 'Promedio ' : 'Total '}<b>{sinLeads ? '—' : valor(p, medida, total)}</b></span></header>
          <div className="mkv2-hist-graf" role="img" aria-label={`${m.nombre} de ${p.nombre} por mes`}>
            {serie.map((s, i) => <button key={s.mes} type="button" className="mkv2-hist-col" onClick={() => alElegirMes?.(s.mes)}
              data-tip={`${nombreMes(s.mes)} · ${p.nombre}\n${m.nombre}: ${valor(p, medida, s.x?.[medida])}\nClic para ver su detalle abajo`}>
              <span className="mkv2-hist-valor">{sinLeads ? '—' : valor(p, medida, s.x?.[medida])}</span>
              <span className="mkv2-hist-barra"><i style={{ height: `${((Number(s.x?.[medida]) || 0) / max) * 100}%`, animationDelay: `${i * 60}ms` }} /></span>
              <Cambio pct={s.x?.cambio?.[medida]} inverso={m.inverso} neutro={m.neutro} />
              <small>{mesCorto(s.mes)}</small>
            </button>)}
          </div>
        </section>
      })}
    </div>
    <p className="mkv2-nota">▲▼ = cambio contra el mes anterior (aunque no esté marcado). Verde = bueno, rojo = malo (en costo, bajar es bueno; en inversión no se pinta).</p>
    <details className="mkv2-cm-tabla">
      <summary>Ver la tabla de los meses marcados</summary>
      <div className="fv2-tabla-caja"><table className="fv2-tabla mkv2-tabla mkv2-hist-tabla">
        <thead>
          <tr><th rowSpan={2}>Mes</th>{paises.map((p) => <th key={p.pais} colSpan={5} className="mkv2-hist-th-pais" style={{ '--c': p.color }}>{p.nombre} ({p.moneda === 'GTQ' ? 'Q' : 'US$'})</th>)}</tr>
          <tr>{paises.map((p) => <PaisCols key={p.pais} />)}</tr>
        </thead>
        <tbody>
          {filas.map((f) => <tr key={f.mes} className="mkv2-redes-clic" tabIndex={0} onClick={() => alElegirMes?.(f.mes)} onKeyDown={(e) => { if (e.key === 'Enter') alElegirMes?.(f.mes) }}>
            <td>{nombreMes(f.mes)}</td>
            {paises.map((p) => { const x = f.paises.find((y) => y.pais === p.pais); return <PaisCeldas key={p.pais} p={p} x={x} leadsListos={leadsListos} valor={valor} /> })}
          </tr>)}
        </tbody>
      </table></div>
      <p className="mkv2-nota">Leads calificados y no calificados: Prospekt, por país (los no calificados son de todos los orígenes). Inversión y mensajes: pauta de Meta sin reclutamiento.</p>
    </details>
  </TarjetaCompacta>
}

const PaisCols = () => <><th className="num">Inversión</th><th className="num">Mensajes</th><th className="num">Costo x msj</th><th className="num">Calificados</th><th className="num">No calif.</th></>

function PaisCeldas({ p, x, leadsListos, valor }) {
  return <>
    <td className="num">{valor(p, 'inversion', x?.inversion)}<Cambio pct={x?.cambio?.inversion} neutro /></td>
    <td className="num">{numero(x?.mensajes ?? 0)}<Cambio pct={x?.cambio?.mensajes} /></td>
    <td className="num">{valor(p, 'costo', x?.costo)}<Cambio pct={x?.cambio?.costo} inverso /></td>
    <td className="num">{leadsListos ? <>{numero(x?.leads ?? 0)}<Cambio pct={x?.cambio?.leads} /></> : '—'}</td>
    <td className="num mkv2-v7-tenue">{x?.noCalificados == null ? '—' : numero(x.noCalificados)}</td>
  </>
}
