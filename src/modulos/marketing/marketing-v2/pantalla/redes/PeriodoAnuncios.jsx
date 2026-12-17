// Canales de marketing · Redes sociales · PERÍODO DE VARIOS MESES (17/12/2026, pedido de Keily). Cálculos en
// datos/periodoAnuncios.js.
//   - PeriodoAnuncios (arriba de Anuncios, con 2 o más meses marcados): por país, el total del período en su moneda,
//     las conversaciones mes a mes y el ranking de campañas (🏆 más conversaciones, ⚡ más eficiente).
//   - HallazgosPeriodo (Resumen): frases calculadas con esos números, por país.
import { Lightbulb, Megaphone } from 'lucide-react'
import { numero, pct } from '../../datos/calculos.js'
import { dinero, MARCAS, nombreMes } from '../../datos/redes.js'
import { PAISES_HIST } from '../../datos/historico.js'
import { anunciosDelPeriodo, porMesPais, rankingCampanas, totalesPais } from '../../datos/periodoAnuncios.js'
import { Bandera } from '../../../flujo-ventas-v2/pantalla/comunes.jsx'
import { TarjetaCompacta } from './piezasRedes.jsx'
import { textoMeses } from './BarraRedes.jsx'
import './periodoAnuncios.css'

const MEDALLA = ['🥇', '🥈', '🥉']

function PanelPais({ p, anuncios, meses, tc, filtros }) {
  const filas = anunciosDelPeriodo(anuncios, meses, filtros)
  const t = totalesPais(filas, p.pais, tc)
  if (!t.campanas) return null
  const d = (v) => (v == null ? '—' : dinero(v, p.moneda))
  const pm = porMesPais(anuncios, meses, p.pais, tc, filtros)
  const maxMes = Math.max(1, ...pm.map((x) => x.mensajes))
  const r = rankingCampanas(filas, p.pais, tc)
  const kpis = [
    ['📣', 'Campañas', numero(t.campanas)], ['💰', 'Inversión', d(t.inversion)], ['💬', 'Conversaciones', numero(t.mensajes)],
    ['🏷️', 'Costo / conversación', d(t.costo)], ['👥', 'Personas alcanzadas', numero(t.alcance)], ['👁', 'Impresiones', numero(t.impresiones)], ['🖱', 'Clics', numero(t.clics)],
    ['🎯', 'CTR', t.ctr == null ? '—' : pct(t.ctr)],
  ]
  return <section className="mkv2-pa-pais" style={{ '--c': p.color }}>
    <header className="mkv2-pa-cabeza"><Bandera pais={p.pais} /><b>{p.nombre}</b><small>{p.moneda === 'GTQ' ? 'en quetzales' : 'en dólares'}</small></header>
    <div className="mkv2-pa-kpis">
      {kpis.map(([i, l, v]) => <span key={l} className={l === 'Conversaciones' ? 'is-fuerte' : ''}><i aria-hidden="true">{i}</i><small>{l}</small><b>{v}</b></span>)}
    </div>
    <div className="mkv2-pa-meses" aria-label="Conversaciones por mes">
      {pm.map((x, i) => <span key={x.mes} data-tip={`${nombreMes(x.mes)}\nConversaciones: ${numero(x.mensajes)}\nInversión: ${d(x.inversion)}\nCosto: ${d(x.costo)} c/u`}>
        <b>{numero(x.mensajes)}</b>
        <span className="mkv2-pa-barra"><i style={{ height: `${(x.mensajes / maxMes) * 100}%`, animationDelay: `${i * 70}ms` }} /></span>
        <small>{nombreMes(x.mes).slice(0, 3)}</small><em>{d(x.costo)}</em>
      </span>)}
    </div>
    <div className="mkv2-pa-ranking">
      <span className="mkv2-pa-etiqueta">Campañas más destacadas · {numero(r.total)} en el período</span>
      {r.lista.map((c, i) => {
        const esMas = c.clave === r.masConv?.clave
        const esBarata = c.clave === r.masBarata?.clave
        return <div key={c.clave} className={`mkv2-pa-camp ${esMas ? 'is-oro' : ''}`}>
          <span className="mkv2-pa-pos">{MEDALLA[i] ?? i + 1}</span>
          {c.miniatura ? <img className="mkv2-pa-img" src={c.miniatura} alt="" loading="lazy" referrerPolicy="no-referrer" /> : <span className="mkv2-pa-img is-vacia"><Megaphone size={14} /></span>}
          <span className="mkv2-pa-camp-t">
            <b data-tip={c.campana}>{c.campana}</b>
            <small>{MARCAS[c.marca]?.corto ?? ''}{c.meses.length ? ` · ${c.meses.map((m) => nombreMes(m).slice(0, 3)).join(', ')}` : ''} {c.alcance ? ` · ${numero(c.alcance)} personas alcanzadas` : ''} · {numero(c.impresiones)} impresiones{c.ctr != null ? ` · CTR ${pct(c.ctr)}` : ''}</small>
            <span className="mkv2-pa-pista"><i style={{ width: `${(c.mensajes / r.maxMensajes) * 100}%` }} /></span>
            <span className="mkv2-pa-badges">{esMas && <em className="is-oro">🏆 Más conversaciones</em>}{esBarata && <em className="is-rayo">⚡ Más eficiente</em>}</span>
          </span>
          <span className="mkv2-pa-camp-n"><b>{numero(c.mensajes)}</b><small>conversaciones</small><em>{d(c.costo)} c/u · {d(c.inversion)}</em></span>
        </div>
      })}
      {r.masBarata && !r.lista.some((c) => c.clave === r.masBarata.clave) && <p className="mkv2-nota">⚡ Más eficiente: «{r.masBarata.campana}», {d(r.masBarata.costo)} por conversación ({numero(r.masBarata.mensajes)} conversaciones).</p>}
    </div>
  </section>
}

/** Arriba de Anuncios con varios meses marcados: el período por país. */
export function PeriodoAnuncios({ anuncios = [], meses = [], filtros = {}, tc = null, mesDetalle = '' }) {
  const paises = filtros.pais ? PAISES_HIST.filter((p) => p.pais === filtros.pais) : PAISES_HIST
  const f = { pais: filtros.pais, marca: filtros.marca, tipo: filtros.tipo }
  const hay = anunciosDelPeriodo(anuncios, meses, f).length > 0
  return <TarjetaCompacta color="#d9a520" icono={<Megaphone size={15} />} titulo={`Período · ${textoMeses(meses)}`}
    sub="Pauta de Meta de los meses marcados en el filtro «Mes» · cada país en su moneda · sin reclutamiento · conversaciones = mensajes iniciados">
    {!hay ? <p className="mkv2-redes-vacio is-gris">Sin campañas en estos meses con estos filtros.</p>
      : <div className={`mkv2-pa-paises ${paises.length === 1 ? 'is-uno' : ''}`}>{paises.map((p) => <PanelPais key={p.pais} p={p} anuncios={anuncios} meses={meses} tc={tc} filtros={f} />)}</div>}
    <p className="mkv2-nota">🏆 = la de más conversaciones · ⚡ = la de menor costo por conversación con al menos 10 conversaciones. Una campaña que corrió varios meses se suma en una sola. Las tarjetas y gráficas de arriba y de abajo son de {nombreMes(mesDetalle)}.</p>
  </TarjetaCompacta>
}

/** «**texto**» → texto en negrita (los hallazgos traen sus palabras clave marcadas así). */
function ConNegritas({ texto = '' }) {
  return texto.split(/\*\*(.+?)\*\*/g).map((t, i) => (i % 2 ? <b key={i}>{t}</b> : t))
}

/**
 * Resumen (17/12/2026, Keily: «que quede más chilero»): hallazgos del período por país, en tarjetitas de 2 columnas con
 * el número protagonista a la izquierda (verde = bueno, rojo = malo) y la frase corta con negritas. Clic: un mes lleva
 * todos los carruseles a ese mes; una campaña lleva a Anuncios.
 */
export function HallazgosPeriodo({ hallazgos = [], meses = [], onIr }) {
  if (!hallazgos.length) return null
  const porPais = PAISES_HIST.map((p) => ({ ...p, lista: hallazgos.filter((h) => h.pais === p.pais) })).filter((p) => p.lista.length)
  return <section className="mkv2-hz" aria-label="Lo que pasó">
    <header className="mkv2-hz-cabeza">
      <span className="mkv2-hz-foco" aria-hidden="true"><Lightbulb size={18} /></span>
      <div><h3>Lo que pasó {meses.length > 1 ? `en ${textoMeses(meses)}` : `en ${nombreMes(meses[0] ?? '')}`}</h3>
        <small>Hallazgos calculados con la pauta de Meta (sin reclutamiento) y los leads de Prospekt · se compara el último mes contra el anterior · clic para ir al detalle</small></div>
    </header>
    <div className={`mkv2-hz-paises ${porPais.length === 1 ? 'is-uno' : ''}`}>
      {porPais.map((p) => <section key={p.pais} className="mkv2-hz-pais" style={{ '--c': p.color }}>
        <header><Bandera pais={p.pais} /><b>{p.nombre}</b><small>{p.lista.length} hallazgos</small></header>
        <div className="mkv2-hz-lista">
          {p.lista.map((h, i) => {
            const Caja = h.ir && onIr ? 'button' : 'div'
            return <Caja key={i} {...(Caja === 'button' ? { type: 'button', onClick: () => onIr(h.ir), 'data-tip': h.ir.mes ? `Ver ${nombreMes(h.ir.mes)}` : 'Ir a Anuncios' } : {})}
              className={`mkv2-hz-item is-${h.tono}`} style={{ animationDelay: `${i * 60}ms` }}>
              <span className="mkv2-hz-num"><b>{h.grande ?? h.icono}</b><small>{h.chico ?? ''}</small></span>
              <span className="mkv2-hz-txt"><em><i aria-hidden="true">{h.icono}</i>{h.titulo ?? ''}</em>
                <span>{h.detalle ? <ConNegritas texto={h.detalle} /> : h.texto.replace(/^[^:]+: /, '')}</span></span>
            </Caja>
          })}
        </div>
      </section>)}
    </div>
  </section>
}
