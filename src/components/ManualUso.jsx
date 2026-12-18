// Botón «i» + ventana «MANUAL DE USO» para el portal React (18/12/2026). Mismas clases y estilos que los dashboards
// HTML: usa public/assets/css/manual-uso.css (se carga una sola vez con un <link>). Se cierra con la X, Escape o clic
// afuera. Solo muestra texto fijo.
import { Fragment, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

const CSS_ID = 'manual-uso-css'
const COLORES = { rojo: '#d94a5f', ambar: '#d9a520', amarillo: '#e6c229', verde: '#2fae74', gris: '#8c93a3', naranja: '#e08a3c', azul: '#4f8fd8', morado: '#a855f7' }

function cargarCss() {
  if (typeof document === 'undefined' || document.getElementById(CSS_ID)) return
  const l = document.createElement('link')
  l.id = CSS_ID
  l.rel = 'stylesheet'
  l.href = '/assets/css/manual-uso.css'
  document.head.appendChild(l)
}

// Cada sección con su color e ícono (por el título); los mismos que assets/js/manual-uso.js.
const ICONOS = {
  objetivo: <><circle cx="12" cy="12" r="10" /><circle cx="12" cy="12" r="6" /><circle cx="12" cy="12" r="2" /></>,
  conceptos: <><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" /><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" /></>,
  indicadores: <><path d="M3 3v18h18" /><path d="M18 17V9" /><path d="M13 17V5" /><path d="M8 17v-3" /></>,
  filtros: <path d="M22 3H2l8 9.46V19l4 2v-8.54L22 3z" />,
  colores: <><rect x="7" y="2" width="10" height="20" rx="5" /><circle cx="12" cy="7" r="1.6" /><circle cx="12" cy="12" r="1.6" /><circle cx="12" cy="17" r="1.6" /></>,
  pestanas: <><rect x="3" y="3" width="18" height="18" rx="2" /><path d="M3 9h18" /><path d="M9 3v6" /></>,
  uso: <><path d="M9 18h6" /><path d="M10 22h4" /><path d="M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2z" /></>,
  otro: <><circle cx="12" cy="12" r="10" /><path d="M12 16v-4" /><path d="M12 8h.01" /></>,
}
const COLOR_SECCION = { objetivo: '#4f8fd8', conceptos: '#2fb8c4', indicadores: '#8b74ff', filtros: '#2fb3a3', colores: '#e0a526', pestanas: '#e0526a', uso: '#3fbf7f', otro: '#8c93a3' }
function tipoSeccion(t) {
  const x = String(t ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  if (x.startsWith('para que')) return 'objetivo'
  if (x.startsWith('concepto')) return 'conceptos'
  if (x.startsWith('indicador')) return 'indicadores'
  if (x.startsWith('filtro')) return 'filtros'
  if (x.startsWith('color') || x.startsWith('estado')) return 'colores'
  if (x.startsWith('subpesta') || x.startsWith('pesta')) return 'pestanas'
  if (x.startsWith('como usar')) return 'uso'
  return 'otro'
}

/** Texto con **negrita**. */
function Texto({ t }) {
  return String(t ?? '').split(/\*\*(.+?)\*\*/g).map((p, i) => (i % 2 ? <b key={i}>{p}</b> : <Fragment key={i}>{p}</Fragment>))
}

export function ManualUso({ manual }) {
  const [abierto, setAbierto] = useState(false)
  const ventana = useRef(null)
  const boton = useRef(null)
  useEffect(cargarCss, [])
  useEffect(() => {
    if (!abierto) return undefined
    const tecla = (e) => { if (e.key === 'Escape') { e.stopPropagation(); setAbierto(false) } }
    document.addEventListener('keydown', tecla, true)
    ventana.current?.focus()
    const b = boton.current
    return () => { document.removeEventListener('keydown', tecla, true); b?.focus() }
  }, [abierto])
  if (!manual) return null

  return <>
    <button ref={boton} type="button" className="mu-boton is-en-linea" title="Manual de uso" aria-label={`Abrir el manual de uso de ${manual.titulo}`}
      onClick={() => setAbierto(true)}>i</button>
    {abierto && createPortal(<div className="mu-fondo" onClick={(e) => { if (e.target === e.currentTarget) setAbierto(false) }}>
      <div ref={ventana} className="mu-ventana" role="dialog" aria-modal="true" aria-labelledby="muTitulo" tabIndex={-1}>
        <div className="mu-cabeza">
          <div><span className="mu-rotulo">Manual de uso</span><h2 className="mu-titulo" id="muTitulo">{manual.titulo}</h2></div>
          <button type="button" className="mu-cerrar" aria-label="Cerrar el manual" onClick={() => setAbierto(false)}>×</button>
        </div>
        {manual.intro && <p className="mu-intro"><Texto t={manual.intro} /></p>}
        {(manual.secciones ?? []).map((s) => {
          const k = tipoSeccion(s.titulo)
          return <section key={s.titulo} className={`mu-seccion is-${k}`} style={{ '--mu-c': COLOR_SECCION[k] }}>
          <h3><span className="mu-ico" aria-hidden="true"><svg viewBox="0 0 24 24">{ICONOS[k]}</svg></span>{s.titulo}</h3>
          {s.items?.length > 0 && <ul>{s.items.map((x, i) => {
            if (typeof x === 'string') return <li key={i}><Texto t={x} /></li>
            const c = COLORES[x.color] ?? x.color
            return <li key={i} className="is-color"><span className="mu-color" style={{ background: c, boxShadow: `0 0 0 3px rgba(255,255,255,.06), 0 0 10px ${c}` }} /><Texto t={x.texto} /></li>
          })}</ul>}
          {s.nota && <p className="mu-nota"><Texto t={s.nota} /></p>}
        </section>
        })}
      </div>
    </div>, document.body)}
  </>
}
