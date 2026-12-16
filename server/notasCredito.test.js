// Pruebas unitarias del proxy de Notas de Crédito SAP (sin red ni datos reales).
import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import {
  NOTAS_CREDITO_CACHE_MS,
  normalizarNotaCredito,
  obtenerNotasCredito,
  parseNcFechaIso,
  vaciarCacheNotasCredito,
} from './notasCredito.js'

const AHORA = Date.parse('2026-12-15T12:00:00Z')

afterEach(() => {
  vaciarCacheNotasCredito()
})

test('parseNcFechaIso interpreta fechas SAP DD/MM/YYYY con hora e ISO', () => {
  assert.equal(parseNcFechaIso('06/01/2026 12:00:00 a.m.'), '2026-01-06')
  assert.equal(parseNcFechaIso('2026-11-18T00:00:00Z'), '2026-11-18')
  assert.equal(parseNcFechaIso(''), '')
})

test('normalizarNotaCredito normaliza campos de consultarnc y descarta registros vacíos', () => {
  const nc = normalizarNotaCredito(
    {
      DOCNUM: '991001',
      DOCDATE: '03/12/2026 12:00:00 a.m.',
      CARDCODE: 'cl990001',
      CARDNAME: 'COMERCIAL DEMO ALFA S.A.',
      motivo: 'MODIFICACION DETALLE FACTURA',
      Comments: '2026-11-28 00:00 Basado en Facturas de clientes 880010.',
      DocTotal: '306.450000',
      usuario: 'ANALISTA DEMO',
    },
    'SV',
  )

  assert.deepEqual(nc, {
    docnum: '991001',
    docdate: '03/12/2026 12:00:00 a.m.',
    fechaIso: '2026-12-03',
    pais: 'SV',
    cardcode: 'CL990001',
    cardname: 'COMERCIAL DEMO ALFA S.A.',
    motivo: 'MODIFICACION DETALLE FACTURA',
    comments: '2026-11-28 00:00 Basado en Facturas de clientes 880010.',
    doctotal: 306.45,
    usuario: 'ANALISTA DEMO',
  })

  assert.equal(normalizarNotaCredito({}, 'GT'), null)
})

test('obtenerNotasCredito valida método, país y llave SAP_API_KEY', async () => {
  const m = await obtenerNotasCredito({ method: 'POST', env: { SAP_API_KEY: 'clave-demo-sin-uso' } })
  assert.equal(m.status, 405)

  const p = await obtenerNotasCredito({ pais: 'CR', env: { SAP_API_KEY: 'clave-demo-sin-uso' } })
  assert.equal(p.status, 400)

  const sinKey = await obtenerNotasCredito({ pais: 'SV', env: {} })
  assert.equal(sinKey.status, 503)
})

test('obtenerNotasCredito consulta SV+GT en COMBINED, aplica caché y respaldo ante fallo parcial', async () => {
  const urls = []
  let failGt = false
  const fetchFn = async (url, opts) => {
    urls.push(url)
    assert.equal(opts.headers['X-API-KEY'], 'clave-demo-sin-uso')
    if (url.includes('var_pais=GT') && failGt) {
      return { ok: false, status: 500, text: async () => 'error' }
    }
    const isGt = url.includes('var_pais=GT')
    return {
      ok: true,
      status: 200,
      text: async () => JSON.stringify(
        isGt
          ? [{ DOCNUM: '7701', DOCDATE: '05/12/2026', CARDCODE: 'CL990020', CARDNAME: 'TRANSPORTES DEMO GT', motivo: 'ANULACION', Comments: '', DocTotal: '500.00', usuario: 'USER_GT' }]
          : [{ DOCNUM: '6601', DOCDATE: '04/12/2026', CARDCODE: 'CL990010', CARDNAME: 'SERVICIOS DEMO SV', motivo: 'MODIFICACION', Comments: '', DocTotal: '125.50', usuario: 'USER_SV' }],
      ),
    }
  }

  const r1 = await obtenerNotasCredito({
    pais: 'COMBINED',
    env: { SAP_API_KEY: 'clave-demo-sin-uso' },
    fetchFn,
    ahora: AHORA,
    ahoraFn: () => AHORA,
  })
  assert.equal(r1.status, 200)
  assert.equal(r1.body.meta.cached, false)
  assert.equal(r1.body.data.length, 2)
  assert.equal(urls.length, 2)

  // Hit de caché dentro de la ventana de 5 min
  const r2 = await obtenerNotasCredito({
    pais: 'COMBINED',
    env: { SAP_API_KEY: 'clave-demo-sin-uso' },
    fetchFn,
    ahora: AHORA + NOTAS_CREDITO_CACHE_MS - 1000,
  })
  assert.equal(r2.status, 200)
  assert.equal(r2.body.meta.cached, true)
  assert.equal(urls.length, 2)

  // Fallo parcial tras expirar caché: devuelve SV con advertencia sin romper
  failGt = true
  const r3 = await obtenerNotasCredito({
    pais: 'COMBINED',
    env: { SAP_API_KEY: 'clave-demo-sin-uso' },
    fetchFn,
    ahora: AHORA + NOTAS_CREDITO_CACHE_MS + 1000,
    ahoraFn: () => AHORA + NOTAS_CREDITO_CACHE_MS + 1000,
  })
  assert.equal(r3.status, 200)
  assert.equal(r3.body.data.length, 1)
  assert.equal(r3.body.data[0].pais, 'SV')
  assert.ok(r3.body.meta.advertencia.includes('GT'))
})
