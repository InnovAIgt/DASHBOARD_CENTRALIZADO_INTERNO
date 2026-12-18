// Pruebas del reemplazo de ejecutivos (Alexandra Londoño Rubio → Eduardo Méndez) con correos INVENTADOS.
// Sin conexión: se arman filas como las que devuelve Cumplimiento (solo lectura) y se pasan por el cruce.
import assert from 'node:assert/strict'
import test from 'node:test'
import { cruzarFilas, indexarContactos } from './cruce.js'
import {
  aplicarReemplazoCartera, aplicarReemplazoContactos, nombreEjecutivo, normalizarNombre, REEMPLAZOS_EJECUTIVOS,
} from './reemplazoEjecutivos.js'
import { ejecutivosConPersonas, resumenRebotes } from '../../src/modulos/marketing/marketing-v2/datos/rebotes.js'
import { configAvisos, enviarUno } from '../mailing/avisos.js'

const VIEJO = 'anterior@red.inventado.test' // correo INVENTADO del ejecutivo anterior: nunca debe salir
// Así vienen escritos en Cumplimiento (sin tildes).
const CONTACTOS = [
  { pais: 'GT', codigo: 'C1', cliente: 'Cliente Inventado 1', ejecutivo: 'Alexandra Londono Rubio', usuario_ejecutivo: 'alondono', cargo: 'gg', email: 'gg@uno.inventado.test', contacto: 'Persona Uno', correo_ejecutivo: VIEJO },
  { pais: 'SV', codigo: 'C2', cliente: 'Cliente Inventado 2', ejecutivo: 'Eduardo Mendez', usuario_ejecutivo: 'emendez', cargo: 'gf', email: 'gf@dos.inventado.test', contacto: 'Persona Dos', correo_ejecutivo: 'propio@red.inventado.test' },
  { pais: 'GT', codigo: 'C3', cliente: 'Cliente Inventado 3', ejecutivo: 'Otra Persona', usuario_ejecutivo: 'otra', cargo: 'go', email: 'go@tres.inventado.test', contacto: 'Persona Tres', correo_ejecutivo: 'otra@red.inventado.test' },
]
// Para estas pruebas: el mismo reemplazo pero con el correo VACÍO (como estaba antes de confirmarlo).
const VACIO = [{ de: 'Alexandra Londoño Rubio', a: 'Eduardo Méndez', correo: '' }]
const rebote = (correo, campana_id) => ({
  correo, campana_id, estado: 'rebote_permanente', status: 'CORREGIR', grupo: 'no_existe', motivoTecnico: 'inventado', categoria: 'Correo no existe',
  codigo: '5.1.1', motivoBrevo: 'texto inventado', heredadoDe: null, fechaRebote: `2026-12-0${campana_id}T15:00:00.000Z`,
})

test('el reemplazo configurado es Alexandra Londoño Rubio → Eduardo Méndez, con su correo de Cumplimiento', () => {
  const r = REEMPLAZOS_EJECUTIVOS.find((x) => normalizarNombre(x.de) === normalizarNombre('Alexandra Londono Rubio'))
  assert.ok(r)
  assert.equal(r.a, 'Eduardo Méndez')
  assert.equal(r.correo, 'emendez@red.com.sv', 'el que tiene en correos_usuarios (confirmado por Keily 15/12)')
  assert.equal(nombreEjecutivo('ALEXANDRA  LONDOÑO rubio'), 'Eduardo Méndez', 'sin tildes ni mayúsculas')
  assert.equal(nombreEjecutivo('Eduardo Mendez'), 'Eduardo Méndez', 'sus clientes propios se juntan bajo el mismo nombre')
  assert.equal(nombreEjecutivo('Otra Persona'), 'Otra Persona')
})

test('en todas las pantallas sale Eduardo Méndez, en UNA tarjeta, y nunca el correo anterior', () => {
  const filas = cruzarFilas([rebote('gg@uno.inventado.test', 1), rebote('gf@dos.inventado.test', 2), rebote('go@tres.inventado.test', 3)],
    indexarContactos(aplicarReemplazoContactos(CONTACTOS, VACIO)))
  const grupos = ejecutivosConPersonas(resumenRebotes(filas).porCorregir)
  const nombres = grupos.exacta.map((g) => g.ejecutivo).sort()
  assert.deepEqual(nombres, ['Eduardo Méndez', 'Otra Persona'])
  const eduardo = grupos.exacta.find((g) => g.ejecutivo === 'Eduardo Méndez')
  assert.equal(eduardo.personas.length, 2, 'los de Alexandra y los propios, juntos')
  assert.equal(eduardo.correoEjecutivo, '', 'correo vacío: «Para» sale vacío')
  const todo = JSON.stringify({ filas, grupos })
  assert.ok(!todo.includes(VIEJO), 'el correo del ejecutivo anterior no llega a ninguna parte')
  assert.ok(!/Alexandra|Londo/i.test(todo), 'el nombre anterior no sale')
  assert.ok(!todo.includes('propio@red.inventado.test'), 'el correo de Eduardo sale SOLO del reemplazo')
})

test('en modo activo, sin correo en el reemplazo → «Falta el correo del ejecutivo» y no se envía', async () => {
  const filas = cruzarFilas([rebote('gg@uno.inventado.test', 1)], indexarContactos(aplicarReemplazoContactos(CONTACTOS, VACIO)))
  const grupo = ejecutivosConPersonas(resumenRebotes(filas).porCorregir).exacta[0]
  let enviados = 0
  const r = await enviarUno({
    config: configAvisos({ MAILING_AVISOS_MODO: 'activo', MAILING_AVISOS_REMITENTE: 'marketing@example.org', MAILING_AVISOS_CC: 'copia@example.org' }),
    grupo, enviadoPor: 'Prueba', enviar: async () => { enviados += 1 }, registro: { leer: async () => [], guardar: async () => {} },
    ahora: Date.parse('2026-12-15T15:00:00Z'), // martes 9:00 en Guatemala (día hábil)
  })
  assert.equal(r.status, 409)
  assert.equal(r.error, 'Falta el correo del ejecutivo')
  assert.equal(enviados, 0)
})

test('cuando se llene el correo del reemplazo, ese es el que se usa', () => {
  const lista = [{ de: 'Alexandra Londoño Rubio', a: 'Eduardo Méndez', correo: 'Nuevo@Red.Inventado.Test ' }]
  const filas = aplicarReemplazoContactos(CONTACTOS, lista)
  assert.deepEqual(filas.slice(0, 2).map((f) => [f.ejecutivo, f.correo_ejecutivo, f.usuario_ejecutivo]), [['Eduardo Méndez', 'nuevo@red.inventado.test', ''], ['Eduardo Méndez', 'nuevo@red.inventado.test', '']])
  assert.equal(filas[2].correo_ejecutivo, 'otra@red.inventado.test', 'los demás ejecutivos no cambian')
})

test('cartera: cambia el nombre y junta los clientes del mismo país', () => {
  const cartera = aplicarReemplazoCartera([
    { ejecutivo: 'Alexandra Londono Rubio', pais: 'GT', clientes: 14 },
    { ejecutivo: 'Eduardo Mendez', pais: 'GT', clientes: 3 },
    { ejecutivo: 'Eduardo Mendez', pais: 'SV', clientes: 2 },
    { ejecutivo: 'Otra Persona', pais: 'GT', clientes: 5 },
  ])
  assert.deepEqual(cartera, [
    { ejecutivo: 'Eduardo Méndez', pais: 'GT', clientes: 17 },
    { ejecutivo: 'Eduardo Méndez', pais: 'SV', clientes: 2 },
    { ejecutivo: 'Otra Persona', pais: 'GT', clientes: 5 },
  ])
  assert.deepEqual(aplicarReemplazoCartera([{ ejecutivo: 'X', pais: 'GT', clientes: 1 }], []), [{ ejecutivo: 'X', pais: 'GT', clientes: 1 }], 'sin reemplazos, igual')
})

// ---------------- Punto central: toda lectura de Cumplimiento (15/12/2026) ----------------
import { carteraCumplimiento, contactosCumplimiento, historialCorreosCumplimiento, leerSoloLectura, vaciarCacheCumplimiento } from './cumplimiento.js'
import { aplicarCorrecciones } from '../mailing/corregidos.js'
import { armarLeads } from '../mailing/leads.js'

/** Postgres falso: devuelve las filas indicadas según la consulta. No se conecta a nada. */
const clienteFalso = (porConsulta) => class {
  async connect() {}
  async end() {}
  async query(sql) { return { rows: /^\s*(begin|set|rollback)/i.test(sql) ? [] : porConsulta(sql) } }
}
const ALEXANDRA = /alexandra|londo[nñ]o|alondono/i
const ENV = { CC_DB_PASSWORD: 'clave-inventada' }

test('leerSoloLectura aplica el reemplazo a CUALQUIER consulta (ejecutivo, autor, usuario y correo)', async () => {
  const filas = await leerSoloLectura('select 1', { env: ENV, Cliente: clienteFalso(() => [
    { ejecutivo: 'ALEXANDRA LONDONO RUBIO', usuario_ejecutivo: 'alondono', correo_ejecutivo: VIEJO, autor_nombre: 'Alexandra Londoño Rubio' },
    { ejecutivo: 'Otra Persona', autor_nombre: 'Otra Persona' },
  ]) })
  assert.deepEqual(filas[0], { ejecutivo: 'Eduardo Méndez', usuario_ejecutivo: '', correo_ejecutivo: 'emendez@red.com.sv', autor_nombre: 'Eduardo Méndez' })
  assert.equal(filas[1].ejecutivo, 'Otra Persona')
})

test('Alexandra no aparece en NINGÚN resultado: exacta, posible por dominio, sin identificar, corregidos, cartera y leads', async () => {
  vaciarCacheCumplimiento()
  // Cumplimiento falso: un cliente de Alexandra (dominio alexa.inventado.test) y uno propio de Eduardo.
  const Cliente = clienteFalso((sql) => {
    if (/from public\.historial/i.test(sql)) {
      return [{ pais: 'GT', codigo: 'C1', cliente: 'Cliente Inventado 1', ejecutivo: 'Alexandra Londono Rubio', cargo: 'gf', anterior: 'viejo@alexa.inventado.test', nuevo: 'nuevo@alexa.inventado.test', creado_en: '2026-12-10T16:00:00Z', autor_nombre: 'Alexandra Londono Rubio' }]
    }
    if (/count\(/i.test(sql)) return [{ ejecutivo: 'Alexandra Londono Rubio', pais: 'GT', clientes: 14 }, { ejecutivo: 'Eduardo Mendez', pais: 'GT', clientes: 3 }]
    return [
      { pais: 'GT', codigo: 'C1', cliente: 'Cliente Inventado 1', ejecutivo: 'Alexandra Londono Rubio', usuario_ejecutivo: 'alondono', cargo: 'gg', email: 'gg@alexa.inventado.test', contacto: 'Persona Uno', correo_ejecutivo: VIEJO },
      { pais: 'GT', codigo: 'C2', cliente: 'Cliente Inventado 2', ejecutivo: 'Eduardo Mendez', usuario_ejecutivo: 'emendez', cargo: 'gg', email: 'gg@propio.inventado.test', contacto: 'Persona Dos', correo_ejecutivo: 'emendez@red.com.sv' },
    ]
  })
  const contactos = await contactosCumplimiento({ env: ENV, Cliente, ahora: 0 })
  const historial = await historialCorreosCumplimiento({ env: ENV, Cliente, ahora: 0 })
  const cartera = await carteraCumplimiento({ env: ENV, Cliente, ahora: 0 })
  const ind = indexarContactos(contactos)
  const filas = aplicarCorrecciones(cruzarFilas([
    rebote('gg@alexa.inventado.test', 1), // exacta (cliente de Alexandra)
    rebote('otro@alexa.inventado.test', 2), // POSIBLE POR DOMINIO (mismo dominio que su cliente)
    rebote('gg@propio.inventado.test', 3), // exacta (cliente propio de Eduardo)
    rebote('viejo@alexa.inventado.test', 4), // ya corregido en el Store (historial con autor Alexandra)
    rebote('nadie@sinclientes.inventado.test', 5), // sin identificar
  ], ind), historial, (c) => ind.porCorreo.has(c))
  const r = resumenRebotes(filas)
  const g = ejecutivosConPersonas(r.porCorregir)
  assert.equal(g.posible.length, 1, 'hay una tarjeta posible por dominio')
  assert.equal(g.posible[0].ejecutivo, 'Eduardo Méndez')
  assert.equal(g.posible[0].correoEjecutivo, 'emendez@red.com.sv')
  const eduardo = g.exacta.filter((x) => x.ejecutivo === 'Eduardo Méndez')
  assert.equal(eduardo.length, 1, 'una sola tarjeta para Eduardo (la de Alexandra y la propia, juntas)')
  assert.equal(eduardo[0].personas.length, 2)
  assert.deepEqual(cartera, [{ ejecutivo: 'Eduardo Méndez', pais: 'GT', clientes: 17 }])
  const leads = armarLeads({ leads: [{ codigo: 'L1', asesor: 'Alexandra Londono', correo: '', etapa: 'Nuevo' }], ejecutivos: ['Eduardo Mendez'] })
  const todo = JSON.stringify({ contactos: contactos.map(({ contacto, ...x }) => x), historial, cartera, filas, r, g, leads })
  assert.ok(!ALEXANDRA.test(todo), 'el nombre, el usuario o el correo de Alexandra salieron en algún resultado')
  vaciarCacheCumplimiento()
})

test('correo fijo: solo cuando el Store no trae correo del ejecutivo', async () => {
  const { aplicarReemplazoFilas: aplicar, correoFijoDe: fijo } = await import('./reemplazoEjecutivos.js')
  const correos = [{ nombre: 'Ejecutiva Inventada Pérez', correo: 'EINVENTADA@ejemplo.com ' }]
  assert.equal(fijo('ejecutiva inventada perez', correos), 'einventada@ejemplo.com')
  assert.equal(fijo('Otra Persona', correos), '')
  const [sinCorreo, conCorreo, otro] = aplicar([
    { ejecutivo: 'Ejecutiva Inventada Pérez', correo_ejecutivo: null },
    { ejecutivo: 'Ejecutiva Inventada Pérez', correo_ejecutivo: 'store@ejemplo.com' },
    { ejecutivo: 'Otra Persona', correo_ejecutivo: '' },
  ], [], correos)
  assert.equal(sinCorreo.correo_ejecutivo, 'einventada@ejemplo.com')
  assert.equal(conCorreo.correo_ejecutivo, 'store@ejemplo.com')
  assert.equal(otro.correo_ejecutivo, '')
})
