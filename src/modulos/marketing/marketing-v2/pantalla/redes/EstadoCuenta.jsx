// Canales de marketing · Redes sociales · ANUNCIOS · «Estado de la cuenta en Meta» (17/12/2026, pedido de David: lo que
// el bot «RED — Meta Ads Intelligence» lee y el dashboard no tenía). Tres pestañas, solo lectura:
//   · Cambios del mes: quién cambió qué en la cuenta publicitaria (presupuestos, pausas, anuncios nuevos…).
//   · Recomendaciones de Meta: lo que Meta sugiere y el puntaje de oportunidad (0–100) si Meta lo da.
//   · Anuncios con problemas: rechazados, con problemas o en revisión, y por qué.
// Datos: /api/marketing/redes/estado-cuenta (server/redes/saludCuenta.js). Filtro de país: por la cuenta de cada país.
import { useMemo, useState } from 'react'
import { ShieldCheck } from 'lucide-react'
import { numero } from '../../datos/calculos.js'
import { dinero, MARCAS, PAISES } from '../../datos/redes.js'
import { useEstadoCuenta } from '../../datos/useRedesDatos.js'
import { Aviso } from '../mailing/piezas.jsx'
import { TarjetaCompacta } from './piezasRedes.jsx'

const ESTADO_TXT = { DISAPPROVED: 'Rechazado', WITH_ISSUES: 'Con problemas', PENDING_REVIEW: 'En revisión' }
const MONEDA = { GT: 'GTQ', SV: 'USD' }
const humano = (t) => String(t ?? '').toLowerCase().replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase())
const fechaCorta = (f) => (f ? `${f.slice(8, 10)}/${f.slice(5, 7)} · ${f.slice(11, 16)}` : '—')

/** Valor de un cambio: presupuestos en centavos → dinero de la moneda del país. */
function valor(v, c) {
  if (v == null) return null
  const n = Number(v)
  return c.enCentavos && Number.isFinite(n) ? dinero(n / 100, MONEDA[c.pais] ?? 'USD') : v
}

/** Medidor semicircular del puntaje de oportunidad (0–100). */
function Medidor({ puntaje, etiqueta }) {
  const p = Math.max(0, Math.min(100, Number(puntaje) || 0))
  const color = p >= 80 ? '#3fcf8e' : p >= 50 ? '#f0c341' : '#f08a96'
  const L = Math.PI * 50
  return <div className="mkv2-ec-medidor" style={{ '--c': color }}>
    <svg viewBox="0 0 120 70" role="img" aria-label={`Puntaje de oportunidad ${p} de 100`}>
      <path d="M10 62 A50 50 0 0 1 110 62" className="mkv2-ec-medidor-fondo" />
      <path d="M10 62 A50 50 0 0 1 110 62" className="mkv2-ec-medidor-arco" style={{ strokeDasharray: `${(p / 100) * L} ${L}` }} />
    </svg>
    <b>{p}</b><small>{etiqueta}</small>
  </div>
}

export function EstadoCuenta({ mes, filtros = {} }) {
  const est = useEstadoCuenta(mes)
  const [vista, setVista] = useState('cambios')
  const ver = (x) => !filtros.pais || x.pais === filtros.pais
  const e = est.estado
  const cambios = useMemo(() => (e?.cambios ?? []).filter((c) => ver(c) && String(c.fecha ?? '').startsWith(mes)), [e, mes, filtros.pais]) // eslint-disable-line react-hooks/exhaustive-deps
  const recs = useMemo(() => (e?.recomendaciones ?? []).filter(ver), [e, filtros.pais]) // eslint-disable-line react-hooks/exhaustive-deps
  const problemas = useMemo(() => (e?.problemas ?? []).filter(ver), [e, filtros.pais]) // eslint-disable-line react-hooks/exhaustive-deps
  const puntajes = (e?.cuentas ?? []).filter((c) => ver(c) && c.puntaje != null)
  const porDia = useMemo(() => {
    const g = new Map()
    for (const c of cambios) { const d = String(c.fecha).slice(0, 10); g.set(d, [...(g.get(d) ?? []), c]) }
    return [...g]
  }, [cambios])
  const rechazados = problemas.filter((p) => p.estado === 'DISAPPROVED').length

  const titulo = 'Estado de la cuenta en Meta'
  const sub = 'Qué cambió en la cuenta, qué recomienda Meta y qué anuncios tienen problemas · solo lectura'
  if (est.cargando) return <TarjetaCompacta color="#7fb0f0" icono={<ShieldCheck size={15} />} titulo={titulo} sub={sub}><p className="mkv2-redes-vacio is-gris">Leyendo la cuenta en Meta…</p></TarjetaCompacta>
  if (est.error) return <Aviso titulo="No se pudo leer el estado de la cuenta" texto={est.error} onReintentar={est.reintentar} />

  const fichas = [
    { k: 'cambios', ico: '🛠', n: cambios.length, t: cambios.length === 1 ? 'cambio este mes' : 'cambios este mes', tono: '' },
    { k: 'recs', ico: '💡', n: recs.length, t: recs.length === 1 ? 'recomendación de Meta' : 'recomendaciones de Meta', tono: recs.length ? 'is-aviso' : '' },
    { k: 'problemas', ico: problemas.length ? '🚫' : '✅', n: problemas.length, t: problemas.length ? `con problemas${rechazados ? ` · ${rechazados} rechazados` : ''}` : 'anuncios con problemas', tono: problemas.length ? 'is-mal' : 'is-bien' },
  ]
  return <TarjetaCompacta color="#7fb0f0" icono={<ShieldCheck size={15} />} titulo={titulo} sub={sub}
    nota={est.avisos.map((a) => <p key={a} className="mkv2-nota">{a}</p>)}>
    <div className="mkv2-ec-fichas">
      {fichas.map((f) => <button key={f.k} type="button" className={`mkv2-ec-ficha ${f.tono} ${vista === f.k ? 'is-activa' : ''}`} onClick={() => setVista(f.k)} aria-pressed={vista === f.k}>
        <span aria-hidden="true">{f.ico}</span><b>{numero(f.n)}</b><small>{f.t}</small></button>)}
      {puntajes.map((c) => <Medidor key={c.cuenta} puntaje={c.puntaje} etiqueta={`Puntaje ${PAISES[c.pais] ?? c.pais}`} />)}
    </div>

    {vista === 'cambios' && (porDia.length ? <ol className="mkv2-ec-linea">
      {porDia.map(([dia, lista]) => <li key={dia}>
        <span className="mkv2-ec-dia">{dia.slice(8, 10)}/{dia.slice(5, 7)}</span>
        <div className="mkv2-ec-cambios">{lista.map((c, i) => <div key={i} className="mkv2-ec-cambio">
          <b>{c.texto}</b>
          <span>{c.objeto && <em data-tip={c.tipoObjeto ?? undefined}>{c.objeto}</em>}
            {(c.antes != null || c.despues != null) && <span className="mkv2-ec-de-a">{valor(c.antes, c) ?? '—'} → <b>{valor(c.despues, c) ?? '—'}</b></span>}</span>
          <small>{fechaCorta(c.fecha).split(' · ')[1]}{c.quien ? ` · ${c.quien}` : ''} · {MARCAS[c.marca]?.corto ?? c.pais}</small>
        </div>)}</div>
      </li>)}
    </ol> : <p className="mkv2-redes-vacio is-gris">Sin cambios registrados este mes{e?.cuentas?.some((c) => c.errores?.cambios) ? ' (Meta no dejó leer el historial)' : ''}. Meta da los últimos 100 cambios de cada cuenta.</p>)}

    {vista === 'recs' && (recs.length ? <div className="mkv2-ec-recs">
      {recs.map((r, i) => <div key={i} className="mkv2-ec-rec">
        <span className="mkv2-ec-rec-ico" aria-hidden="true">💡</span>
        <span><b>{humano(r.tipo) || 'Recomendación'}</b>{r.texto && <small>{r.texto}</small>}
          {r.mejora && <small className="mkv2-ec-mejora">Mejora estimada: {r.mejora}</small>}</span>
        <span className="mkv2-ec-rec-der">{r.puntos != null && <em>+{numero(r.puntos)} puntos</em>}
          {r.objetos > 0 && <small>{numero(r.objetos)} {r.objetos === 1 ? 'campaña o anuncio' : 'campañas o anuncios'}</small>}
          {r.enlace && <a href={r.enlace} target="_blank" rel="noopener noreferrer">Ver en Meta ↗</a>}
          <small>{MARCAS[r.marca]?.corto ?? r.pais}</small></span>
      </div>)}
      <p className="mkv2-nota">Son sugerencias de Meta: el dashboard no aplica nada. Para aplicarlas hay que entrar al Administrador de anuncios.</p>
    </div> : <p className="mkv2-redes-vacio is-gris">{e?.cuentas?.some((c) => c.errores?.recomendaciones) ? 'Meta no dejó leer las recomendaciones (puede faltar un permiso del token).' : 'Meta no tiene recomendaciones para la cuenta ahora.'}</p>)}

    {vista === 'problemas' && (problemas.length ? <div className="mkv2-ec-problemas">
      {problemas.map((p) => <div key={p.id} className={`mkv2-ec-problema is-${String(p.estado).toLowerCase()}`}>
        {p.miniatura ? <img src={p.miniatura} alt="" loading="lazy" referrerPolicy="no-referrer" onError={(ev) => { ev.currentTarget.style.visibility = 'hidden' }} /> : <span className="mkv2-ec-sin-img" />}
        <span><b>{p.nombre}</b><small>{p.campana ?? 'Sin campaña'} · {MARCAS[p.marca]?.corto ?? p.pais}</small>
          {p.motivos.length > 0 && <ul>{p.motivos.map((m) => <li key={m}>{m}</li>)}</ul>}</span>
        <em className="mkv2-ec-estado">{ESTADO_TXT[p.estado] ?? humano(p.estado)}</em>
      </div>)}
    </div> : <p className="mkv2-redes-vacio is-gris">{e?.cuentas?.some((c) => c.errores?.problemas) ? 'Meta no dejó leer los anuncios con problemas.' : '✅ Ningún anuncio rechazado, con problemas ni en revisión.'}</p>)}
  </TarjetaCompacta>
}
