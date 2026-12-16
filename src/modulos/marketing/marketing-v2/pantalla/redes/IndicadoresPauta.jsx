// Canales de marketing · Redes sociales · Resumen: fila «INDICADORES DE PAUTA» (16/12/2026, mockup_redes_resumen_completo):
// CTR, CTR enlaces, costo por clic, CPM y frecuencia del mes, de Meta Ads. Clic en una = panel a la derecha con qué
// significa, el mes anterior, por país, ranking de campañas y por semana. Cálculos en datos/indicadoresPauta.js.
import { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { MARCAS, nombreCampana, nombreMes, PAISES, REDES } from '../../datos/redes.js'
import { detalleIndicadorPauta, INDICADORES, MIN_IMPRESIONES, texto } from '../../datos/indicadoresPauta.js'
import './indicadoresPauta.css'

const diaMes = (f) => `${Number(f.slice(8, 10))}/${f.slice(5, 7)}`
const rangoCorto = (r) => `${Number(r.since.slice(8, 10))}–${Number(r.until.slice(8, 10))} ${nombreMes(r.since.slice(0, 7)).slice(0, 3).toLowerCase()}`

/** Indicadores del mes y los filtros de la barra; cada combinación se le pide a Meta (no se suman filas). */
function useIndicadores({ mes, pais, marca, red }) {
  const [estado, setEstado] = useState({ cargando: true, error: null, datos: null })
  useEffect(() => {
    const control = new AbortController()
    setEstado({ cargando: true, error: null, datos: null })
    fetch(`/api/marketing/redes/pauta?${new URLSearchParams({ mes, pais: pais ?? '', marca: marca ?? '', red: red ?? '' })}`, { headers: { Accept: 'application/json' }, signal: control.signal })
      .then(async (r) => {
        const d = await r.json().catch(() => null)
        if (!r.ok || !Array.isArray(d?.paises)) throw new Error(d?.error || d?.aviso || 'No se pudieron leer los indicadores de Meta.')
        if (!control.signal.aborted) setEstado({ cargando: false, error: null, datos: d })
      })
      .catch((err) => { if (!control.signal.aborted) setEstado({ cargando: false, error: err instanceof TypeError ? 'El servidor de datos no respondió.' : err.message, datos: null }) })
    return () => control.abort()
  }, [mes, pais, marca, red])
  return estado
}

const Cambio = ({ c }) => (c ? <em className={c.bueno === null ? '' : c.bueno ? 'is-bueno' : 'is-malo'}>{c.texto}</em> : <em>—</em>)

function Panel({ ind, datos, filtros, onCerrar }) {
  const caja = useRef(null)
  const cerrar = useRef(onCerrar)
  useEffect(() => { cerrar.current = onCerrar })
  useEffect(() => {
    const tecla = (e) => { if (e.key === 'Escape') cerrar.current() }
    document.addEventListener('keydown', tecla)
    caja.current?.focus()
    return () => document.removeEventListener('keydown', tecla)
  }, [])
  const d = detalleIndicadorPauta(ind, datos)
  const max = (lista) => Math.max(...lista.map((x) => x.valor ?? 0), 0) || 1
  const maxSem = max(d.semanas)
  const maxCamp = max(d.ranking)
  const ant = rangoCorto(datos.rangoAnterior)
  const filtro = [PAISES[filtros.pais], MARCAS[filtros.marca]?.corto, REDES[filtros.red]].filter(Boolean).join(' · ')
  return <div className="mkv2-ip-fondo" onMouseDown={(e) => { if (e.target === e.currentTarget) onCerrar() }}>
    <aside className="mkv2-ip-panel" style={{ '--c': ind.color }} role="dialog" aria-modal="true" aria-labelledby="mkv2-ip-titulo" tabIndex={-1} ref={caja}>
      <header><div><small>Indicador de pauta · Meta Ads</small><h3 id="mkv2-ip-titulo">{ind.nombre}</h3><span>{rangoCorto(datos.rango)} · {filtro ? `${filtro} · ` : ''}sin reclutamiento</span></div>
        <button type="button" className="mkv2-x" onClick={onCerrar} aria-label="Cerrar"><X size={16} /></button></header>
      <div className="mkv2-ip-valores">
        <div><small>Este mes</small><b>{texto(ind, d.valor)}</b></div>
        <div><small>{ant}</small><b className="is-antes">{texto(ind, d.anterior)}</b></div>
        <div><small>Cambio</small><Cambio c={d.cambio} /></div>
        {d.sinTotal && <p>Sin total: la misma persona pudo ver anuncios de las dos cuentas y Meta no dice cuántas se repiten. Mírala por país.</p>}
      </div>
      <section><h4>Qué significa</h4><p>{ind.significa}</p><p className="is-formula">{ind.formula}</p></section>
      <section><h4>Por país</h4>
        {d.paises.map((p) => <div key={p.pais} className="mkv2-ip-pais"><span>{PAISES[p.pais]}</span><b>{texto(ind, p.valor)}</b><small>{ant}: {texto(ind, p.anterior)}</small><Cambio c={p.cambio} /></div>)}
        {!d.paises.length && <p>—</p>}
      </section>
      <section><h4>Por semana</h4>
        {d.semanas.length ? <div className="mkv2-ip-semanas">{d.semanas.map((s) => <div key={s.desde + s.pais}><b>{texto(ind, s.valor)}</b>
          <span><i style={{ height: `${((s.valor ?? 0) / maxSem) * 100}%` }} /></span><small>{s.pais && <strong>{s.pais} </strong>}{diaMes(s.desde)}–{diaMes(s.hasta)}</small></div>)}</div> : <p>—</p>}
      </section>
      <section><h4>Por campaña · de la mejor a la peor</h4>
        {d.ranking.length ? d.ranking.map((c, i) => <div key={c.id} className={`mkv2-ip-campana ${c.marca ? `is-${c.marca}` : ''} ${c.pocos ? 'is-pocos' : ''}`}>
          <span className="mkv2-ip-n">{c.pocos ? '·' : i + 1}</span>
          <span className="mkv2-ip-nombre"><b title={c.nombre}>{nombreCampana(c.nombre)}</b>
            <small>{c.pais}{c.pocos ? ' · pocos datos' : ''}{c.marca ? <strong>{c.marca === 'mejor' ? ' · la mejor' : ' · la peor'}</strong> : ''}</small>
            <span className="mkv2-ip-barra"><i style={{ width: `${(c.valor / maxCamp) * 100}%` }} /></span></span>
          <b>{texto(ind, c.valor)}</b></div>) : <p>—</p>}
      </section>
      <p className="mkv2-ip-nota">Guatemala, en quetzales, se pasa a US$. «Pocos datos» = menos de {MIN_IMPRESIONES.toLocaleString('es-GT')} impresiones.</p>
      <p className="mkv2-ip-nota is-mini">No incluye campañas de reclutamiento.</p>
    </aside>
  </div>
}

export function IndicadoresPauta({ filtros }) {
  const { cargando, error, datos } = useIndicadores(filtros)
  const [abierto, setAbierto] = useState(null)
  const ind = INDICADORES.find((x) => x.id === abierto)
  const que = [PAISES[filtros.pais], MARCAS[filtros.marca]?.corto, REDES[filtros.red]].filter(Boolean).join(' · ')
  return <section className="mkv2-ip" aria-label="Indicadores de pauta">
    <h2>📈 Indicadores de pauta · {nombreMes(filtros.mes).split(' ')[0].toLowerCase()} · {que ? `${que} · ` : ''}sin reclutamiento</h2>
    <div className="mkv2-ip-fila">
      {INDICADORES.map((x) => { const v = datos ? detalleIndicadorPauta(x, datos) : null; return <button type="button" key={x.id} style={{ '--c': x.color }} disabled={!datos} onClick={() => setAbierto(x.id)}
        data-tip={`${x.nombre}: ${x.significa}\n${x.formula}${v?.sinTotal ? '\nSin total: una persona puede estar en las dos cuentas; se ve por país' : ''}${datos ? '\nClic para ver el detalle' : ''}`}>
        <span><strong>{x.nombre}</strong><small>{v?.sinTotal ? v.paises.map((p) => `${p.pais} ${texto(x, p.valor)}`).join(' · ') : x.corto}</small></span>
        <b>{cargando ? '…' : v ? texto(x, v.valor) : '—'}</b></button> })}
    </div>
    {(error || datos?.avisos.length > 0) && <p className="mkv2-nota">{error ? `Indicadores de pauta: ${error}` : datos.avisos.join(' · ')}</p>}
    {ind && datos && <Panel ind={ind} datos={datos} filtros={filtros} onCerrar={() => setAbierto(null)} />}
  </section>
}
