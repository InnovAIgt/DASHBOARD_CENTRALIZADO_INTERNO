// Canales de marketing · Mailing · filtro «Campaña» con casillas (15/12/2026, pedido de Keily):
//   - se pueden marcar varias campañas; ninguna marcada = todas;
//   - cada campaña con su asunto, «#id · nombre real» y la FECHA en que se lanzó, alineada a la derecha;
//   - la más reciente arriba (opcionesFiltros) y solo las lanzadas desde el 01/11/2026 (corte en useMailingDatos);
//   - buscador, «Marcar todas» (o las encontradas) y «Limpiar». Se cierra con clic afuera o Esc.
import { useEffect, useMemo, useRef, useState } from 'react'
import { ChevronDown, Search } from 'lucide-react'
import { fechaCorta, numero } from '../../datos/calculos.js'
import { textosCampana } from '../../datos/campana.js'
import { INICIO_MAILING } from '../../datos/corteMailing.js'

const normal = (t) => String(t ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

/** campanas = opciones (ya ordenadas); elegidas = ids marcados (texto); cambiar(nuevosIds). */
export function SelectorCampanas({ campanas = [], elegidas = [], cambiar }) {
  const [abierto, setAbierto] = useState(false)
  const [buscar, setBuscar] = useState('')
  const caja = useRef(null)

  useEffect(() => {
    if (!abierto) return undefined
    const afuera = (e) => { if (!caja.current?.contains(e.target)) setAbierto(false) }
    const tecla = (e) => { if (e.key === 'Escape') setAbierto(false) }
    document.addEventListener('mousedown', afuera)
    document.addEventListener('keydown', tecla)
    return () => { document.removeEventListener('mousedown', afuera); document.removeEventListener('keydown', tecla) }
  }, [abierto])

  const marcadas = useMemo(() => new Set(elegidas.map(String)), [elegidas])
  const filas = useMemo(() => campanas.map((c) => ({ c, t: textosCampana(c, c.id, { fecha: false }), fecha: fechaCorta(c.fecha) })), [campanas])
  const visibles = useMemo(() => {
    const q = normal(buscar).trim()
    return q ? filas.filter((f) => normal(`${f.t.titulo} ${f.t.linea} ${f.fecha}`).includes(q)) : filas
  }, [filas, buscar])

  const alternar = (id) => { const k = String(id); cambiar(marcadas.has(k) ? elegidas.filter((x) => String(x) !== k) : [...elegidas, k]) }
  const marcarVisibles = () => cambiar([...new Set([...elegidas.map(String), ...visibles.map((f) => String(f.c.id))])])
  const unica = elegidas.length === 1 ? filas.find((f) => String(f.c.id) === String(elegidas[0])) : null
  const texto = !elegidas.length ? 'Todas las campañas'
    : elegidas.length === 1 ? (unica ? `${unica.t.titulo} · #${unica.c.id}` : `Campaña #${elegidas[0]}`)
      : `${numero(elegidas.length)} campañas`

  return <div className="mkv2-campo-v mkv2-selcamp" ref={caja}>
    <span id="mkv2-selcamp-etiqueta">Campaña</span>
    <button type="button" className={`mkv2-control mkv2-selcamp-boton ${elegidas.length ? 'is-puesto' : ''}`} aria-haspopup="dialog" aria-expanded={abierto}
      aria-labelledby="mkv2-selcamp-etiqueta mkv2-selcamp-valor" onClick={() => setAbierto((a) => !a)}>
      <span id="mkv2-selcamp-valor">{texto}</span><ChevronDown size={14} aria-hidden="true" />
    </button>
    {abierto && <div className="mkv2-selcamp-panel" role="dialog" aria-label="Elegir campañas">
      <div className="mkv2-selcamp-buscar">
        <Search size={14} aria-hidden="true" />
        <input className="mkv2-control" type="search" value={buscar} onChange={(e) => setBuscar(e.target.value)} placeholder="Buscar asunto, nombre, # o fecha" aria-label="Buscar campaña" autoFocus />
      </div>
      <div className="mkv2-selcamp-acciones">
        <button type="button" onClick={marcarVisibles} disabled={!visibles.length}>{buscar.trim() ? 'Marcar las encontradas' : 'Marcar todas'}</button>
        <button type="button" onClick={() => cambiar([])} disabled={!elegidas.length}>Limpiar</button>
        <small>{elegidas.length ? `${numero(elegidas.length)} de ${numero(campanas.length)} marcadas` : `${numero(campanas.length)} campañas`}</small>
      </div>
      <ul className="mkv2-selcamp-lista">
        {visibles.map(({ c, t, fecha }) => {
          const marcada = marcadas.has(String(c.id))
          return <li key={c.id}><label className={`mkv2-selcamp-op ${marcada ? 'is-marcada' : ''}`} title={`${t.titulo}\n${t.linea}`}>
            <input type="checkbox" className="fv2-casilla" checked={marcada} onChange={() => alternar(c.id)} />
            <span className="mkv2-selcamp-texto"><b>{t.titulo}</b>{t.linea && <small>{t.linea}</small>}</span>
            <time dateTime={c.fecha ?? undefined}>{fecha}</time>
          </label></li>
        })}
        {!visibles.length && <li className="mkv2-selcamp-vacio">{campanas.length ? 'Ninguna campaña coincide con la búsqueda' : 'No hay campañas'}</li>}
      </ul>
      <p className="mkv2-selcamp-nota">Solo campañas lanzadas desde el {fechaCorta(`${INICIO_MAILING}T12:00:00`)} · sin marcar ninguna = todas.</p>
    </div>}
  </div>
}
