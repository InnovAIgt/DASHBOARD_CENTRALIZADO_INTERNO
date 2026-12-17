// Contenido del Resumen de Redes (17/12/2026, David: «que tengan más sentido, muestren info relevante y se miren
// mejor»; después: «están muy simples»). Reemplaza las donas de «Publicaciones por marca» y «Por red y formato» y
// rediseña «¿Qué marca va mejor?». Se quitó «¿Cumplimos lo programado?»: las publicaciones no se programan.
//   · Publicaciones por marca → mapa de burbujas (cuánto publica × cuánto rinde cada publicación) + filas.
//   · Por red y formato → matriz red × formato con calor por alcance por publicación + la mejor publicación.
//   · ¿Qué marca va mejor? → reparto, anillo, cambio, alcance día a día con su mejor día, FB/IG y su mejor publicación.
// Cálculos en datos/contenidoRedes.js. Todo se puede tocar y abre su detalle.
import { Fragment } from 'react'
import { numero, pct } from '../../datos/calculos.js'
import { COLOR_RED, FORMATOS, MARCAS, tituloLimpio } from '../../datos/redes.js'
import {
  alcanceRedMarca, cambioLegible, diasAlcanceMarca, lecturaFormatos, lecturaMarcas, mapaMarcas, rendimientoPorFormato, rendimientoPorMarca,
} from '../../datos/contenidoRedes.js'
import { Tarjeta } from '../mailing/piezas.jsx'
import { Anillo } from './piezasRedes.jsx'

const nombreFormato = (f) => `${f.red === 'fb' ? 'Facebook' : 'Instagram'} · ${FORMATOS[f.formato] ?? f.formato}`
const corto = (m) => MARCAS[m]?.corto ?? m
const diaMes = (d) => `${d.slice(8, 10)}/${d.slice(5, 7)}`
const CUADRANTES = {
  estrella: { t: 'Publica mucho y rinde', c: '#3fcf8e' },
  joya: { t: 'Publica poco, pero rinde', c: '#f0c341' },
  volumen: { t: 'Publica mucho, rinde poco', c: '#ef8b5b' },
  baja: { t: 'Publica poco y rinde poco', c: '#7c8799' },
}

/** Chip de cambio contra el mes anterior: ▲ 17 % o ▲ ×829 (cuando el mes anterior casi no tuvo). */
export function Cambio({ actual, anterior }) {
  const c = cambioLegible(actual, anterior)
  if (!c) return null
  return <span className={`mkv2-cr-cambio ${c.sube ? 'is-sube' : 'is-baja'}`} data-tip={c.tip}>{c.sube ? '▲' : '▼'} {c.texto}</span>
}

/* ------------------------------------------------------------------------------ Publicaciones por marca */

/** Mapa de burbujas: eje X = publicadas, eje Y = alcance por publicación, tamaño = interacciones. */
function MapaBurbujas({ puntos, promN, promAlc, onElegir, activa }) {
  const W = 420
  const H = 230
  const m = { i: 46, d: 16, a: 14, b: 30 }
  const maxN = Math.max(...puntos.map((p) => p.n), 1) * 1.2
  const maxA = Math.max(...puntos.map((p) => p.alcProm), 1) * 1.25
  const maxI = Math.max(...puntos.map((p) => p.interacciones), 1)
  const x = (n) => m.i + (n / maxN) * (W - m.i - m.d)
  const y = (a) => H - m.b - (a / maxA) * (H - m.a - m.b)
  const r = (i) => 9 + Math.sqrt(i / maxI) * 17
  return <svg className="mkv2-cr-mapa" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Mapa de marcas: publicadas contra alcance por publicación">
    <rect x={x(promN)} y={m.a} width={W - m.d - x(promN)} height={y(promAlc) - m.a} className="mkv2-cr-zona is-estrella" />
    <rect x={m.i} y={m.a} width={x(promN) - m.i} height={y(promAlc) - m.a} className="mkv2-cr-zona is-joya" />
    <rect x={x(promN)} y={y(promAlc)} width={W - m.d - x(promN)} height={H - m.b - y(promAlc)} className="mkv2-cr-zona is-volumen" />
    <line x1={x(promN)} x2={x(promN)} y1={m.a} y2={H - m.b} className="mkv2-cr-prom" />
    <line x1={m.i} x2={W - m.d} y1={y(promAlc)} y2={y(promAlc)} className="mkv2-cr-prom" />
    <text x={W - m.d - 4} y={m.a + 11} textAnchor="end" className="mkv2-cr-zona-t" fill={CUADRANTES.estrella.c}>Publica mucho y rinde</text>
    <text x={m.i + 4} y={m.a + 11} className="mkv2-cr-zona-t" fill={CUADRANTES.joya.c}>Publica poco, pero rinde</text>
    <text x={W - m.d - 4} y={H - m.b - 5} textAnchor="end" className="mkv2-cr-zona-t" fill={CUADRANTES.volumen.c}>Publica mucho, rinde poco</text>
    <line x1={m.i} x2={W - m.d} y1={H - m.b} y2={H - m.b} className="mkv2-cr-eje" />
    <line x1={m.i} x2={m.i} y1={m.a} y2={H - m.b} className="mkv2-cr-eje" />
    <text x={(W + m.i) / 2} y={H - 8} textAnchor="middle" className="mkv2-cr-eje-t">Publicaciones del mes →</text>
    <text x={12} y={(H - m.b + m.a) / 2} textAnchor="middle" className="mkv2-cr-eje-t" transform={`rotate(-90 12 ${(H - m.b + m.a) / 2})`}>Alcance por publicación →</text>
    <text x={m.i - 5} y={y(promAlc) + 3} textAnchor="end" className="mkv2-cr-eje-n">{numero(Math.round(promAlc))}</text>
    <text x={x(promN)} y={H - m.b + 12} textAnchor="middle" className="mkv2-cr-eje-n">prom. {promN.toFixed(1)}</text>
    {puntos.map((p, i) => <g key={p.marca} className={`mkv2-cr-burbuja ${activa === p.marca ? 'is-activa' : ''}`} style={{ animationDelay: `${0.2 + i * 0.12}s`, transformOrigin: `${x(p.n)}px ${y(p.alcProm)}px` }}
      onClick={() => onElegir(p.marca)} data-tip={`${MARCAS[p.marca].nombre}\n${numero(p.n)} publicadas · ${numero(Math.round(p.alcProm))} por publicación · ${numero(p.interacciones)} interacciones\n${CUADRANTES[p.cuadrante].t}`}>
      <circle cx={x(p.n)} cy={y(p.alcProm)} r={r(p.interacciones)} fill={MARCAS[p.marca].color} />
      <text x={x(p.n)} y={y(p.alcProm) + 3.5} textAnchor="middle" className="mkv2-cr-burbuja-t">{p.n}</text>
      {/* El nombre va al lado de la burbuja (a la izquierda si no cabe a la derecha), para no tapar las zonas. */}
      <text x={x(p.n) > W * 0.62 ? x(p.n) - r(p.interacciones) - 6 : x(p.n) + r(p.interacciones) + 6} y={y(p.alcProm) + 4}
        textAnchor={x(p.n) > W * 0.62 ? 'end' : 'start'} className="mkv2-cr-burbuja-n">{corto(p.marca)}</text>
    </g>)}
  </svg>
}

/** «Publicaciones por marca»: mapa de cuánto publica y cuánto rinde, y una fila por marca con FB/IG. */
export function PublicacionesPorMarca({ items, marcas, activa = '', onElegir }) {
  const filas = rendimientoPorMarca(items, marcas)
  const mapa = mapaMarcas(filas)
  const cuad = Object.fromEntries(mapa.puntos.map((p) => [p.marca, p.cuadrante]))
  const maxN = Math.max(...filas.map((f) => f.n), 1)
  const lectura = lecturaMarcas(filas, corto)
  return <Tarjeta titulo="Publicaciones por marca" sub="¿Quién publica más y a quién le rinde más cada publicación? · burbuja = interacciones · clic para ver el detalle">
    {mapa.puntos.length > 1 && <MapaBurbujas {...mapa} activa={activa} onElegir={onElegir} />}
    <div className="mkv2-cr-marcas">
      {filas.map((f, i) => <button type="button" key={f.marca} className={`mkv2-cr-fila ${activa === f.marca ? 'is-activa' : ''}`} style={{ '--c': MARCAS[f.marca].color, animationDelay: `${i * 0.07}s` }}
        onClick={() => onElegir(f.marca)} data-tip={`${MARCAS[f.marca].nombre}: ${f.fb} en Facebook y ${f.ig} en Instagram`}>
        <span className="mkv2-cr-fila-nombre"><b>{corto(f.marca)}</b>{cuad[f.marca] && <em style={{ color: CUADRANTES[cuad[f.marca]].c }}>{CUADRANTES[cuad[f.marca]].t}</em>}</span>
        <span className="mkv2-cr-pista" style={{ '--w': `${(f.n / maxN) * 100}%` }}>
          {f.fb > 0 && <i style={{ flex: f.fb, background: COLOR_RED.fb }}>FB {f.fb}</i>}
          {f.ig > 0 && <i style={{ flex: f.ig, background: COLOR_RED.ig }}>IG {f.ig}</i>}
          {f.n === 0 && <i className="is-cero">sin publicaciones</i>}
        </span>
        <span className="mkv2-cr-fila-num"><b>{f.alcProm === null ? '—' : numero(Math.round(f.alcProm))}</b><small>por publ. · {f.tasa === null ? '—' : pct(f.tasa)}</small></span>
      </button>)}
    </div>
    {lectura && <p className="mkv2-redes-lectura">{lectura}</p>}
  </Tarjeta>
}

/* ------------------------------------------------------------------------------ Por red y formato */

/** «Por red y formato»: matriz red × formato; el color dice cuánta gente alcanza cada publicación. */
export function PorRedYFormato({ items, activo = '', onElegir, onPub }) {
  const r = rendimientoPorFormato(items)
  const formatos = Object.keys(FORMATOS).filter((f) => r.filas.some((x) => x.formato === f))
  const celda = (red, formato) => r.filas.find((x) => x.red === red && x.formato === formato)
  const maxProm = Math.max(...r.filas.map((f) => f.alcProm ?? 0), 1)
  const mejor = r.filas.find((f) => f.clave === r.mejor)
  const lectura = lecturaFormatos(r, nombreFormato)
  const porRed = ['fb', 'ig'].map((red) => ({ red, n: r.filas.filter((f) => f.red === red).reduce((s, f) => s + f.n, 0) }))
  const total = porRed.reduce((s, x) => s + x.n, 0)
  if (!r.filas.length) return <Tarjeta titulo="Por red y formato" sub="Publicadas"><p className="mkv2-redes-vacio is-gris">Sin publicaciones con estos filtros</p></Tarjeta>
  return <Tarjeta titulo="Por red y formato" sub="Color = alcance por publicación (más intenso, más gente) · clic en una celda para ver sus publicaciones">
    <div className="mkv2-cr-matriz" style={{ gridTemplateColumns: `92px repeat(${formatos.length}, minmax(0, 1fr))` }}>
      <span />
      {formatos.map((f) => <span key={f} className="mkv2-cr-matriz-col">{FORMATOS[f]}</span>)}
      {['fb', 'ig'].map((red, ri) => <Fragment key={red}>
        <span className="mkv2-cr-matriz-fila" style={{ '--c': COLOR_RED[red] }}><b>{red === 'fb' ? 'Facebook' : 'Instagram'}</b>
          <small>{numero(porRed[ri].n)} publ. · {total ? Math.round((porRed[ri].n / total) * 100) : 0} %</small></span>
        {formatos.map((formato, ci) => {
          const x = celda(red, formato)
          if (!x) return <span key={formato} className="mkv2-cr-celda is-vacia">—<small>no se usó</small></span>
          const fuerza = (x.alcProm ?? 0) / maxProm
          return <button type="button" key={formato} className={`mkv2-cr-celda ${activo === x.clave ? 'is-activa' : ''} ${r.mejor === x.clave ? 'is-mejor' : ''}`}
            style={{ '--c': COLOR_RED[red], '--f': `${Math.round(12 + fuerza * 60)}%`, animationDelay: `${(ri * formatos.length + ci) * 0.05}s` }}
            onClick={() => onElegir(x.clave)} data-tip={`${nombreFormato(x)}\n${numero(x.n)} publicaciones · ${numero(x.alcance)} de alcance en total`}>
            {r.mejor === x.clave && <em className="mkv2-cr-celda-copa">🏆</em>}
            <strong>{x.alcProm === null ? '—' : numero(Math.round(x.alcProm))}</strong>
            <small>{numero(x.n)} publ. · {x.tasa === null ? '—' : pct(x.tasa)}</small>
          </button>
        })}
      </Fragment>)}
    </div>
    <div className="mkv2-cr-redes">
      {porRed.filter((x) => x.n > 0).map((x) => <i key={x.red} style={{ flex: x.n, background: COLOR_RED[x.red] }} />)}
    </div>
    {mejor?.mejor && <button type="button" className="mkv2-cr-top" style={{ '--c': COLOR_RED[mejor.red] }} onClick={() => onPub?.(mejor.mejor)} data-tip={mejor.mejor.titulo}>
      <span className="mkv2-cr-top-et">⭐ La mejor de {nombreFormato(mejor)}</span>
      <b className="mkv2-una-linea">{tituloLimpio(mejor.mejor.titulo)}</b>
      <span className="mkv2-cr-top-num">{numero(mejor.mejor.alcance)} alcance · {numero(mejor.mejor.interacciones)} interacciones · {corto(mejor.mejor.marca)}</span>
    </button>}
    {lectura && <p className="mkv2-redes-lectura">{lectura}</p>}
  </Tarjeta>
}

/* ------------------------------------------------------------------------------ ¿Qué marca va mejor? */

/** Alcance de cada día como columnas, con el mejor día marcado y su etiqueta. */
function ColumnasDia({ dias, color }) {
  if (dias.length < 2) return <div className="mkv2-cr-dias is-vacia">sin alcance diario</div>
  const max = Math.max(...dias.map(([, v]) => v), 1)
  const prom = dias.reduce((s, [, v]) => s + v, 0) / dias.length
  const iMax = dias.findIndex(([, v]) => v === max)
  return <div className="mkv2-cr-dias-caja">
    <div className="mkv2-cr-dias" style={{ '--c': color }}>
      <span className="mkv2-cr-dias-prom" style={{ bottom: `${(prom / max) * 100}%` }} data-tip={`Promedio: ${numero(Math.round(prom))} por día`} />
      {dias.map(([d, v], i) => <i key={d} className={i === iMax ? 'is-pico' : v >= prom ? 'is-arriba' : ''} style={{ height: `${Math.max(4, (v / max) * 100)}%`, animationDelay: `${i * 0.015}s` }}
        data-tip={`${diaMes(d)}: ${numero(v)}`} />)}
    </div>
    <span className="mkv2-cr-dias-pie"><span>{diaMes(dias[0][0])}</span><b>📈 Mejor día {diaMes(dias[iMax][0])} · {numero(max)}</b><span>{diaMes(dias[dias.length - 1][0])}</span></span>
  </div>
}

/** «¿Qué marca va mejor?»: reparto, y por marca su anillo, cambio, alcance día a día, FB/IG y su mejor publicación. */
export function QueMarcaVaMejor({ items, marcas, cuentas, mes, alcMarca, alcMarcaAnt, textoAnt, leadsDe, activa = '', onElegir }) {
  const filas = rendimientoPorMarca(items, marcas)
  const total = marcas.reduce((s, m) => s + (alcMarca[m] ?? 0), 0)
  const lider = [...marcas].sort((a, b) => (alcMarca[b] ?? 0) - (alcMarca[a] ?? 0))[0]
  return <Tarjeta titulo="¿Qué marca va mejor?" sub={`Alcance de sus cuentas (suma de cada día)${alcMarcaAnt ? ` ${textoAnt}` : ''} · clic para ver el detalle`}>
    {total > 0 && <div className="mkv2-cr-reparto" aria-label="Parte del alcance de cada marca">
      {marcas.filter((m) => alcMarca[m] > 0).map((m) => <i key={m} style={{ flex: alcMarca[m], background: MARCAS[m].color }} data-tip={`${MARCAS[m].nombre}: ${numero(alcMarca[m])} (${pct((alcMarca[m] / total) * 100)})`}>
        <span>{corto(m)} · {Math.round((alcMarca[m] / total) * 100)} %</span></i>)}
    </div>}
    <div className="mkv2-cr-tarjetas">
      {filas.map((f, i) => {
        const m = f.marca
        const alc = alcMarca[m] ?? 0
        const red = alcanceRedMarca(cuentas, mes, m)
        const tRed = red.fb + red.ig
        return <button type="button" key={m} className={`mkv2-cr-marca ${activa === m ? 'is-activa' : ''}`} style={{ '--c': MARCAS[m].color, animationDelay: `${i * 0.08}s` }}
          onClick={() => onElegir(m)} data-tip={`${MARCAS[m].nombre} (${MARCAS[m].pais}) · clic para ver el detalle`}>
          <span className="mkv2-cr-marca-cabeza">
            <Anillo pct={total ? (alc / total) * 100 : 0} color={MARCAS[m].color} />
            <span className="mkv2-cr-marca-titulo">
              <span><b>{MARCAS[m].corto}</b><em>{MARCAS[m].pais}</em>{lider === m && total > 0 && <em className="mkv2-cr-medalla">🏆 más alcance</em>}</span>
              <span className="mkv2-cr-marca-alc"><strong>{numero(alc)}</strong><small>alcance</small>{alcMarcaAnt && <Cambio actual={alc} anterior={alcMarcaAnt[m] ?? 0} />}</span>
            </span>
          </span>
          <ColumnasDia dias={diasAlcanceMarca(cuentas, mes, m)} color={MARCAS[m].color} />
          {tRed > 0 && <span className="mkv2-cr-marca-red">
            <span className="mkv2-cr-marca-red-barra">{['fb', 'ig'].filter((k) => red[k] > 0).map((k) => <i key={k} style={{ flex: red[k], background: COLOR_RED[k] }} />)}</span>
            <small><b style={{ color: COLOR_RED.fb }}>FB {Math.round((red.fb / tRed) * 100)} %</b> · <b style={{ color: COLOR_RED.ig }}>IG {Math.round((red.ig / tRed) * 100)} %</b> del alcance</small>
          </span>}
          <span className="mkv2-cr-marca-datos">
            <span><b>{numero(f.n)}</b><small>publicadas</small></span>
            <span><b>{f.alcProm === null ? '—' : numero(Math.round(f.alcProm))}</b><small>por publicación</small></span>
            <span><b>{f.tasa === null ? '—' : pct(f.tasa)}</b><small>interacción</small></span>
            <span><b className="mkv2-redes-rosa">{leadsDe(m)}</b><small>leads</small></span>
          </span>
          {f.mejor && <span className="mkv2-cr-marca-top" data-tip={f.mejor.titulo}>⭐ <b className="mkv2-una-linea">{tituloLimpio(f.mejor.titulo)}</b><small>{numero(f.mejor.alcance)}</small></span>}
        </button>
      })}
    </div>
  </Tarjeta>
}
