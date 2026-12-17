// Canales de marketing · Redes sociales: detalle de CADA GRÁFICA al hacer clic (pedido de Keily, 16/12/2026). Funciones puras
// que arman lo que muestra la ventana de siempre (pantalla/redes/Detalle.jsx). Solo reparten los mismos números de la
// pantalla (por país, marca, red, semana, asesor…): no cambian ningún cálculo. Se prueba con node --test.
import { numero, pct } from './calculos.js'
import { textoTasa } from './calidadMensajes.js'
import { COLOR_RED, dinero, FORMATOS, MARCAS, metricasCuentas, nombreCampana, nombreMes, PAISES, REDES, tituloLimpio } from './redes.js'
import { detalleCampana, detalleListaLeads } from './redesDetalle.js'
import { enProceso, esCerrado, etiquetaEtapa } from './redesLeads.js'
import { tieneReunion } from './leadsReunion.js'
import { MEDIDAS_ANIO } from './redesAnio.js'

const ROSA = '#d6589b'
const num = (v) => Number(v) || 0
const suma = (lista, k) => lista.reduce((n, x) => n + num(x[k]), 0)
const marcaCorta = (m) => MARCAS[m]?.corto ?? 'Sin marca'
const colorMarca = (m) => MARCAS[m]?.color ?? '#5b6b84'
const COLOR_PAIS = { GT: MARCAS.gt.color, SV: MARCAS.sv.color }
const diaMes = (f) => (f ? `${String(f).slice(8, 10)}/${String(f).slice(5, 7)}` : '—')
const parte = (v, total) => (total ? `${Math.round((v / total) * 100)} %` : '')

/** Agrupa por una clave, en el orden en que aparecen. @returns {Array<[clave, items]>} */
function agrupar(lista, claveDe) {
  const m = new Map()
  for (const x of lista) { const k = claveDe(x); m.set(k, [...(m.get(k) ?? []), x]) }
  return [...m]
}
const deMayor = (filas) => filas.sort((a, b) => b.n - a.n)

/** Semana del mes de una fecha: 1–7, 8–14, 15–21, 22–28, 29–fin. */
const semanaDe = (fecha) => Math.floor((Number(String(fecha).slice(8, 10)) - 1) / 7)
const TEXTO_SEMANA = ['Días 1–7', 'Días 8–14', 'Días 15–21', 'Días 22–28', 'Días 29 al fin']

// ---------------- Leads (Prospekt) ----------------

/** Lista de leads con su resumen: país, etapa, asesor, semana y marca; cada fila abre su lista. */
export function detalleLeads(leads = [], titulo = 'Leads', publicaciones = []) {
  const lista = detalleListaLeads(leads, titulo, publicaciones)
  if (!leads.length) return { ...lista, texto: 'No hay leads en este grupo con los filtros actuales.', tabla: undefined, nota: '' }
  const ver = (q, t) => (q.length ? detalleListaLeads(q, t, publicaciones) : undefined)
  const kpi = (t, q, c) => ({ t, v: numero(q.length), c, sub: parte(q.length, leads.length), ir: ver(q, `${titulo} · ${t}`) })
  const bloque = (t, claveDe, etiqueta, color = () => ROSA, orden = deMayor) => ({ t, filas: orden(agrupar(leads, claveDe).map(([k, q]) => ({
    l: etiqueta(k), v: `${numero(q.length)} · ${parte(q.length, leads.length)}`, n: q.length, c: color(k), k, ir: ver(q, `${titulo} · ${etiqueta(k)}`) }))) })
  return {
    ...lista, ancho: true,
    kpis: [
      { t: 'Total', v: numero(leads.length), c: ROSA },
      ...Object.keys(PAISES).map((p) => kpi(PAISES[p], leads.filter((l) => l.pais === p), COLOR_PAIS[p])),
      kpi('Con reunión', leads.filter(tieneReunion), '#3987e5'),
      kpi('En proceso', leads.filter(enProceso), '#d9a520'),
      kpi('Cerrados (ganados o perdidos)', leads.filter(esCerrado), '#18935f'),
    ],
    bloques: [
      bloque('Por etapa', (l) => (Number.isInteger(l.etapa) ? l.etapa : null), etiquetaEtapa, () => '#d9a520', (f) => f.sort((a, b) => (a.k ?? 99) - (b.k ?? 99))),
      bloque('Por asesor', (l) => l.asesor || 'Sin asesor', (k) => k, () => '#9085e9'),
      bloque('Por semana en que llegó', (l) => (l.fecha ? semanaDe(l.fecha) : 9), (k) => TEXTO_SEMANA[k] ?? 'Sin fecha', () => ROSA, (f) => f.sort((a, b) => a.k - b.k)),
      bloque('Por marca (estimada)', (l) => l.marca || '', marcaCorta, colorMarca),
    ],
  }
}

/** No calificados: Prospekt solo da el conteo por mes. */
export function detalleNoCalificados(porMes = {}, mes) {
  const meses = Object.keys(porMes).filter((m) => m <= mes).sort()
  const i = meses.indexOf(mes)
  const antes = i > 0 ? meses[i - 1] : meses.filter((m) => m < mes).at(-1)
  const n = num(porMes[mes])
  return {
    etiqueta: 'Leads', titulo: `No calificados · ${numero(n)}`, chips: [nombreMes(mes)],
    kpis: [
      { t: nombreMes(mes), v: numero(n), c: '#5b6b84' },
      ...(antes ? [{ t: nombreMes(antes), v: numero(porMes[antes]), c: '#5b6b84', sub: cambio(n, num(porMes[antes])) }] : []),
      ...(meses.length > 1 ? [{ t: 'Promedio por mes', v: numero(Math.round(meses.reduce((s, m) => s + num(porMes[m]), 0) / meses.length)), c: '#3987e5', sub: `${numero(meses.length)} meses` }] : []),
    ],
    bloques: [{ t: 'Por mes', vacio: 'Sin datos por mes', filas: meses.reverse().map((m) => ({ l: nombreMes(m), v: numero(porMes[m]), n: num(porMes[m]), c: m === mes ? ROSA : '#5b6b84' })) }],
    nota: 'Prospekt solo entrega el número por mes: no da la lista, el país ni el motivo.',
  }
}

/** «▲ 12 % más que antes» · «▼ 8 % menos que antes». '' si no hay con qué comparar. */
function cambio(ahora, antes) {
  if (!antes) return ''
  const v = Math.round(((ahora - antes) / antes) * 100)
  return v === 0 ? 'igual' : v > 0 ? `▲ ${v} % este mes` : `▼ ${Math.abs(v)} % este mes`
}

// ---------------- Alcance de las cuentas (Meta) ----------------

/** Alcance = suma del alcance diario de las cuentas (el de la tarjeta): por marca, cuenta, semana y los mejores días. */
export function detalleAlcance({ cuentas = [], mes, items = [], textoAnt = '', alcanceAnt = null, detalleDe = null, lugar = '' }) {
  const total = metricasCuentas(cuentas, mes)?.alcanceDiario ?? 0
  const deCuenta = (c) => num(c.metricas?.[mes]?.alcanceDiario)
  const porDia = new Map()
  for (const c of cuentas) for (const [d, v] of Object.entries(c.alcancePorDia ?? {})) if (d.startsWith(mes)) porDia.set(d, num(porDia.get(d)) + num(v))
  const dias = [...porDia].filter(([, v]) => v > 0)
  const mejor = [...dias].sort((a, b) => b[1] - a[1])
  const pubsMes = items.filter((p) => p.estado === 'publicada' && num(p.alcance) > 0).sort((a, b) => num(b.alcance) - num(a.alcance))
  return {
    etiqueta: 'Alcance · Meta', titulo: `Alcance${lugar ? ` · ${lugar}` : ''} · ${numero(total)}`, chips: [nombreMes(mes)], ancho: true,
    kpis: [
      { t: 'Alcance del mes', v: numero(total), c: '#2fb8c4', sub: 'suma de cada día' },
      ...(dias.length ? [{ t: 'Promedio por día', v: numero(Math.round(dias.reduce((s, [, v]) => s + v, 0) / dias.length)), c: '#3987e5', sub: `${numero(dias.length)} días con datos` },
        { t: 'Mejor día', v: diaMes(mejor[0][0]), c: '#d9a520', sub: `${numero(mejor[0][1])} de alcance` }] : []),
      ...(alcanceAnt !== null ? [{ t: textoAnt || 'Mes anterior', v: numero(alcanceAnt), c: '#5b6b84', sub: cambio(total, alcanceAnt) }] : []),
    ],
    bloques: [
      // Gráficas variadas y la lista completa de publicaciones del mes (16/12/2026, David: menos barras y ver qué
      // publicaciones se analizan en el embudo).
      // 17/12/2026: calendario del mes (David no entendía la línea): cada día con su alcance, color contra el promedio
      // y cuántas publicaciones salieron ese día.
      ...(dias.length ? [{ t: 'Alcance día a día', grafica: 'calendario', ancho: true,
        filas: [...dias].sort((x, y) => x[0].localeCompare(y[0])).map(([d, v]) => ({ l: diaMes(d), fecha: d, v: numero(v), n: v, destacado: d === mejor[0][0],
          pubs: items.filter((p) => p.estado === 'publicada' && String(p.fecha ?? '').startsWith(d)).length })) }] : []),
      { t: 'Por marca', grafica: 'dona', centro: numero(total), centroSub: 'alcance', filas: deMayor(agrupar(cuentas, (c) => c.marca).map(([m, q]) => { const n = q.reduce((s, c) => s + deCuenta(c), 0); return { l: marcaCorta(m), v: `${numero(n)} · ${parte(n, total)}`, n, c: colorMarca(m) } })) },
      ...(dias.length ? [{ t: 'Por semana', grafica: 'columnas', filas: agrupar(dias, ([d]) => semanaDe(d)).sort((a, b) => a[0] - b[0]).map(([k, q]) => { const n = q.reduce((s, [, v]) => s + v, 0); return { l: TEXTO_SEMANA[k].replace(/^Días /, ''), v: numero(n), n, c: '#2fb8c4' } }) }] : []),
      // 17/12/2026: Facebook contra Instagram (antes en la tarjeta «Alcance por semana» del Resumen, que se quitó).
      { t: 'Facebook vs Instagram', grafica: 'dona', centro: numero(total), centroSub: 'alcance', filas: deMayor(agrupar(cuentas, (c) => c.red).map(([r, q]) => { const n = q.reduce((s, c) => s + deCuenta(c), 0); return { l: REDES[r] ?? r, v: numero(n), n, c: COLOR_RED[r] } })) },
      { t: 'Por cuenta', filas: deMayor(cuentas.map((c) => ({ l: `${marcaCorta(c.marca)} · ${REDES[c.red] ?? c.red}`, v: numero(deCuenta(c)), n: deCuenta(c), c: COLOR_RED[c.red], sub: `${numero(c.seguidores)} seguidores` }))) },
      { t: `Las ${numero(pubsMes.length)} publicaciones del mes que se analizan`, grafica: 'pubs', ancho: true, columnas: ['Alcance', 'Interacciones', 'Tasa'], vacio: 'Sin publicaciones con alcance',
        filas: pubsMes.map((p) => ({ l: tituloLimpio(p.titulo), tip: p.titulo, n: num(p.alcance), c: COLOR_RED[p.red], sub: `${marcaCorta(p.marca)} · ${REDES[p.red]} · ${diaMes(p.fecha)}`,
          cols: [numero(num(p.alcance)), numero(num(p.interacciones)), num(p.alcance) ? pct((num(p.interacciones) / num(p.alcance)) * 100) : '—'], ir: detalleDe?.(p) })) },
    ],
    nota: 'Suma del alcance de cada día de las cuentas: una persona que vio contenido varios días se cuenta varias veces (Meta no da el alcance único del mes).',
  }
}

// ---------------- Publicaciones ----------------

const CAMPOS = {
  publicaciones: { nombre: 'Publicaciones', valor: () => 1 },
  interacciones: { nombre: 'Interacciones', valor: (p) => num(p.interacciones) },
  clics: { nombre: 'Clics', valor: (p) => num(p.clics) },
}

/**
 * Un grupo de publicaciones: números, repartos (solo los que tienen más de un grupo) y la lista completa; clic en una =
 * su detalle. campo = qué miden las barras: publicaciones | interacciones | clics. Las que no salieron o están
 * programadas no tienen números de Meta: solo se listan.
 */
export function detallePublicaciones(pubs = [], { titulo = 'Publicaciones', campo = 'publicaciones', mes, detalleDe, acciones = [], nota = '' } = {}) {
  const { nombre, valor } = CAMPOS[campo]
  const hechas = pubs.filter((p) => p.estado === 'publicada')
  const total = pubs.reduce((n, p) => n + valor(p), 0)
  const fb = hechas.filter((p) => p.red === 'fb')
  const alcance = suma(hechas, 'alcance')
  const bloque = (t, claveDe, etiqueta, color, orden = deMayor) => {
    const g = agrupar(pubs, claveDe)
    return g.length < 2 ? null : { t: `${nombre} ${t}`, filas: orden(g.map(([k, q]) => { const n = q.reduce((s, p) => s + valor(p), 0); return { l: etiqueta(k), v: `${numero(n)} · ${parte(n, total)}`, n, c: color(k), k } })) }
  }
  const TIPOS = [['reacciones', 'Reacciones'], ['comentarios', 'Comentarios'], ['compartidos', 'Compartidos'], ['guardados', 'Guardados']]
  const tipos = campo !== 'interacciones' ? [] : TIPOS.filter(([k]) => hechas.some((p) => p[k] != null)).map(([k, l]) => ({ l, v: numero(suma(hechas, k)), n: suma(hechas, k), c: '#9085e9' }))
  return {
    etiqueta: 'Publicaciones', titulo: `${titulo} · ${numero(total)}`, chips: [mes ? nombreMes(mes) : null], ancho: true,
    kpis: !hechas.length ? [] : [
      { t: 'Publicaciones', v: numero(hechas.length), c: '#7fb0f0', sub: `${numero(fb.length)} Facebook · ${numero(hechas.length - fb.length)} Instagram` },
      { t: 'Alcance', v: numero(alcance), c: '#2fb8c4', sub: 'suma de las publicaciones' },
      { t: 'Vistas', v: numero(suma(hechas, 'vistas')), c: '#3987e5' },
      { t: 'Interacciones', v: numero(suma(hechas, 'interacciones')), c: '#9085e9', sub: alcance ? `tasa ${pct((suma(hechas, 'interacciones') / alcance) * 100)}` : '' },
      { t: 'Clics', v: fb.length ? numero(suma(fb, 'clics')) : '—', c: '#d98b1f', sub: 'Instagram no los da' },
    ],
    bloques: [
      bloque('por marca', (p) => p.marca, marcaCorta, colorMarca),
      bloque('por red', (p) => p.red, (k) => REDES[k] ?? k, (k) => COLOR_RED[k]),
      bloque('por formato', (p) => p.formato, (k) => FORMATOS[k] ?? k ?? 'Sin formato', () => '#9085e9'),
      bloque('por semana', (p) => semanaDe(p.fecha), (k) => TEXTO_SEMANA[k], () => '#7fb0f0', (f) => f.sort((a, b) => a.k - b.k)),
      tipos.length ? { t: 'Por tipo de interacción', filas: tipos } : null,
    ].filter(Boolean),
    tabla: { columnas: ['Publicación', 'Marca', 'Red', 'Fecha', 'Alcance', 'Interacciones', 'Clics'], vacio: 'Sin publicaciones con estos filtros',
      filas: [...pubs].sort((a, b) => (campo === 'publicaciones' ? 0 : valor(b) - valor(a)) || String(b.fecha).localeCompare(String(a.fecha))).map((p) => {
        const conNumeros = p.estado === 'publicada'
        return { celdas: [tituloLimpio(p.titulo), marcaCorta(p.marca), REDES[p.red] ?? p.red, diaMes(p.fecha), conNumeros ? numero(p.alcance) : '—', conNumeros ? numero(p.interacciones) : '—',
          conNumeros && p.red === 'fb' && p.clics != null ? numero(p.clics) : '—'], ir: detalleDe?.(p) }
      }) },
    acciones,
    nota: [nota, pubs.length ? 'Clic en una publicación para ver todo su detalle.' : ''].filter(Boolean).join(' '),
  }
}

// ---------------- Pauta ----------------

/** Mensajes o inversión de la pauta (sin reclutamiento): por país, marca y campaña; cada campaña abre su ficha. */
export function detallePauta(campo, { anuncios = [], reclutamiento = [], moneda = 'USD', mes, metas = {}, formato = null, calidad = [], mesEnCurso = '' }) {
  const d = (v) => dinero(v, moneda)
  const enMensajes = campo === 'mensajes'
  const f = formato ?? (enMensajes ? numero : d)
  const gastado = suma(anuncios, 'gastado')
  const mensajes = suma(anuncios, 'mensajes')
  const total = suma(anuncios, campo)
  const costo = (q) => (suma(q, 'mensajes') ? `${d(suma(q, 'gastado') / suma(q, 'mensajes'))} por mensaje` : 'sin mensajes')
  const otro = (q) => (enMensajes ? d(suma(q, 'gastado')) : `${numero(suma(q, 'mensajes'))} mensajes`)
  const bloque = (t, claveDe, etiqueta, color) => ({ t, grafica: 'dona', centro: f(total), centroSub: enMensajes ? 'mensajes' : 'inversión', vacio: 'Sin campañas', filas: deMayor(agrupar(anuncios, claveDe).map(([k, q]) => ({ l: etiqueta(k), v: `${f(suma(q, campo))} · ${parte(suma(q, campo), total)}`, n: suma(q, campo), c: color(k), sub: `${otro(q)} · ${costo(q)}` }))) })
  // 17/12/2026 (Keily): en «Mensajes», la calidad: de cada 100 mensajes, cuántos se volvieron lead calificado (datos/calidadMensajes.js).
  const conCalidad = enMensajes && calidad.some((c) => c.filas.length)
  const actuales = calidad.map((c) => c.actual).filter(Boolean)
  const antes = calidad.map((c) => c.anterior).filter(Boolean)
  const msjC = suma(actuales, 'mensajes'), leadsC = suma(actuales, 'leads')
  const tasa = msjC > 0 ? (leadsC / msjC) * 100 : null
  const tasaAnt = suma(antes, 'mensajes') > 0 ? (suma(antes, 'leads') / suma(antes, 'mensajes')) * 100 : null
  const kpiCalidad = conCalidad ? [{ t: 'Se volvieron lead', v: tasa == null ? '—' : `${textoTasa(tasa)} de 100`, c: '#ff7ab8',
    sub: `${numero(leadsC)} leads de ${numero(msjC)} mensajes${tasaAnt != null && tasa != null ? ` · antes ${textoTasa(tasaAnt)}` : ''}` }] : []
  // Gráfica interactiva y alertas en tarjetas (pantalla/redes/CalidadMensajes.jsx, tipos «calidad» y «alertas» de Detalle.jsx).
  const bloquesCalidad = conCalidad ? [
    { t: 'Calidad de los mensajes · últimos 6 meses', grafica: 'calidad', ancho: true, calidad, mesEnCurso, filas: calidad },
    ...(calidad.some((c) => c.alertas.length) ? [{ t: '⚠ Lo que hay que ver', grafica: 'alertas', ancho: true,
      filas: calidad.flatMap((c) => c.alertas.map((a) => ({ ...a, pais: c.pais, nombre: c.nombre }))) }] : []),
  ] : []
  return {
    etiqueta: 'Pauta · Meta', titulo: `${enMensajes ? 'Mensajes' : 'Inversión'} · ${f(total)}`, chips: [mes ? nombreMes(mes) : null, 'sin reclutamiento'], ancho: true,
    kpis: [
      { t: 'Mensajes', v: numero(mensajes), c: '#18935f' },
      { t: 'Inversión', v: d(gastado), c: '#5b6b84' },
      { t: 'Costo por mensaje', v: mensajes ? d(gastado / mensajes) : '—', c: '#d98b1f', sub: metas[moneda] ? `meta ${d(metas[moneda])} (por confirmar)` : '' },
      { t: 'Clics', v: numero(suma(anuncios, 'clics')), c: '#9085e9' },
      { t: 'Campañas', v: numero(new Set(anuncios.map((a) => a.campana)).size), c: '#7fb0f0' },
      ...kpiCalidad,
    ],
    bloques: [
      ...bloquesCalidad,
      bloque('Por país', (a) => MARCAS[a.marca]?.pais ?? '', (k) => PAISES[k] ?? 'Sin página', (k) => COLOR_PAIS[k] ?? '#5b6b84'),
      bloque('Por marca', (a) => a.marca ?? '', (k) => MARCAS[k]?.corto ?? 'Sin página', colorMarca),
      { t: 'Por campaña', vacio: 'Sin campañas', filas: deMayor(anuncios.map((a) => ({ l: nombreCampana(a.campana), tip: a.campana, v: f(a[campo]), n: num(a[campo]), c: colorMarca(a.marca),
        sub: `${MARCAS[a.marca]?.corto ?? 'Sin página'} · ${otro([a])} · ${costo([a])}`, ir: detalleCampana(a, { meta: metas[a.moneda] ?? null }) }))) },
      ...(!enMensajes && reclutamiento.length ? [{ t: 'Reclutamiento (aparte, no se suma)', filas: deMayor(reclutamiento.map((a) => ({ l: nombreCampana(a.campana), tip: a.campana, v: dinero(a.gastado, a.moneda), n: num(a.gastado), c: '#5b6b84', ir: detalleCampana(a) }))) }] : []),
    ],
    nota: enMensajes ? `Mensaje = conversación que abrió un anuncio. Costo por mensaje = gasto ÷ mensajes.${conCalidad ? ' Calidad = leads calificados de Redes (Prospekt) ÷ mensajes de la pauta × 100, por país y mes, sin reclutamiento; verde = cerca del mejor mes, ámbar = a la mitad, rojo = muy abajo.' : ''}` : '',
  }
}

// ---------------- Año ----------------

/** Un mes de la gráfica del año: todas sus medidas contra el mes anterior, su reparto por marca y la medida mes a mes. */
export function detalleMesAnio(resumen, anio, mes, { medida = 'publicaciones', filtros = {}, alVer } = {}) {
  const i = resumen.meses.findIndex((x) => x.mes === mes)
  const x = resumen.meses[i]
  if (!x) return null
  const antes = resumen.meses[i - 1] ?? null
  const fmt = (m, v) => (m.dinero ? dinero(v, resumen.moneda) : numero(v))
  const pasa = (f) => f.mes === mes && (!filtros.pais || f.pais === filtros.pais) && (!filtros.marca || f.marca === filtros.marca)
  const filas = (anio?.filas ?? []).filter((f) => pasa(f) && (!filtros.red || f.red === filtros.red))
  const ads = (anio?.anuncios ?? []).filter((a) => pasa(a) && !a.reclutamiento && a.moneda === resumen.moneda)
  const marcas = (t, lista, k, f) => ({ t, vacio: 'Sin datos', filas: deMayor(agrupar(lista, (y) => y.marca ?? '').map(([m, q]) => ({ l: MARCAS[m]?.corto ?? 'Sin página', v: f(suma(q, k)), n: suma(q, k), c: colorMarca(m) }))) })
  const m = MEDIDAS_ANIO.find((y) => y.k === medida)
  return {
    etiqueta: 'Año · por mes', titulo: nombreMes(mes), ancho: true,
    kpis: MEDIDAS_ANIO.map((y) => ({ t: y.nombre, v: fmt(y, x[y.k]), c: y.color, sub: antes && antes[y.k] ? `${nombreMes(antes.mes).split(' ')[0]}: ${fmt(y, antes[y.k])} · ${cambio(x[y.k], antes[y.k])}` : '' })),
    bloques: [
      { t: `${m.nombre} mes a mes`, filas: resumen.meses.map((y) => ({ l: nombreMes(y.mes), v: fmt(m, y[m.k]), n: num(y[m.k]), c: y.mes === mes ? m.color : '#5b6b84' })) },
      marcas('Publicaciones por marca', filas, 'publicaciones', numero),
      marcas('Alcance por marca', filas, 'alcance', numero),
      marcas('Inversión por marca', ads, 'gastado', (v) => dinero(v, resumen.moneda)),
      marcas('Mensajes por marca', ads, 'mensajes', numero),
    ],
    acciones: alVer ? [{ texto: `Ver ${nombreMes(mes).toLowerCase()} en el Resumen`, alHacer: alVer }] : [],
    nota: 'Si el mes está en curso, la comparación es contra el mes anterior completo.',
  }
}

// ---------------- ¿Cuándo nos escriben? ----------------

const hora2 = (franja) => `${String(franja * 2).padStart(2, '0')}:00–${String(franja * 2 + 2).padStart(2, '0')}:00`

/**
 * Un momento de la semana: un día con varias franjas de 2 horas (top 3) o una sola (mapa por hora).
 * horas = [{dia 0–6 (0 = lunes), franja 0–11, mensajes, gastado}]; minimo = mensajes para no decir «pocos datos».
 */
export function detalleHora(horas = [], { dia, franjas, titulo, dias = [], zona = '', dinero: dd, minimo = 5 }) {
  const es = (h) => franjas.includes(h.franja)
  // dia null = esa hora en toda la semana (tarjeta «Mejor hora»).
  const suyas = horas.filter((h) => (dia === null || h.dia === dia) && es(h))
  const total = suma(horas, 'mensajes')
  const msj = suma(suyas, 'mensajes')
  const gasto = suma(suyas, 'gastado')
  return {
    etiqueta: '¿Cuándo nos escriben?', titulo, chips: [zona ? `hora de ${zona}` : null],
    kpis: [
      { t: 'Mensajes', v: numero(msj), c: '#2fb8c4', sub: total ? `${parte(msj, total)} de los mensajes del mes` : '' },
      { t: 'Costo por mensaje', v: msj < minimo ? 'pocos datos' : dd(gasto / msj), c: '#d98b1f' },
      { t: 'Gasto', v: dd(gasto), c: '#5b6b84' },
    ],
    bloques: [
      franjas.length > 1 ? { t: 'Por hora', filas: franjas.map((f) => { const n = suma(suyas.filter((h) => h.franja === f), 'mensajes'); return { l: hora2(f), v: numero(n), n, c: '#2fb8c4' } }) } : null,
      { t: dia === null ? 'A esa hora, por día' : 'A esa hora, los otros días', filas: dias.map((l, i) => { const n = suma(horas.filter((h) => h.dia === i && es(h)), 'mensajes'); return { l, v: numero(n), n, c: i === dia ? '#d9a520' : '#2fb8c4' } }) },
    ].filter(Boolean),
  }
}
