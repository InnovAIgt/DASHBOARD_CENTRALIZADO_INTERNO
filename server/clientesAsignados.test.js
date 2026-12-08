// Pruebas unitarias del proxy de clientes asignados a cobros (sin red).
import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import {
  CLIENTES_ASIGNADOS_CACHE_MS,
  normalizarClienteAsignado,
  normalizarLineaNegocioCliente,
  obtenerClientesAsignados,
  vaciarCacheClientesAsignados,
} from './clientesAsignados.js'

const AHORA = Date.parse('2026-12-08T10:00:00Z')

afterEach(() => {
  vaciarCacheClientesAsignados()
})

test('normalizarLineaNegocioCliente unifica Red y Radio como Red PTT y conserva DATARED / INFRA', () => {
  assert.equal(normalizarLineaNegocioCliente('RED'), 'Red PTT')
  assert.equal(normalizarLineaNegocioCliente('Radio'), 'Red PTT')
  assert.equal(normalizarLineaNegocioCliente('Red PTT'), 'Red PTT')
  assert.equal(normalizarLineaNegocioCliente('DATARED'), 'DATARED')
  assert.equal(normalizarLineaNegocioCliente('Infraestructura'), 'INFRA')
})

test('normalizarClienteAsignado mapea campos de SAP y omite inactivos explícitos', () => {
  const c1 = normalizarClienteAsignado(
    { CardCode: 'cl000248', CardName: 'DELSUR SA', LineaNegocio: 'RADIO', SlpName: 'PAGUILAR', Estado: 'Activo' },
    'SV',
  )
  assert.deepEqual(c1, {
    pais: 'SV',
    codigo: 'CL000248',
    cliente: 'DELSUR SA',
    lineaRaw: 'RADIO',
    linea: 'Red PTT',
    vendedor: 'PAGUILAR',
    estado: 'Activo',
    fechaAsignacion: '',
  })

  const realShape = normalizarClienteAsignado(
    { Codigo: 'cl000100', Nombre: 'EMPRESA EJEMPLO', gestorcomercial: 'MGOMEZ', codigocobros: 'COB-01' },
    'GT',
  )
  assert.deepEqual(realShape, {
    pais: 'GT',
    codigo: 'CL000100',
    cliente: 'EMPRESA EJEMPLO',
    lineaRaw: '',
    linea: '',
    vendedor: 'MGOMEZ',
    estado: 'Activo',
    fechaAsignacion: '',
  })

  const inactivo = normalizarClienteAsignado(
    { CardCode: 'CL000999', CardName: 'INACTIVO SA', Activo: 'N' },
    'GT',
  )
  assert.equal(inactivo, null)
})

test('obtenerClientesAsignados valida SAP_API_KEY, consulta SV+GT en COMBINED y usa caché', async () => {
  const errOrig = console.error
  console.error = () => {}
  try {
    const sinLlave = await obtenerClientesAsignados({ env: {}, pais: 'SV' })
    assert.equal(sinLlave.status, 503)
  } finally {
    console.error = errOrig
  }

  const inv = await obtenerClientesAsignados({ env: { SAP_API_KEY: 'k' }, pais: 'HN' })
  assert.equal(inv.status, 400)

  const urls = []
  const fetchFn = async (url, opts) => {
    urls.push(url)
    assert.equal(opts.headers['X-API-KEY'], 'clave-sap-prueba')
    const esGt = url.includes('var_pais=GT')
    return {
      ok: true,
      status: 200,
      text: async () => JSON.stringify(
        esGt
          ? [{ clicod: 'CLGT01', clinam: 'CLIENTE GT UNO', linea: 'DATARED', vendedor: 'JFLORES' }]
          : [{ clicod: 'CLSV01', clinam: 'CLIENTE SV UNO', linea: 'RED', vendedor: 'AHERNANDEZ' }],
      ),
    }
  }

  const r1 = await obtenerClientesAsignados({
    pais: 'COMBINED',
    env: { SAP_API_KEY: 'clave-sap-prueba' },
    fetchFn,
    ahora: AHORA,
    ahoraFn: () => AHORA,
  })
  assert.equal(r1.status, 200)
  assert.equal(r1.body.meta.cached, false)
  assert.equal(r1.body.data.length, 2)
  assert.equal(urls.length, 2)
  assert.ok(urls.some((u) => u.endsWith('var_pais=SV')))
  assert.ok(urls.some((u) => u.endsWith('var_pais=GT')))

  const r2 = await obtenerClientesAsignados({
    pais: 'COMBINED',
    env: { SAP_API_KEY: 'clave-sap-prueba' },
    fetchFn,
    ahora: AHORA + CLIENTES_ASIGNADOS_CACHE_MS - 1000,
  })
  assert.equal(r2.status, 200)
  assert.equal(r2.body.meta.cached, true)
  assert.equal(urls.length, 2)
})
