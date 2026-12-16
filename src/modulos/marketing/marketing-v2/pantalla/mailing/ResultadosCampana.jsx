// Canales de marketing · Mailing · Resultados generales: RESULTADOS POR CAMPAÑA, por país y por mes (16/12/2026). Una
// campaña junta sus envíos de Brevo (datos/campanasAgrupadas.js). Clic en una = sus envíos, países y cargos.
import { Fragment, useMemo, useState } from 'react'
import { ChevronDown, Download } from 'lucide-react'
import { diaGuatemala, fechaCorta, numero, pct, porcentaje } from '../../datos/calculos.js'
import { textosCampana } from '../../datos/campana.js'
import { agruparCampanas, textoSegmento } from '../../datos/campanasAgrupadas.js'
import { aCsv, descargarCsv } from '../../datos/csv.js'
import { InsigniaCargo, PildoraEntrega, Tarjeta } from './piezas.jsx'
import './resultadosCampana.css'

const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre']
const nombreMes = (m) => `${MESES[Number(m.slice(5, 7)) - 1]} ${m.slice(0, 4)}`
const s = (n, uno, varios) => (n === 1 ? uno : varios)
const fechas = (g) => (g.desde === g.hasta ? fechaCorta(`${g.desde}T12:00:00`) : `${fechaCorta(`${g.desde}T12:00:00`)} – ${fechaCorta(`${g.hasta}T12:00:00`)}`)

const Entrega = ({ r }) => (r?.enviados ? <span className="mkv2-rc-entrega"><PildoraEntrega tasa={r.entrega} semaforo={r.semaforo} /><small>{numero(r.entregados)} de {numero(r.enviados)}</small></span> : <span className="fv2-tenue">—</span>)

function Detalle({ g, filtrar }) {
  const lugares = [['Guatemala', g.paises.GT], ['El Salvador', g.paises.SV], ['Sin país (no está en la cartera)', g.sinPais]].filter(([, r]) => r?.enviados)
  const linea = (nombre, r) => <div key={nombre} className="mkv2-rc-linea"><span>{nombre}</span><small>{numero(r.entregados)} de {numero(r.enviados)}</small><PildoraEntrega tasa={r.entrega ?? r.tasas?.entrega} semaforo={r.semaforo} /></div>
  return <div className="mkv2-rc-detalle">
    <div className="mkv2-rc-bloques">
      <section><h4>Segmento y objetivo</h4>
        <p><b>Cargos:</b> {g.cargos.length ? g.cargos.join(', ') : g.marca || 'sin definir'}</p>
        <p><b>Sectores:</b> {g.sectores.length ? g.sectores.join(', ') : 'no lo dice el nombre'}</p>
        <p><b>Objetivo:</b> {g.objetivo}{g.estado === 'confirmado' ? ' (confirmado)' : ' (sugerido)'}</p></section>
      <section><h4>Entrega por país</h4>{lugares.length ? lugares.map(([n, r]) => linea(n, r)) : <p>—</p>}</section>
      <section><h4>Entrega por cargo de la persona</h4>{g.porCargo.length ? g.porCargo.map((r) => linea(r.nombre, r)) : <p>—</p>}</section>
    </div>
    <h4>{numero(g.envios.length)} {s(g.envios.length, 'envío', 'envíos')} en Brevo</h4>
    <div className="mkv2-rc-envios">{g.envios.map((c) => { const t = textosCampana(c); return <button type="button" key={c.id} onClick={() => filtrar({ campanas: [String(c.id)] })} title={`${t.tip}\nClic para ver solo este envío en todo el dashboard`}>
      <span><b>{t.titulo}</b><small>{t.linea}{c.sectorEnvio ? ` · ${c.sectorEnvio}` : ''}</small></span>
      <InsigniaCargo cargo={c.cargo} /><em>{numero(c.totales.enviados)}</em><PildoraEntrega tasa={c.tasas.entrega} semaforo={c.semaforo} /></button> })}</div>
  </div>
}

export function ResultadosCampana({ campanas, filas, filtrar }) {
  const grupos = useMemo(() => agruparCampanas(campanas, filas), [campanas, filas])
  const meses = useMemo(() => [...new Set(grupos.map((g) => g.mes))].sort().reverse(), [grupos])
  const [mes, setMes] = useState('')
  const [abierta, setAbierta] = useState('')
  const elegido = meses.includes(mes) ? mes : ''
  const lista = elegido ? grupos.filter((g) => g.mes === elegido) : grupos
  const suma = (f) => lista.reduce((n, g) => n + (f(g) || 0), 0)
  const total = (r) => { const env = suma((g) => r(g)?.enviados); const ent = suma((g) => r(g)?.entregados); return env ? `${pct(porcentaje(ent, env))}` : '—' }
  const csv = () => descargarCsv(`resultados-por-campana_${diaGuatemala(new Date().toISOString())}`, aCsv([
    { label: 'Campaña', valor: (g) => g.nombre }, { label: 'Mes', valor: (g) => nombreMes(g.mes) }, { label: 'Fechas de envío', valor: fechas },
    { label: 'Cargos', valor: (g) => g.cargos.join(' / ') || g.marca }, { label: 'Sectores', valor: (g) => g.sectores.join(' / ') }, { label: 'Objetivo', valor: (g) => g.objetivo },
    { label: 'Envíos de Brevo', valor: (g) => g.envios.length }, { label: 'Correos enviados', valor: (g) => g.totales.enviados }, { label: 'Personas', valor: (g) => g.personas ?? '' },
    { label: 'Entregados', valor: (g) => g.totales.entregados }, { label: '% Entrega', valor: (g) => g.totales.tasas.entrega }, { label: '% Apertura', valor: (g) => g.totales.tasas.apertura }, { label: '% Clic', valor: (g) => g.totales.tasas.clic },
    ...[['GT', 'Guatemala'], ['SV', 'El Salvador']].flatMap(([p, n]) => [{ label: `Enviados ${n}`, valor: (g) => g.paises[p]?.enviados ?? '' }, { label: `Entregados ${n}`, valor: (g) => g.paises[p]?.entregados ?? '' }, { label: `% Entrega ${n}`, valor: (g) => g.paises[p]?.entrega ?? '' }]),
    { label: 'Sin país', valor: (g) => g.sinPais?.enviados ?? '' },
  ], lista))
  return <Tarjeta titulo="Resultados por campaña" sub="Una campaña junta sus envíos de Brevo del mismo tema y mes · clic en una para ver sus envíos, países y cargos"
    acciones={<>
      {meses.length > 1 && <div className="mkv2-segmento" role="group" aria-label="Mes">{['', ...meses].map((m) => <button type="button" key={m} className={elegido === m ? 'is-activo' : ''} aria-pressed={elegido === m} onClick={() => setMes(m)}>{m ? nombreMes(m) : 'Todos los meses'}</button>)}</div>}
      <button type="button" className="fv2-pildora" onClick={csv} disabled={!lista.length}><Download size={13} aria-hidden="true" />Descargar CSV</button></>}>
    <div className="fv2-tabla-caja"><table className="fv2-tabla mkv2-tabla mkv2-rc">
      <thead><tr><th scope="col">Campaña</th><th scope="col">Mes</th><th scope="col" className="num">Correos</th><th scope="col" className="num">Personas</th><th scope="col" className="num">Entrega</th>
        <th scope="col" className="num">Guatemala</th><th scope="col" className="num">El Salvador</th><th scope="col" className="num">Apertura</th><th scope="col" className="num">Clic</th></tr></thead>
      <tbody>
        {lista.map((g) => { const a = abierta === g.clave; const ver = () => setAbierta(a ? '' : g.clave); return <Fragment key={g.clave}>
          <tr className={`mkv2-fila-clic ${a ? 'is-abierta' : ''}`} onClick={ver}>
            <td><button type="button" className="mkv2-rc-nombre" aria-expanded={a} onClick={(e) => { e.stopPropagation(); ver() }}><ChevronDown size={14} aria-hidden="true" />
              <span><b>{g.nombre}</b><small>{textoSegmento(g)} · {g.objetivo}</small></span></button></td>
            <td><span className="fv2-sin-salto">{nombreMes(g.mes)}</span><small className="mkv2-rc-sub">{numero(g.envios.length)} {s(g.envios.length, 'envío', 'envíos')} · {fechas(g)}</small></td>
            <td className="num">{numero(g.totales.enviados)}</td><td className="num">{g.personas == null ? '—' : numero(g.personas)}</td>
            <td className="num"><PildoraEntrega tasa={g.totales.tasas.entrega} semaforo={g.totales.semaforo} /></td>
            <td className="num"><Entrega r={g.paises.GT} /></td><td className="num"><Entrega r={g.paises.SV} /></td>
            <td className="num">{pct(g.totales.tasas.apertura)}</td><td className="num">{pct(g.totales.tasas.clic)}</td></tr>
          {a && <tr className="mkv2-rc-fila-detalle"><td colSpan={9}><Detalle g={g} filtrar={filtrar} /></td></tr>}
        </Fragment> })}
        {!lista.length && <tr><td colSpan={9} className="fv2-tabla-vacia">Sin campañas enviadas con los filtros actuales.</td></tr>}
      </tbody>
      {lista.length > 1 && <tfoot><tr><td>{numero(lista.length)} campañas</td><td>{numero(suma((g) => g.envios.length))} envíos</td><td className="num">{numero(suma((g) => g.totales.enviados))}</td>
        <td className="num" data-tip="No se suman: la misma persona puede estar en varias campañas">—</td><td className="num">{total((g) => g.totales)}</td><td className="num">{total((g) => g.paises.GT)}</td><td className="num">{total((g) => g.paises.SV)}</td>
        <td className="num">{pct(porcentaje(suma((g) => g.totales.aperturas), suma((g) => g.totales.entregados)))}</td><td className="num">{pct(porcentaje(suma((g) => g.totales.clics), suma((g) => g.totales.entregados)))}</td></tr></tfoot>}
    </table></div>
    <p className="mkv2-nota">Correos = todos los envíos; Personas = cada una se cuenta una vez. El país sale de la cartera de clientes (Brevo no lo da): quien no está ahí se ve en el detalle como «Sin país».</p>
  </Tarjeta>
}
