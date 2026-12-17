// Canales de marketing · Redes sociales · ANUNCIOS · «Estado de la cuenta en Meta» (17/12/2026, pedido de David: lo que
// el bot «RED — Meta Ads Intelligence» lee y el dashboard no tenía). Tres pestañas, solo lectura:
//   · Cambios del mes: quién cambió qué en la cuenta publicitaria (presupuestos, pausas, anuncios nuevos…).
//   · Recomendaciones de Meta: lo que Meta sugiere y el puntaje de oportunidad (0–100) si Meta lo da.
//   · Anuncios con problemas: rechazados, con problemas o en revisión, y por qué.
// Datos: /api/marketing/redes/estado-cuenta (server/redes/saludCuenta.js). Filtro de país: por la cuenta de cada país.
import { useMemo, useState } from 'react'
import { ChevronDown, ShieldCheck } from 'lucide-react'
import { numero } from '../../datos/calculos.js'
import { dinero, MARCAS, PAISES } from '../../datos/redes.js'
import { useEstadoCuenta } from '../../datos/useRedesDatos.js'
import { Aviso } from '../mailing/piezas.jsx'
import { TarjetaCompacta } from './piezasRedes.jsx'
import './estadoCuenta.css'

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

/** Agrupa los anuncios con problemas por motivo (el mismo aviso en muchos anuncios va en un solo renglón). */
function agruparPorMotivo(lista) {
  const g = new Map()
  for (const p of lista) {
    const k = `${p.estado}|${p.motivos.join(' · ') || ESTADO_TXT[p.estado] || p.estado}`
    g.set(k, [...(g.get(k) ?? []), p])
  }
  return [...g].map(([k, ads]) => ({ k, estado: ads[0].estado, motivo: k.split('|')[1], ads })).sort((a, b) => b.ads.length - a.ads.length)
}

function GrupoProblema({ g }) {
  return <details className={`mkv2-ec-grupo is-${String(g.estado).toLowerCase()}`}>
    <summary>
      <span className="mkv2-ec-grupo-fotos" aria-hidden="true">{g.ads.slice(0, 3).map((p) => (p.miniatura ? <img key={p.id} src={p.miniatura} alt="" loading="lazy" referrerPolicy="no-referrer" /> : <span key={p.id} className="mkv2-ec-sin-img" />))}</span>
      <span><b>{g.motivo}</b><small>{numero(g.ads.length)} {g.ads.length === 1 ? 'anuncio' : 'anuncios'} · {[...new Set(g.ads.map((p) => MARCAS[p.marca]?.corto ?? p.pais))].join(', ')} · clic para ver la lista</small></span>
      <em className="mkv2-ec-estado">{ESTADO_TXT[g.estado] ?? humano(g.estado)}</em>
    </summary>
    <ul className="mkv2-ec-grupo-lista">{g.ads.map((p) => <li key={p.id}>
      {p.miniatura ? <img src={p.miniatura} alt="" loading="lazy" referrerPolicy="no-referrer" /> : <span className="mkv2-ec-sin-img" />}
      <span><b>{p.nombre}</b><small>{p.campana ?? 'Sin campaña'}{p.actualizado ? ` · último cambio ${fechaCorta(p.actualizado).split(' · ')[0]}/${p.actualizado.slice(2, 4)}` : ''}</small></span>
    </li>)}</ul>
  </details>
}

const errorProb = (e) => { const m = (e?.cuentas ?? []).map((c) => c.errores?.problemas).find(Boolean); return m ? `Meta no dejó leer los anuncios con problemas: ${m}` : null }

export function EstadoCuenta({ mes, filtros = {}, anuncios = [] }) {
  const [abierta, setAbierta] = useState(() => { try { return localStorage.getItem('mkv2-ec-abierta') === '1' } catch { return false } })
  const est = useEstadoCuenta(mes)
  const [vista, setVista] = useState('cambios')
  const ver = (x) => !filtros.pais || x.pais === filtros.pais
  const e = est.estado
  const cambios = useMemo(() => (e?.cambios ?? []).filter((c) => ver(c) && String(c.fecha ?? '').startsWith(mes)), [e, mes, filtros.pais]) // eslint-disable-line react-hooks/exhaustive-deps
  const recs = useMemo(() => (e?.recomendaciones ?? []).filter(ver), [e, filtros.pais]) // eslint-disable-line react-hooks/exhaustive-deps
  const problemas = useMemo(() => (e?.problemas ?? []).filter(ver), [e, filtros.pais]) // eslint-disable-line react-hooks/exhaustive-deps
  // Activos = encendidos en Meta o de una campaña que gastó en el mes elegido; el resto son anuncios viejos (17/12/2026:
  // salían 51 «con problemas», casi todos de campañas de meses pasados con el mismo aviso).
  const gastaron = useMemo(() => new Set(anuncios.filter((a) => a.mes === mes && a.gastado > 0).map((a) => a.campana)), [anuncios, mes])
  const activos = problemas.filter((p) => p.activo || gastaron.has(p.campana))
  const anteriores = problemas.filter((p) => !(p.activo || gastaron.has(p.campana)))
  const [verAnteriores, setVerAnteriores] = useState(false)
  // Sin cambios en el mes: se muestran los últimos que Meta dio, para que se vea que la lectura funciona.
  const ultimos = useMemo(() => (e?.cambios ?? []).filter(ver).slice(0, 10), [e, filtros.pais]) // eslint-disable-line react-hooks/exhaustive-deps
  const errorCambios = (e?.cuentas ?? []).map((c) => c.errores?.cambios).find(Boolean)
  const puntajes = (e?.cuentas ?? []).filter((c) => ver(c) && c.puntaje != null)
  const porDia = useMemo(() => {
    const g = new Map()
    for (const c of cambios) { const d = String(c.fecha).slice(0, 10); g.set(d, [...(g.get(d) ?? []), c]) }
    return [...g]
  }, [cambios])
  const rechazados = activos.filter((p) => p.estado === 'DISAPPROVED').length

  const titulo = 'Estado de la cuenta en Meta'
  const sub = 'Qué cambió en la cuenta, qué recomienda Meta y qué anuncios tienen problemas · solo lectura'
  if (est.cargando) return <TarjetaCompacta color="#7fb0f0" icono={<ShieldCheck size={15} />} titulo={titulo} sub={sub}><p className="mkv2-redes-vacio is-gris">Leyendo la cuenta en Meta…</p></TarjetaCompacta>
  if (est.error) return <Aviso titulo="No se pudo leer el estado de la cuenta" texto={est.error} onReintentar={est.reintentar} />

  const fichas = [
    { k: 'cambios', ico: '🛠', n: cambios.length, t: cambios.length === 1 ? 'cambio este mes' : 'cambios este mes', tono: '' },
    { k: 'recs', ico: '💡', n: recs.length, t: recs.length === 1 ? 'recomendación de Meta' : 'recomendaciones de Meta', tono: recs.length ? 'is-aviso' : '' },
    { k: 'problemas', ico: activos.length ? '🚫' : '✅', n: activos.length, t: `${activos.length === 1 ? 'anuncio activo' : 'anuncios activos'} con problemas${rechazados ? ` · ${rechazados} rechazados` : ''}${anteriores.length ? ` · ${anteriores.length} viejos` : ''}`, tono: activos.length ? 'is-mal' : 'is-bien' },
  ]
  // 17/12/2026 (Keily: «satura la pestaña»): plegada por defecto; se ven solo las fichas y los puntajes. La flecha o
  // una ficha la despliegan. Se recuerda en este navegador.
  const plegar = (v) => { setAbierta(v); try { localStorage.setItem('mkv2-ec-abierta', v ? '1' : '0') } catch { /* solo en memoria */ } }
  return <TarjetaCompacta color="#7fb0f0" icono={<ShieldCheck size={15} />} titulo={titulo} sub={sub}
    derecha={<button type="button" className={`mkv2-ec-plegar ${abierta ? 'is-abierta' : ''}`} onClick={() => plegar(!abierta)} aria-expanded={abierta}>
      {abierta ? 'Ocultar detalle' : 'Ver detalle'}<ChevronDown size={15} /></button>}
    nota={abierta ? est.avisos.map((a) => <p key={a} className="mkv2-nota">{a}</p>) : null}>
    <div className="mkv2-ec-fichas">
      {fichas.map((f) => <button key={f.k} type="button" className={`mkv2-ec-ficha ${f.tono} ${abierta && vista === f.k ? 'is-activa' : ''}`} onClick={() => { setVista(f.k); plegar(true) }} aria-pressed={abierta && vista === f.k}>
        <span aria-hidden="true">{f.ico}</span><b>{numero(f.n)}</b><small>{f.t}</small></button>)}
      {puntajes.map((c) => <Medidor key={c.cuenta} puntaje={c.puntaje} etiqueta={`Puntaje ${PAISES[c.pais] ?? c.pais}`} />)}
    </div>

    {abierta && vista === 'cambios' && (porDia.length ? <ol className="mkv2-ec-linea">
      {porDia.map(([dia, lista]) => <li key={dia}>
        <span className="mkv2-ec-dia">{dia.slice(8, 10)}/{dia.slice(5, 7)}</span>
        <div className="mkv2-ec-cambios">{lista.map((c, i) => <div key={i} className="mkv2-ec-cambio">
          <b>{c.texto}</b>
          <span>{c.objeto && <em data-tip={c.tipoObjeto ?? undefined}>{c.objeto}</em>}
            {(c.antes != null || c.despues != null) && <span className="mkv2-ec-de-a">{valor(c.antes, c) ?? '—'} → <b>{valor(c.despues, c) ?? '—'}</b></span>}</span>
          <small>{fechaCorta(c.fecha).split(' · ')[1]}{c.quien ? ` · ${c.quien}` : ''} · {MARCAS[c.marca]?.corto ?? c.pais}</small>
        </div>)}</div>
      </li>)}
    </ol> : errorCambios ? <p className="mkv2-redes-vacio is-gris">Meta no dejó leer el historial de cambios: {errorCambios}</p>
      : <div><p className="mkv2-redes-vacio is-gris">Nadie cambió nada en la cuenta este mes.</p>
        {ultimos.length > 0 && <><p className="mkv2-nota">Últimos cambios que da Meta:</p><div className="mkv2-ec-cambios">{ultimos.map((c, i) => <div key={i} className="mkv2-ec-cambio">
          <b>{c.texto}</b><span>{c.objeto && <em>{c.objeto}</em>}{(c.antes != null || c.despues != null) && <span className="mkv2-ec-de-a">{valor(c.antes, c) ?? '—'} → <b>{valor(c.despues, c) ?? '—'}</b></span>}</span>
          <small>{fechaCorta(c.fecha)}{c.quien ? ` · ${c.quien}` : ''} · {MARCAS[c.marca]?.corto ?? c.pais}</small></div>)}</div></>}</div>)}

    {abierta && vista === 'recs' && (recs.length ? <div className="mkv2-ec-recs">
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

    {abierta && vista === 'problemas' && <div className="mkv2-ec-problemas">
      {activos.length ? agruparPorMotivo(activos).map((g) => <GrupoProblema key={g.k} g={g} />)
        : <p className="mkv2-redes-vacio is-gris">{errorProb(e) ?? '✅ Ningún anuncio activo tiene problemas, está rechazado ni en revisión.'}</p>}
      {anteriores.length > 0 && <>
        <button type="button" className="mkv2-ec-ver-ant" onClick={() => setVerAnteriores((v) => !v)} aria-expanded={verAnteriores}>
          {verAnteriores ? 'Ocultar' : 'Ver'} {numero(anteriores.length)} {anteriores.length === 1 ? 'anuncio viejo' : 'anuncios viejos'} con avisos (campañas apagadas, no urgen) {verAnteriores ? '▲' : '▼'}</button>
        {verAnteriores && agruparPorMotivo(anteriores).map((g) => <GrupoProblema key={g.k} g={g} />)}
      </>}
      <p className="mkv2-nota">Activos = el anuncio y su campaña están encendidos en Meta, o la campaña gastó en el mes elegido.</p>
    </div>}
  </TarjetaCompacta>
}
