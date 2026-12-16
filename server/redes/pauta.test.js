// Pruebas de «Indicadores de pauta» con datos INVENTADOS y Meta falsa.
import assert from 'node:assert/strict'
import test from 'node:test'
import { rangoAnterior, responderPauta, vaciarCachePauta } from './pauta.js'
import { cambio, detalleIndicadorPauta, INDICADORES, sumar, texto } from '../../src/modulos/marketing/marketing-v2/datos/indicadoresPauta.js'

const CUADRO = {
  gt: { nombre: 'GT', pais: 'GT', paginaFacebook: '1', cuentasAnuncios: ['10'] },
  sv: { nombre: 'SV', pais: 'SV', paginaFacebook: '2', cuentasAnuncios: ['20'] },
  dr: { nombre: 'DR', pais: 'SV', paginaFacebook: '3' },
}
const fila = (x = {}) => ({ spend: '10', impressions: '2000', reach: '1000', clicks: '60', inline_link_clicks: '20', ...x })
/** Meta falsa: guarda las consultas; falla = id de cuenta que responde error. */
function meta(falla = '') {
  const pedidas = []
  const fetchFn = async (href) => {
    const u = new URL(href)
    const p = Object.fromEntries(u.searchParams)
    const cuenta = u.pathname.match(/act_(\d+)/)[1]
    pedidas.push({ ruta: u.pathname, cuenta, ...p })
    if (cuenta === falla) return { ok: false, status: 400, json: async () => ({ error: { code: 100 } }) }
    let data
    if (u.pathname.endsWith('/ads')) data = [{ id: 'a1', creative: { object_story_spec: { page_id: '2' } } }, { id: 'a2', creative: { object_story_spec: { page_id: '3' } } }, { id: 'a3', creative: { object_story_spec: { page_id: '2' } } }]
    else if (!u.pathname.endsWith('/insights')) return { ok: true, status: 200, json: async () => ({ currency: cuenta === '10' ? 'GTQ' : 'USD' }) }
    else if (p.level === 'campaign') data = [{ campaign_id: '6', campaign_name: 'Vacante inventada', ...fila({ clicks: '900' }) }, { campaign_id: '7', campaign_name: 'Radios inventada', ...fila() }, { campaign_id: '8', campaign_name: 'Promo inventada', ...fila({ clicks: '20' }) }, { campaign_id: '9', campaign_name: 'Chica', ...fila({ impressions: '50', clicks: '40' }) }]
    else if (p.time_increment) data = [{ date_start: '2026-12-01', date_stop: '2026-12-07', ...fila() }, { date_start: '2026-12-08', date_stop: '2026-12-14', ...fila({ clicks: '30' }) }]
    else data = [fila(p.time_range.includes('2026-11') ? { clicks: '40' } : {})]
    if (p.breakdowns) data = data.flatMap((x) => [{ ...x, publisher_platform: 'facebook' }, { ...x, publisher_platform: 'instagram', clicks: '5' }])
    return { ok: true, status: 200, json: async () => ({ data }) }
  }
  return { fetchFn, pedidas }
}
const pedir = async (query, m) => { vaciarCachePauta(); const r = await responderPauta({ method: 'GET', query: { mes: '2026-12', ...query }, env: { META_TOKEN: 'inventado', TIPO_CAMBIO_GTQ_USD: '8' }, fetchFn: m.fetchFn, ahora: () => new Date('2026-12-16T18:00:00Z'), cuadro: CUADRO }); return { status: r.status, d: JSON.parse(r.body) } }
const ind = (id) => INDICADORES.find((x) => x.id === id)

test('mismo período del mes anterior; mes cerrado = completo; día 31 contra un mes de 30', () => {
  assert.deepEqual(rangoAnterior('2026-12', '2026-12-16'), { since: '2026-11-01', until: '2026-11-16' })
  assert.deepEqual(rangoAnterior('2026-11', '2026-12-16'), { since: '2026-10-01', until: '2026-10-31' })
  assert.equal(rangoAnterior('2026-12', '2026-12-31').until, '2026-11-30')
})

test('los 5 indicadores con las divisiones de Meta; Guatemala en US$; la cuenta compartida se lee una vez', async () => {
  const m = meta()
  const { d } = await pedir({}, m)
  assert.deepEqual(d.paises.map((p) => p.pais), ['GT', 'SV'])
  const v = Object.fromEntries(INDICADORES.map((x) => [x.id, texto(x, detalleIndicadorPauta(x, d).valor)]))
  // gasto 10/8 + 10 = 11.25 · 4,000 impresiones · 2,000 personas · 120 clics · 40 al enlace
  assert.deepEqual([v.ctr, v.ctrEnlace, v.frecuencia], ['3.00 %', '1.00 %', '—'])
  const f = detalleIndicadorPauta(ind('frecuencia'), d)
  assert.deepEqual([f.sinTotal, f.paises.map((p) => p.valor), f.semanas.length], [true, [2, 2], 4], 'la frecuencia va por país')
  assert.match(v.cpc, /0\.09$/)
  assert.match(v.cpm, /2\.81$/)
  assert.equal(detalleIndicadorPauta(ind('ctr'), d).cambio.texto.startsWith('▲'), true)
  const cuentas = m.pedidas.filter((p) => p.level === 'account')
  assert.ok(cuentas.length === 6 && cuentas.every((p) => JSON.parse(p.filtering)[0].field === 'campaign.id' && JSON.parse(p.filtering)[0].operator === 'NOT_IN' && JSON.parse(p.filtering)[0].value[0] === '6'), 'los totales se piden sin reclutamiento')
  assert.ok(JSON.parse(cuentas[0].filtering)[1].value.includes('ARCHIVED'), 'cuenta las campañas archivadas')
  assert.ok(d.campanas.every((c) => c.nombre !== 'Vacante inventada'))
  assert.ok(m.pedidas.every((p) => !p.breakdowns && !/ctr|cpc|cpm|frequency/.test(p.fields ?? '')), 'solo números crudos')
})

test('filtros: la marca va como filtro a Meta (lista corta) y la red, por su plataforma', async () => {
  const m = meta()
  const { d } = await pedir({ marca: 'sv', red: 'ig' }, m)
  assert.deepEqual([...new Set(m.pedidas.map((p) => p.cuenta))], ['20'])
  const ins = m.pedidas.filter((p) => p.ruta.endsWith('/insights'))
  assert.ok(ins.every((p) => p.breakdowns === 'publisher_platform'))
  const [porAnuncio, porEstado] = JSON.parse(ins[0].filtering)
  assert.deepEqual(porAnuncio, { field: 'ad.id', operator: 'NOT_IN', value: ['a2'] })
  assert.ok(porEstado.value.includes('ARCHIVED'), 'cuenta también los archivados')
  assert.equal(d.paises[0].actual.clics, 5)
  // DATA RED pauta desde la cuenta de El Salvador aunque no la tenga anotada.
  const dr = meta()
  assert.equal((await pedir({ marca: 'dr' }, dr)).d.paises[0].pais, 'SV')
  assert.deepEqual(JSON.parse(dr.pedidas.find((p) => p.filtering).filtering)[0].value, ['a2'])
})

test('ranking (mejor y peor, sin las de pocos datos), semanas, y «—» si un país falla', async () => {
  const { d } = await pedir({}, meta('10'))
  assert.equal(d.avisos.length, 1)
  const x = detalleIndicadorPauta(ind('ctr'), d)
  assert.deepEqual(x.ranking.map((c) => [c.nombre, c.marca]), [['Radios inventada', 'mejor'], ['Promo inventada', 'peor'], ['Chica', '']])
  assert.deepEqual(x.semanas.map((s) => s.valor), [3, 1.5])
  assert.equal(texto(ind('ctr'), x.paises[0].valor), '—')
  assert.equal(x.valor, null, 'sin un país no hay total')
  assert.equal(x.paises[1].valor, 3)
  assert.equal(detalleIndicadorPauta(ind('cpc'), d).ranking[0].nombre, 'Radios inventada', 'en costo, menos es mejor')
  assert.equal(sumar([null]), null)
  assert.equal(cambio(ind('cpc'), 1, 2).bueno, true)
  assert.equal((await pedir({ red: 'x' }, meta())).status, 400)
})
