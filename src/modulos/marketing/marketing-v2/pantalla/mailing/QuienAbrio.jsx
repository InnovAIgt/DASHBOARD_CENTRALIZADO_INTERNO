// Canales de marketing · Mailing · Campañas → detalle de una campaña: «¿QUIÉN ABRIÓ Y QUIÉN HIZO CLIC?» (17/12/2026,
// tarea de Keily). Cálculo en datos/quienAbrio.js con las filas del detalle por correo (webhook + historial de Brevo,
// cruzadas con Cumplimiento en solo lectura).
//   - Pestañas: Hizo clic · Abrió · Solo apertura automática (Apple) · No abrió, con su número.
//   - Resumen: personas y empresas que hicieron clic, empresas más interesadas y, por ejecutivo, cuántos de sus clientes
//     abrieron o hicieron clic (a quién llamar).
//   - Tabla por persona (buscador, «solo clientes identificados»), clic = su ficha, y descarga en Excel.
//   - Con `ejecutivo` (detalle de un comercial en Comparar campañas, opción B de Keily): una fila por persona juntando
//     sus campañas («Clic en 1 de 3»), sin «A quién llamar» (ya es un solo comercial) y columna «Campañas».
import { useMemo, useState } from 'react'
import { Download, MousePointerClick, Eye, Apple, MailX, Search, Users } from 'lucide-react'
import { numero } from '../../datos/calculos.js'
import { textosCampana } from '../../datos/campana.js'
import { exportarExcel } from '../../datos/excel.js'
import { filtrarPersonas, GRUPOS_QA, quienAbrio } from '../../datos/quienAbrio.js'
import { Ficha } from './Ficha.jsx'
import './quienAbrio.css'

const COLOR = { clic: '#8b74ff', abrio: '#2f86c9', apple: '#8c93a3', no: '#5b6275' }
const ICONO = { clic: MousePointerClick, abrio: Eye, apple: Apple, no: MailX }
const HORA = new Intl.DateTimeFormat('es-GT', { timeZone: 'America/Guatemala', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
const cuando = (iso) => { const t = Date.parse(iso); return Number.isNaN(t) ? '—' : HORA.format(new Date(t)) }
const enlace = (u) => (u === 'ENLACE_DE_BAJA' ? 'Enlace de baja' : String(u ?? '').replace(/^https?:\/\/(www\.)?/, ''))
const iniciales = (n) => String(n ?? '?').split(/\s+/).filter(Boolean).slice(0, 2).map((x) => x[0]).join('').toUpperCase()
const VISIBLES = 25

export function QuienAbrio({ c = null, filas = [], ejecutivo = null, campanaDe = null }) {
  const comercial = Boolean(ejecutivo)
  const r = useMemo(() => quienAbrio(filas, { porPersona: comercial }), [filas, comercial])
  const [grupo, setGrupo] = useState(() => (r.conteos.clic ? 'clic' : r.conteos.abrio ? 'abrio' : 'todos'))
  const [texto, setTexto] = useState('')
  const [solo, setSolo] = useState(false)
  const [todas, setTodas] = useState(false)
  const [ficha, setFicha] = useState(null)
  const lista = useMemo(() => filtrarPersonas(r.personas, { grupo, texto, soloIdentificados: solo }), [r, grupo, texto, solo])
  const nombres = useMemo(() => {
    if (!comercial) return { [c.id]: c }
    const ids = [...new Set(filas.map((f) => f.campana_id))]
    return Object.fromEntries(ids.map((id) => [id, campanaDe?.(id) ?? { id }]))
  }, [comercial, c, filas, campanaDe])
  const nombreCampana = (id) => textosCampana(nombres[id], id, { fecha: false }).titulo
  const veces = (p) => `${p.clicEn ? `Clic en ${numero(p.clicEn)}` : p.abrioEn ? `Abrió ${numero(p.abrioEn)}` : 'Recibió'} de ${numero(p.recibio)} ${p.recibio === 1 ? 'campaña' : 'campañas'}`
  if (!r.total) return null
  const maxEj = Math.max(1, ...r.ejecutivos.map((e) => e.abrieron))
  const reales = r.conteos.clic + r.conteos.abrio

  const exportar = () => exportarExcel({
    nombreBase: comercial ? `quien-abrio-comercial-${String(ejecutivo).toLowerCase().replace(/[^a-z0-9áéíóúñ]+/gi, '-')}` : `quien-abrio-campana-${c.id}`,
    titulo: `QUIÉN ABRIÓ Y QUIÉN HIZO CLIC · ${comercial ? `Cartera de ${ejecutivo}` : textosCampana(c).unaLinea}`,
    subtitulo: 'Detalle por correo (webhook e historial de Brevo) cruzado con Cumplimiento. La apertura automática de Apple no es una persona leyendo.',
    columnas: [
      { label: 'Resultado', valor: (p) => GRUPOS_QA[p.grupo].nombre, ancho: 22 },
      { label: 'Correo', valor: (p) => p.correo, ancho: 34 },
      { label: 'Cliente', valor: (p) => (p.tipo === 'exacta' ? p.cliente : p.tipo === 'posible' ? `Posible: ${p.cliente}` : 'Sin identificar'), ancho: 36 },
      { label: 'País', valor: (p) => p.pais || '—', ancho: 8 },
      comercial ? { label: 'Campañas', valor: (p) => `${veces(p)}: ${p.campanas.map((x) => `${nombreCampana(x.id)} (${GRUPOS_QA[x.grupo].corto})`).join(' · ')}`, ancho: 60 }
        : { label: 'Ejecutivo', valor: (p) => p.ejecutivo ?? '—', ancho: 26 },
      { label: 'Primera apertura', valor: (p) => cuando(p.primeraApertura), ancho: 20 },
      { label: 'Aperturas', valor: (p) => p.aperturas, ancho: 11 },
      { label: 'Primer clic', valor: (p) => cuando(p.primerClic), ancho: 20 },
      { label: 'Enlaces', valor: (p) => p.enlaces.map(enlace).join(' · '), ancho: 50 },
    ],
    filas: lista,
    filtros: [comercial ? ['Comercial', ejecutivo] : ['Campaña', textosCampana(c).unaLinea], ['Resultado', grupo === 'todos' ? 'Todos' : GRUPOS_QA[grupo].nombre], ['Buscar', texto || '—'], ['Solo clientes identificados', solo ? 'Sí' : 'No']],
  })

  return <section className="mkv2-qa">
    <header className="mkv2-qa-cabeza">
      <span className="mkv2-qa-ico" aria-hidden="true"><Users size={16} /></span>
      <div><h4>¿Quién abrió y quién hizo clic?</h4>
        <small>{comercial ? 'De su cartera, en todas sus campañas · ' : ''}{numero(r.total)} personas a las que les llegó · {numero(r.identificadas)} identificadas en Cumplimiento · la apertura automática de Apple no cuenta como lectura</small></div>
    </header>

    <div className="mkv2-qa-grupos" role="tablist" aria-label="Resultado">
      {Object.keys(GRUPOS_QA).map((g) => {
        const Ico = ICONO[g]
        return <button key={g} type="button" role="tab" aria-selected={grupo === g} className={grupo === g ? 'is-activo' : ''} style={{ '--g': COLOR[g] }}
          onClick={() => { setGrupo(g); setTodas(false) }}>
          <span className="mkv2-qa-gico"><Ico size={15} /></span>
          <span><b>{numero(r.conteos[g])}</b><small>{GRUPOS_QA[g].nombre}</small></span>
          <i style={{ width: `${(r.conteos[g] / r.total) * 100}%` }} />
        </button>
      })}
    </div>

    {reales > 0 && <div className="mkv2-qa-resumen">
      <div className="mkv2-qa-frase">
        <b>{numero(r.conteos.clic)}</b> {r.conteos.clic === 1 ? 'persona hizo' : 'personas hicieron'} clic{r.empresasConClic ? <> de <b>{numero(r.empresasConClic)}</b> {r.empresasConClic === 1 ? 'empresa' : 'empresas'}</> : null}
        {' '}y <b>{numero(r.conteos.abrio)}</b> más abrieron sin dar clic.
        {r.empresas.length > 0 && <span className="mkv2-qa-chips">{r.empresas.slice(0, 6).map((e) => <button key={e.nombre} type="button" onClick={() => { setGrupo('todos'); setTexto(e.nombre) }}
          data-tip={`${e.nombre}: ${e.abrieron} abrieron · ${e.clics} clic · clic para verlos`}>{e.clics > 0 && <MousePointerClick size={11} />}{e.nombre}<em>{e.abrieron}</em></button>)}</span>}
      </div>
      {!comercial && r.ejecutivos.length > 0 && <div className="mkv2-qa-ejes">
        <span className="mkv2-qa-etq">A quién llamar · por ejecutivo</span>
        {r.ejecutivos.slice(0, 6).map((e) => <button key={e.nombre} type="button" className="mkv2-qa-eje" onClick={() => { setGrupo('todos'); setTexto(e.nombre) }} data-tip="Clic para ver sus clientes">
          <span className="mkv2-qa-av">{iniciales(e.nombre)}</span>
          <span className="mkv2-qa-eje-t"><b>{e.nombre}</b><small>{numero(e.abrieron)} abrieron · {numero(e.clics)} clic</small>
            <span className="mkv2-qa-pista"><i className="is-abrio" style={{ width: `${(e.abrieron / maxEj) * 100}%` }} /><i className="is-clic" style={{ width: `${(e.clics / maxEj) * 100}%` }} /></span></span>
        </button>)}
      </div>}
    </div>}

    <div className="mkv2-qa-barra">
      <label className="mkv2-qa-buscar"><Search size={14} /><input type="search" value={texto} placeholder="Buscar correo, cliente o ejecutivo" onChange={(e) => setTexto(e.target.value)} /></label>
      <label className="mkv2-qa-solo"><input type="checkbox" checked={solo} onChange={(e) => setSolo(e.target.checked)} />Solo clientes identificados</label>
      <button type="button" className={`mkv2-qa-todos ${grupo === 'todos' ? 'is-activo' : ''}`} onClick={() => setGrupo('todos')}>Ver todos</button>
      <button type="button" className="mkv2-qa-excel" onClick={exportar} disabled={!lista.length}><Download size={13} /> Excel</button>
    </div>

    {!lista.length ? <p className="mkv2-redes-vacio is-gris">Nadie con estos filtros.</p> : <div className="mkv2-qa-tabla" role="table">
      <div className="mkv2-qa-fila is-cabeza" role="row"><span>Persona</span><span>Cliente</span><span>{comercial ? 'Campañas' : 'Ejecutivo'}</span><span>Abrió</span><span>Clic</span></div>
      {(todas ? lista : lista.slice(0, VISIBLES)).map((p) => <div key={p.correo} role="row" tabIndex={0} className={`mkv2-qa-fila is-${p.grupo}`} style={{ '--g': COLOR[p.grupo] }}
        onClick={() => setFicha(p)} onKeyDown={(e) => { if (e.key === 'Enter') setFicha(p) }} data-tip="Clic para ver su ficha">
        <span className="mkv2-qa-persona"><i aria-hidden="true" /><b className="mkv2-recorte">{p.correo}</b><small>{GRUPOS_QA[p.grupo].nombre}</small></span>
        <span className={`mkv2-qa-cliente is-${p.tipo}`}>{p.tipo === 'exacta' ? <><b className="mkv2-recorte">{p.cliente}</b><small>{p.pais}{p.cargos.length ? ` · ${p.cargos.join(', ').toLowerCase()}` : ''}</small></>
          : p.tipo === 'posible' ? <><b className="mkv2-recorte">{p.cliente}</b><small>posible (por dominio){p.otros ? ` · +${p.otros}` : ''}</small></> : <small>Sin identificar</small>}</span>
        {comercial ? <span className="mkv2-qa-camp" data-tip={p.campanas.map((x) => `${GRUPOS_QA[x.grupo].corto}: ${nombreCampana(x.id)}`).join('\n')}>
          <b>{veces(p)}</b><span className="mkv2-qa-puntos">{p.campanas.map((x, i) => <i key={i} style={{ background: COLOR[x.grupo] }} />)}</span></span>
        : <span className="mkv2-qa-ej">{p.ejecutivo ? <><span className="mkv2-qa-av is-mini">{iniciales(p.ejecutivo)}</span><span className="mkv2-recorte">{p.ejecutivo}</span></> : <small>—</small>}</span>}
        <span className="mkv2-qa-abrio">{p.primeraApertura ? <><b>{cuando(p.primeraApertura)}</b><small>{p.aperturas > 1 ? `${numero(p.aperturas)} veces` : '1 vez'}</small></>
          : p.grupo === 'apple' ? <small>automática (Apple)</small> : <small>—</small>}</span>
        <span className="mkv2-qa-clic">{p.grupo === 'clic' ? <><b>{cuando(p.primerClic)}</b><small className="mkv2-recorte" data-tip={p.enlaces.join('\n')}>{p.enlaces.length ? p.enlaces.map(enlace).join(' · ') : 'sin enlace registrado'}</small></> : <small>—</small>}</span>
      </div>)}
      {lista.length > VISIBLES && <button type="button" className="mkv2-qa-mas" onClick={() => setTodas((v) => !v)}>{todas ? 'Ver menos' : `Ver las ${numero(lista.length)}`}</button>}
    </div>}
    {ficha && <Ficha filas={ficha.filas ?? [ficha.fila]} nombres={nombres} onCerrar={() => setFicha(null)} />}
  </section>
}
