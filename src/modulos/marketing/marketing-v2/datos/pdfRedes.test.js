// Pruebas del PDF de Redes (datos de ejemplo, sin la herramienta del navegador).
import assert from 'node:assert/strict'
import test from 'node:test'
import { chipsFiltrosRedes, construirReporteRedes, nombreArchivoPdfRedes } from './pdfRedes.js'
import { htmlLeadsRedes, leadsDelReporte } from './pdfRedesExtra.js'
import { FILTROS_REDES } from './redes.js'
import { armarProgramado } from './redesProgramadas.js'
import { estadoEjemplo } from './useRedesDatos.js'

const datos = estadoEjemplo()
const { items, casos } = armarProgramado(datos, datos.hoy)
const AHORA = new Date('2026-11-24T15:00:00Z')

test('PDF de Redes: estructura de la herramienta, módulos elegidos, aviso de ejemplo y filtros', () => {
  const filtros = { ...FILTROS_REDES, mes: '2026-11', marca: 'gt' }
  const html = construirReporteRedes({ seleccion: ['resumen', 'anuncios'], datos, items, caso: casos['2026-11'], filtros, origen: 'https://portal.example', ahora: AHORA })
  assert.match(html, /class="report-shell"/)
  assert.match(html, /data-pdf-module="resumen"/)
  assert.match(html, /data-pdf-module="anuncios"/)
  assert.doesNotMatch(html, /data-pdf-module="publicaciones"/)
  assert.match(html, /DATOS DE EJEMPLO/)
  assert.match(html, /Marca: RED GT/)
  assert.match(html, /Caso: <b>Plan del mes<\/b>/)
  assert.doesNotMatch(html, /RED Intelfon El Salvador<\/td>/, 'la marca filtrada deja fuera a las demás')
  assert.match(html, /US\$ /, 'el dinero lleva el símbolo de su moneda')
})

test('PDF de Redes: caso C sin semáforo; publicaciones respetan formato y estado; nombre del archivo', () => {
  const html = construirReporteRedes({ seleccion: ['resumen', 'publicaciones'], datos, items, caso: casos['2026-09'], filtros: { ...FILTROS_REDES, mes: '2026-09', formato: 'reel' }, origen: '', ahora: AHORA })
  assert.match(html, /Sin semáforo/)
  const filas = html.split('data-pdf-module="publicaciones"')[1].match(/<tr><td>/g) ?? []
  assert.ok(filas.length > 0 && !/<td>Foto<\/td>/.test(html.split('data-pdf-module="publicaciones"')[1]), 'solo reels')
  assert.deepEqual(chipsFiltrosRedes({ ...FILTROS_REDES, mes: '2026-11', estado: 'no_publicada' }).at(-1), { label: 'Estado', value: 'No se publicó' })
  assert.equal(nombreArchivoPdfRedes({ mes: '2026-11', pais: 'SV' }, AHORA), 'Redes_2026-11_SV_2026-11-24.pdf')
})

test('PDF de Redes: leads (embudo, tarjetas y columna) y las 3 tarjetas de Anuncios, SIN datos de clientes', () => {
  const lead = (codigo, pais, fecha, etapa) => ({ codigo, nombre: `Cliente Inventado ${codigo}`, telefono: '5555-0000', correo: `persona${codigo}@ejemplo.test`, pais, fecha, etapa, status: etapa === 6 ? 'cerrado' : 'abierto' })
  const leadsRedes = { fuente: 'prospekt', leads: [lead('L1', 'SV', '2026-11-03', 2), lead('L2', 'GT', '2026-11-04', 6)], noCalificados: { total: 9 } }
  const detalle = {
    moneda: 'USD',
    presupuestos: [{ id: 'c1-sv', campanaId: 'c1', campana: 'Campaña inventada', marca: 'sv', gastado: 30, mensajes: 20, porDia: [{ fecha: '2026-11-03', gastado: 5, mensajes: 3 }] }],
    ubicaciones: [{ marca: 'sv', plataforma: 'facebook', posicion: 'feed', impresiones: 1000, clics: 20, gastado: 30, mensajes: 20 }],
    segmentos: [{ id: 's1-sv', nombre: 'Público inventado', campana: 'Campaña inventada', marca: 'sv', gastado: 30, mensajes: 20, publico: { edad: '25–65+', sexo: 'Ambos' } }],
    errores: {},
  }
  const html = construirReporteRedes({ seleccion: ['resumen', 'anuncios'], datos, items, caso: casos['2026-11'], filtros: { ...FILTROS_REDES, mes: '2026-11' }, origen: '', leadsRedes, detalle, ahora: AHORA })
  assert.match(html, /Leads de Redes/)
  assert.match(html, /Leads calificados<\/th>/)
  assert.match(html, /Presupuestos más efectivos/)
  assert.match(html, /¿Dónde se vieron y escribieron\?/)
  assert.match(html, /Segmentaciones ganadoras/)
  assert.match(html, /Leads \(estimado\)/)
  for (const dato of ['Cliente Inventado', '5555-0000', '@ejemplo.test']) assert.ok(!html.includes(dato), `sin datos de clientes: ${dato}`)
})

test('PDF de Redes: «No calificados» es el número del MES elegido, igual que la pantalla (datos inventados)', () => {
  const leadsRedes = { fuente: 'prospekt', leads: [{ codigo: 'L1', pais: 'SV', fecha: '2026-11-03', etapa: 2 }], noCalificados: { total: 999, porMes: { '2026-11': 4, '2026-12': 7 } } }
  const html = (mes) => htmlLeadsRedes({ leads: leadsDelReporte(leadsRedes, { ...FILTROS_REDES, mes }), alcance: 10, mensajes: 2, anuncios: [], moneda: 'USD', filtros: { ...FILTROS_REDES, mes } })
  const cuadro = (h) => h.split('No calificados</div>')[1].slice(0, 120)
  assert.match(cuadro(html('2026-11')), /<div class="num">4<\/div><div class="sub">noviembre 2026<\/div>/)
  assert.match(cuadro(html('2026-12')), /<div class="num">7<\/div><div class="sub">diciembre 2026<\/div>/)
  assert.match(cuadro(html('2026-10')), /<div class="num">0<\/div>/, 'mes sin no calificados = 0')
  assert.ok(!cuadro(html('2026-11')).includes('999') && !html('2026-11').includes('total de Prospekt'), 'ya no usa el total desde abril')
  const sinMeses = htmlLeadsRedes({ leads: leadsDelReporte({ ...leadsRedes, noCalificados: { total: 999 } }, { ...FILTROS_REDES, mes: '2026-11' }), alcance: 10, mensajes: 2, filtros: { ...FILTROS_REDES, mes: '2026-11' }, moneda: 'USD' })
  assert.match(cuadro(sinMeses), /<div class="num">—<\/div>/, 'si Prospekt no dio el conteo por mes: «—»')
})

test('PDF de Redes: tabla por país y marca con la meta de 14 al mes (sin columnas de programadas)', () => {
  const html = construirReporteRedes({ seleccion: ['resumen'], datos, items, caso: casos['2026-11'], filtros: { ...FILTROS_REDES, mes: '2026-11' }, origen: '', ahora: AHORA })
  for (const col of ['Total hechas', 'Meta del mes', 'Estado', 'Leads calificados']) assert.match(html, new RegExp(`<th>${col}</th>`))
  assert.ok(!html.includes('Facebook programadas') && !html.includes('Instagram programadas'), 'ya no hay columnas de programadas')
  assert.match(html, /de 14<\/td><td>(Al día|Atrasada)<\/td>/)
})

test('PDF de Redes: la tabla por país y marca dice en qué semana se hicieron las publicaciones', () => {
  const html = construirReporteRedes({ seleccion: ['resumen'], datos, items, caso: casos['2026-11'], filtros: { ...FILTROS_REDES, mes: '2026-11' }, origen: '', ahora: AHORA })
  for (const col of ['S1 (1–7)', 'S2 (8–14)', 'S3 (15–21)', 'S4 (22–28)', 'Flot. (29–30)']) assert.ok(html.includes(`<th>${col}</th>`), `columna ${col}`)
  assert.ok(!html.includes('<th>Facebook</th>'), 'Facebook e Instagram pasan al total (como en la pantalla)')
  assert.match(html, /<td>\d+ (✓|✗)<\/td>/, 'cada semana con su número y su resultado')
})

test('PDF de Redes: publicaciones con vistas (aperturas), clics, % clic y leads, y el total del mes', () => {
  const html = construirReporteRedes({ seleccion: ['publicaciones'], datos, items, caso: casos['2026-11'], filtros: { ...FILTROS_REDES, mes: '2026-11' }, origen: '', ahora: AHORA })
  for (const col of ['Vistas (aperturas)', 'Clics', '% clic', 'Leads calificados']) assert.ok(html.includes(`<th>${col}</th>`), `columna ${col}`)
  assert.match(html, /<b>Total del mes<\/b>/)
  assert.ok(!html.includes('<th>Tasa</th>') && !html.includes('<th>Formato</th>'), 'ya no es la tabla vieja')
})
