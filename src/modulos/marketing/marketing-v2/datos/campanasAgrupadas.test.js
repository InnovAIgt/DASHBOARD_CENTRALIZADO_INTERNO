// Pruebas de «Resultados por campaña» y del cargo real de la persona (datos INVENTADOS).
import assert from 'node:assert/strict'
import test from 'node:test'
import { agruparCampanas, conCargoPorDestinatarios, porCargoPersona, temaDeEnvio, textoSegmento } from './campanasAgrupadas.js'
import { cargoDesdeNombre, cargoFinal, tasas } from '../../../../../server/mailing/reglas.js'

const envio = (id, nombre, dia, enviados = 2, entregados = 1) => {
  const r = cargoDesdeNombre(nombre)
  const totales = { enviados, entregados, reboteTemporal: 0, rebotePermanente: enviados - entregados, aperturas: 1, clics: 0 }
  return { id, nombre, asunto: 'Asunto inventado', estado: 'enviada', fecha: `2026-${dia}T18:00:00.000Z`, codigo: r.codigo, sector: r.sector, cargoSugerido: r.cargo, cargoManual: null, cargo: cargoFinal(null, r.cargo), totales, tasas: tasas(totales), semaforo: 'rojo' }
}
const fila = (campana_id, correo, pais, cargos, estado = 'entregado') => ({ campana_id, correo, estado, apertura: '—', clic: 'SIN CLIC REGISTRADO', posibles: [], clientes: pais ? [{ pais, codigo: 'CL1', cliente: 'Empresa Inventada', cargos }] : [] })

test('tema y sector según el nombre del envío', () => {
  const t = (n) => { const r = cargoDesdeNombre(n); return Object.values(temaDeEnvio({ nombre: n, ...r })) }
  assert.deepEqual(t('Dashboard de rondas Comercio y distribuciones- G.G.F.O'), ['Dashboard de rondas', 'Comercio y distribución'])
  assert.deepEqual(t('Dashboard de rondas Gobiernos e instituciones públicas- G.G.F.O'), ['Dashboard de rondas', 'Gobierno e instituciones'])
  assert.deepEqual(t('Seguridad- G.G.F.O'), ['', 'Seguridad'])
  assert.deepEqual(t('2da Campaña inventada - GF - Nov19'), ['2da Campaña inventada - Nov19', null])
  assert.deepEqual(t('GERENTE FINACIERO NOVIEMBRE 9'), ['Gerentes noviembre', null])
  assert.deepEqual(t('001-GG-SEGURIDAD-Promo inventada'), ['Promo inventada', 'Seguridad'])
})

test('campañas: junta envíos del mismo tema y mes; correos y personas aparte; país de la cartera', () => {
  const C = [envio(1, 'Rondas inventadas Industria- G.G.F.O', '12-01'), envio(2, 'Seguridad- G.G.F.O', '12-01'), envio(3, 'Rondas inventadas Servicios- G.G.F.O', '12-02'), envio(4, 'Rondas inventadas Industria- G.G.F.O', '11-20'), envio(5, 'Boletin DATA RED inventado', '12-10')]
  const F = [fila(1, 'a@x.test', 'GT', ['GG']), fila(1, 'b@x.test', 'SV', ['GG', 'GO'], 'rebote_permanente'), fila(2, 'c@x.test', 'SV', ['GF']), fila(3, 'a@x.test', 'GT', ['GG'], 'rebote_temporal'), fila(3, 'd@x.test', '', []), fila(5, 'e@x.test', '', [])]
  const g = agruparCampanas(C, F)
  assert.deepEqual(g.map((x) => [x.nombre, x.mes, x.envios.length]), [['Boletin DATA RED inventado', '2026-12', 1], ['Rondas inventadas', '2026-12', 3], ['Rondas inventadas', '2026-11', 1]])
  const r = g[1]
  assert.deepEqual([r.totales.enviados, r.personas, r.sectores, textoSegmento(r)], [6, 4, ['Industria', 'Seguridad', 'Servicios'], 'GG, GF y GO · 3 sectores'])
  assert.deepEqual([r.paises.GT.enviados, r.paises.GT.entrega, r.paises.SV.entrega, r.sinPais.enviados], [2, 50, 50, 1])
  assert.equal(textoSegmento(g[0]), 'DATA RED')
  assert.equal(agruparCampanas(C, null)[1].personas, null, 'sin detalle no inventa personas')
  assert.equal(agruparCampanas(C, F, { 5: 'Rondas inventadas' })[0].envios.length, 4, 'corrección a mano')
})

test('cargo por persona: cada correo en un solo grupo; DATA RED y fuera de cartera aparte', () => {
  const C = [envio(1, 'Rondas- G.G.F.O', '12-01'), envio(5, 'Boletin DATA RED', '12-10')]
  const F = [fila(1, 'a@x.test', 'GT', ['GG']), fila(1, 'b@x.test', 'SV', ['GG', 'GO', 'GF']), fila(1, 'c@x.test', 'SV', ['GO'], 'rebote_permanente'), fila(1, 'd@x.test', '', []), fila(5, 'e@x.test', '', [])]
  const p = porCargoPersona(F, C)
  assert.deepEqual(p.map((x) => [x.cargo, x.enviados]), [['GG', 1], ['GO', 1], ['varios', 1], ['datared', 1], ['fuera', 1]])
  assert.equal(p.reduce((n, x) => n + x.enviados, 0), F.length)
  assert.equal(p.find((x) => x.cargo === 'GO').tasas.entrega, 0)
})

test('sin cargo en el nombre: si fue a los tres cargos de la cartera, queda «los tres»; lo manual gana', () => {
  const C = [envio(1, 'Propuesta inventada', '12-14'), envio(2, 'Otra inventada', '12-14')]
  const F = [['GG'], ['GF'], ['GO']].map((x, i) => fila(1, `${i}@x.test`, 'GT', x)).concat(fila(2, 'z@x.test', 'GT', ['GG']))
  assert.deepEqual(conCargoPorDestinatarios(C, F).map((c) => c.cargo), ['GG+GF+GO', 'Sin clasificar'])
  assert.equal(conCargoPorDestinatarios([{ ...C[0], cargo: 'GF', cargoManual: 'GF' }], F)[0].cargo, 'GF')
})
