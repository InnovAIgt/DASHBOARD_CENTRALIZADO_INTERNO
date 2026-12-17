// Canales de marketing · Redes sociales · «HISTÓRICO» de Resumen (17/12/2026, pedido de David; idea del bot
// «RED — Meta Ads Intelligence»). Va arriba de la tarjeta del año, con los mismos datos (/anio, se pide una sola vez):
//   1. Casillas de meses: se eligen los que se quieren comparar (pueden ser salteados).
//   2. Guatemala contra El Salvador mes a mes, una medida a la vez, cada país en su moneda (GT en Q, SV en US$).
//   3. Tabla de los meses elegidos por país (inversión, mensajes, costo por mensaje, leads calificados y no calificados).
//   4. Alertas: cambios fuertes contra el mes anterior (datos/historico.js).
// Clic en una columna o en un mes de la tabla = ese mes en Resumen.
import { useMemo, useState } from 'react'
import { History } from 'lucide-react'
import { numero } from '../../datos/calculos.js'
import { dinero, nombreMes } from '../../datos/redes.js'
import { alertasHistorico, historico, MEDIDAS_HIST, mesesIniciales, PAISES_HIST } from '../../datos/historico.js'
import { TarjetaCompacta } from './piezasRedes.jsx'

const corto = (mes) => `${nombreMes(mes).slice(0, 3)} ${String(mes).slice(2, 4)}`

function Cambio({ pct, inverso, neutro }) {
  if (pct == null) return <em className="mkv2-hist-cambio is-sin">—</em>
  if (Math.abs(pct) < 1) return <em className="mkv2-hist-cambio">= igual</em>
  const sube = pct > 0
  const bien = neutro ? null : inverso ? !sube : sube
  return <em className={`mkv2-hist-cambio ${bien === null ? '' : bien ? 'is-bien' : 'is-mal'}`}>{sube ? '▲' : '▼'} {Math.round(Math.abs(pct))} %</em>
}

export function HistoricoRedes({ anio, leads = [], leadsListos = false, noCalificados = null, filtros = {}, tcGtq = null, alElegirMes }) {
  const disponibles = useMemo(() => anio?.meses ?? [], [anio])
  const [elegidos, setElegidos] = useState(() => mesesIniciales(disponibles))
  const [medida, setMedida] = useState('inversion')
  const paises = filtros.pais ? PAISES_HIST.filter((p) => p.pais === filtros.pais) : PAISES_HIST
  const filas = useMemo(() => historico(anio, elegidos, { paises: paises.map((p) => p.pais), leads: leadsListos ? leads : [],
    noCalificados: noCalificados?.porMesPais ?? null, marca: filtros.marca, red: filtros.red, tc: tcGtq }),
  [anio, elegidos, paises.length, filtros.pais, filtros.marca, filtros.red, leads, leadsListos, noCalificados, tcGtq]) // eslint-disable-line react-hooks/exhaustive-deps
  const alertas = useMemo(() => alertasHistorico(filas, { nombreMes }), [filas])
  if (!disponibles.length) return null

  const m = MEDIDAS_HIST.find((x) => x.k === medida)
  const valor = (p, k, v) => (v == null ? '—' : MEDIDAS_HIST.find((x) => x.k === k)?.dinero ? dinero(v, p.moneda) : numero(v))
  const alternar = (mes) => setElegidos((e) => (e.includes(mes) ? (e.length > 1 ? e.filter((x) => x !== mes) : e) : [...e, mes].sort()))
  const ir = (mes) => alElegirMes?.(mes)
  const sinLeads = !leadsListos && (medida === 'leads')

  return <TarjetaCompacta color="#9085e9" icono={<History size={15} />} titulo="Histórico · Guatemala contra El Salvador"
    sub="Marcá los meses que querés comparar (pueden ser salteados) · cada país en su moneda · sin reclutamiento">
    <div className="mkv2-hist-meses" role="group" aria-label="Meses a comparar">
      {disponibles.map((mes) => <label key={mes} className={`mkv2-hist-mes ${elegidos.includes(mes) ? 'is-activo' : ''}`}>
        <input type="checkbox" checked={elegidos.includes(mes)} onChange={() => alternar(mes)} />
        <span>{nombreMes(mes).split(' ')[0]}</span>
      </label>)}
      <span className="mkv2-hist-atajos">
        <button type="button" onClick={() => setElegidos(mesesIniciales(disponibles))}>Últimos 3</button>
        <button type="button" onClick={() => setElegidos([...disponibles])}>Todo el año</button>
      </span>
    </div>

    <div className="mkv2-tc-vistas" role="tablist" aria-label="Medida">
      {MEDIDAS_HIST.map((x) => <button key={x.k} type="button" role="tab" aria-selected={medida === x.k} className={medida === x.k ? 'is-activo' : ''} onClick={() => setMedida(x.k)}>{x.nombre}</button>)}
    </div>

    <div className={`mkv2-hist-paneles ${paises.length === 1 ? 'is-uno' : ''}`}>
      {paises.map((p) => {
        const serie = filas.map((f) => ({ mes: f.mes, x: f.paises.find((y) => y.pais === p.pais) }))
        const max = Math.max(1, ...serie.map((s) => Number(s.x?.[medida]) || 0))
        const inv = serie.reduce((n, s) => n + (s.x?.inversion ?? 0), 0), msj = serie.reduce((n, s) => n + (s.x?.mensajes ?? 0), 0)
        const total = medida === 'costo' ? (msj ? inv / msj : null) : serie.reduce((n, s) => n + (Number(s.x?.[medida]) || 0), 0)
        return <section key={p.pais} className="mkv2-hist-panel" style={{ '--c': p.color }}>
          <header><b>{p.nombre}</b><small>{p.moneda === 'GTQ' ? 'en quetzales' : 'en dólares'}</small>
            <span className="mkv2-hist-total">{medida === 'costo' ? 'Promedio ' : 'Total '}<b>{sinLeads ? '—' : valor(p, medida, total)}</b></span></header>
          <div className="mkv2-hist-graf" role="img" aria-label={`${m.nombre} de ${p.nombre} por mes`}>
            {serie.map((s, i) => <button key={s.mes} type="button" className="mkv2-hist-col" onClick={() => ir(s.mes)}
              data-tip={`${nombreMes(s.mes)} · ${p.nombre}\n${m.nombre}: ${valor(p, medida, s.x?.[medida])}\nClic para ver ese mes en Resumen`}>
              <span className="mkv2-hist-valor">{sinLeads ? '—' : valor(p, medida, s.x?.[medida])}</span>
              <span className="mkv2-hist-barra"><i style={{ height: `${((Number(s.x?.[medida]) || 0) / max) * 100}%`, animationDelay: `${i * 60}ms` }} /></span>
              <Cambio pct={s.x?.cambio?.[medida]} inverso={m.inverso} neutro={m.neutro} />
              <small>{corto(s.mes)}</small>
            </button>)}
          </div>
        </section>
      })}
    </div>
    <p className="mkv2-nota">▲▼ = cambio contra el mes anterior (aunque no esté marcado). Verde = bueno, rojo = malo (en costo, bajar es bueno; en inversión no se pinta).</p>

    {alertas.length > 0 && <div className="mkv2-hist-alertas">
      <span className="mkv2-v7-etiqueta">Alertas</span>
      {alertas.map((a) => <button key={`${a.mes}-${a.pais}-${a.k}`} type="button" className={`mkv2-hist-alerta ${a.bien === null ? 'is-info' : a.bien ? 'is-bien' : 'is-mal'}`} onClick={() => ir(a.mes)}>
        <span aria-hidden="true">{a.bien === null ? 'ℹ️' : a.bien ? '✅' : '⚠️'}</span>{a.texto}</button>)}
    </div>}

    <div className="fv2-tabla-caja"><table className="fv2-tabla mkv2-tabla mkv2-hist-tabla">
      <thead>
        <tr><th rowSpan={2}>Mes</th>{paises.map((p) => <th key={p.pais} colSpan={5} className="mkv2-hist-th-pais" style={{ '--c': p.color }}>{p.nombre} ({p.moneda === 'GTQ' ? 'Q' : 'US$'})</th>)}</tr>
        <tr>{paises.map((p) => <PaisCols key={p.pais} />)}</tr>
      </thead>
      <tbody>
        {filas.map((f) => <tr key={f.mes} className="mkv2-redes-clic" tabIndex={0} onClick={() => ir(f.mes)} onKeyDown={(e) => { if (e.key === 'Enter') ir(f.mes) }}>
          <td>{nombreMes(f.mes)}</td>
          {paises.map((p) => { const x = f.paises.find((y) => y.pais === p.pais); return <PaisCeldas key={p.pais} p={p} x={x} leadsListos={leadsListos} valor={valor} /> })}
        </tr>)}
      </tbody>
    </table></div>
    <p className="mkv2-nota">Meses de enero al mes actual. Leads calificados y no calificados: Prospekt, por país. Inversión y mensajes: pauta de Meta sin reclutamiento.</p>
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
