// Pruebas del proxy y caché de preofertas (Workflow / Activaciones y Flash). Datos inventados; sin red.
import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import {
  PREOFERTAS_CACHE_MS,
  PREOFERTAS_RESPALDO_MS,
  obtenerPreofertas,
  vaciarCachePreofertas,
} from './flashPreofertas.js'
import { responderPreofertas } from './ventasFlash.js'

const AHORA = Date.parse('2026-11-29T18:00:00Z')

const MUESTRA = [
  { preOferta: 'PO-1', pais: 'GT', estado: 'en_proceso', iniciada: true },
  { preOferta: 'PO-2', pais: 'SV', estado: 'no_iniciada', iniciada: false },
  { preOferta: 'PO-3', pais: 'SV', estado: 'finalizada', iniciada: true },
  { preOferta: 'PO-4', pais: 'GT', estado: 'no_iniciada', iniciada: true },
]

function respuestaWorkflow(payload = { data: MUESTRA, meta: { generadoEn: '2026-11-29T18:00:00.000Z' } }) {
  return async () => ({
    ok: true,
    status: 200,
    text: async () => JSON.stringify(payload),
  })
}

afterEach(() => {
  vaciarCachePreofertas()
})

test('preofertas: rechaza métodos distintos de GET con 405', async () => {
  const r = await obtenerPreofertas({ method: 'POST' })
  assert.equal(r.status, 405)
})

test('preofertas: sin WORKFLOW_API_KEY responde 503', async () => {
  const prev = process.env.WORKFLOW_API_KEY
  const errOrig = console.error
  delete process.env.WORKFLOW_API_KEY
  console.error = () => {}
  try {
    const r = await obtenerPreofertas({ method: 'GET' })
    assert.equal(r.status, 503)
  } finally {
    console.error = errOrig
    if (prev !== undefined) process.env.WORKFLOW_API_KEY = prev
  }
})

test('preofertas: guarda en caché 60 s, conserva meta y soporta ?refresh=1 e ?iniciadas=1', async () => {
  const prev = process.env.WORKFLOW_API_KEY
  process.env.WORKFLOW_API_KEY = 'clave-prueba'
  let llamadas = 0
  const fetchFn = async (...a) => {
    llamadas++
    return respuestaWorkflow()(...a)
  }

  try {
    // 1. Primera consulta: va a upstream
    const r1 = await obtenerPreofertas({ fetchFn, ahora: AHORA, ahoraFn: () => AHORA })
    assert.equal(r1.status, 200)
    assert.equal(r1.body.data.length, 4)
    assert.equal(r1.body.meta.cached, false)
    assert.equal(r1.body.meta.stale, false)
    assert.equal(r1.body.meta.generadoEn, '2026-11-29T18:00:00.000Z')
    assert.equal(llamadas, 1)

    // 2. Dentro de 60 s con iniciadas=1: usa caché sin llamar upstream y filtra no_iniciada / iniciada:false
    const r2 = await obtenerPreofertas({
      fetchFn,
      ahora: AHORA + PREOFERTAS_CACHE_MS - 1,
      iniciadas: true,
    })
    assert.equal(r2.status, 200)
    assert.equal(llamadas, 1)
    assert.equal(r2.body.meta.cached, true)
    assert.deepEqual(
      r2.body.data.map((x) => x.preOferta),
      ['PO-1', 'PO-3'],
    )

    // 3. Con refresh=1: omite caché aunque esté vigente
    const r3 = await obtenerPreofertas({
      fetchFn,
      ahora: AHORA + 1000,
      ahoraFn: () => AHORA + 1000,
      refresh: true,
    })
    assert.equal(r3.status, 200)
    assert.equal(llamadas, 2)
    assert.equal(r3.body.meta.cached, false)

    // 4. Vencidos 60 s: vuelve a consultar
    const r4 = await obtenerPreofertas({
      fetchFn,
      ahora: AHORA + PREOFERTAS_CACHE_MS + 2000,
      ahoraFn: () => AHORA + PREOFERTAS_CACHE_MS + 2000,
    })
    assert.equal(r4.status, 200)
    assert.equal(llamadas, 3)
  } finally {
    if (prev === undefined) delete process.env.WORKFLOW_API_KEY
    else process.env.WORKFLOW_API_KEY = prev
  }
})

test('preofertas: deduplica consultas concurrentes y usa respaldo si Workflow falla', async () => {
  const prev = process.env.WORKFLOW_API_KEY
  const errOrig = console.error
  process.env.WORKFLOW_API_KEY = 'clave-prueba'
  console.error = () => {}

  let llamadas = 0
  let resolverFetch
  const fetchLento = async () => {
    llamadas++
    return new Promise((resolve) => {
      resolverFetch = () =>
        resolve({
          ok: true,
          status: 200,
          text: async () => JSON.stringify(MUESTRA),
        })
    })
  }

  try {
    const p1 = obtenerPreofertas({ fetchFn: fetchLento, ahora: AHORA, ahoraFn: () => AHORA })
    const p2 = obtenerPreofertas({ fetchFn: fetchLento, ahora: AHORA, ahoraFn: () => AHORA, iniciadas: true })
    resolverFetch()
    const [a, b] = await Promise.all([p1, p2])
    assert.equal(llamadas, 1, 'las solicitudes concurrentes comparten una sola petición upstream')
    assert.equal(a.body.data.length, 4)
    assert.equal(b.body.data.length, 2)
    assert.ok(a.body.meta.generadoEn)

    // Tras expirar los 60 s, si Workflow cae pero sigue dentro de 30 min, devuelve respaldo stale
    const falloUpstream = async () => {
      throw new Error('ECONNRESET')
    }
    const respaldo = await obtenerPreofertas({
      fetchFn: falloUpstream,
      ahora: AHORA + PREOFERTAS_CACHE_MS + 5000,
      iniciadas: true,
    })
    assert.equal(respaldo.status, 200)
    assert.equal(respaldo.body.meta.cached, true)
    assert.equal(respaldo.body.meta.stale, true)
    assert.equal(respaldo.body.data.length, 2)

    // Pasados los 30 min de respaldo, devuelve 502
    const vencido = await obtenerPreofertas({
      fetchFn: falloUpstream,
      ahora: AHORA + PREOFERTAS_RESPALDO_MS + 1,
    })
    assert.equal(vencido.status, 502)
  } finally {
    console.error = errOrig
    if (prev === undefined) delete process.env.WORKFLOW_API_KEY
    else process.env.WORKFLOW_API_KEY = prev
  }
})

test('responderPreofertas: aplica Cache-Control correcto en éxito y refresh', async () => {
  const prev = process.env.WORKFLOW_API_KEY
  const errOrig = console.error
  delete process.env.WORKFLOW_API_KEY
  console.error = () => {}
  try {
    const rErr = await responderPreofertas({ method: 'GET', url: '/api/ventas/flash-preofertas' })
    assert.equal(rErr.status, 503)
    assert.equal(rErr.headers['Cache-Control'], 'no-store, max-age=0')
  } finally {
    console.error = errOrig
    if (prev !== undefined) process.env.WORKFLOW_API_KEY = prev
  }
})
