// Canales de marketing · Redes sociales: barra de filtros con el mismo estilo que la de Mailing (clases mkv2-barra…,
// que no se cambian). País (Todos · GT · SV) · Marca (DATA RED = SV) · Red (Facebook · Instagram) · Mes · PDF · ↺.
import { useEffect, useRef, useState } from 'react'
import { ChevronDown, Download, RotateCcw } from 'lucide-react'
import { Bandera } from '../../../flujo-ventas-v2/pantalla/comunes.jsx'
import { COLOR_TIPO, FILTROS_REDES, MARCAS, nombreMes, REDES, TIPOS_PAUTA } from '../../datos/redes.js'
import './compararMeses.css'

export const ID_BOTON_PDF_REDES = 'mkv2-redes-boton-pdf'

/** Grupo de botones tipo «chip» (uno activo). */
function Grupo({ etiqueta, opciones, valor, onElegir }) {
  return <div className="mkv2-barra-grupo">
    <span className="mkv2-barra-etiqueta">{etiqueta}</span>
    {opciones.map(([v, contenido, tip]) => <button key={v || 'todos'} type="button" className={`mkv2-chip-pais ${valor === v ? 'is-activo' : ''}`}
      aria-pressed={valor === v} onClick={() => onElegir(v)} data-tip={tip}>{contenido}</button>)}
  </div>
}

/** Texto del botón de meses: «Diciembre 2026», «Oct, Nov y Dic 2026» o «5 meses». */
export function textoMeses(lista = []) {
  const m = [...lista].sort()
  if (m.length <= 1) return nombreMes(m[0] ?? '')
  if (m.length > 3) return `${m.length} meses`
  const anios = new Set(m.map((x) => x.slice(0, 4)))
  const cortos = m.map((x) => nombreMes(x).slice(0, 3) + (anios.size > 1 ? ` ${x.slice(2, 4)}` : ''))
  return `${cortos.slice(0, -1).join(', ')} y ${cortos.at(-1)}${anios.size === 1 ? ` ${m[0].slice(0, 4)}` : ''}`
}

/**
 * Mes con casillas (17/12/2026, Keily): se marcan los meses a ver o comparar en el Resumen (al menos 1), con
 * «Seleccionar todos» y «Desmarcar» (deja solo el más reciente marcado). Se cierra con clic afuera o Esc.
 */
function MesesFiltro({ meses = [], elegidos = [], onCambiar, cargando = false }) {
  const [abierto, setAbierto] = useState(false)
  const caja = useRef(null)
  useEffect(() => {
    if (!abierto) return undefined
    const fuera = (e) => { if (caja.current && !caja.current.contains(e.target)) setAbierto(false) }
    const esc = (e) => { if (e.key === 'Escape') setAbierto(false) }
    document.addEventListener('mousedown', fuera)
    document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('mousedown', fuera); document.removeEventListener('keydown', esc) }
  }, [abierto])
  const alternar = (m) => onCambiar(elegidos.includes(m) ? (elegidos.length > 1 ? elegidos.filter((x) => x !== m) : elegidos) : [...elegidos, m])
  const ultimo = [...elegidos].sort().at(-1)
  return <div className="mkv2-barra-grupo mkv2-mesesf" ref={caja}>
    <span className="mkv2-barra-etiqueta">Mes</span>
    <button type="button" className={`mkv2-control mkv2-mesesf-boton ${elegidos.length > 1 ? 'is-varios' : ''}`} aria-haspopup="listbox" aria-expanded={abierto}
      onClick={() => setAbierto((a) => !a)} data-tip="Marcá uno o varios meses para verlos o compararlos en el Resumen">
      {textoMeses(elegidos)}{elegidos.length > 1 && <em>{elegidos.length}</em>}{cargando && <i className="mkv2-mesesf-cargando" aria-label="Cargando" />}<ChevronDown size={15} aria-hidden="true" />
    </button>
    {abierto && <div className="mkv2-mesesf-lista" role="listbox" aria-multiselectable="true" aria-label="Meses">
      <div className="mkv2-mesesf-acciones">
        <button type="button" onClick={() => onCambiar([...meses])}>Seleccionar todos</button>
        <button type="button" onClick={() => onCambiar([ultimo])}>Desmarcar</button>
      </div>
      {meses.map((m) => <label key={m} className={`mkv2-mesesf-op ${elegidos.includes(m) ? 'is-activo' : ''}`}>
        <input type="checkbox" checked={elegidos.includes(m)} onChange={() => alternar(m)} />
        <span>{nombreMes(m)}</span>
      </label>)}
      <p className="mkv2-mesesf-nota">Con varios meses, el Resumen los compara. Publicaciones y Anuncios muestran {nombreMes(ultimo)}.</p>
    </div>}
  </div>
}

export function BarraRedes({ filtros, cambiar, meses, pdfListo, sub = '', cargandoMas = false }) {
  const poner = (k) => (v) => cambiar({ ...filtros, [k]: v })
  // Las marcas que se ofrecen dependen del país (DATA RED es de El Salvador).
  const marcas = Object.entries(MARCAS).filter(([, m]) => !filtros.pais || m.pais === filtros.pais)
  const elegirPais = (pais) => cambiar({ ...filtros, pais, marca: filtros.marca && pais && MARCAS[filtros.marca]?.pais !== pais ? '' : filtros.marca })
  const hayFiltros = ['pais', 'marca', 'red', 'formato', 'estado', 'tipo'].some((k) => filtros[k])
  return <section className="mkv2-barra mkv2-redes-barra" aria-label="Filtros de Redes sociales">
    <div className="mkv2-barra-fila">
      <Grupo etiqueta="País" valor={filtros.pais} onElegir={elegirPais}
        opciones={[['', 'Todos'], ['GT', <><Bandera pais="GT" />GT</>], ['SV', <><Bandera pais="SV" />SV</>, 'El Salvador (incluye DATA RED)']]} />
      <Grupo etiqueta="Marca" valor={filtros.marca} onElegir={poner('marca')}
        opciones={[['', 'Todas'], ...marcas.map(([k, m]) => [k, <><i className="mkv2-redes-punto" style={{ background: m.color }} />{m.corto}</>, `${m.nombre} · ${m.pais}`])]} />
      <Grupo etiqueta="Red" valor={filtros.red} onElegir={poner('red')}
        opciones={[['', 'Ambas'], ...Object.entries(REDES).map(([k, n]) => [k, n])]} />
      {/* Tipo de pauta (16/12/2026): solo en Anuncios. */}
      {sub === 'anuncios' && <Grupo etiqueta="Tipo" valor={filtros.tipo ?? ''} onElegir={poner('tipo')}
        opciones={[['', 'Todo'], ...Object.entries(TIPOS_PAUTA).map(([k, n]) => [k, <><i className="mkv2-redes-punto" style={{ background: COLOR_TIPO[k] }} />{n}</>, k === 'pauta' ? 'Creada con el botón «Promocionar» de una publicación' : 'Creada en el Administrador de anuncios'])]} />}
      {/* Mes: casillas de enero 2026 al actual (el más reciente arriba); cada mes se pide a Meta solo al marcarlo. */}
      <MesesFiltro meses={meses} elegidos={filtros.meses ?? [filtros.mes]} onCambiar={(lista) => cambiar({ ...filtros, meses: lista })} cargando={cargandoMas} />
      <button type="button" id={ID_BOTON_PDF_REDES} className="mkv2-boton-barra mkv2-boton-pdf" disabled={!pdfListo}
        data-tip={pdfListo ? 'Descargar la vista actual en PDF (eliges los módulos)' : 'Preparando la herramienta de PDF…'}><Download size={15} aria-hidden="true" />PDF</button>
      <button type="button" className="mkv2-boton-icono mkv2-boton-redondo" onClick={() => cambiar({ ...FILTROS_REDES, mes: filtros.mes, meses: filtros.meses })} disabled={!hayFiltros}
        data-tip="Limpiar todos los filtros (el mes se queda)" aria-label="Limpiar todos los filtros"><RotateCcw size={16} /></button>
    </div>
  </section>
}
