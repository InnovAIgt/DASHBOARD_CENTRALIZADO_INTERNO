// Pruebas del reporte PDF de Mailing (datos inventados).
import assert from 'node:assert/strict'
import test from 'node:test'
import { chipsFiltros, construirReporteMailing, MODULOS_PDF_MAILING, nombreArchivoPdf } from './pdfMailing.js'
import { FILTROS_INICIALES } from './calculos.js'

const C = { id: 74, estado: 'enviada', asunto: 'Asunto <inventado>', nombre: 'NOMBRE INVENTADO', fecha: '2026-11-05T18:00:00.000Z', cargo: 'GG',
  totales: { enviados: 100, entregados: 90, aperturas: 30, clics: 5, reboteTemporal: 6, rebotePermanente: 4, sinConfirmacion: 0, bajas: 1, quejas: 0, aperturasApple: 2 },
  tasas: { entrega: 90, apertura: 33.3, clic: 5.6, reboteTemporal: 6, rebotePermanente: 4 }, semaforo: 'amarillo' }
const FILA = { correo: 'uno@empresa.example.com', campana_id: 74, status: 'CORREGIR', estado: 'rebote_permanente', grupo: 'no_existe', categoria: 'Correo no existe',
  motivoTecnico: 'Cuenta destinataria inexistente', motivoBrevo: '550 5.1.1 [correo] user unknown', codigo: '5.1.1', heredadoDe: null, estadoTexto: 'Rebote permanente',
  fechaRebote: '2026-11-05T20:00:00.000Z', clientes: [{ cliente: 'Empresa Ficticia', ejecutivo: 'Ana Ejemplo', pais: 'GT', codigo: '1' }], posibles: [] }

test('construirReporteMailing: estructura que pide la herramienta, solo los módulos elegidos y todo escapado', () => {
  const html = construirReporteMailing({ seleccion: ['generales', 'corregir'], campanas: [C], cuentas: { corregir: 1, casosCorregir: 1 }, filas: [FILA],
    nombres: { 74: C }, chips: chipsFiltros(FILTROS_INICIALES, null), origen: 'http://localhost:3000', ahora: new Date('2026-11-23T18:00:00Z') })
  assert.match(html, /class="report-shell"/)
  assert.match(html, /<div class="header">/)
  assert.match(html, /class="module-summary"/)
  assert.match(html, /data-pdf-module="generales"/)
  assert.match(html, /data-pdf-module="corregir"/)
  assert.doesNotMatch(html, /data-pdf-module="campanas"/)
  assert.ok(html.includes('uno@empresa.example.com'), 'el módulo de correos por corregir incluye las direcciones')
  assert.match(html, /Personas con rebote/)
  assert.match(html, /10 rebotes en total · una misma persona puede rebotar en varias campañas/)
  assert.match(html, /4\. Correos por corregir \(1 · 1 no existen · 0 dominio\)/)
  assert.match(html, /Brevo: «550 5\.1\.1 \[correo\] user unknown»/)
  assert.doesNotMatch(html, /sin causa/i)
  // Rebote duro en personas, % de envíos (1 envío duro de la tabla + 3 que faltan según Brevo = 4 de 100) y nota al pie
  assert.match(html, /<div class="lbl">Rebote duro<\/div><div class="num">1 persona<\/div><div class="sub">4\.0\s% de los envíos/)
  assert.match(html, /Cada persona se cuenta una vez\. Brevo cuenta 10 envíos con rebote/)
  assert.ok(html.includes('Asunto &lt;inventado&gt;'))
  assert.ok(!html.includes('<inventado>'))
})

test('módulos, chips y nombre de archivo', () => {
  assert.deepEqual(MODULOS_PDF_MAILING.map((m) => m.id), ['generales', 'campanas', 'comparar', 'corregir'])
  const chips = chipsFiltros({ ...FILTROS_INICIALES, pais: 'GT', campanas: ['74'] }, [C])
  assert.equal(chips.find((c) => c.label === 'Campaña').value, 'Asunto <inventado> · #74')
  assert.equal(chipsFiltros({ ...FILTROS_INICIALES, campanas: ['74', '80'] }, [C]).find((c) => c.label === 'Campaña').value, '2 campañas: #74, #80')
  assert.equal(chipsFiltros(FILTROS_INICIALES, []).find((c) => c.label === 'Campaña').value, 'Todas')
  // Sin período: el PDF dice desde cuándo cuenta Mailing (corte del 01/11/2026).
  assert.match(chipsFiltros(FILTROS_INICIALES, []).find((c) => c.label === 'Período').value, /^01\/11\/2026 – hoy$/)
  assert.equal(nombreArchivoPdf({ pais: 'SV' }, new Date('2026-11-23T18:00:00Z')), 'Mailing_SV_2026-11-23.pdf')
})

test('PDF: «Cumplimiento por ejecutivo» con el mismo cálculo de la pantalla', () => {
  const empresa = [{ cliente: 'Empresa Inventada', codigo: 'CL9', pais: 'GT', ejecutivo: 'Eje Inventado' }]
  const fila = (correo, correccion = null) => ({ correo, campana_id: 1, estado: 'rebote_permanente', grupo: 'no_existe', status: 'CORREGIR',
    fecha_rebote: '2026-12-10T15:00:00Z', clientes: empresa, posibles: [], correccion })
  const filas = [fila('a@inventado.test'), fila('b@inventado.test', { estado: 'corregido', cerrado: true, fecha: '2026-12-12T10:00:00Z' })]
  const html = construirReporteMailing({ seleccion: ['corregir'], campanas: [], cuentas: {}, filas, nombres: {}, chips: [], origen: 'http://localhost' })
  assert.match(html, /Cumplimiento por ejecutivo/)
  assert.match(html, /Eje Inventado<\/td><td>Exacta<\/td><td>50 %/)
})
