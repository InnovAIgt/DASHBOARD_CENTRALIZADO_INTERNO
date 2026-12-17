// Canales de marketing · Redes sociales · CALIDAD DE LOS MENSAJES en la ventana «Mensajes» (17/12/2026, Keily: «más
// chilera, las gráficas dinámicas»). Cálculo en datos/calidadMensajes.js.
//   - CalidadGrafica: barras por mes de los dos países, con selector de medida (leads por 100 mensajes, costo por lead,
//     mensajes, leads), países que se prenden y apagan, ★ en el mejor mes y, al pasar el mouse o dar clic en un mes,
//     su detalle por país contra el mes anterior.
//   - AlertasCalidad: «Lo que hay que ver» en tarjetas con color.
import { useState } from 'react'
import { numero } from '../../datos/calculos.js'
import { dinero, nombreMes } from '../../datos/redes.js'
import { PAISES_HIST } from '../../datos/historico.js'
import { textoTasa } from '../../datos/calidadMensajes.js'
import { Bandera } from '../../../flujo-ventas-v2/pantalla/comunes.jsx'
import './calidadMensajes.css'

const MEDIDAS = [
  { k: 'tasa', t: 'Leads por 100 mensajes', alto: true, f: (v) => textoTasa(v) },
  { k: 'costoLead', t: 'Costo por lead', alto: false, f: (v, mon) => (v == null ? '—' : dinero(v, mon)) },
  { k: 'mensajes', t: 'Mensajes', alto: true, f: (v) => (v == null ? '—' : numero(v)) },
  { k: 'leads', t: 'Leads', alto: true, f: (v) => (v == null ? '—' : numero(v)) },
]
const info = (pais) => PAISES_HIST.find((p) => p.pais === pais) ?? { color: '#8d95a6', moneda: 'USD', nombre: pais }
const mesCorto = (m) => nombreMes(m).slice(0, 3)

function Cambio({ a, b, alto = true }) {
  if (a == null || b == null || !(b > 0)) return null
  const pct = ((a - b) / b) * 100
  if (Math.abs(pct) < 1) return <em className="mkv2-cq-cambio">= igual</em>
  const bien = alto ? pct > 0 : pct < 0
  return <em className={`mkv2-cq-cambio ${bien ? 'is-bien' : 'is-mal'}`}>{pct > 0 ? '▲' : '▼'} {Math.round(Math.abs(pct))} %</em>
}

export function CalidadGrafica({ calidad = [], mesEnCurso = '' }) {
  const [medida, setMedida] = useState('tasa')
  const [ocultos, setOcultos] = useState({})
  const [sobre, setSobre] = useState(null)
  const [fijo, setFijo] = useState(null)
  const paises = calidad.filter((c) => c.filas.length)
  const meses = [...new Set(paises.flatMap((c) => c.filas.map((f) => f.mes)))].sort()
  if (!meses.length) return <p className="mkv2-redes-vacio is-gris">Sin mensajes en estos meses.</p>
  const visibles = paises.filter((c) => !ocultos[c.pais])
  const M = MEDIDAS.find((m) => m.k === medida)
  const fila = (c, m) => c.filas.find((f) => f.mes === m) ?? null
  const val = (c, m) => fila(c, m)?.[medida] ?? null
  // El costo por lead de GT (Q) y SV (US$) no se comparan en la misma escala: cada país usa su propio máximo.
  const maxDe = (c) => Math.max(1e-9, ...meses.map((m) => val(c, m) ?? 0))
  const maxComun = Math.max(1e-9, ...visibles.flatMap((c) => meses.map((m) => val(c, m) ?? 0)))
  const tope = (c) => (medida === 'costoLead' ? maxDe(c) : maxComun)
  const mejorDe = (c) => {
    const ok = c.filas.filter((f) => f[medida] != null && f.mes !== mesEnCurso && (medida !== 'tasa' || f.mensajes >= 20))
    return ok.sort((a, b) => (M.alto ? b[medida] - a[medida] : a[medida] - b[medida]))[0]?.mes ?? null
  }
  const activo = fijo ?? sobre ?? meses.at(-1)
  const ant = meses[meses.indexOf(activo) - 1] ?? null

  return <div className="mkv2-cq">
    <div className="mkv2-cq-barra">
      <div className="mkv2-cq-medidas" role="tablist" aria-label="Medida">
        {MEDIDAS.map((m) => <button key={m.k} type="button" role="tab" aria-selected={medida === m.k} className={medida === m.k ? 'is-activa' : ''} onClick={() => setMedida(m.k)}>{m.t}</button>)}
      </div>
      <div className="mkv2-cq-paises">
        {paises.map((c) => <button key={c.pais} type="button" aria-pressed={!ocultos[c.pais]} className={ocultos[c.pais] ? 'is-apagado' : ''} style={{ '--p': info(c.pais).color }}
          onClick={() => setOcultos((o) => ({ ...o, [c.pais]: !o[c.pais] }))}><Bandera pais={c.pais} />{c.nombre}</button>)}
      </div>
    </div>

    <div className="mkv2-cq-cuerpo">
      <div className="mkv2-cq-grafica" onMouseLeave={() => setSobre(null)}>
        <div className="mkv2-cq-guias" aria-hidden="true"><i /><i /><i /><i /></div>
        {meses.map((m) => {
          const enCurso = m === mesEnCurso
          return <div key={m} role="button" tabIndex={0} className={`mkv2-cq-mes ${activo === m ? 'is-activo' : ''} ${fijo === m ? 'is-fijo' : ''}`}
            onMouseEnter={() => setSobre(m)} onFocus={() => setSobre(m)} onClick={() => setFijo(fijo === m ? null : m)}
            onKeyDown={(e) => { if (e.key === 'Enter') setFijo(fijo === m ? null : m) }}
            data-tip={fijo === m ? 'Clic para soltar el mes' : 'Clic para fijar este mes'}>
            <div className="mkv2-cq-barras">
              {visibles.map((c, i) => {
                const v = val(c, m)
                const mejor = mejorDe(c) === m
                return <div key={c.pais} className={`mkv2-cq-col ${enCurso ? 'is-curso' : ''} ${mejor ? 'is-mejor' : ''}`} style={{ '--p': info(c.pais).color }}>
                  <b>{mejor && <span className="mkv2-cq-estrella">★</span>}{M.f(v, info(c.pais).moneda)}</b>
                  <span className="mkv2-cq-tubo"><i key={`${medida}-${c.pais}`} style={{ height: `${v == null ? 0 : Math.max(3, (v / tope(c)) * 100)}%`, animationDelay: `${i * 70}ms` }} /></span>
                </div>
              })}
            </div>
            <small>{mesCorto(m)}{enCurso && <u>en curso</u>}</small>
          </div>
        })}
      </div>

      <aside className="mkv2-cq-lado" aria-live="polite">
        <span className="mkv2-cq-lado-t">{nombreMes(activo)}{activo === mesEnCurso ? ' · en curso' : ''}{ant ? <small> contra {mesCorto(ant).toLowerCase()}</small> : null}</span>
        {visibles.map((c) => {
          const x = fila(c, activo), y = ant ? fila(c, ant) : null
          const mon = info(c.pais).moneda
          return <div key={c.pais} className="mkv2-cq-ficha" style={{ '--p': info(c.pais).color }}>
            <header><Bandera pais={c.pais} /><b>{c.nombre}</b></header>
            {x ? <>
              <div className="mkv2-cq-grande"><b>{textoTasa(x.tasa)}</b><span>de cada 100 mensajes</span><Cambio a={x.tasa} b={y?.tasa} /></div>
              <div className="mkv2-cq-datos">
                <span><small>Mensajes</small><b>{numero(x.mensajes)}</b><Cambio a={x.mensajes} b={y?.mensajes} /></span>
                <span><small>Leads</small><b>{numero(x.leads)}</b><Cambio a={x.leads} b={y?.leads} /></span>
                <span><small>Inversión</small><b>{dinero(x.inversion, mon)}</b><Cambio a={x.inversion} b={y?.inversion} alto={false} /></span>
                <span><small>Costo por lead</small><b>{x.costoLead == null ? '—' : dinero(x.costoLead, mon)}</b><Cambio a={x.costoLead} b={y?.costoLead} alto={false} /></span>
              </div>
            </> : <p className="mkv2-redes-vacio is-gris">Sin datos ese mes</p>}
          </div>
        })}
      </aside>
    </div>
    <p className="mkv2-cq-ley"><span><i className="is-bar" />Cada barra = un país</span><span>★ su mejor mes</span><span><i className="is-curso" />mes en curso (Prospekt puede seguir calificando)</span>
      <span>{medida === 'costoLead' ? 'Costo por lead: cada país en su moneda y en su propia escala.' : 'Pasá el mouse o dale clic a un mes para ver su detalle.'}</span></p>
  </div>
}

export function AlertasCalidad({ filas = [] }) {
  return <div className="mkv2-cq-alertas">
    {filas.map((a, i) => <div key={i} className={`mkv2-cq-alerta ${a.bien ? 'is-bien' : 'is-mal'}`} style={{ animationDelay: `${i * 70}ms` }}>
      <span className="mkv2-cq-alerta-ico" aria-hidden="true">{a.bien ? '✅' : a.tipo === 'estudiar' ? '🔍' : a.tipo === 'inversion' ? '💸' : '📉'}</span>
      <span><b><Bandera pais={a.pais} /> {a.nombre}</b><small>{a.texto}</small></span>
    </div>)}
  </div>
}
