// Canales de marketing · Redes sociales → Anuncios · PROYECCIÓN DEL PRÓXIMO MES (17/12/2026, pedido de Keily).
// Presupuesto por país (barrita + número) y 3 escenarios (conservador, base, optimista) con mensajes y leads
// calificados estimados. Cálculo en datos/proyeccion.js. No son resultados garantizados.
import { useEffect, useMemo, useState } from 'react'
import { Equal, Rocket, Scale, Target, TrendingUp, Turtle } from 'lucide-react'
import { numero } from '../../datos/calculos.js'
import { dinero, mesActualGt, nombreMes } from '../../datos/redes.js'
import { useAnioRedes } from '../../datos/useRedesDatos.js'
import { baseProyeccion, estimar } from '../../datos/proyeccion.js'
import { Bandera } from '../../../flujo-ventas-v2/pantalla/comunes.jsx'
import { TarjetaCompacta } from './piezasRedes.jsx'
import './proyeccionMes.css'

// 17/12/2026 (Keily): los nombres son los del bot (Conservador, Base, Optimista) y cada uno lleva una «burbuja» con
// su versión sencilla (Si seguimos igual, Lo más probable, Si mejoramos).
const ESC = [
  { k: 'conservador', t: 'Conservador', Ico: Turtle, c: '#e0485f', facil: 'Si seguimos igual', Emoji: Equal, que: (b) => `Se repite ${nombreMes(b.ultimoCompleto).split(' ')[0].toLowerCase()}` },
  { k: 'base', t: 'Base', Ico: Scale, c: '#4f8fd8', facil: 'Lo más probable', Emoji: Target, que: (b) => `Promedio de ${b.escenarios.base?.meses.map((m) => nombreMes(m).split(' ')[0].slice(0, 3).toLowerCase()).join(' y ') ?? 'los últimos meses'}` },
  { k: 'optimista', t: 'Optimista', Ico: Rocket, c: '#2f8f76', facil: 'Si mejoramos', Emoji: TrendingUp, que: (b) => `Se recupera ${b.escenarios.optimista ? nombreMes(b.escenarios.optimista.meses[0]).split(' ')[0].toLowerCase() : 'el mejor mes'}` },
]
const RANGO = { GTQ: { min: 0, max: 6000, paso: 50, pre: 'Q' }, USD: { min: 0, max: 800, paso: 5, pre: 'US$' } }

export function ProyeccionMes({ leadsRedes = null, filtros = {}, tc = null }) {
  const mesActual = mesActualGt()
  const anio = useAnioRedes(mesActual, true)
  const listos = leadsRedes?.fuente === 'prospekt'
  const bases = useMemo(() => baseProyeccion(anio.anio, mesActual, { leads: listos ? leadsRedes.leads : [], listos,
    paises: filtros.pais ? [filtros.pais] : ['GT', 'SV'], marca: filtros.marca, tc, nombreMes }), [anio.anio, mesActual, listos, leadsRedes, filtros.pais, filtros.marca, tc])
  const [pres, setPres] = useState({})
  useEffect(() => { setPres((p) => Object.fromEntries(bases.map((b) => [b.pais, p[b.pais] ?? b.presupuesto]))) }, [bases])
  const objetivo = bases[0]?.objetivo

  const cuerpo = () => {
    if (!listos) return <p className="mkv2-redes-vacio is-gris">La proyección necesita los leads de Prospekt (por conectar).</p>
    if (anio.error) return <p className="mkv2-redes-vacio is-gris">No se pudo leer el año de Meta: {anio.error}</p>
    if (!anio.anio) return <p className="mkv2-redes-vacio is-gris">Cargando los meses anteriores desde Meta… la primera vez puede tardar hasta un minuto.</p>
    if (!bases.length) return <p className="mkv2-redes-vacio is-gris">Sin datos suficientes para proyectar.</p>
    const tot = ESC.map((e) => {
      const xs = bases.map((b) => estimar(b.escenarios[e.k], pres[b.pais] ?? b.presupuesto))
      return { ...e, leads: xs.reduce((n, x) => n + (x.leads ?? 0), 0), mensajes: xs.reduce((n, x) => n + (x.mensajes ?? 0), 0), xs }
    })
    const maxLeads = Math.max(1, ...tot.map((t) => t.leads))
    return <>
      <div className={`mkv2-py-pres ${bases.length === 1 ? 'is-uno' : ''}`}>
        {bases.map((b) => {
          const r = RANGO[b.moneda]
          const v = pres[b.pais] ?? b.presupuesto
          const poner = (x) => setPres((p) => ({ ...p, [b.pais]: Math.max(0, Number(x) || 0) }))
          return <label key={b.pais} className="mkv2-py-slider" style={{ '--p': b.pais === 'GT' ? '#3987e5' : '#3fcf8e' }}>
            <span className="mkv2-py-slider-t"><Bandera pais={b.pais} /><b>Presupuesto {b.nombre}</b>
              <span className="mkv2-py-num">{r.pre}<input type="number" min={r.min} step={r.paso} value={v} onChange={(e) => poner(e.target.value)} aria-label={`Presupuesto ${b.nombre}`} /></span></span>
            <input type="range" min={r.min} max={Math.max(r.max, v)} step={r.paso} value={v} onChange={(e) => poner(e.target.value)} style={{ '--lleno': `${(v / Math.max(r.max, v)) * 100}%` }} />
            <small>Sugerido: {dinero(b.presupuesto, b.moneda)} (lo de {nombreMes(b.ultimoCompleto).split(' ')[0].toLowerCase()}) ·
              <button type="button" onClick={() => poner(b.presupuesto)}>volver a lo sugerido</button></small>
          </label>
        })}
      </div>
      <div className="mkv2-py-escs">
        {tot.map((t, i) => <section key={t.k} className={`mkv2-py-esc ${t.k === 'base' ? 'is-base' : ''}`} style={{ '--c': t.c, animationDelay: `${i * 80}ms` }}>
          <header><span className="mkv2-py-ico"><t.Ico size={15} strokeWidth={2} /></span><b>{t.t}</b>{t.k === 'base' && <em>el más probable</em>}</header>
          <div className="mkv2-py-facil" style={{ animationDelay: `${200 + i * 90}ms` }}>
            <span className="mkv2-py-facil-emoji" aria-hidden="true"><t.Emoji size={16} strokeWidth={2.2} /></span>
            <span><small>En palabras sencillas</small><b>{t.facil}</b><em>{t.que(bases[0])}</em></span>
          </div>
          <div className="mkv2-py-big"><b key={t.leads}>{numero(t.leads)}</b><span>leads calificados</span></div>
          <span className="mkv2-py-barra"><i style={{ width: `${(t.leads / maxLeads) * 100}%` }} /></span>
          <div className="mkv2-py-paises">
            {bases.map((b, j) => {
              const x = t.xs[j]
              return <div key={b.pais}><Bandera pais={b.pais} />
                <span><b>{x.leads == null ? '—' : numero(x.leads)}</b> leads · <b>{x.mensajes == null ? '—' : numero(x.mensajes)}</b> mensajes</span>
                <em>{x.costoLead == null ? 'sin leads en ese mes' : `${dinero(x.costoLead, b.moneda)} por lead`}</em></div>
            })}
          </div>
        </section>)}
      </div>
      <p className="mkv2-nota">Cada escenario usa el costo por lead calificado y por mensaje de sus meses de referencia, por país y en su moneda, sin reclutamiento. El mes en curso no cuenta porque todavía pueden entrar leads. Son estimaciones, no resultados garantizados: dependen de la creatividad, la segmentación y la competencia.</p>
    </>
  }

  return <TarjetaCompacta color="#b69cff" icono={<TrendingUp size={15} />} titulo={`Proyección de ${objetivo ? nombreMes(objetivo) : 'el próximo mes'}`}
    sub="Mové el presupuesto de cada país y los 3 escenarios se recalculan con el rendimiento real de los meses anteriores (Meta + Prospekt)">
    {cuerpo()}
  </TarjetaCompacta>
}
