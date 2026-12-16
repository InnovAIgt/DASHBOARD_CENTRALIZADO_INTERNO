// Pruebas de server/mailing/detalle.js con eventos INVENTADOS (correos de example.com). No se llama a Supabase.
import assert from 'node:assert/strict'
import test from 'node:test'
import { armarDetalle, indicacion, mostrarCorreos, responderDetalle, vaciarCacheDetalle } from './detalle.js'

const ev = (campana_id, correo, evento, fecha, extra = {}) => ({ campana_id, correo, evento, fecha_evento: fecha, fecha_envio: '2026-11-05T18:00:00.000Z', motivo: null, origen: 'historial', ...extra })

const EVENTOS = [
  ev(10, 'persona1@example.com', 'delivered', '2026-11-05T18:00:05Z'),
  ev(10, 'persona1@example.com', 'opened', '2026-11-05T19:00:00Z'),
  ev(10, 'persona1@example.com', 'click', '2026-11-05T19:00:00Z'),
  ev(10, 'persona2@example.com', 'hard_bounce', '2026-11-05T18:00:06Z', { motivo: '550 5.1.1 persona2@example.com does not exist (inventado)' }),
  ev(10, 'persona3@example.com', 'soft_bounce', '2026-11-05T18:00:07Z', { motivo: 'Mailbox full (inventado)' }),
  ev(10, 'persona4@example.com', 'delivered', '2026-11-05T18:00:05Z'),
  ev(10, 'persona4@example.com', 'apple_mpp', '2026-11-05T18:00:05Z', { cantidad: 2 }),
  ev(10, 'persona4@example.com', 'opened', '2026-11-24T10:00:00Z', { origen: 'webhook' }),
  ev(11, 'persona5@example.com', 'soft_bounce', '2026-11-20T10:00:00Z', { motivo: 'Unable to find MX of domain inventado.test', origen: 'webhook' }),
  ev(11, 'persona6@example.com', 'delivered', '2026-11-20T10:00:00Z', { origen: 'webhook' }),
  ev(11, 'persona6@example.com', 'apple_mpp', '2026-11-20T10:00:00Z', { cantidad: 1 }),
]

test('mostrarCorreos: por defecto sí; solo «no» los oculta', () => {
  assert.equal(mostrarCorreos({}), true)
  assert.equal(mostrarCorreos({ MKT_MOSTRAR_CORREOS: 'si' }), true)
  assert.equal(mostrarCorreos({ MKT_MOSTRAR_CORREOS: ' NO ' }), false)
  assert.equal(mostrarCorreos({ MKT_MOSTRAR_CORREOS: 'false' }), false)
})

test('indicación: tabla aprobada', () => {
  assert.equal(indicacion({ estado: 'entregado', status: 'MANTENER' }), 'Sin acción')
  assert.equal(indicacion({ estado: 'sin_confirmacion', status: 'MANTENER' }), 'Sin acción')
  const m = (grupo, motivoTecnico) => indicacion({ estado: 'rebote_temporal', grupo, motivoTecnico })
  assert.equal(m('dominio'), 'Confirmar con el cliente lo que va después de la @')
  assert.equal(m('no_existe'), 'Pedir al cliente el correo correcto')
  assert.equal(m('temporal', 'Buzón lleno'), 'Pedir que libere espacio y reintentar')
  assert.equal(m('temporal', 'Tiempo de espera agotado'), 'Reintentar: buzón lleno o servidor sin respuesta')
  assert.equal(m('bloqueo'), 'Revisar el envío: filtros, autenticación y reputación')
  assert.equal(m('sin_motivo'), 'Revisar a mano')
})

test('armarDetalle: una fila por correo y campaña, con estado, CORREGIR, apertura, clic y origen', () => {
  const filas = armarDetalle(EVENTOS)
  assert.equal(filas.length, 6)
  const f = (correo, campana) => filas.find((x) => x.correo === correo && x.campana_id === campana)
  const p1 = f('persona1@example.com', 10)
  assert.deepEqual([p1.estado, p1.status, p1.apertura, p1.clic, p1.indicacion, p1.origen], ['entregado', 'MANTENER', 'APERTURA REGISTRADA', 'CLIC REGISTRADO', 'Sin acción', 'historial'])
  const p2 = f('persona2@example.com', 10)
  assert.deepEqual([p2.estado, p2.status, p2.motivoTecnico, p2.fechaRebote], ['rebote_permanente', 'CORREGIR', 'Cuenta destinataria inexistente', '2026-11-05T18:00:06.000Z'])
  assert.equal(f('persona3@example.com', 10).indicacion, 'Pedir que libere espacio y reintentar')
  const p4 = f('persona4@example.com', 10)
  assert.deepEqual([p4.apertura, p4.origen], ['APERTURA REGISTRADA', 'ambos'])
  assert.equal(f('persona6@example.com', 11).apertura, 'APERTURA AUTOMÁTICA')
  assert.equal(f('persona5@example.com', 11).indicacion, 'Confirmar con el cliente lo que va después de la @')
  assert.deepEqual([p2.grupo, p2.codigo, p2.heredadoDe], ['no_existe', '5.1.1', null])
  assert.equal(f('persona5@example.com', 11).categoria, 'Dominio no existe (Brevo lo marcó temporal)')
  assert.equal(p1.fechaEnvio, '2026-11-05T18:00:00.000Z')
  assert.deepEqual([p1.baja, p1.spam], [false, false])
  const conBaja = armarDetalle([ev(12, 'persona7@example.com', 'delivered', '2026-11-05T18:00:05Z'), ev(12, 'persona7@example.com', 'unsubscribe', '2026-11-05T19:00:00Z'), ev(12, 'persona7@example.com', 'spam', '2026-11-05T19:01:00Z')])[0]
  assert.deepEqual([conBaja.baja, conBaja.spam, conBaja.estado], [true, true, 'entregado'])
})

test('armarDetalle: secuencia de eventos ordenada y destino del clic', () => {
  const f = armarDetalle([
    ev(20, 'persona1@example.com', 'click', '2026-11-05T19:00:00Z', { url: 'https://example.com/promo', fecha_aproximada: true, cantidad: 2 }),
    ev(20, 'persona1@example.com', 'delivered', '2026-11-05T18:00:05Z'),
    ev(20, 'persona1@example.com', 'opened', '2026-11-24T10:00:00Z', { origen: 'webhook' }),
  ])[0]
  assert.deepEqual(f.eventos.map((e) => e.evento), ['delivered', 'click', 'opened'])
  assert.deepEqual([f.eventos[1].url, f.eventos[1].fechaAproximada, f.eventos[1].cantidad, f.eventos[2].origen], ['https://example.com/promo', true, 2, 'webhook'])
  assert.equal(f.urlClic, 'https://example.com/promo')
  assert.equal(f.eventos[0].url, null, 'solo los clics llevan url')
})

test('armarDetalle: lo que dijo Brevo va corto y sin correos; nunca el texto original', () => {
  const filas = armarDetalle(EVENTOS)
  const p2 = filas.find((x) => x.correo === 'persona2@example.com')
  assert.equal(p2.motivoBrevo, '550 5.1.1 [correo] does not exist (inventado)')
  for (const fila of filas) {
    assert.ok(!('motivo' in fila))
    assert.ok(!String(fila.motivoBrevo ?? '').includes('@'))
  }
})

test('armarDetalle: «hard bounce» hereda el motivo del rebote anterior de la misma persona en otra campaña', () => {
  const filas = armarDetalle([
    ev(10, 'persona2@example.com', 'hard_bounce', '2026-11-05T18:00:06Z', { motivo: '550 5.1.1 user unknown (inventado)' }),
    ev(12, 'persona2@example.com', 'hard_bounce', '2026-11-20T18:00:01Z', { motivo: 'hard bounce' }),
    ev(12, 'persona9@example.com', 'hard_bounce', '2026-11-20T18:00:01Z', { motivo: 'hard bounce' }),
  ])
  const h = filas.find((x) => x.campana_id === 12 && x.correo === 'persona2@example.com')
  assert.deepEqual([h.grupo, h.status, h.heredadoDe, h.codigo], ['no_existe', 'CORREGIR', '2026-11-05T18:00:06.000Z', '5.1.1'])
  const s = filas.find((x) => x.correo === 'persona9@example.com')
  assert.deepEqual([s.grupo, s.status, s.heredadoDe, s.motivoTecnico], ['sin_motivo', 'MANTENER', null, 'Brevo no dio motivo'])
})

const leerFalso = (eventos = EVENTOS, falla = null) => {
  const llamadas = []
  return { llamadas, fn: async (o) => { llamadas.push(o); if (falla) throw falla; return o.campanas ? eventos.filter((e) => o.campanas.includes(e.campana_id)) : eventos } }
}

test('responderDetalle: muestra correos por defecto, sin caché de Vercel y sin indexar', async () => {
  vaciarCacheDetalle()
  const r = await responderDetalle({ method: 'GET', env: {}, leer: leerFalso().fn })
  const d = JSON.parse(r.body)
  assert.equal(r.status, 200)
  assert.equal(d.mostrarCorreos, true)
  assert.equal(d.total, 6)
  assert.equal(d.filas.length, 6)
  assert.equal(r.headers['Cache-Control'], 'no-store')
  assert.match(r.headers['X-Robots-Tag'], /noindex/)
})

test('responderDetalle: con MKT_MOSTRAR_CORREOS = no, solo el número de filas y ningún @', async () => {
  vaciarCacheDetalle()
  const r = await responderDetalle({ method: 'GET', env: { MKT_MOSTRAR_CORREOS: 'no' }, leer: leerFalso().fn })
  const d = JSON.parse(r.body)
  assert.equal(d.mostrarCorreos, false)
  assert.equal(d.total, 6)
  assert.deepEqual(d.filas, [])
  assert.ok(!r.body.includes('@'))
})

test('responderDetalle: agrega el cruce con Cumplimiento (exacto y posible por dominio)', async () => {
  vaciarCacheDetalle()
  const { indexarContactos } = await import('../clientes/cruce.js')
  const indiceFalso = indexarContactos([
    { pais: 'GT', codigo: '100', cliente: 'Empresa Inventada', ejecutivo: 'Ejecutiva A', usuario_ejecutivo: 'ea', cargo: 'gg', email: 'persona1@example.com' },
    { pais: 'SV', codigo: '200', cliente: 'Otra Inventada', ejecutivo: 'Ejecutivo B', usuario_ejecutivo: 'eb', cargo: 'gf', email: 'alguien@otra-inventada.test' },
  ])
  const r = await responderDetalle({ method: 'GET', env: {}, leer: leerFalso().fn, indice: async () => indiceFalso })
  const d = JSON.parse(r.body)
  assert.equal(d.cruce, 'ok')
  const p1 = d.filas.find((f) => f.correo === 'persona1@example.com')
  assert.deepEqual([p1.clientes.length, p1.clientes[0].cliente, p1.clientes[0].cargos, p1.posibles.length], [1, 'Empresa Inventada', ['GG'], 0])
  // example.com está en la base por persona1 → los demás de example.com son posibles por dominio
  const p2 = d.filas.find((f) => f.correo === 'persona2@example.com')
  assert.deepEqual([p2.clientes.length, p2.posibles.length], [0, 1])
})

test('responderDetalle: si Cumplimiento falla, el detalle sigue y avisa', async () => {
  vaciarCacheDetalle()
  const r = await responderDetalle({ method: 'GET', env: {}, leer: leerFalso().fn, indice: async () => { throw new Error('Cumplimiento: tiempo agotado') } })
  const d = JSON.parse(r.body)
  assert.equal(r.status, 200)
  assert.equal(d.cruce, 'error')
  assert.match(d.avisoCruce, /No se pudo leer Cumplimiento/)
  assert.equal(d.filas[0].clientes, null)
  vaciarCacheDetalle()
  const s = JSON.parse((await responderDetalle({ method: 'GET', env: {}, leer: leerFalso().fn })).body)
  assert.equal(s.cruce, 'sin_configurar', 'sin CC_DB_PASSWORD no intenta conectarse')
})

test('responderDetalle: filtro por campañas, caché, solo GET y errores', async () => {
  vaciarCacheDetalle()
  const l = leerFalso()
  const r = await responderDetalle({ method: 'GET', query: { campanas: '11' }, env: {}, leer: l.fn, ahora: 0 })
  assert.equal(JSON.parse(r.body).filas.length, 2)
  await responderDetalle({ method: 'GET', query: { campanas: '11' }, env: {}, leer: l.fn, ahora: 1000 })
  assert.equal(l.llamadas.length, 1, 'usa la copia de 2 minutos')
  assert.equal((await responderDetalle({ method: 'POST', env: {}, leer: l.fn })).status, 405)
  assert.equal((await responderDetalle({ method: 'GET', query: { campanas: 'x' }, env: {}, leer: l.fn })).status, 400)
  vaciarCacheDetalle()
  const e = await responderDetalle({ method: 'GET', env: {}, leer: leerFalso(EVENTOS, new Error('Supabase respondió HTTP 500')).fn })
  assert.equal(e.status, 502)
  assert.ok(!e.body.includes('@'))
})

test('responderDetalle: una respuesta vacía no se guarda', async () => {
  vaciarCacheDetalle()
  const vacia = leerFalso([])
  await responderDetalle({ method: 'GET', env: {}, leer: vacia.fn, ahora: 0 })
  await responderDetalle({ method: 'GET', env: {}, leer: vacia.fn, ahora: 1000 })
  assert.equal(vacia.llamadas.length, 2, 'la segunda consulta vuelve a leer')
})

test('responderDetalle: agrega la cartera por ejecutivo (solo conteos); si falla, carteras = null', async () => {
  vaciarCacheDetalle()
  const { indexarContactos } = await import('../clientes/cruce.js')
  const indiceFalso = indexarContactos([{ pais: 'GT', codigo: '1', cliente: 'Empresa Inventada', ejecutivo: 'Ejecutiva A', usuario_ejecutivo: 'ea', cargo: 'gg', email: 'persona1@example.com' }])
  const carteraFalsa = [{ ejecutivo: 'Ejecutiva A', pais: 'GT', clientes: 12 }]
  const d = JSON.parse((await responderDetalle({ method: 'GET', env: {}, leer: leerFalso().fn, indice: async () => indiceFalso, cartera: async () => carteraFalsa })).body)
  assert.deepEqual(d.carteras, carteraFalsa)
  vaciarCacheDetalle()
  const e = JSON.parse((await responderDetalle({ method: 'GET', env: {}, leer: leerFalso().fn, indice: async () => indiceFalso, cartera: async () => { throw new Error('Cumplimiento: tiempo agotado') } })).body)
  assert.equal(e.carteras, null)
  assert.equal(e.cruce, 'ok', 'el cruce sigue aunque la cartera falle')
  vaciarCacheDetalle()
})

test('armarDetalle: proxy_open del webhook es apertura automática de Apple; con apertura real gana REGISTRADA y queda la marca', () => {
  const filas = armarDetalle([
    ev(12, 'solo-apple@example.com', 'delivered', '2026-11-23T10:00:00Z', { origen: 'webhook' }),
    ev(12, 'solo-apple@example.com', 'proxy_open', '2026-11-23T10:01:00Z', { origen: 'webhook' }),
    ev(12, 'real-y-apple@example.com', 'delivered', '2026-11-23T10:00:00Z', { origen: 'webhook' }),
    ev(12, 'real-y-apple@example.com', 'proxy_open', '2026-11-23T10:01:00Z', { origen: 'webhook' }),
    ev(12, 'real-y-apple@example.com', 'opened', '2026-11-23T12:00:00Z', { origen: 'webhook' }),
    ev(12, 'real@example.com', 'delivered', '2026-11-23T10:00:00Z', { origen: 'webhook' }),
    ev(12, 'real@example.com', 'opened', '2026-11-23T12:00:00Z', { origen: 'webhook' }),
  ])
  const f = (c) => filas.find((x) => x.correo === c)
  assert.deepEqual([f('solo-apple@example.com').apertura, f('solo-apple@example.com').aperturaApple], ['APERTURA AUTOMÁTICA', true])
  assert.deepEqual([f('real-y-apple@example.com').apertura, f('real-y-apple@example.com').aperturaApple], ['APERTURA REGISTRADA', true])
  assert.deepEqual([f('real@example.com').apertura, f('real@example.com').aperturaApple], ['APERTURA REGISTRADA', false])
})
