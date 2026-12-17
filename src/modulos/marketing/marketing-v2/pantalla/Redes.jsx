// Canales de marketing · pestaña REDES SOCIALES (docs/marketing/v2/REDES.md).
// Mismo estilo que Mailing (usa la clase mkv2-mailing para el tema negro y las piezas compartidas, sin cambiarlas):
// barra de filtros, sub-pestañas Resumen · Publicaciones · Anuncios y «Filtrado por».
// Datos reales de Meta por el servidor (datos/useRedesDatos.js); si fallan, error con «Reintentar». Los datos de
// ejemplo quedan solo para pruebas. Leads de Redes: Prospekt (datos/useRedesDatos.js, useLeadsRedes), pedidos aparte.
// Todo lo que se puede tocar abre la ventana de detalle (redes/Detalle.jsx).
import { useEffect, useMemo, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { cargarHerramientaPdf } from '../datos/pdfMailing.js'
import { chipsFiltrosRedes, construirReporteRedes, MODULOS_PDF_REDES, nombreArchivoPdfRedes } from '../datos/pdfRedes.js'
import { ESTADOS, FILTROS_REDES, filtrarRedes, FORMATOS, MARCAS, mesActualGt, mesesDisponibles, REDES, TIPOS_PAUTA } from '../datos/redes.js'
import { armarProgramado } from '../datos/redesProgramadas.js'
import { estimarLeads } from '../datos/redesLeads.js'
import { anunciosDelPais, tipoCambioGtq } from '../datos/monedaPais.js'
import { NOMBRE_RUTA, useLeadsRedes, useRedesDatosMeses } from '../datos/useRedesDatos.js'
import { ajustarMeses } from '../datos/compararMeses.js'
import { Aviso, useGlobo } from './mailing/piezas.jsx'
import { AnunciosRedes } from './redes/Anuncios.jsx'
import { BarraRedes, ID_BOTON_PDF_REDES } from './redes/BarraRedes.jsx'
import { ProveedorDetalle } from './redes/Detalle.jsx'
import { PublicacionesRedes } from './redes/Publicaciones.jsx'
import { ResumenRedes } from './redes/Resumen.jsx'

export const SUBPESTANAS_REDES = [
  { key: 'resumen', label: 'Resumen' },
  { key: 'publicaciones', label: 'Publicaciones' },
  { key: 'anuncios', label: 'Anuncios' },
]

export function Redes() {
  const [sub, setSub] = useState(() => { try { return sessionStorage.getItem('mkv2-redes-sub') || 'resumen' } catch { return 'resumen' } })
  const irA = (k) => { setSub(k); try { sessionStorage.setItem('mkv2-redes-sub', k) } catch { /* solo en memoria */ } }
  // Mes: de enero 2026 al actual; por defecto, el actual. Cada mes se pide solo cuando se elige.
  // 17/12/2026 (Keily): el filtro «Mes» tiene casillas: `meses` = los marcados (al menos 1); `mes` = el más reciente
  // de ellos (o el que se tocó en una comparación). Publicaciones y Anuncios usan `mes`; el Resumen, todos los `meses`.
  const [filtros, setFiltros] = useState(() => ({ ...FILTROS_REDES, mes: mesActualGt(), meses: [mesActualGt()] }))
  const filtrar = (cambio) => setFiltros((f) => ajustarMeses(f, cambio))
  const cambiarFiltros = (nuevo) => setFiltros((f) => ajustarMeses(f, nuevo))
  const meses = useMemo(() => mesesDisponibles(), [])
  const datosMeta = useRedesDatosMeses(filtros.meses)
  // Cada país en su moneda (17/12/2026): con el filtro GT la pauta se ve en quetzales (datos/monedaPais.js).
  const tcGtq = tipoCambioGtq(datosMeta.tiposCambio, datosMeta.anuncios)
  const datos = useMemo(() => (filtros.pais === 'GT' && tcGtq ? { ...datosMeta, anuncios: anunciosDelPais(datosMeta.anuncios, 'GT', tcGtq) } : datosMeta), [datosMeta, filtros.pais, tcGtq])
  const globo = useGlobo()
  // Publicaciones del mes con su estado (publicada / no_publicada / programada) y el caso de programadas (A, B o C).
  const programado = useMemo(() => armarProgramado(datos, datos.hoy), [datos])
  const items = programado.items
  const caso = programado.casos[filtros.mes] ?? 'C'
  // Leads de Redes con su publicación estimada (la más reciente de su país en los 7 días anteriores).
  const leadsCrudos = useLeadsRedes()
  const leadsRedes = useMemo(() => (leadsCrudos.fuente === 'prospekt' ? { ...leadsCrudos, leads: estimarLeads(leadsCrudos.leads, datos.publicaciones) } : leadsCrudos), [leadsCrudos, datos.publicaciones])
  const cuenta = useMemo(() => ({
    publicaciones: filtrarRedes(items, filtros).length,
    anuncios: filtrarRedes(datos.anuncios, { ...filtros, red: '', formato: '', estado: '' }).length,
  }), [items, datos.anuncios, filtros])
  const etiquetas = [
    filtros.pais && { quitar: { pais: '' }, texto: `País: ${filtros.pais}` },
    filtros.marca && { quitar: { marca: '' }, texto: MARCAS[filtros.marca]?.corto ?? filtros.marca },
    filtros.red && { quitar: { red: '' }, texto: REDES[filtros.red] ?? filtros.red },
    filtros.formato && { quitar: { formato: '' }, texto: `Formato: ${FORMATOS[filtros.formato] ?? filtros.formato}` },
    filtros.estado && { quitar: { estado: '' }, texto: ESTADOS[filtros.estado] ?? filtros.estado },
    filtros.tipo && sub === 'anuncios' && { quitar: { tipo: '' }, texto: `Tipo: ${TIPOS_PAUTA[filtros.tipo] ?? filtros.tipo}` },
  ].filter(Boolean)

  // ---- PDF: la misma herramienta compartida que Mailing (dashboard-pdf.js); siempre lee los datos y filtros actuales ----
  const datosPdf = useRef(null)
  datosPdf.current = { datos, items, caso, filtros, leadsRedes }
  const [pdfListo, setPdfListo] = useState(false)
  useEffect(() => {
    if (datos.cargando) return undefined
    let activo = true
    const antes = new Set(document.querySelectorAll('.dashboard-pdf-picker'))
    cargarHerramientaPdf().then((pdf) => {
      if (!activo || !document.getElementById(ID_BOTON_PDF_REDES)) return
      pdf.openModulePicker({
        buttonId: ID_BOTON_PDF_REDES,
        modules: MODULOS_PDF_REDES,
        getFilterChips: () => chipsFiltrosRedes(datosPdf.current.filtros),
        // Anuncios: el detalle del mes (las 3 tarjetas y los leads por campaña) se pide al armar el PDF (sale de la caché
        // del servidor). Si falla, el PDF sale igual y lo dice. Leads: solo conteos, sin datos de clientes.
        buildReport: async (seleccion) => {
          const actual = datosPdf.current
          const detalle = seleccion.includes('anuncios')
            ? await fetch(`/api/marketing/redes/anuncios-detalle?mes=${encodeURIComponent(actual.filtros.mes)}`).then((r) => (r.ok ? r.json() : null)).then((d) => d?.detalle?.[0] ?? null).catch(() => null)
            : null
          return construirReporteRedes({ seleccion, ...actual, detalle, origen: window.location.origin })
        },
        filename: () => nombreArchivoPdfRedes(datosPdf.current.filtros),
      })
      setPdfListo(true)
    }).catch((err) => console.error('PDF de Redes:', err))
    return () => {
      activo = false
      setPdfListo(false)
      document.querySelectorAll('.dashboard-pdf-picker').forEach((el) => { if (!antes.has(el)) el.remove() })
    }
  }, [datos.cargando])

  return <ProveedorDetalle><div className="mkv2-mailing mkv2-redes" {...globo.manejadores}>
    {datos.fuente === 'ejemplo' && <div className="mkv2-redes-ejemplo" role="note">
      <strong>Datos de ejemplo</strong> · todavía no está conectado a Meta. Las cifras son inventadas y solo muestran cómo se verá la pantalla.
    </div>}
    <BarraRedes sub={sub} filtros={filtros} cambiar={cambiarFiltros} meses={meses} pdfListo={pdfListo} cargandoMas={datosMeta.cargandoMas} />
    <nav className="mkv2-subpestanas" role="tablist" aria-label="Secciones de Redes sociales">
      {SUBPESTANAS_REDES.map((p) => <button type="button" key={p.key} role="tab" aria-selected={sub === p.key}
        className={`mkv2-subpestana ${sub === p.key ? 'is-activa' : ''}`} onClick={() => irA(p.key)}>{p.label}
        {cuenta[p.key] != null && !datos.cargando && <span className="mkv2-subpestana-cuenta">{cuenta[p.key]}</span>}</button>)}
    </nav>
    {etiquetas.length > 0 && <div className="mkv2-filtrado" role="status">
      <span>Filtrado por:</span>
      {etiquetas.map((e) => <button type="button" key={e.texto} className="mkv2-filtrado-etiqueta" onClick={() => filtrar(e.quitar)}
        data-tip="Clic para quitar este filtro" aria-label={`Quitar el filtro ${e.texto}`}>{e.texto}<X size={13} aria-hidden="true" /></button>)}
    </div>}
    {!filtros.pais && tcGtq && !datos.cargando && <p className="mkv2-nota mkv2-redes-nota-moneda">
      <b>Monedas:</b> Guatemala se ve en quetzales y El Salvador en dólares. Los totales de los dos países juntos van en US$ (equivalente, Q {tcGtq.toLocaleString('es-GT', { maximumFractionDigits: 2 })} por US$, por confirmar). Elegí GT para ver todo en quetzales.</p>}
    {datos.cargando && <div className="fv2-vacio"><strong>Cargando datos de Meta…</strong></div>}
    {!datos.cargando && datos.error && <Aviso titulo="No se pudieron leer los datos de Meta" texto={datos.error} onReintentar={datos.reintentar} />}
    {!datos.cargando && !datos.error && <>
      {Object.entries(datos.errores ?? {}).map(([r, e]) => <Aviso key={r} titulo={`No se pudo leer: ${NOMBRE_RUTA[r] ?? r}`} texto={`${e} El resto de la pantalla sigue con lo que sí cargó.`} onReintentar={datos.reintentar} />)}
      {datos.avisos?.map((a) => <Aviso key={a} titulo="Aviso de Meta" texto={a} />)}
      {sub === 'resumen' && <ResumenRedes datos={datos} items={items} caso={caso} casos={programado.casos} filtros={filtros} filtrar={filtrar} irA={irA} leadsRedes={leadsRedes} />}
      {sub === 'publicaciones' && <PublicacionesRedes datos={datos} items={items} filtros={filtros} leadsRedes={leadsRedes} />}
      {sub === 'anuncios' && <AnunciosRedes datos={datos} filtros={filtros} leadsRedes={leadsRedes} />}
    </>}
    {globo.nodo}
  </div></ProveedorDetalle>
}
