// Pruebas unitarias del proxy de ofertas SAN (consultaofertassan). Datos ficticios; sin red.
import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import {
  OFERTAS_SAN_CACHE_MS,
  clasificarCondicionArticulo,
  clasificarCondicionDescripcion,
  compactarOfertaSan,
  esDescripcionEquipoValida,
  esDescripcionSimValida,
  obtenerOfertasSan,
  parsearFechaOfertaSan,
  vaciarCacheOfertasSan,
} from './ofertasSan.js'

const AHORA = Date.parse('2026-12-07T10:00:00Z')

const MUESTRA_SAN = [
  {
    ofrcor: '9001',
    ofrusr: 'PRUEBA',
    ofrftr: '02/12/2026 09:15:00 a.m.',
    ofrcon: 'CONTACTO DEMO',
    sapnum: 101,
    clipai: 'SV',
    clicod: 'CL999001',
    clinam: 'EMPRESA DEMO UNO SA',
    detalle: [
      {
        Linea: 0,
        ItemCode: 'U-800007',
        Descripcion: 'EQUIPO DEMO R1 (USADOS)',
        Cantidad: 4.0,
        Bodega: 'B05',
      },
      {
        Linea: 1,
        ItemCode: 'U-SIM001',
        Descripcion: 'SIM CARD / DUAL IMSI (USADOS)',
        Cantidad: 4.0,
        Bodega: 'B05',
      },
    ],
  },
  {
    ofrcor: '9002',
    ofrusr: 'PRUEBA',
    ofrftr: '18/11/2026 03:20:00 p.m.',
    ofrcon: 'CONTACTO DOS',
    sapnum: 102,
    clipai: 'GT',
    clicod: 'CL999002',
    clinam: 'EMPRESA DEMO DOS',
    detalle: [
      {
        Linea: 0,
        ItemCode: 'R-800001',
        Descripcion: 'EQUIPO DEMO R2 (RECUPERADO)',
        Cantidad: 2.0,
        Bodega: 'B01',
      },
      {
        Linea: 1,
        ItemCode: 'N-800002',
        Descripcion: 'EQUIPO DEMO R3',
        Cantidad: 1.0,
        Bodega: 'B01',
      },
    ],
  },
  {
    ofrcor: '9003',
    ofrusr: 'PRUEBA',
    ofrftr: '05/12/2026 11:00:00 a.m.',
    ofrcon: 'SOLO SIM',
    sapnum: 103,
    clipai: 'SV',
    clicod: 'CL999003',
    clinam: 'EMPRESA SOLO SIM',
    detalle: [
      {
        Linea: 0,
        ItemCode: 'N-SIM001',
        Descripcion: 'SIM CARD LTE (NUEVO)',
        Cantidad: 3.0,
        Bodega: 'B05',
      },
    ],
  },
]

afterEach(() => {
  vaciarCacheOfertasSan()
})

test('parsearFechaOfertaSan convierte fechas dd/mm/yyyy y ISO correctamente', () => {
  assert.equal(parsearFechaOfertaSan('14/01/2021 10:16:34 a.m.'), '2021-01-14')
  assert.equal(parsearFechaOfertaSan('02/12/2026 09:15:00 a.m.'), '2026-12-02')
  assert.equal(parsearFechaOfertaSan('2026-12-07T10:00:00Z'), '2026-12-07')
  assert.equal(parsearFechaOfertaSan(''), '')
})

test('esDescripcionEquipoValida y esDescripcionSimValida detectan equipos, SIM Card y carrier 4G sin falsos positivos', () => {
  assert.equal(esDescripcionEquipoValida('EQUIPO TCP-3 FULL (USADOS)'), true)
  assert.equal(esDescripcionEquipoValida('  equipo tsp4-v1 (nuevo)'), true)
  assert.equal(esDescripcionEquipoValida('SIM CARD / DUAL IMSI (USADOS)'), false)
  assert.equal(esDescripcionEquipoValida('EQUIPO CONSOLA BASE (NUEVO)'), false)
  assert.equal(esDescripcionSimValida('SIM CARD / DUAL IMSI (USADOS)'), true)
  assert.equal(esDescripcionSimValida('SIMCARD TIGO 4G'), true)
  assert.equal(esDescripcionSimValida('TARJETA SIM CLARO'), true)
  assert.equal(esDescripcionSimValida('SIM CARD LTE (NUEVO)'), true)
  assert.equal(esDescripcionSimValida('TIGO 4G', '1-P-730001'), true)
  assert.equal(esDescripcionSimValida('CLARO LTE', '1-P-730002'), true)
  assert.equal(esDescripcionSimValida('EQUIPO TCP-3 FULL (USADOS)'), false)
  assert.equal(esDescripcionSimValida('EQUIPO TSP4-V1 4G SC', '1-P-800081'), false)
  assert.equal(esDescripcionSimValida('ANTENA 4G EXTERNA', '1-P-900010'), false)
})

test('clasificarCondicionArticulo alterna entre paréntesis, EstadoArticulo y código de ítem', () => {
  assert.equal(clasificarCondicionDescripcion('EQUIPO A (USADOS)'), 'usado')
  assert.equal(clasificarCondicionDescripcion('EQUIPO B (USADO)'), 'usado')
  assert.equal(clasificarCondicionDescripcion('EQUIPO C (REFURBISHED)'), 'refurbished')
  assert.equal(clasificarCondicionDescripcion('EQUIPO D (RECUPERADO)'), 'refurbished')
  assert.equal(clasificarCondicionDescripcion('EQUIPO E (NUEVO)'), 'nuevo')
  assert.equal(clasificarCondicionDescripcion('EQUIPO F SIN PARENTESIS'), 'nuevo')

  assert.equal(
    clasificarCondicionArticulo({ descripcion: 'EQUIPO TSP4-V1 4G SC', estadoArticulo: 'Usado', itemCode: '1-P-800081' }),
    'usado',
  )
  assert.equal(
    clasificarCondicionArticulo({ descripcion: 'EQUIPO SIN ESTADO', estadoArticulo: 'No definido', itemCode: '2-P-800010' }),
    'usado',
  )
  assert.equal(
    clasificarCondicionArticulo({ descripcion: 'EQUIPO SIN ESTADO', estadoArticulo: 'No definido', itemCode: '3-P-800010' }),
    'refurbished',
  )
  assert.equal(
    clasificarCondicionArticulo({ descripcion: 'EQUIPO X (USADO)', estadoArticulo: 'Nuevo', itemCode: '1-P-800010' }),
    'usado',
  )
})

test('compactarOfertaSan conserva líneas EQUIPO y SIMs (incluyendo ofertas solo SIM)', () => {
  const c1 = compactarOfertaSan(MUESTRA_SAN[0])
  assert.equal(c1.equipos.length, 1)
  assert.equal(c1.cantidadEquipos, 4)
  assert.equal(c1.equipos[0].condicion, 'usado')
  assert.equal(c1.sims.length, 1)
  assert.equal(c1.cantidadSims, 4)
  assert.equal(c1.sims[0].condicion, 'usado')

  const c2 = compactarOfertaSan(MUESTRA_SAN[1])
  assert.equal(c2.equipos.length, 2)
  assert.equal(c2.cantidadEquipos, 3)
  assert.equal(c2.equipos[0].condicion, 'refurbished')
  assert.equal(c2.equipos[1].condicion, 'nuevo')
  assert.equal(c2.sims.length, 0)
  assert.equal(c2.cantidadSims, 0)

  const c3 = compactarOfertaSan(MUESTRA_SAN[2])
  assert.equal(c3.ofrcor, '9003')
  assert.equal(c3.cantidadEquipos, 0)
  assert.equal(c3.cantidadSims, 3)

  const conIds = compactarOfertaSan({
    ofrcor: '9005',
    ofrftr: '10/12/2026 08:00:00 a.m.',
    clipai: 'SV',
    clicod: 'CL999005',
    clinam: 'EMPRESA DEMO ID',
    detalle: [
      { Linea: 0, ItemCode: '1-P-800001', Descripcion: 'EQUIPO DEMO X (NUEVO)', Cantidad: 2, IMEI: '860000000000001', Series: ['860000000000001', '860000000000002'] },
      { Linea: 1, ItemCode: '1-730001', Descripcion: 'SIM CARD DEMO 100MB', Cantidad: 1, ICCID: '8950300000000000001' },
    ],
  })
  assert.equal(conIds.equipos[0].imei, '860000000000001')
  assert.equal(conIds.equipos[0].identificador, '860000000000001')
  assert.deepEqual(conIds.equipos[0].series, ['860000000000001', '860000000000002'])
  assert.equal(conIds.sims[0].iccid, '8950300000000000001')
  assert.equal(conIds.sims[0].identificador, '8950300000000000001')

  const conSeriesSan = compactarOfertaSan({
    ofrcor: '9006',
    ofrftr: '17/12/2026 09:00:00 a.m.',
    clipai: 'SV',
    clicod: 'CL999006',
    clinam: 'EMPRESA CON SERIES SAN',
    detalle: [
      { ItemCode: 'U-800001', Descripcion: 'EQUIPO DEMO SERIAL (USADOS)', Cantidad: 3.0, BodegaOrigen: 'B09', serienumero: '001501156082520' },
      { ItemCode: 'U-800001', Descripcion: 'EQUIPO DEMO SERIAL (USADOS)', Cantidad: 3.0, BodegaOrigen: 'B09', serienumero: '001501175939520' },
      { ItemCode: 'U-800001', Descripcion: 'EQUIPO DEMO SERIAL (USADOS)', Cantidad: 3.0, BodegaOrigen: 'B09', serienumero: '001501175939520' },
      { ItemCode: 'U-800001', Descripcion: 'EQUIPO DEMO SERIAL (USADOS)', Cantidad: 3.0, BodegaOrigen: 'B09', serienumero: '001501393989530' },
      { ItemCode: '1-730002', Descripcion: 'SIM CARD TIGO 4G (NUEVO)', Cantidad: 2.0, BodegaOrigen: 'B09', serienumero: '8950300000000000011' },
      { ItemCode: '1-730002', Descripcion: 'SIM CARD TIGO 4G (NUEVO)', Cantidad: 2.0, BodegaOrigen: 'B09', serienumero: '8950300000000000012' },
    ],
  })
  assert.equal(conSeriesSan.equipos.length, 1)
  assert.equal(conSeriesSan.cantidadEquipos, 3)
  assert.equal(conSeriesSan.equipos[0].bodega, 'B09')
  assert.deepEqual(conSeriesSan.equipos[0].series, ['001501156082520', '001501175939520', '001501393989530'])
  assert.equal(conSeriesSan.sims.length, 1)
  assert.equal(conSeriesSan.cantidadSims, 2)
  assert.equal(conSeriesSan.sims[0].bodega, 'B09')
  assert.deepEqual(conSeriesSan.sims[0].series, ['8950300000000000011', '8950300000000000012'])

  assert.equal(compactarOfertaSan({ ofrcor: '9004', detalle: [{ Descripcion: 'CARGADOR BASE', Cantidad: 1 }] }), null)
})

test('obtenerOfertasSan requiere SAP_API_KEY, usa caché y soporta filtro de fechas', async () => {
  const errOrig = console.error
  console.error = () => {}
  try {
    const sinLlave = await obtenerOfertasSan({ env: {} })
    assert.equal(sinLlave.status, 503)
  } finally {
    console.error = errOrig
  }

  let llamadas = 0
  const fetchFn = async (_url, opts) => {
    llamadas++
    assert.equal(opts.headers['x-api-key'], 'clave-ficticia-san')
    return {
      ok: true,
      status: 200,
      text: async () => JSON.stringify(MUESTRA_SAN),
    }
  }

  const r1 = await obtenerOfertasSan({
    env: { SAP_API_KEY: 'clave-ficticia-san' },
    fetchFn,
    ahora: AHORA,
    ahoraFn: () => AHORA,
  })
  assert.equal(r1.status, 200)
  assert.equal(r1.body.data.length, 3)
  assert.equal(r1.body.meta.cached, false)
  assert.equal(llamadas, 1)

  const r2 = await obtenerOfertasSan({
    env: { SAP_API_KEY: 'clave-ficticia-san' },
    fetchFn,
    ahora: AHORA + OFERTAS_SAN_CACHE_MS - 1000,
    desde: '2026-12-01',
    hasta: '2026-12-07',
  })
  assert.equal(r2.status, 200)
  assert.equal(r2.body.meta.cached, true)
  assert.equal(r2.body.data.length, 2)
  assert.equal(r2.body.data[0].ofrcor, '9001')
  assert.equal(llamadas, 1)
})
