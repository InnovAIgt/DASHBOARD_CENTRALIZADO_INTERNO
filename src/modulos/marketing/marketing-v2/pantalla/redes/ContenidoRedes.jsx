// Contenido del Resumen de Redes (17/12/2026, David: «que tengan más sentido, muestren info relevante y se miren
// mejor»). Reemplaza las donas de «Publicaciones por marca» y «Por red y formato» y rediseña «¿Qué marca va mejor?».
// Se quitó «¿Cumplimos lo programado?»: las publicaciones no se programan, así que no servía.
// Cálculos en datos/contenidoRedes.js. Todo se puede tocar y abre su detalle.
import { numero, pct } from '../../datos/calculos.js'
import { COLOR_RED, FORMATOS, MARCAS } from '../../datos/redes.js'
import { alcanceDiarioMarca, cambioLegible, lecturaFormatos, lecturaMarcas, rendimientoPorFormato, rendimientoPorMarca } from '../../datos/contenidoRedes.js'
import { Tarjeta } from '../mailing/piezas.jsx'

const nombreFormato = (f) => `${f.red === 'fb' ? 'Facebook' : 'Instagram'} · ${FORMATOS[f.formato] ?? f.formato}`
const corto = (m) => MARCAS[m]?.corto ?? m

/** Chip de cambio contra el mes anterior: ▲ 17 %, ▲ ×829 (cuando el mes anterior casi no tuvo) o «nuevo». */
export function Cambio({ actual, anterior }) {
  const c = cambioLegible(actual, anterior)
  if (!c) return null
  return <span className={`mkv2-cr-cambio ${c.sube ? 'is-sube' : 'is-baja'}`} data-tip={c.tip}>{c.sube ? '▲' : '▼'} {c.texto}</span>
}

/** Mini línea del alcance de cada día (se dibuja al aparecer). */
function MiniLinea({ valores = [], color }) {
  if (valores.length < 2) return <div className="mkv2-cr-linea is-vacia">sin alcance diario</div>
  const max = Math.max(...valores, 1)
  const pts = valores.map((v, i) => [(i / (valores.length - 1)) * 100, 30 - (v / max) * 26 - 2])
  const linea = pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')
  return <svg className="mkv2-cr-linea" viewBox="0 0 100 32" preserveAspectRatio="none" style={{ '--c': color }} aria-hidden="true">
    <polygon points={`0,32 ${linea} 100,32`} className="mkv2-cr-linea-area" />
    <polyline points={linea} className="mkv2-cr-linea-trazo" />
  </svg>
}

/** «Publicaciones por marca»: cuántas en cada red y cuánto rinde cada publicación. */
export function PublicacionesPorMarca({ items, marcas, activa = '', onElegir }) {
  const filas = rendimientoPorMarca(items, marcas)
  const maxN = Math.max(...filas.map((f) => f.n), 1)
  const mejor = [...filas].filter((f) => f.n > 0 && f.alcProm).sort((a, b) => b.alcProm - a.alcProm)[0]?.marca
  const lectura = lecturaMarcas(filas, corto)
  return <Tarjeta titulo="Publicaciones por marca" sub="Cuántas salieron en cada red y cuánto rinde cada una · clic para ver el detalle">
    <div className="mkv2-cr-marcas">
      {filas.map((f, i) => <button type="button" key={f.marca} className={`mkv2-cr-fila ${activa === f.marca ? 'is-activa' : ''}`} style={{ '--c': MARCAS[f.marca].color, animationDelay: `${i * 0.07}s` }}
        onClick={() => onElegir(f.marca)} data-tip={`${MARCAS[f.marca].nombre}: ${f.fb} en Facebook y ${f.ig} en Instagram`}>
        <span className="mkv2-cr-fila-cabeza"><b>{corto(f.marca)}</b>{mejor === f.marca && <em className="mkv2-cr-medalla">🏆 rinde más</em>}<strong>{numero(f.n)}<small> publicadas</small></strong></span>
        <span className="mkv2-cr-pista" style={{ '--w': `${(f.n / maxN) * 100}%` }}>
          {f.fb > 0 && <i style={{ flex: f.fb, background: COLOR_RED.fb }}>FB {f.fb}</i>}
          {f.ig > 0 && <i style={{ flex: f.ig, background: COLOR_RED.ig }}>IG {f.ig}</i>}
        </span>
        <span className="mkv2-cr-datos">
          <span><b>{f.alcProm === null ? '—' : numero(Math.round(f.alcProm))}</b><small>alcance por publicación</small></span>
          <span><b>{f.tasa === null ? '—' : pct(f.tasa)}</b><small>interacción</small></span>
        </span>
      </button>)}
    </div>
    {lectura && <p className="mkv2-redes-lectura">{lectura}</p>}
  </Tarjeta>
}

/** «Por red y formato»: qué formato llega a más gente por publicación (no solo cuál se usa más). */
export function PorRedYFormato({ items, activo = '', onElegir }) {
  const r = rendimientoPorFormato(items)
  const usados = r.filas.filter((f) => f.n > 0)
  const maxProm = Math.max(...r.filas.map((f) => f.alcProm ?? 0), 1)
  const lectura = lecturaFormatos(r, nombreFormato)
  const sinUsar = r.filas.length - usados.length
  return <Tarjeta titulo="Por red y formato" sub="Los 8 formatos · ordenados por alcance de cada publicación · clic para ver el detalle">
    {usados.length ? <div className="mkv2-cr-formatos">
      {r.filas.map((f, i) => f.n === 0
        ? <button type="button" key={f.clave} className="mkv2-cr-formato is-vacio" style={{ '--c': COLOR_RED[f.red], animationDelay: `${i * 0.05}s` }}
          onClick={() => onElegir(f.clave)} data-tip={`${nombreFormato(f)}: no se usó este mes · clic para comparar con los demás`}>
          <span className="mkv2-cr-formato-cabeza"><b><span className={`mkv2-redes-red is-${f.red}`}>{f.red === 'fb' ? 'FB' : 'IG'}</span> {FORMATOS[f.formato] ?? f.formato}</b></span>
          <span className="mkv2-cr-formato-num"><strong>—</strong><small>no se usó este mes</small></span>
        </button>
        : <button type="button" key={f.clave} className={`mkv2-cr-formato ${activo === f.clave ? 'is-activa' : ''} ${r.mejor === f.clave ? 'is-mejor' : ''}`}
          style={{ '--c': COLOR_RED[f.red], animationDelay: `${i * 0.05}s` }} onClick={() => onElegir(f.clave)} data-tip={`${nombreFormato(f)}: ${numero(f.n)} publicaciones · clic para ver el detalle`}>
          <span className="mkv2-cr-formato-cabeza"><b><span className={`mkv2-redes-red is-${f.red}`}>{f.red === 'fb' ? 'FB' : 'IG'}</span> {FORMATOS[f.formato] ?? f.formato}</b>
            {r.mejor === f.clave ? <em className="mkv2-cr-medalla">🏆 mejor</em> : <small>{numero(f.n)} {f.n === 1 ? 'publicación' : 'publicaciones'}</small>}</span>
          <span className="mkv2-cr-formato-num"><strong>{f.alcProm === null ? '—' : numero(Math.round(f.alcProm))}</strong><small>alcance por publicación</small></span>
          <span className="mkv2-cr-barra"><i style={{ width: `${((f.alcProm ?? 0) / maxProm) * 100}%`, animationDelay: `${0.15 + i * 0.05}s` }} /></span>
          <span className="mkv2-cr-formato-pie">{r.mejor === f.clave && <>{numero(f.n)} publ. · </>}{f.tasa === null ? 'sin interacción' : `${pct(f.tasa)} interacción`}</span>
        </button>)}
    </div> : <p className="mkv2-redes-vacio is-gris">Sin publicaciones con estos filtros</p>}
    {lectura && <p className="mkv2-redes-lectura">{lectura}{sinUsar > 0 && ` ${sinUsar} de los 8 formatos no se usaron este mes.`}</p>}
  </Tarjeta>
}

/** «¿Qué marca va mejor?»: parte del alcance, cambio contra el mes anterior, alcance día a día y lo que rinde. */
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
        return <button type="button" key={m} className={`mkv2-cr-marca ${activa === m ? 'is-activa' : ''}`} style={{ '--c': MARCAS[m].color, animationDelay: `${i * 0.08}s` }}
          onClick={() => onElegir(m)} data-tip={`${MARCAS[m].nombre} (${MARCAS[m].pais}) · clic para ver el detalle`}>
          <span className="mkv2-cr-marca-cabeza"><b>{MARCAS[m].corto}</b><em>{MARCAS[m].pais}</em>{lider === m && total > 0 && <em className="mkv2-cr-medalla">🏆 más alcance</em>}</span>
          <span className="mkv2-cr-marca-alc"><strong>{numero(alc)}</strong><small>alcance</small>{alcMarcaAnt && <Cambio actual={alc} anterior={alcMarcaAnt[m] ?? 0} />}</span>
          <MiniLinea valores={alcanceDiarioMarca(cuentas, mes, m)} color={MARCAS[m].color} />
          <span className="mkv2-cr-marca-datos">
            <span><b>{numero(f.n)}</b><small>publicadas</small></span>
            <span><b>{f.alcProm === null ? '—' : numero(Math.round(f.alcProm))}</b><small>por publicación</small></span>
            <span><b>{f.tasa === null ? '—' : pct(f.tasa)}</b><small>interacción</small></span>
            <span><b className="mkv2-redes-rosa">{leadsDe(m)}</b><small>leads</small></span>
          </span>
        </button>
      })}
    </div>
  </Tarjeta>
}
