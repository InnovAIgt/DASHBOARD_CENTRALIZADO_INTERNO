// Pruebas del detalle de cada gráfica de Redes (datos INVENTADOS): los repartos suman lo mismo que la pantalla.
import assert from 'node:assert/strict'
import test from 'node:test'
import { detalleAlcance, detalleHora, detalleLeads, detalleMesAnio, detalleNoCalificados, detallePauta, detallePublicaciones } from './detalleGraficas.js'
import { anioPorMes } from './redesAnio.js'

const total = (b) => b.filas.reduce((n, f) => n + f.n, 0)
const bloque = (d, t) => d.bloques.find((b) => b.t === t)

test('leads: país, etapa, asesor y semana suman el total; cada fila abre su lista', () => {
  const l = (codigo, pais, etapa, asesor, fecha, reunion = null) => ({ codigo, nombre: `Cliente ${codigo}`, pais, etapa, asesor, fecha, fechaUtc: `${fecha}T12:00:00Z`, reunion, marca: pais === 'GT' ? 'gt' : '', gestiones: [] })
  const leads = [l('1', 'SV', 6, 'Asesor A', '2026-12-02', { fecha: '2026-12-04', hora: '10:00' }), l('2', 'GT', 3, 'Asesor B', '2026-12-09'), l('3', 'SV', 3, 'Asesor A', '2026-12-10')]
  const d = detalleLeads(leads, 'Leads')
  for (const b of d.bloques) assert.equal(total(b), 3, b.t)
  assert.deepEqual(d.kpis.map((k) => k.v), ['3', '1', '2', '1', '2', '1'])
  assert.equal(bloque(d, 'Por asesor').filas[0].ir.tabla.filas.length, 2)
  assert.equal(d.tabla.filas.length, 3)
  assert.equal(detalleLeads([], 'Cerrados').tabla, undefined)
})

test('alcance: el total es el de la tarjeta; por marca, cuenta, semana y mejor día', () => {
  const c = (marca, red, dias) => ({ marca, red, seguidores: 10, alcancePorDia: dias, metricas: { '2026-12': { alcanceDiario: Object.values(dias).reduce((a, b) => a + b, 0) } } })
  const cuentas = [c('gt', 'fb', { '2026-12-01': 100, '2026-12-09': 50 }), c('sv', 'ig', { '2026-12-09': 200 })]
  const d = detalleAlcance({ cuentas, mes: '2026-12', items: [], alcanceAnt: 175, textoAnt: 'vs nov' })
  assert.match(d.titulo, /350$/)
  for (const t of ['Por marca', 'Por cuenta', 'Por semana']) assert.equal(total(bloque(d, t)), 350, t)
  assert.equal(d.kpis.find((k) => k.t === 'Mejor día').v, '09/12')
  assert.equal(d.kpis.at(-1).sub, '▲ 100 % este mes')
})

test('publicaciones: reparte por marca, red y semana; clics de Instagram «—»; las que no salieron solo se listan', () => {
  const p = (id, marca, red, dia, extra = {}) => ({ id, marca, red, formato: 'foto', estado: 'publicada', fecha: `2026-12-${dia}`, titulo: `Pieza ${id}`, alcance: 100, interacciones: 10, vistas: 200, clics: red === 'fb' ? 4 : null, ...extra })
  const pubs = [p('a', 'gt', 'fb', '02'), p('b', 'sv', 'ig', '09'), p('c', 'sv', 'fb', '10', { interacciones: 30 })]
  const d = detallePublicaciones(pubs, { campo: 'interacciones', titulo: 'Interacciones', detalleDe: (x) => ({ titulo: x.id }) })
  assert.match(d.titulo, /50$/)
  assert.equal(total(bloque(d, 'Interacciones por marca')), 50)
  assert.equal(bloque(d, 'Interacciones por formato'), undefined, 'un solo formato: no hay reparto')
  assert.equal(d.tabla.filas[0].ir.titulo, 'c')
  assert.equal(d.tabla.filas.find((f) => f.ir.titulo === 'b').celdas.at(-1), '—')
  const no = detallePublicaciones([p('n', 'gt', 'fb', '03', { estado: 'no_publicada' })], { titulo: 'No salieron' })
  assert.deepEqual([no.kpis.length, no.tabla.filas[0].celdas[4]], [0, '—'])
})

test('pauta, año, no calificados y hora', () => {
  const a = (campana, marca, gastado, mensajes) => ({ campana, marca, gastado, mensajes, clics: 1, alcance: 1, moneda: 'USD' })
  const m = detallePauta('mensajes', { anuncios: [a('X', 'sv', 10, 20), a('Y', 'gt', 30, 5)] })
  assert.match(m.titulo, /25$/)
  for (const b of m.bloques) assert.equal(total(b), 25, b.t)
  assert.equal(bloque(m, 'Por campaña').filas[0].ir.etiqueta, 'Campaña')

  const anio = { meses: ['2026-11', '2026-12'], filas: [{ mes: '2026-11', marca: 'gt', pais: 'GT', red: 'fb', publicaciones: 4, alcance: 10 }, { mes: '2026-12', marca: 'gt', pais: 'GT', red: 'fb', publicaciones: 6, alcance: 5 }], anuncios: [] }
  const d = detalleMesAnio(anioPorMes(anio), anio, '2026-12', { medida: 'publicaciones' })
  assert.match(d.kpis[0].sub, /Noviembre: 4 · ▲ 50 %/)
  assert.equal(total(bloque(d, 'Publicaciones mes a mes')), 10)

  const n = detalleNoCalificados({ '2026-11': 200, '2026-12': 300 }, '2026-12')
  assert.deepEqual(n.kpis.map((k) => k.v), ['300', '200', '250'])

  const horas = [{ dia: 0, franja: 3, mensajes: 6, gastado: 12 }, { dia: 0, franja: 4, mensajes: 2, gastado: 4 }, { dia: 1, franja: 3, mensajes: 2, gastado: 4 }]
  const h = detalleHora(horas, { dia: 0, franjas: [3, 4, 5], titulo: 'Lunes', dias: ['Lun', 'Mar'], dinero: (v) => `$${v}` })
  assert.deepEqual(h.kpis.map((k) => k.v), ['8', '$2', '$16'])
  assert.equal(total(h.bloques[1]), 10)
})
