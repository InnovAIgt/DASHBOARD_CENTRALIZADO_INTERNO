// Canales de marketing · Mailing · Campañas (comparar). Datos reales.
// DOS GRÁFICAS LADO A LADO con el mismo estilo de tarjetas (lugar 1-2-3 con medalla, barra con brillo, % grande,
// etiquetas y meta 90 % en entrega) y UN solo selector de métrica que cambia las dos:
//   · «Por campaña»: totales de Brevo (no se separan por país). Título «#id · NOMBRE»; debajo el asunto, pequeño.
//     Por defecto solo campañas con 20+ envíos (MINIMO_ENVIOS en calculos.js), 10 a la vista y «Ver todas».
//   · «Por comercial»: detalle por persona (historial + webhook) cruzado con Cumplimiento (solo lectura); solo
//     coincidencia exacta; «Sin identificar» al final, en gris. Sí cambia con el filtro de País.
// Al hacer clic en una tarjeta, su detalle se abre AHÍ MISMO, debajo (acordeón); otro clic lo cierra; uno por gráfica.
// Con menos de 5 entregados: «pocos datos», nunca gana ni lleva medalla.
// La comparación por asunto es descriptiva: no prueba que el asunto sea la causa (las audiencias cambian).
import { useCallback, useMemo, useState } from 'react'
import { campanasComparables, diaGuatemala, fechaCorta, MINIMO_ENTREGADOS, MINIMO_ENVIOS, NOMBRE_CARGO, numero, ordenarPor, pct, pocosDatos, porCargo, porCorregirCampana, porcentaje } from '../../datos/calculos.js'
import { limpiarCampo, textosCampana } from '../../datos/campana.js'
import { NOMBRE_GRUPO_CARGO, porCargoPersona } from '../../datos/campanasAgrupadas.js'
import { leadsPorCampana } from '../../datos/leads.js'
import { metricasPorEjecutivo, SIN_IDENTIFICAR, textoPaises } from '../../datos/porEjecutivo.js'
import { DetalleCampana } from './DetalleCampana.jsx'
import { DetalleEjecutivo } from './DetalleEjecutivo.jsx'
import { LeadsPorTerritorio, PorTerritorio } from './Territorio.jsx'
import './compararCampanas.css'
import { Aviso, COLOR_MAILING, COLOR_SEMAFORO, Enfoque, FilaBarra, LeyendaSemaforo, Pct, PildoraEntrega, Tarjeta, TablaOrdenable, TituloCampana } from './piezas.jsx'

const VISIBLES = 10
// Las dos listas de «Rendimiento» muestran menos filas al inicio (son compactas) y «Ver todas».
const VISIBLES_RANK = 6
const nombreCargo = (cargo) => NOMBRE_CARGO[cargo] ?? cargo ?? 'Sin clasificar'
/** Sin emojis (los asuntos a veces los traen). */
const sinEmojis = (t) => String(t ?? '').replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, '').replace(/\s+/g, ' ').trim()

/** Métricas: botón, título (con la ganadora), base, color y valor para campaña (Brevo) y para ejecutivo (detalle). */
const METRICAS = {
  entrega: { boton: 'Entrega', titulo: 'Mejor entrega', base: 'de enviados', campana: (c) => c.tasas.entrega, ejecutivo: (e) => e.tasas.entrega, color: (x) => COLOR_SEMAFORO[x.semaforo] ?? COLOR_MAILING.gris },
  apertura: { boton: 'Apertura', titulo: 'Mejor apertura', base: 'de entregados', campana: (c) => c.tasas.apertura, ejecutivo: (e) => e.tasas.apertura, color: () => COLOR_MAILING.apertura },
  clic: { boton: 'Clic', titulo: 'Mejor clic', base: 'de entregados', campana: (c) => c.tasas.clic, ejecutivo: (e) => e.tasas.clic, color: () => COLOR_MAILING.clic },
  rebote: { boton: 'Rebotes', titulo: 'Más rebotes', base: 'de enviados', campana: (c) => porcentaje(c.totales.reboteTemporal + c.totales.rebotePermanente, c.totales.enviados), ejecutivo: (e) => e.tasas.rebote, color: () => COLOR_MAILING.duro },
  corregir: { boton: 'Por corregir', titulo: 'Más por corregir', base: 'de enviados', campana: null, ejecutivo: (e) => e.tasas.corregir, color: () => COLOR_MAILING.duro },
}
const GRIS = COLOR_MAILING.gris

// 17/12/2026 (Keily: «que se mire más linda y fácil de entender»): cada campaña o comercial es una FILA compacta
// (medalla, nombre limpio, etiqueta y enviados, barra con la línea de la meta y el % en su color). El detalle se sigue
// abriendo ahí mismo (acordeón). Estilos en compararCampanas.css.
function TarjetaRanking({ pos, medalla, color, titulo, sub, chips, valor, maximo, metrica, base, abierta, onClick, tip, children }) {
  return <div className={`mkv2-cc-item ${abierta ? 'is-abierta' : ''}`}>
    <button type="button" className="mkv2-cc-fila" style={{ '--a': color, animationDelay: `${Math.min(Number(pos) || 0, 12) * 0.03}s` }}
      onClick={onClick} aria-expanded={abierta} data-tip={tip}>
      <span className={`mkv2-cc-pos ${medalla ? `is-m${pos}` : ''}`}>{pos}</span>
      <span className="mkv2-cc-nombre"><b>{titulo}</b><small>{chips}{sub && <span className="mkv2-cc-sub">{sub}</span>}</small></span>
      <span className="mkv2-cc-pista" aria-hidden="true">
        <i style={{ width: `${Math.max(1, Math.min(100, ((valor ?? 0) / maximo) * 100))}%` }} />
        {metrica === 'entrega' && <u style={{ left: '90%' }} />}
      </span>
      <span className="mkv2-cc-valor"><b><Pct n={valor} /></b><small>{base}</small></span>
    </button>
    {abierta && <div className="mkv2-acordeon mkv2-cc-acordeon" role="region">{children}</div>}
  </div>
}

/** Encabezado de cada lista: ícono, título, de dónde salen los datos y cuántas hay. */
function Cabeza({ icono, titulo, fuente, cuenta }) {
  return <div className="mkv2-cc-cabeza">
    <span className="mkv2-cc-cabeza-ico" aria-hidden="true">{icono}</span>
    <div><h3>{titulo}</h3><p>{fuente}</p></div>
    {cuenta && <span className="mkv2-cc-cuenta">{cuenta}</span>}
  </div>
}

/** Nombre limpio de una campaña: sin «#79 ·», sin «[NOMBRE]» y con « · » en vez de « - ». */
export function nombreLimpio(c) {
  const t = (limpiarCampo(c?.nombre) || textosCampana(c).titulo || `Campaña ${c?.id ?? ''}`)
    .replace(/^#?\d+\s*[·.-]\s*/, '').replace(/\[[A-ZÁÉÍÓÚÑ_ ]+\]/g, '').replace(/\s+-\s+/g, ' · ').replace(/\s+/g, ' ').trim()
  return t || `Campaña ${c?.id ?? ''}`
}

function GraficaCampanas({ lista, pequenas, incluir, setIncluir, metrica, resumen, verCampana, verCorreos, filasDe }) {
  const m = METRICAS[metrica]
  const [todas, setTodas] = useState(false)
  const [abierta, setAbierta] = useState(null)
  const valor = metrica === 'corregir' ? (c) => porCorregirCampana(c, resumen) : m.campana
  const filas = ordenarPor(lista.filter((c) => valor(c) !== null), valor)
  const ganadora = filas.find((c) => !pocosDatos(c))
  const maximo = metrica === 'entrega' ? 100 : Math.max(...filas.map(valor), 0) * 1.1 || 1
  const vista = todas ? filas : filas.slice(0, VISIBLES_RANK)
  const titulo = (c) => nombreLimpio(c)
  return <section className="mkv2-grafica mkv2-cc-lista">
    <Cabeza icono="📨" titulo="Por campaña" fuente="Totales de Brevo · no se separan por país"
      cuenta={`${numero(filas.length)} ${filas.length === 1 ? 'campaña' : 'campañas'}${incluir ? '' : ' · 20+ envíos'}`} />
    <button type="button" role="switch" aria-checked={incluir} className={`mkv2-interruptor-pill ${incluir ? 'is-on' : ''}`} onClick={() => { setIncluir(!incluir); setTodas(false) }}>
      <i aria-hidden="true" />Incluir campañas pequeñas ({numero(pequenas)})
    </button>
    {vista.length
      ? <div className="mkv2-rank-lista">
        {vista.map((c, i) => {
          const pocos = pocosDatos(c)
          const asunto = sinEmojis(textosCampana(c).asunto)
          return <TarjetaRanking key={`${metrica}-${c.id}`} pos={i + 1} medalla={i < 3 && !pocos} color={m.color(c)} metrica={metrica} base={m.base}
            titulo={titulo(c)} sub={`#${c.id} · ${fechaCorta(c.fecha)}`} valor={valor(c)} maximo={maximo} abierta={abierta === c.id}
            onClick={() => setAbierta(abierta === c.id ? null : c.id)}
            tip={`#${c.id} · ${limpiarCampo(c.nombre) || textosCampana(c).titulo}\n${asunto}\n${m.boton}: ${pct(valor(c))} ${m.base} · ${numero(c.totales.enviados)} enviados${pocos ? ' · pocos datos' : ''}\nClic para ver el detalle`}
            chips={<>
              <span className="mkv2-cc-tag">{nombreCargo(c.cargo)}</span>
              <span>{numero(c.totales.enviados)} enviados</span>
              {pocos && <span className="mkv2-cc-tag is-pocos">pocos datos</span>}
            </>}>
            <DetalleCampana c={c} filas={filasDe(c.id)} verCampana={verCampana} verCorreos={verCorreos} />
          </TarjetaRanking>
        })}
      </div>
      : <Aviso icono="info" titulo="Sin datos para esta métrica" texto={metrica === 'corregir' ? 'Disponible para campañas con historial importado o enviadas después de activar el webhook.' : 'No hay campañas enviadas con los filtros actuales.'} />}
    {filas.length > VISIBLES_RANK && <div className="mkv2-ver-mas">
      <button type="button" className="mkv2-cc-mas" onClick={() => setTodas(!todas)}>{todas ? 'Ver menos ▴' : `Ver las ${numero(filas.length)} ▾`}</button>
    </div>}
  </section>
}

function GraficaComerciales({ ejecutivos, campanasConDetalle, metrica, cruce, hayCartera, campanaDe, verCartera }) {
  const m = METRICAS[metrica]
  const [todas, setTodas] = useState(false)
  const [abierta, setAbierta] = useState(null)
  const valor = m.ejecutivo
  const pocos = (e) => e.totales.entregados < MINIMO_ENTREGADOS
  const conValor = ejecutivos.filter((e) => valor(e) !== null)
  // Ordenadas de mayor a menor; «Sin identificar» siempre al final.
  const filas = [...ordenarPor(conValor.filter((e) => !e.sinIdentificar), valor), ...conValor.filter((e) => e.sinIdentificar)]
  const ganadora = filas.find((e) => !e.sinIdentificar && !pocos(e))
  const maximo = metrica === 'entrega' ? 100 : Math.max(...filas.map(valor), 0) * 1.1 || 1
  const vista = todas ? filas : filas.slice(0, VISIBLES_RANK)
  const cartera = (e) => (e.sinIdentificar ? 'Correos sin cliente identificado' : e.cartera != null ? `Cartera de ${numero(e.cartera)} clientes` : `${numero(e.clientesAlcanzados)} clientes alcanzados`)
  return <section className="mkv2-grafica mkv2-cc-lista">
    <Cabeza icono="👤" titulo="Por comercial" fuente={hayCartera ? 'Su cartera de clientes · detalle por persona' : 'Cartera no disponible: se muestran los clientes alcanzados'}
      cuenta={`${numero(campanasConDetalle)} ${campanasConDetalle === 1 ? 'campaña' : 'campañas'} con detalle`} />
    <p className="mkv2-nota mkv2-grafica-nota">Solo coincidencia exacta con Cumplimiento de Clientes; los posibles por dominio y los que no están en la base quedan en «Sin identificar».</p>
    {cruce && cruce !== 'ok'
      ? <Aviso titulo="Pendiente del cruce" texto="No se pudo leer Cumplimiento de Clientes: no se puede separar por comercial hasta que responda." />
      : vista.length
        ? <div className="mkv2-rank-lista">
          {vista.map((e, i) => {
            const gris = e.sinIdentificar
            return <TarjetaRanking key={`${metrica}-${e.ejecutivo}`} pos={gris ? '—' : i + 1} medalla={!gris && i < 3 && !pocos(e)} color={gris ? GRIS : m.color(e)} metrica={metrica} base={m.base}
              titulo={e.ejecutivo} sub={cartera(e).replace(/^Cartera de /, '')} valor={valor(e)} maximo={maximo} abierta={abierta === e.ejecutivo}
              onClick={() => setAbierta(abierta === e.ejecutivo ? null : e.ejecutivo)}
              tip={`${e.ejecutivo}\n${cartera(e)}\n${m.boton}: ${pct(valor(e))} ${m.base} · ${numero(e.totales.enviados)} enviados a su cartera en ${numero(e.campanas.length)} campañas${pocos(e) ? ' · pocos datos' : ''}\nClic para ver el detalle`}
              chips={<>
                {textoPaises(e.paises) && <span className="mkv2-cc-tag is-pais">{textoPaises(e.paises)}</span>}
                <span>{numero(e.totales.enviados)} enviados</span>
                {pocos(e) && <span className="mkv2-cc-tag is-pocos">pocos datos</span>}
              </>}>
              <DetalleEjecutivo e={e} campanaDe={campanaDe} verCartera={verCartera} />
            </TarjetaRanking>
          })}
        </div>
        : <Aviso icono="info" titulo="Sin detalle por persona" texto="No hay campañas con historial importado o webhook en los filtros actuales." />}
    {filas.length > VISIBLES_RANK && <div className="mkv2-ver-mas">
      <button type="button" className="mkv2-cc-mas" onClick={() => setTodas(!todas)}>{todas ? 'Ver menos ▴' : `Ver los ${numero(filas.length)} ▾`}</button>
    </div>}
  </section>
}

// 17/12/2026: qué significa cada medida en palabras sencillas, si más alto es mejor y su ícono.
const EXPLICA = {
  entrega: { ico: '✉️', texto: 'de cada 100 correos enviados, cuántos llegaron al buzón. La meta es 90.', alto: true },
  apertura: { ico: '👁', texto: 'de cada 100 correos entregados, cuántos se abrieron (incluye las aperturas automáticas de Apple).', alto: true },
  clic: { ico: '🖱', texto: 'de cada 100 correos entregados, cuántos tuvieron clic en algún enlace.', alto: true },
  rebote: { ico: '↩︎', texto: 'de cada 100 correos enviados, cuántos rebotaron (temporal o duro).', alto: false },
  corregir: { ico: '✏️', texto: 'de cada 100 correos enviados, cuántas direcciones hay que corregir.', alto: false },
}

/** Las dos listas con un solo selector de medida, su explicación y 4 cuadritos de resumen (de las campañas). */
function Rendimiento({ lista, pequenas, incluir, setIncluir, resumen, metricaInicial, verCampana, verCorreos, filasDe, campanaDe, verCartera, ejecutivos, campanasConDetalle, cruce, hayCartera }) {
  const [metrica, setMetrica] = useState(METRICAS[metricaInicial] ? metricaInicial : 'entrega')
  const m = METRICAS[metrica]
  const ex = EXPLICA[metrica]
  const valor = metrica === 'corregir' ? (c) => porCorregirCampana(c, resumen) : m.campana
  const solidas = lista.filter((c) => !pocosDatos(c) && valor(c) !== null && valor(c) !== undefined)
  const orden = ordenarPor(solidas, valor)
  const mejor = ex.alto ? orden[0] : orden.at(-1)
  const peor = ex.alto ? orden.at(-1) : orden[0]
  const promedio = solidas.length ? solidas.reduce((n, c) => n + valor(c), 0) / solidas.length : null
  const sobre = metrica === 'entrega' ? solidas.filter((c) => valor(c) >= 90).length : solidas.filter((c) => (ex.alto ? valor(c) >= promedio : valor(c) <= promedio)).length
  const cuadritos = [
    { t: 'Promedio', v: promedio == null ? '—' : <Pct n={promedio} />, sub: `${numero(solidas.length)} campañas`, c: COLOR_MAILING.entregados },
    { t: metrica === 'entrega' ? 'Cumplen la meta (90 %)' : ex.alto ? 'Arriba del promedio' : 'Abajo del promedio', v: `${numero(sobre)} de ${numero(solidas.length)}`,
      sub: solidas.length ? `${pct(porcentaje(sobre, solidas.length))} de las campañas` : '', c: COLOR_MAILING.amarillo },
    { t: '🏆 La mejor', campana: mejor, c: '#ffd36b' },
    { t: '⚠ La más baja', campana: peor, c: COLOR_MAILING.duro },
  ]
  return <Tarjeta titulo="Rendimiento de campañas y comerciales" sub="Elegí qué querés comparar · clic en una fila para ver su detalle ahí mismo · otro clic lo cierra">
    <div className="mkv2-cc-medidas" role="tablist" aria-label="Comparar por">
      {Object.entries(METRICAS).map(([k, v]) => <button key={k} type="button" role="tab" aria-selected={metrica === k}
        className={metrica === k ? 'is-activo' : ''} onClick={() => setMetrica(k)}><span aria-hidden="true">{EXPLICA[k].ico}</span>{v.boton}</button>)}
    </div>
    <p className="mkv2-cc-explica">📖 <b>{m.boton}</b> = {ex.texto} <b>{ex.alto ? 'Más alto es mejor.' : 'Más bajo es mejor.'}</b></p>
    <div className="mkv2-cc-resumen">
      {cuadritos.map((q) => q.campana !== undefined
        ? <button key={q.t} type="button" className="mkv2-cc-kpi is-clic" style={{ '--c': q.c }} disabled={!q.campana} onClick={q.campana ? () => verCampana(q.campana) : undefined}
          data-tip={q.campana ? `${textosCampana(q.campana).unaLinea}\nClic para ver solo esta en Resultados` : undefined}>
          <small>{q.t}</small><b>{q.campana ? <Pct n={valor(q.campana)} /> : '—'}</b><em>{q.campana ? `#${q.campana.id} · ${nombreLimpio(q.campana)}` : 'Sin datos'}</em></button>
        : <div key={q.t} className="mkv2-cc-kpi" style={{ '--c': q.c }}><small>{q.t}</small><b>{q.v}</b><em>{q.sub}</em></div>)}
    </div>
    <div className="mkv2-dos-graficas mkv2-cc-dos">
      <GraficaCampanas lista={lista} pequenas={pequenas} incluir={incluir} setIncluir={setIncluir} metrica={metrica} resumen={resumen} verCampana={verCampana} verCorreos={verCorreos} filasDe={filasDe} />
      <GraficaComerciales ejecutivos={ejecutivos} campanasConDetalle={campanasConDetalle} metrica={metrica} cruce={cruce} hayCartera={hayCartera} campanaDe={campanaDe} verCartera={verCartera} />
    </div>
    {metrica === 'entrega' && <div className="mkv2-cc-ley"><LeyendaSemaforo /><span>┃ línea blanca = meta 90 %</span></div>}
    <p className="mkv2-nota mkv2-pie">Una diferencia entre asuntos no demuestra por sí sola que un asunto causó mejores resultados: las audiencias y los tamaños de campaña pueden ser diferentes.</p>
  </Tarjeta>
}

function PorCargo({ campanas, filasDetalle, filtrar, abrir }) {
  // Igual que en Resultados generales: por el cargo real de cada persona (datos/campanasAgrupadas.js).
  const filas = useMemo(() => (filasDetalle ? porCargoPersona(filasDetalle, campanas) : porCargo(campanas)), [filasDetalle, campanas])
  const nombreCargo = (c) => (filasDetalle ? NOMBRE_GRUPO_CARGO[c] : NOMBRE_CARGO[c]) ?? c ?? 'Sin clasificar'
  const elegir = (f) => { if (!filasDetalle) { filtrar({ cargo: f.cargo }); return } filtrar({ cargoPersona: f.cargo }); abrir({ vista: 'detalle', estado: 'todos', titulo: `Enviados · ${nombreCargo(f.cargo)}` }) }
  const columnas = [
    { id: 'cargo', label: 'Cargo', celda: (f) => <strong className="mkv2-texto-fuerte">{nombreCargo(f.cargo)}</strong> },
    { id: 'campanas', label: 'Envíos', num: true, celda: (f) => numero(f.campanas) },
    { id: 'enviados', label: 'Enviados', num: true, celda: (f) => numero(f.enviados) },
    { id: 'entregados', label: 'Entregados', num: true, celda: (f) => numero(f.entregados) },
    { id: 'aperturas', label: 'Abiertos registrados', num: true, celda: (f) => numero(f.aperturas) },
    { id: 'clics', label: 'Con clic', num: true, celda: (f) => numero(f.clics) },
    { id: 'rebotes', label: 'Rebotes', num: true, celda: (f) => numero(f.reboteTemporal + f.rebotePermanente) },
    { id: 'entrega', label: '% entrega', num: true, celda: (f) => <PildoraEntrega tasa={f.tasas.entrega} semaforo={f.semaforo} /> },
    { id: 'apertura', label: '% apertura', num: true, celda: (f) => pct(f.tasas.apertura) },
    { id: 'clic', label: '% clic', num: true, celda: (f) => pct(f.tasas.clic) },
  ]
  return <Tarjeta titulo="Resultados por cargo destinatario" sub="Comparación de Gerente General, Gerente Financiero y Gerente de Operaciones cuando existan campañas cargadas para cada cargo">
    <div className="mkv2-embudo mkv2-embudo-cargo">
      {filas.map((f) => <FilaBarra key={f.cargo} nombre={nombreCargo(f.cargo)} valor={f.tasas.entrega ?? 0} max={100} meta={90}
        color={COLOR_SEMAFORO[f.semaforo] ?? COLOR_MAILING.gris} cifra={<Pct n={f.tasas.entrega} />} detalle="entrega"
        tip={`${nombreCargo(f.cargo)}: ${pct(f.tasas.entrega)} de entrega (${numero(f.entregados)} de ${numero(f.enviados)}) · meta 90 % — clic para filtrar`}
        onClick={() => elegir(f)} />)}
    </div>
    <LeyendaSemaforo />
    <div className="mkv2-espacio" />
    <TablaOrdenable columnas={columnas} filas={filas} clave={(f) => f.cargo} vacio="Sin cargos para comparar."
      onFila={elegir} tituloFila={(f) => `Ver ${nombreCargo(f.cargo)}`} />
  </Tarjeta>
}

const COLUMNAS_DETALLE = [
  { id: 'campana', label: 'Campaña', clase: 'mkv2-celda-campana', valor: (c) => textosCampana(c).titulo, celda: (c) => <TituloCampana campana={c} fecha={false} /> },
  { id: 'cargo', label: 'Cargo', valor: (c) => nombreCargo(c.cargo), celda: (c) => nombreCargo(c.cargo) },
  { id: 'envios', label: 'Envíos', num: true, valor: (c) => c.totales.enviados, celda: (c) => numero(c.totales.enviados) },
  { id: 'entrega', label: '% entrega', num: true, valor: (c) => c.tasas.entrega, celda: (c) => <PildoraEntrega tasa={c.tasas.entrega} semaforo={c.semaforo} /> },
  { id: 'apertura', label: '% apertura registrada', num: true, valor: (c) => c.tasas.apertura, celda: (c) => pct(c.tasas.apertura) },
  { id: 'clic', label: '% clic', num: true, valor: (c) => c.tasas.clic, celda: (c) => pct(c.tasas.clic) },
  { id: 'rt', label: '% rebote temporal', num: true, valor: (c) => c.tasas.reboteTemporal, celda: (c) => pct(c.tasas.reboteTemporal) },
  { id: 'rp', label: '% rebote duro', num: true, valor: (c) => c.tasas.rebotePermanente, celda: (c) => pct(c.tasas.rebotePermanente) },
  { id: 'fecha', label: 'Fecha envío', valor: (c) => diaGuatemala(c.fecha), celda: (c) => <span className="fv2-sin-salto">{fechaCorta(c.fecha)}</span> },
]

/**
 * Columnas de leads de Prospekt (exactos + estimados de UNA sola campaña; los grupos van en su tabla aparte).
 * Conversión = leads ÷ clics de Brevo de la campaña. Sin leads: «—» (no es lo mismo que cero si no hay datos).
 */
const columnasLeads = (porCampana, hayLeads) => (hayLeads ? [
  { id: 'leads', label: 'Leads', num: true, valor: (c) => porCampana.get(String(c.id))?.leads ?? 0,
    celda: (c) => { const g = porCampana.get(String(c.id)); return g ? <span data-tip={`${numero(g.exactas)} exactos + ${numero(g.estimadas)} estimados`}><b>{numero(g.leads)}</b></span> : <span className="fv2-tenue">0</span> } },
  { id: 'cerrados', label: 'Cerrados', num: true, valor: (c) => porCampana.get(String(c.id))?.cerrados ?? 0, celda: (c) => numero(porCampana.get(String(c.id))?.cerrados ?? 0) },
  { id: 'conversion', label: 'Conversión', num: true, valor: (c) => porCampana.get(String(c.id))?.conversion ?? -1,
    celda: (c) => { const g = porCampana.get(String(c.id)); return g?.conversion != null ? <span data-tip={`${numero(g.leads)} leads ÷ ${numero(g.clics)} clics`}>{pct(g.conversion)}</span> : <span className="fv2-tenue">—</span> } },
] : [])

/** Grupos de campañas enviadas el mismo día con leads estimados: una fila aparte, sin repartirlos. */
function GruposLeads({ grupos }) {
  if (!grupos.length) return null
  const columnas = [
    { id: 'grupo', label: 'Grupo (mismo día)', celda: (g) => <strong className="mkv2-texto-fuerte">{g.grupo}</strong> },
    { id: 'leads', label: 'Leads', num: true, celda: (g) => <span data-tip={`${numero(g.exactas)} exactos + ${numero(g.estimadas)} estimados`}><b>{numero(g.leads)}</b></span> },
    { id: 'cerrados', label: 'Cerrados', num: true, celda: (g) => numero(g.cerrados) },
    { id: 'clics', label: 'Clics del grupo', num: true, celda: (g) => numero(g.clics) },
    { id: 'conversion', label: 'Conversión', num: true, celda: (g) => pct(g.conversion) },
  ]
  return <>
    <div className="mkv2-espacio" />
    <p className="mkv2-nota">Leads estimados de varias campañas enviadas el mismo día: van en su propia fila y no se reparten entre las campañas.</p>
    <TablaOrdenable columnas={columnas} filas={grupos} clave={(g) => g.clave} vacio="" />
  </>
}

function Detallada({ lista, campanas, verCampana, leads }) {
  const [orden, setOrden] = useState({ col: 'fecha', dir: 'desc' })
  const [todas, setTodas] = useState(false)
  const listo = leads?.fuente === 'prospekt' && !leads.cargando
  const porCampana = useMemo(() => leadsPorCampana(listo ? leads.filas : [], campanas ?? lista), [listo, leads, campanas, lista])
  const grupos = [...porCampana.values()].filter((g) => g.campanas.length > 1)
  const COLUMNAS = [...COLUMNAS_DETALLE, ...columnasLeads(porCampana, listo)]
  const col = COLUMNAS.find((c) => c.id === orden.col)
  const filas = col?.valor ? ordenarPor(lista, col.valor, orden.dir) : lista
  const cambiar = (id) => setOrden((o) => ({ col: id, dir: o.col === id && o.dir === 'desc' ? 'asc' : 'desc' }))
  return <Tarjeta titulo="Comparación detallada" sub={`Porcentajes de entrega y rebote sobre envíos; aperturas y clics sobre entregados${listo ? ' · Leads = exactos + estimados de Prospekt; conversión = leads ÷ clics' : ''}`}>
    {!listo && leads && !leads.cargando && <Aviso icono="info" titulo={leads.mensaje ?? 'Leads no disponibles'} texto="La comparación se muestra sin las columnas de leads." />}
    <TablaOrdenable columnas={COLUMNAS} filas={todas ? filas : filas.slice(0, VISIBLES)} clave={(c) => c.id} orden={orden} onOrden={cambiar} vacio="Sin datos para comparar."
      onFila={verCampana} tituloFila={(c) => `Ver solo «${textosCampana(c).corto}» en Resultados generales`} />
    {filas.length > VISIBLES && <div className="mkv2-ver-mas">
      <button type="button" className="fv2-pildora" onClick={() => setTodas(!todas)}>{todas ? 'Ver menos' : `Ver todas (${numero(filas.length)})`}</button>
    </div>}
    <GruposLeads grupos={grupos} />
  </Tarjeta>
}

export function CompararCampanas({ campanas, resumen, detalle, detalleTodo, leads, foco, abrir, limpiarFoco, volver, filtrar, filtros, reintentar }) {
  const verCampana = (c) => { filtrar({ campanas: [String(c.id)] }); volver() }
  const filasDetalle = useMemo(() => {
    if (!detalleTodo?.mostrarCorreos || !detalleTodo.filas?.length || detalleTodo.cruce !== 'ok') return null
    const ids = new Set(campanas.map((c) => c.id))
    return detalleTodo.filas.filter((f) => ids.has(f.campana_id))
  }, [detalleTodo, campanas])
  const verCorreos = (c) => { filtrar({ campanas: [String(c.id)] }); abrir({ vista: 'detalle', estado: 'todos', titulo: `Correos de ${textosCampana(c).corto}` }) }
  // Detalle de una campaña: sus filas por correo SIN filtro de país (la gráfica «Por campaña» no se separa por país).
  const porCampana = useMemo(() => {
    const m = new Map()
    for (const f of detalleTodo?.mostrarCorreos ? detalleTodo.filas : []) m.set(f.campana_id, [...(m.get(f.campana_id) ?? []), f])
    return m
  }, [detalleTodo])
  const filasDe = (id) => porCampana.get(id) ?? []
  const nombres = useMemo(() => Object.fromEntries(campanas.map((c) => [c.id, c])), [campanas])
  const campanaDe = useCallback((id) => nombres[id] ?? null, [nombres])
  // «Ver cartera completa»: Relación con clientes filtrada por ese ejecutivo.
  const verCartera = (e) => { filtrar({ cliente: e.ejecutivo }); abrir({ vista: 'clientes', titulo: `Cartera de ${e.ejecutivo}` }) }
  const [incluir, setIncluir] = useState(false)
  const { lista, pequenas } = useMemo(() => campanasComparables(campanas, incluir), [campanas, incluir])
  // «Por comercial»: filas por correo de las campañas filtradas (ya con País y Cliente aplicados arriba).
  const { ejecutivos, campanasConDetalle, filasComercial } = useMemo(() => {
    const ids = new Set(campanas.map((c) => c.id))
    const filas = (detalle?.mostrarCorreos ? detalle.filas : []).filter((f) => ids.has(f.campana_id))
    return { ejecutivos: metricasPorEjecutivo(filas, detalle?.carteras ?? null), campanasConDetalle: new Set(filas.map((f) => f.campana_id)).size, filasComercial: filas }
  }, [campanas, detalle])
  return <>
    {foco && <Enfoque titulo={foco.titulo ?? 'Comparar campañas'} detalle={`${numero(campanas.length)} campañas según los filtros de arriba`} onTodos={limpiarFoco} onVolver={volver} />}
    <div className="mkv2-hero">
      <h2>Comparativo de campañas y asuntos</h2>
      <p>Compara campañas, cargos y asuntos sin mezclar denominadores ni duplicar destinatarios.</p>
    </div>
    <div className="mkv2-comparando">
      {lista.length === 0 ? 'No hay campañas con esos filtros.'
        : lista.length === 1 ? 'Actualmente solo hay una campaña para esta selección. Cuando agregues otras, aparecerán aquí las comparaciones reales por asunto y cargo.'
          : <>Comparando <b>{numero(lista.length)} campañas</b>{incluir ? '' : ` (con ${MINIMO_ENVIOS} envíos o más)`}. Cada tasa utiliza el denominador indicado.</>}
    </div>
    <Rendimiento key={foco?.metrica ?? 'entrega'} lista={lista} pequenas={pequenas} incluir={incluir} setIncluir={setIncluir} resumen={resumen} metricaInicial={foco?.metrica}
      verCampana={verCampana} verCorreos={verCorreos} filasDe={filasDe} campanaDe={campanaDe} verCartera={verCartera} ejecutivos={ejecutivos} campanasConDetalle={campanasConDetalle} cruce={detalle?.cruce} hayCartera={Array.isArray(detalle?.carteras)} />
    <PorTerritorio filas={filasComercial} carteras={detalle?.carteras ?? null} cruce={detalle?.cruce} filtrar={filtrar} paisFiltro={filtros?.pais ?? ''} verCartera={verCartera} />
    {leads && <LeadsPorTerritorio leads={leads} filas={leads.filas ?? []} filtrar={filtrar} paisFiltro={filtros?.pais ?? ''} reintentar={reintentar} />}
    <PorCargo campanas={campanas} filasDetalle={filasDetalle} filtrar={filtrar} abrir={abrir} />
    <Detallada lista={lista} campanas={campanas} verCampana={verCampana} leads={leads} />
  </>
}
