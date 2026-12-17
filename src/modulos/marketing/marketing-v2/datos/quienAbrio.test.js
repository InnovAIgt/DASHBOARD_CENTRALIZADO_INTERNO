import { test } from 'node:test'
import assert from 'node:assert/strict'
import { filtrarPersonas, grupoDe, identidadDe, juntarPorPersona, quienAbrio } from './quienAbrio.js'

const cli = (cliente, ejecutivo, pais = 'GT') => ({ cliente, ejecutivo, pais, cargos: ['GERENTE'] })
const fila = (correo, extra = {}) => ({ correo, campana_id: 80, estado: 'entregado', apertura: 'NO REGISTRADA', clic: 'SIN CLIC REGISTRADO', eventos: [], clientes: [], posibles: [], ...extra })
const filas = [
  fila('ana@acme.com', { apertura: 'APERTURA REGISTRADA', clic: 'CLIC REGISTRADO', urlClic: 'https://red.com.gt/gps', clientes: [cli('ACME', 'Eduardo Méndez')],
    eventos: [{ evento: 'opened', fecha: '2026-12-10T15:00:00Z', cantidad: 3 }, { evento: 'click', fecha: '2026-12-10T15:02:00Z', url: 'https://red.com.gt/gps' }] }),
  fila('luis@acme.com', { apertura: 'APERTURA REGISTRADA', clientes: [cli('ACME', 'Eduardo Méndez')], eventos: [{ evento: 'opened', fecha: '2026-12-11T09:00:00Z' }] }),
  fila('x@icloud.com', { apertura: 'APERTURA AUTOMÁTICA', aperturaApple: true, eventos: [{ evento: 'apple_mpp', fecha: '2026-12-10T14:00:00Z' }] }),
  fila('maria@beta.com', { posibles: [cli('BETA', 'Laura González', 'SV')] }),
  fila('rebote@zzz.com', { estado: 'rebote_permanente' }),
]

test('grupos e identidad', () => {
  assert.equal(grupoDe(filas[0]), 'clic')
  assert.equal(grupoDe(filas[2]), 'apple')
  assert.equal(grupoDe(filas[4]), null)
  assert.equal(identidadDe(filas[3]).tipo, 'posible')
  assert.equal(identidadDe(filas[0]).ejecutivo, 'Eduardo Méndez')
})

test('quienAbrio: conteos, orden, aperturas, enlaces, empresas y ejecutivos', () => {
  const r = quienAbrio(filas)
  assert.deepEqual(r.conteos, { clic: 1, abrio: 1, apple: 1, no: 1 })
  assert.equal(r.total, 4)
  assert.equal(r.personas[0].correo, 'ana@acme.com')
  assert.equal(r.personas[0].aperturas, 3)
  assert.deepEqual(r.personas[0].enlaces, ['https://red.com.gt/gps'])
  assert.equal(r.identificadas, 2)
  assert.equal(r.empresasConClic, 1)
  assert.deepEqual(r.empresas.map((e) => [e.nombre, e.abieron ?? e.abrieron, e.clics]), [['ACME', 2, 1]])
  assert.deepEqual(r.ejecutivos.map((e) => [e.nombre, e.abrieron, e.clics]), [['Eduardo Méndez', 2, 1]])
})

test('filtrarPersonas', () => {
  const { personas } = quienAbrio(filas)
  assert.equal(filtrarPersonas(personas, { grupo: 'todos', texto: 'acme' }).length, 2)
  assert.equal(filtrarPersonas(personas, { grupo: 'todos', soloIdentificados: true }).length, 2)
  assert.equal(filtrarPersonas(personas, { grupo: 'no' })[0].correo, 'maria@beta.com')
  assert.equal(filtrarPersonas(personas, { grupo: 'todos', texto: 'eduardo' }).length, 2)
})

test('porPersona: una fila por persona con su mejor resultado y en cuántas campañas', () => {
  const otra = [...filas, fila('ana@acme.com', { campana_id: 81, apertura: 'APERTURA REGISTRADA', clientes: [cli('ACME', 'Eduardo Méndez')], eventos: [{ evento: 'opened', fecha: '2026-12-01T10:00:00Z' }] }),
    fila('luis@acme.com', { campana_id: 81 })]
  const r = quienAbrio(otra, { porPersona: true })
  assert.equal(r.total, 4)
  const ana = r.personas.find((p) => p.correo === 'ana@acme.com')
  assert.deepEqual([ana.grupo, ana.recibio, ana.abrioEn, ana.clicEn, ana.aperturas, ana.primeraApertura], ['clic', 2, 2, 1, 4, '2026-12-01T10:00:00Z'])
  const luis = r.personas.find((p) => p.correo === 'luis@acme.com')
  assert.deepEqual([luis.grupo, luis.recibio, luis.abrioEn, luis.filas.length], ['abrio', 2, 1, 2])
  assert.equal(juntarPorPersona([]).length, 0)
})
