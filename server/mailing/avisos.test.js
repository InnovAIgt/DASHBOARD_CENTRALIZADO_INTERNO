// Pruebas de server/mailing/avisos.js con datos INVENTADOS y una función de envío FALSA: nunca se llama a Brevo ni
// se envía ningún correo. Correos de example.com / example.org.
import assert from 'node:assert/strict'
import test from 'node:test'
import { configAvisos, enviarUno, prepararCorreo, responderAvisos, responderAvisosProgramados, TEXTO_APAGADO, TEXTO_SIN_CORREO } from './avisos.js'
import { firmarPermiso } from './cargoEditar.js'
import { ejecutivosConPersonas, resumenRebotes } from '../../src/modulos/marketing/marketing-v2/datos/rebotes.js'

const CLAVE = 'clave-inventada'
const ANA = { pais: 'GT', codigo: 'CL001', cliente: 'Empresa Inventada A', ejecutivo: 'Ana Ejemplo', correoEjecutivo: 'ana@red.example.com', cargos: ['GG'], contactos: [] }
const BETO = { pais: 'SV', codigo: 'CL002', cliente: 'Empresa Inventada B', ejecutivo: 'Beto Sincorreo', correoEjecutivo: null, cargos: ['GF'], contactos: [] }
const fila = (correo, campana_id, grupo, clientes) => ({
  correo, campana_id, estado: 'rebote_permanente', status: 'CORREGIR', grupo, motivoTecnico: 'inventado', categoria: 'inventado', codigo: null,
  motivoBrevo: 'texto inventado', heredadoDe: null, fechaRebote: `2026-12-0${campana_id}T15:00:00.000Z`, clientes, posibles: [],
})
const FILAS = [
  fila('uno@example.com', 1, 'no_existe', [ANA]),
  fila('dos@example.com', 2, 'dominio', [ANA]),
  fila('tres@example.com', 3, 'no_existe', [BETO]),
]
const GRUPOS = ejecutivosConPersonas(resumenRebotes(FILAS).porCorregir)
const cargar = async () => GRUPOS
const BASE = {
  MKT_CLAVE_EDICION: CLAVE, MAILING_AVISOS_CORREO_PRUEBA: 'pruebas@example.org', MAILING_AVISOS_REMITENTE: 'marketing@example.org',
  MAILING_AVISOS_CC: 'copia@example.org', BREVO_SMTP_USUARIO: 'usuario-inventado', BREVO_SMTP_CLAVE: 'clave-smtp-inventada', CRON_SECRET: 'cron-inventado',
}
const ahora = Date.parse('2026-12-15T15:00:00Z')
const permiso = firmarPermiso('Keily Prueba', CLAVE, ahora)

/** Envío FALSO: solo anota lo que le pidieron. */
function envioFalso() {
  const enviados = []
  const enviar = async (m) => { enviados.push(m); return { id: `falso-${enviados.length}` } }
  return { enviados, enviar }
}
/** Registro falso en memoria (o que falla, como si la tabla no existiera). */
function registroFalso({ existe = true, previos = [] } = {}) {
  const filas = [...previos]
  return {
    filas,
    leer: async () => { if (!existe) throw new Error('Supabase respondió HTTP 404'); return filas.filter((f) => f.resultado === 'enviado' && f.modo === 'activo') },
    guardar: async (f) => { if (!existe) throw new Error('Supabase respondió HTTP 404'); filas.push(f) },
  }
}
const pedir = (env, cuerpo, extra = {}) => responderAvisos({ method: 'POST', body: { permiso, ejecutivo: 'Ana Ejemplo', tipo: 'exacta', correos: ['uno@example.com', 'dos@example.com'], ...cuerpo }, env, ahora, cargar, ...extra })

test('modo: vacío, mal escrito o cualquier otro valor → apagado', () => {
  for (const v of [undefined, '', 'encendido', 'on', 'activado', 'prueba1', '1']) assert.equal(configAvisos({ MAILING_AVISOS_MODO: v }).modo, 'apagado', String(v))
  assert.equal(configAvisos({ MAILING_AVISOS_MODO: ' Prueba ' }).modo, 'prueba')
  assert.equal(configAvisos({ MAILING_AVISOS_MODO: 'activo' }).modo, 'activo')
  const c = configAvisos({})
  assert.deepEqual([c.dias, c.max, c.programado], [7, 10, false], 'por defecto: 7 días, 10 por ejecución, sin programado')
})

test('APAGADO: no envía nada, ni prepara la conexión SMTP, ni lee datos', async () => {
  for (const modo of [undefined, '', 'otro', 'apagado']) {
    const { enviados, enviar } = envioFalso()
    let conexion = 0
    let lecturas = 0
    const r = await pedir({ ...BASE, MAILING_AVISOS_MODO: modo }, {}, { enviar, crearEnvio: async () => { conexion += 1; return enviar }, cargar: async () => { lecturas += 1; return GRUPOS } })
    assert.equal(r.status, 403)
    assert.equal(JSON.parse(r.body).error, TEXTO_APAGADO)
    assert.deepEqual([enviados.length, conexion, lecturas], [0, 0, 0], `modo ${modo}`)
  }
  const g = await responderAvisos({ method: 'GET', env: {} })
  assert.equal(JSON.parse(g.body).modo, 'apagado')
  const directo = await enviarUno({ config: configAvisos({}), grupo: GRUPOS.exacta[0], enviar: async () => { throw new Error('no debía llamarse') } })
  assert.equal(directo.status, 403)
})

test('PRUEBA: va SOLO al correo de prueba, nunca al ejecutivo ni a Marketing', async () => {
  const { enviados, enviar } = envioFalso()
  const registro = registroFalso({ existe: false }) // sin tabla: igual funciona
  const r = await pedir({ ...BASE, MAILING_AVISOS_MODO: 'prueba' }, {}, { enviar, registro })
  assert.equal(r.status, 200, r.body)
  assert.equal(enviados.length, 1)
  const m = enviados[0]
  assert.deepEqual(m.to, ['pruebas@example.org'])
  assert.deepEqual(m.cc, [])
  assert.equal(m.replyTo, undefined)
  assert.match(m.subject, /^\[PRUEBA\] /)
  for (const campo of [m.to, m.cc, m.replyTo ?? '', m.bcc ?? '']) assert.ok(!String(campo).includes('ana@red.example.com'), 'el ejecutivo no va en Para, CC, CCO ni Reply-To')
  assert.match(m.html, /PRUEBA · Este aviso NO se envió al ejecutivo/)
})

test('PRUEBA sin correo de prueba configurado: no envía', async () => {
  const { enviados, enviar } = envioFalso()
  const r = await pedir({ ...BASE, MAILING_AVISOS_MODO: 'prueba', MAILING_AVISOS_CORREO_PRUEBA: '' }, {}, { enviar })
  assert.equal(r.status, 503)
  assert.equal(enviados.length, 0)
})

test('ACTIVO: al ejecutivo de la cartera, con CC y Reply-To a Marketing; solo los correos marcados; queda registrado', async () => {
  const { enviados, enviar } = envioFalso()
  const registro = registroFalso()
  const r = await pedir({ ...BASE, MAILING_AVISOS_MODO: 'activo' }, { correos: ['uno@example.com'] }, { enviar, registro })
  assert.equal(r.status, 200, r.body)
  const m = enviados[0]
  assert.deepEqual([m.to, m.cc, m.replyTo], [['ana@red.example.com'], ['copia@example.org'], 'copia@example.org'])
  assert.ok(m.html.includes('uno@example.com') && !m.html.includes('dos@example.com'), 'solo el correo marcado')
  assert.equal(registro.filas.length, 1)
  assert.deepEqual([registro.filas[0].modo, registro.filas[0].enviado_por, registro.filas[0].resultado, registro.filas[0].cantidad], ['activo', 'Keily Prueba', 'enviado', 1])
})

test('ACTIVO sin tabla de registro: no envía', async () => {
  const { enviados, enviar } = envioFalso()
  const r = await pedir({ ...BASE, MAILING_AVISOS_MODO: 'activo' }, {}, { enviar, registro: registroFalso({ existe: false }) })
  assert.equal(r.status, 503)
  assert.match(JSON.parse(r.body).error, /SQL 006/)
  assert.equal(enviados.length, 0)
})

test('ACTIVO: ejecutivo sin correo en la cartera → «Falta el correo del ejecutivo» y no envía', async () => {
  const { enviados, enviar } = envioFalso()
  const r = await pedir({ ...BASE, MAILING_AVISOS_MODO: 'activo' }, { ejecutivo: 'Beto Sincorreo', correos: ['tres@example.com'] }, { enviar, registro: registroFalso() })
  assert.equal(r.status, 409)
  assert.equal(JSON.parse(r.body).error, TEXTO_SIN_CORREO)
  assert.equal(enviados.length, 0)
})

test('ACTIVO: no repite el mismo correo al mismo ejecutivo antes de 7 días', async () => {
  const { enviados, enviar } = envioFalso()
  const registro = registroFalso({ previos: [{ ejecutivo: 'Ana Ejemplo', modo: 'activo', resultado: 'enviado', correos: ['uno@example.com'] }] })
  const r = await pedir({ ...BASE, MAILING_AVISOS_MODO: 'activo' }, {}, { enviar, registro })
  assert.equal(r.status, 200)
  assert.equal(JSON.parse(r.body).omitidos, 1)
  assert.ok(!enviados[0].html.includes('uno@example.com') && enviados[0].html.includes('dos@example.com'))
  const otra = await pedir({ ...BASE, MAILING_AVISOS_MODO: 'activo' }, { correos: ['uno@example.com'] }, { enviar, registro })
  assert.equal(otra.status, 409, 'todos ya avisados: no se envía')
  assert.equal(enviados.length, 1)
})

test('candados: sin permiso → 401; correo que no es del ejecutivo → 400; nada se envía', async () => {
  const { enviados, enviar } = envioFalso()
  const env = { ...BASE, MAILING_AVISOS_MODO: 'prueba' }
  assert.equal((await pedir(env, { permiso: 'falso' }, { enviar })).status, 401)
  assert.equal((await pedir(env, { correos: ['uno@example.com', 'tres@example.com'] }, { enviar })).status, 400)
  assert.equal((await pedir(env, { correos: [] }, { enviar })).status, 400)
  assert.equal(enviados.length, 0)
})

test('correo preparado: asunto dinámico (singular/plural) y diseño de avisoCorreo.js', () => {
  const config = configAvisos({ ...BASE, MAILING_AVISOS_MODO: 'activo' })
  const grupo = GRUPOS.exacta.find((g) => g.ejecutivo === 'Ana Ejemplo')
  const uno = prepararCorreo({ config, grupo, personas: grupo.personas.slice(0, 1), ahora })
  const dos = prepararCorreo({ config, grupo, personas: grupo.personas, ahora })
  assert.match(uno.subject, /1 correo de tus clientes/)
  assert.match(dos.subject, /2 correos de tus clientes/)
  assert.match(dos.html, /width="620"/)
})

test('programado (cron): sin CRON_SECRET → 401; apagado o sin MAILING_AVISOS_PROGRAMADO=si → no envía; límite por ejecución', async () => {
  const { enviados, enviar } = envioFalso()
  const cabecera = { authorization: 'Bearer cron-inventado' }
  assert.equal((await responderAvisosProgramados({ method: 'GET', headers: {}, env: { ...BASE, MAILING_AVISOS_MODO: 'prueba', MAILING_AVISOS_PROGRAMADO: 'si' }, enviar, cargar })).status, 401)
  for (const env of [{ ...BASE, MAILING_AVISOS_PROGRAMADO: 'si' }, { ...BASE, MAILING_AVISOS_MODO: 'prueba' }]) {
    const r = await responderAvisosProgramados({ method: 'GET', headers: cabecera, env, enviar, cargar })
    assert.equal(JSON.parse(r.body).enviados, 0)
  }
  assert.equal(enviados.length, 0)
  const r = await responderAvisosProgramados({ method: 'GET', headers: cabecera, env: { ...BASE, MAILING_AVISOS_MODO: 'prueba', MAILING_AVISOS_PROGRAMADO: 'si', MAILING_AVISOS_MAX_POR_EJECUCION: '1' }, enviar, cargar, registro: registroFalso({ existe: false }), ahora })
  assert.equal(JSON.parse(r.body).enviados, 1, 'máximo 1 por ejecución')
  assert.ok(enviados.every((m) => m.to.length === 1 && m.to[0] === 'pruebas@example.org'))
})

test('ACTIVO: no envía en fin de semana, feriado ni fuera de 8 a. m. a 6 p. m. (días hábiles, 18/12/2026)', async () => {
  const { enviados, enviar } = envioFalso()
  const env = { ...BASE, MAILING_AVISOS_MODO: 'activo' }
  for (const [cuando, texto] of [['2026-12-19T16:00:00Z', 'sábado'], ['2026-12-25T16:00:00Z', 'Navidad'], ['2026-12-15T00:30:00Z', 'lunes 6:30 p. m.'], ['2026-12-15T13:00:00Z', 'martes 7:00 a. m.']]) {
    const r = await responderAvisos({ method: 'POST', body: { permiso: firmarPermiso('Keily Prueba', CLAVE, Date.parse(cuando)), ejecutivo: 'Ana Ejemplo', tipo: 'exacta', correos: ['uno@example.com'] }, env, ahora: Date.parse(cuando), cargar, enviar, registro: registroFalso() })
    assert.equal(r.status, 409, texto)
    assert.match(JSON.parse(r.body).error, /no se env[ií]an correos|se envían de 8/, texto)
  }
  assert.equal(enviados.length, 0)
})
