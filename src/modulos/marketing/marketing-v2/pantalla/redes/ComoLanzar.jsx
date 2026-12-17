// Canales de marketing · Redes sociales → Publicaciones (17/12/2026): «¿Cómo lanzar la próxima publicación?».
// Toma las publicaciones del mes y compara qué día, a qué hora, qué largo de texto, con o sin llamado a la acción y con
// o sin hashtags les fue mejor (mitad alcance por publicación, mitad tasa de interacción; 100 = promedio del mes).
// Clic en una opción = ventana con sus publicaciones (imagen y cada métrica contra el promedio). Cálculo en
// datos/fichasPublicaciones.js.
import { useMemo } from 'react'
import { numero, pct } from '../../datos/calculos.js'
import { nombreMes } from '../../datos/redes.js'
import { comoLanzar, filasGaleria, textoReceta } from '../../datos/fichasPublicaciones.js'
import { Tarjeta } from '../mailing/piezas.jsx'
import { clicDetalle, useDetalle } from './Detalle.jsx'

const ICONO = { dia: '📅', hora: '🕒', largo: '✍️', llamado: '📣', hashtags: '#️⃣' }
const relativo = (v, base) => (base ? `${v >= base ? '+' : ''}${Math.round(((v - base) / base) * 100)} % vs promedio` : '')

function detalleOpcion(d, o, r, mes, detalleDe) {
  return {
    etiqueta: `¿Cómo lanzar? · ${d.t}`, titulo: o.l, chips: [nombreMes(mes), `${numero(o.n)} ${o.n === 1 ? 'publicación' : 'publicaciones'}`],
    kpis: [
      { t: 'Índice', v: numero(o.indice), c: o.indice >= 100 ? '#3fcf8e' : '#f0866b', sub: '100 = promedio del mes' },
      { t: 'Alcance por publicación', v: numero(Math.round(o.alcProm)), c: '#2fb8c4', sub: relativo(o.alcProm, r.alcProm) },
      { t: 'Tasa de interacción', v: pct(o.tasa), c: '#9085e9', sub: relativo(o.tasa, r.tasa) },
    ],
    bloques: [
      { t: `Contra las demás opciones de «${d.t.toLowerCase()}»`, grafica: 'meta', filas: d.opciones.map((x) => ({ l: x.l, v: numero(x.indice), n: x.indice, c: x.k === o.k ? '#f0c341' : '#5b6275' })) },
      { t: `Sus publicaciones · ${numero(o.n)} · de la mejor a la peor`, grafica: 'galeria', ancho: true, filas: filasGaleria(o.pubs, detalleDe) },
    ],
    nota: 'Índice = mitad alcance por publicación y mitad tasa de interacción, cada uno contra el promedio de todas las publicaciones del mes. Para ganar, una opción necesita al menos 2 publicaciones.',
    ancho: true,
  }
}

export function ComoLanzar({ items, mes, detalleDe }) {
  const abrir = useDetalle()
  const r = useMemo(() => comoLanzar(items), [items])
  // 17/12/2026: David pidió marcarla como Fase 3 (lo nuevo después de la fase 2 de REDES.md) y «En construcción».
  return <Tarjeta titulo={<>¿Cómo lanzar la próxima publicación? · {nombreMes(mes)} <span className="mkv2-cl-fase" data-tip="Fase 3 del módulo de Redes: todavía se está ajustando con datos reales">Fase 3 · En construcción 🚧</span></>}
    sub={`Qué les funcionó mejor a las ${numero(r.n)} publicaciones del mes. Índice 100 = promedio (mitad alcance por publicación, mitad tasa de interacción). Clic en una opción para ver sus publicaciones.`}>
    <div className="mkv2-cl">
      <div className="mkv2-cl-receta">
        <span className="mkv2-cl-receta-t">🏆 La receta del mes</span>
        <b>{textoReceta(r.receta)}</b>
        {r.receta.length > 0 && <span className="mkv2-cl-receta-chips">{r.receta.map((x) => <em key={x.k}>{ICONO[x.k]} {x.l.replace(/\s*\(.*\)$/, '')} <small>+{numero(x.mas)}</small></em>)}</span>}
      </div>
      <div className="mkv2-cl-grid">
        {r.dimensiones.map((d) => {
          const max = Math.max(150, ...d.opciones.map((o) => o.indice))
          return <section key={d.k} className="mkv2-cl-dim">
            <h3><span aria-hidden="true">{ICONO[d.k]}</span> {d.t}</h3>
            {d.sinHora && <p className="mkv2-nota">Meta no dio la hora de estas publicaciones.</p>}
            {d.opciones.map((o, i) => {
              const gana = d.ganadora?.k === o.k
              return <div key={o.k} className={`mkv2-cl-op mkv2-redes-clic ${gana ? 'is-gana' : ''} ${o.n < 2 ? 'is-pocas' : ''}`}
                data-tip={`${o.l} · ${numero(o.n)} ${o.n === 1 ? 'publicación' : 'publicaciones'} · alcance por publicación ${numero(Math.round(o.alcProm))} · tasa ${pct(o.tasa)}${o.n < 2 ? ' · muy pocas para ganar' : ''}`}
                {...clicDetalle(abrir, () => detalleOpcion(d, o, r, mes, detalleDe))}>
                <span className="mkv2-cl-op-l">{gana && <i aria-label="ganadora">🏆</i>}{o.l.replace(/\s*\(.*\)$/, '')}
                  <small>{numero(o.n)} {o.n === 1 ? 'pub.' : 'pubs.'}{/\(.*\)$/.test(o.l) ? ` · ${o.l.match(/\((.*)\)$/)[1]}` : ''}</small></span>
                <span className="mkv2-cl-op-barra">
                  <i style={{ width: `${Math.min(100, (o.indice / max) * 100)}%`, animationDelay: `${i * 60}ms` }} className={o.indice >= 100 ? 'is-arriba' : 'is-abajo'} />
                  <u style={{ left: `${(100 / max) * 100}%` }} aria-hidden="true" />
                </span>
                <b className={o.indice >= 100 ? 'is-arriba' : 'is-abajo'}>{numero(o.indice)}</b>
              </div>
            })}
          </section>
        })}
      </div>
      <p className="mkv2-nota mkv2-cl-ley"><span><i className="is-arriba" />arriba del promedio</span><span><i className="is-abajo" />abajo</span><span><u /> línea = promedio (100)</span><span>Se necesitan 2 publicaciones o más para ganar</span></p>
    </div>
  </Tarjeta>
}
