// Pruebas de datos/rebotes.js y datos/avisoCorreo.js con datos INVENTADOS (correos de example.com).
import assert from 'node:assert/strict'
import test from 'node:test'
import {
  ejecutivosConPersonas, etiquetaMotivo, filtrarPersonas, personasConRebote, porCliente, resumenRebotes, SIN_MOTIVO_EXPLICACION, textoMotivo,
} from './rebotes.js'
import { armarAviso, asuntoAviso, cuentasAviso, emlAviso, fechaLimite, textoAviso } from './avisoCorreo.js'
import { ENLACE_CORREGIR } from './correoEjecutivo.js'

const ana = { pais: 'GT', codigo: 'CL001', cliente: 'Empresa Inventada A', ejecutivo: 'Ana Ejemplo', correoEjecutivo: 'ana@red.example.com', cargos: ['GG'], contactos: [] }
const bruno = { pais: 'SV', codigo: 'CL002', cliente: 'Empresa Inventada B', ejecutivo: 'Bruno Ficticio', correoEjecutivo: '', cargos: ['GF'], contactos: [] }
const fila = (correo, campana_id, grupo, extra = {}) => ({
  correo, campana_id, estado: grupo === 'temporal' || grupo === 'dominio' ? 'rebote_temporal' : 'rebote_permanente', estadoTexto: 'Rebote',
  status: grupo === 'no_existe' || grupo === 'dominio' ? 'CORREGIR' : 'MANTENER', grupo,
  motivoTecnico: { no_existe: 'Cuenta destinataria inexistente', dominio: 'Dominio sin registros MX', temporal: 'Buzón lleno', bloqueo: 'Bloqueado por servidor', sin_motivo: 'Brevo no dio motivo' }[grupo],
  categoria: { no_existe: 'Correo no existe', dominio: 'Dominio no existe (Brevo lo marcó temporal)', temporal: 'Temporal', bloqueo: 'Bloqueado por filtro o política', sin_motivo: 'Brevo no dio motivo' }[grupo],
  codigo: grupo === 'no_existe' ? '5.1.1' : null, motivoBrevo: grupo === 'sin_motivo' ? 'hard bounce' : 'texto inventado', heredadoDe: null,
  fechaRebote: `2026-12-${String(campana_id).padStart(2, '0')}T15:00:00.000Z`, clientes: [], posibles: [], ...extra,
})

const FILAS = [
  // uno@: 3 campañas, la más reciente hereda de la del 01/12 → Correo no existe; cuenta 3 campañas con rebote
  fila('uno@example.com', 1, 'no_existe', { clientes: [ana] }),
  fila('uno@example.com', 2, 'temporal', { clientes: [ana] }),
  fila('uno@example.com', 3, 'no_existe', { clientes: [ana], heredadoDe: '2026-12-01T15:00:00.000Z', motivoBrevo: 'texto inventado' }),
  // dos@: dominio, 1 campaña, posible por dominio (Bruno)
  fila('dos@example.com', 2, 'dominio', { posibles: [bruno] }),
  // tres@, cuatro@, cinco@: otros rebotes
  fila('tres@example.com', 1, 'temporal'),
  fila('cuatro@example.com', 2, 'bloqueo', { clientes: [ana] }),
  fila('cinco@example.com', 3, 'sin_motivo'),
  // entregado: no cuenta
  { correo: 'seis@example.com', campana_id: 3, estado: 'entregado', status: 'MANTENER', clientes: [] },
]

test('personas con rebote: cada correo una vez, aunque rebote en varias campañas', () => {
  const r = resumenRebotes(FILAS)
  assert.equal(r.personas, 5)
  assert.equal(r.rebotes, 7, 'envíos con rebote (correo + campaña)')
  assert.equal(r.tresOMas, 1)
  assert.deepEqual(r.porCorregir.map((p) => p.correo), ['uno@example.com', 'dos@example.com'], 'más campañas con rebote primero')
  assert.deepEqual([r.noExiste, r.dominio], [1, 1])
  assert.deepEqual(Object.fromEntries(Object.entries(r.otros).map(([g, l]) => [g, l.map((p) => p.correo)])),
    { temporal: ['tres@example.com'], bloqueo: ['cuatro@example.com'], sin_motivo: ['cinco@example.com'] })
})

test('persona por corregir: motivo del envío CORREGIR más reciente; campañas con rebote cuentan todas', () => {
  const uno = personasConRebote(FILAS).find((p) => p.correo === 'uno@example.com')
  assert.deepEqual([uno.grupo, uno.nCampanas, uno.ultimo.campana_id, uno.corregir], ['no_existe', 3, 3, true])
  assert.deepEqual(uno.campanas, [3, 2, 1])
  assert.equal(textoMotivo(uno), 'según su rebote del 01/12 (5.1.1)')
  assert.equal(etiquetaMotivo(uno), 'Correo no existe')
})

test('textos del motivo: lo que dijo Brevo, sin motivo y dominio marcado temporal', () => {
  const p = personasConRebote(FILAS)
  const de = (c) => p.find((x) => x.correo === c)
  assert.equal(textoMotivo(de('dos@example.com')), 'Brevo: «texto inventado»')
  assert.equal(etiquetaMotivo(de('dos@example.com')), 'Dominio no existe (Brevo lo marcó temporal)')
  assert.equal(textoMotivo(de('cinco@example.com')), SIN_MOTIVO_EXPLICACION)
  for (const x of p) assert.doesNotMatch(`${textoMotivo(x)} ${etiquetaMotivo(x)}`, /sin causa/i)
})

test('filtros del listado: grupo, país y buscador', () => {
  const { porCorregir } = resumenRebotes(FILAS)
  assert.deepEqual(filtrarPersonas(porCorregir, { chip: 'dominio' }).map((p) => p.correo), ['dos@example.com'])
  assert.deepEqual(filtrarPersonas(porCorregir, { chip: 'GT' }).map((p) => p.correo), ['uno@example.com'])
  assert.deepEqual(filtrarPersonas(porCorregir, { chip: 'SV' }).map((p) => p.correo), ['dos@example.com'])
  assert.deepEqual(filtrarPersonas(porCorregir, { texto: 'inventada b' }).map((p) => p.correo), ['dos@example.com'])
})

test('ejecutivos: exacta, posible y sin identificar, con conteos y clientes', () => {
  const g = ejecutivosConPersonas(resumenRebotes(FILAS).porCorregir)
  assert.deepEqual(g.exacta.map((x) => [x.ejecutivo, x.personas.length, x.noExiste, x.dominio, x.campanas, x.clientes, x.correoEjecutivo]),
    [['Ana Ejemplo', 1, 1, 0, 3, 1, 'ana@red.example.com']])
  assert.deepEqual(g.posible.map((x) => [x.ejecutivo, x.dominio, x.paises.join()]), [['Bruno Ficticio', 1, 'SV']])
  assert.equal(g.sin.length, 0)
  const clientes = porCliente(g.exacta[0].personas)
  assert.deepEqual(clientes.map((c) => [c.cliente, c.personas[0].cargo]), [['Empresa Inventada A', 'Gerente General']])
  assert.equal(porCliente(g.posible[0].personas)[0].personas[0].cargo, 'Contacto por confirmar')
})

test('aviso dinámico: urgente, numeritos, plazo, una tarjeta por cliente y botón al Store', () => {
  const g = ejecutivosConPersonas(resumenRebotes(FILAS).porCorregir).exacta[0]
  const ahora = Date.parse('2026-12-15T20:05:00Z')
  const html = armarAviso({ ejecutivo: g.ejecutivo, personas: g.personas, ahora })
  assert.match(html, /Hola Ana 👋/)
  assert.match(html, /⚠ Urgente/, 'rebotó en 3 campañas')
  assert.match(html, /Tienes 1 día hábil para corregirlos/)
  assert.match(html, /que corregir<\/b> de tu cartera de clientes/)
  assert.doesNotMatch(html, /recibiendo las campañas/)
  assert.ok(html.includes(fechaLimite(24, ahora)))
  assert.match(fechaLimite(24, ahora), /miércoles, 16 de diciembre · 2:05/)
  assert.match(html, /Empresa Inventada A/)
  assert.match(html, /Rebotó en 3 campañas/)
  assert.ok(html.includes(`href="${ENLACE_CORREGIR}"`))
  assert.match(html, /Corregir ›/)
  assert.match(html, /Ir a corregir en el Store de clientes ›/)
  assert.match(html, /display:none;max-height:0/, 'texto de vista previa oculto')
  assert.match(html, /width="620"/)
  assert.doesNotMatch(html, /display:\s*flex|var\(--|<script/i, 'compatible con Outlook y sin código')
  assert.doesNotMatch(html, /sin causa/i)
})

test('aviso: asunto en singular y plural; solo los correos marcados; todo escapado', () => {
  const { porCorregir } = resumenRebotes(FILAS)
  const g = ejecutivosConPersonas(porCorregir)
  assert.equal(asuntoAviso(g.posible[0].personas), '1 correo de tus clientes por corregir · Plazo 1 día hábil')
  const dos = [...g.exacta[0].personas, ...g.posible[0].personas]
  assert.equal(asuntoAviso(dos), 'URGENTE · 2 correos de tus clientes por corregir · Plazo 1 día hábil')
  assert.deepEqual(cuentasAviso(g.posible[0].personas), { total: 1, noExiste: 0, dominio: 1, clientes: 1, urgente: false, posible: true })
  assert.match(armarAviso({ ejecutivo: 'Bruno', personas: g.posible[0].personas }), /posible cliente por dominio/)
  const malo = [{ ...g.exacta[0].personas[0], correo: '<b>x</b>@example.com' }]
  assert.ok(armarAviso({ ejecutivo: '<Ana>', personas: malo }).includes('&lt;b&gt;x&lt;/b&gt;@example.com'))
  assert.match(textoAviso({ ejecutivo: 'Ana Ejemplo', personas: g.exacta[0].personas }), /Empresa Inventada A \(CL001\)\n {2}- uno@example.com · Gerente General · Correo no existe · 3 campañas con rebote/)
})

test('borrador .eml: Para, CC, sin enviar y con las dos partes', () => {
  const g = ejecutivosConPersonas(resumenRebotes(FILAS).porCorregir).exacta[0]
  const eml = emlAviso({ ejecutivo: g.ejecutivo, personas: g.personas, para: 'ana@red.example.com', cc: 'marketing@red.example.com', ahora: 1 })
  assert.ok(eml.startsWith('To: ana@red.example.com\r\nCc: marketing@red.example.com\r\n'))
  assert.ok(eml.includes('X-Unsent: 1'))
  assert.ok(eml.includes('Content-Type: text/plain; charset="utf-8"'))
  assert.ok(eml.includes('Content-Type: text/html; charset="utf-8"'))
  assert.ok(!emlAviso({ ejecutivo: 'Ana', personas: g.personas, para: 'ana@red.example.com' }).includes('Cc:'), 'sin CC si no se puso')
})

test('tarjetas duro/temporal: personas una vez (duro gana), dominio cuenta duro y se completa con Brevo', async () => {
  const { tarjetasRebote, tipoRebote, notaPersonas } = await import('./rebotes.js')
  const filas = [
    fila('a@example.com', 1, 'dominio'), // Brevo temporal → duro
    fila('a@example.com', 2, 'temporal'), // la misma persona: cuenta solo en duro
    fila('b@example.com', 1, 'temporal'),
    fila('c@example.com', 1, 'bloqueo', { estado: 'rebote_temporal' }), // sigue a Brevo → temporal
    fila('d@example.com', 2, 'sin_motivo'), // Brevo duro → duro
    fila('e@example.com', 2, 'no_existe', { heredadoDe: '2026-12-01T00:00:00Z' }), // heredado → duro
  ]
  assert.equal(tipoRebote(filas[0]), 'duro')
  assert.equal(tipoRebote(filas[3]), 'temporal')
  // Brevo: campaña 1 = 3 temporales, 0 duros (a la tabla le falta 1 temporal); campaña 2 = 1 temporal + 3 duros (falta 1 duro)
  const campanas = [{ id: 1, totales: { enviados: 50, reboteTemporal: 4, rebotePermanente: 0 } }, { id: 2, totales: { enviados: 50, reboteTemporal: 1, rebotePermanente: 3 } }]
  const r = tarjetasRebote(filas, campanas)
  assert.deepEqual([r.duro.personas, r.temporal.personas], [3, 2])
  assert.deepEqual(r.duro.lista.map((p) => p.correo).sort(), ['a@example.com', 'd@example.com', 'e@example.com'])
  // envíos: tabla duro 3 (a1, d2, e2) + 1 que falta = 4; temporal 3 (a2, b1, c1) + 1 que falta = 4 → suma 8 = Brevo (4+0+1+3)
  assert.deepEqual([r.duro.envios, r.temporal.envios], [4, 4])
  assert.equal(r.duro.envios + r.temporal.envios, 8)
  assert.equal(r.duro.pct, 4)
  assert.equal(notaPersonas(648), 'Cada persona se cuenta una vez. Brevo cuenta 648 envíos con rebote porque una misma persona puede rebotar en varias campañas.')
})

// ---------------- Correos corregidos: estados, conteos y lista para Brevo (15/12/2026) ----------------
import { avisadosDe, COLUMNAS_BREVO, corregidosDe, cuentasCorregidos, estadoPersona, FILTROS_ESTADO, textoEstado } from './rebotes.js'
import { tomarDesplazarCorregidos, tomarVistaInicial, urlVista } from './vistaInicial.js'
import { aCsv } from './csv.js'

const corr = (estado, cerrado, extra = {}) => ({
  correccion: { estado, cerrado, nuevo: 'nuevo@example.com', nuevos: ['nuevo@example.com'], fecha: '2026-12-14T16:00:00.000Z', autor: 'Ana Ejemplo', cargo: 'GG', cliente: 'Empresa Inventada A', codigo: 'CL001', pais: 'GT', ejecutivo: 'Ana Ejemplo', ...extra },
})
const AHORA = Date.parse('2026-12-15T18:00:00.000Z')

test('estados: pendiente, avisado, +24 h, corregido, confirmado, quitado y nuevo que rebotó', () => {
  const p = { correo: 'uno@example.com' }
  assert.equal(estadoPersona(p, new Map(), AHORA).clave, 'pendiente')
  const reciente = avisadosDe({ 'Ana Ejemplo': [{ fecha: '2026-12-15T10:00:00.000Z', correos: ['UNO@example.com'] }] })
  assert.equal(estadoPersona(p, reciente, AHORA).clave, 'avisado')
  assert.equal(textoEstado(estadoPersona(p, reciente, AHORA)), 'Avisado 15/12')
  const viejo = avisadosDe({ 'Ana Ejemplo': [{ fecha: '2026-12-12T10:00:00.000Z', correos: ['uno@example.com'] }] })
  const e = estadoPersona(p, viejo, AHORA)
  assert.equal(e.clave, 'pendiente')
  assert.equal(textoEstado(e), 'Pendiente +24 h')
  assert.equal(estadoPersona({ ...p, ...corr('corregido', true) }).clave, 'corregido')
  assert.equal(textoEstado(estadoPersona({ ...p, ...corr('confirmado', true, { confirmacion: { campana_id: 130 } }) })), 'Confirmado (#130)')
  assert.equal(estadoPersona({ ...p, ...corr('quitado', false, { nuevo: null, nuevos: [] }) }).clave, 'quitado')
  const r = estadoPersona({ ...p, ...corr('nuevo_reboto', false) }, new Map(), AHORA)
  assert.equal(r.clave, 'pendiente')
  assert.match(r.nota, /también rebotó/)
  // «Quitado» cae en el botón «Pendientes».
  assert.ok(FILTROS_ESTADO.find((f) => f.id === 'pendientes').claves.includes('quitado'))
})

test('los corregidos salen de «por corregir»; los quitados siguen', () => {
  const filas = [
    fila('uno@example.com', 1, 'no_existe', { clientes: [ana], ...corr('corregido', true) }),
    fila('dos@example.com', 2, 'dominio', { posibles: [bruno], ...corr('quitado', false, { nuevo: null, nuevos: [] }) }),
    fila('seis@example.com', 3, 'no_existe', { clientes: [ana], ...corr('confirmado', true) }),
    fila('siete@example.com', 3, 'no_existe', { clientes: [ana] }),
  ]
  const r = resumenRebotes(filas)
  assert.deepEqual(r.porCorregir.map((p) => p.correo).sort(), ['dos@example.com', 'siete@example.com'])
  assert.deepEqual(r.corregidos.map((p) => p.correo).sort(), ['seis@example.com', 'uno@example.com'])
  assert.equal(r.personas, 4) // «Personas con rebote» no cambia
  const k = cuentasCorregidos(r.corregidos, AHORA)
  assert.deepEqual(k, { total: 2, esteMes: 2, porActualizar: 1, confirmados: 1 })
  assert.equal(corregidosDe(r.corregidos, 'Ana Ejemplo').length, 2)
  assert.equal(corregidosDe(r.corregidos, 'Bruno Ficticio').length, 0)
  // Las tarjetas de ejecutivos solo cuentan pendientes y avisados.
  assert.equal(ejecutivosConPersonas(r.porCorregir).exacta.find((g) => g.ejecutivo === 'Ana Ejemplo').personas.length, 1)
})

test('lista para Brevo (CSV): correo viejo, nuevo, cliente, cargo, ejecutivo y fecha', () => {
  const csv = aCsv(COLUMNAS_BREVO, [{ correo: 'viejo@example.com', ...corr('corregido', true) }])
  const [cab, linea] = csv.replace(/^\uFEFF/, '').split(/\r?\n/)
  for (const t of ['Correo viejo', 'Correo nuevo', 'Cliente', 'Cargo', 'Ejecutivo', 'Fecha de corrección']) assert.ok(cab.includes(t), t)
  for (const t of ['viejo@example.com', 'nuevo@example.com', 'Empresa Inventada A', 'GG', 'Ana Ejemplo', '2026-12-14', 'Por actualizar en Brevo']) assert.ok(linea.includes(t), t)
})

test('?vista=mailing-corregidos abre Mailing → Correos por corregir y baja a Corregidos una vez', () => {
  const guardado = new Map()
  const sesion = { setItem: (k, v) => guardado.set(k, v), getItem: (k) => guardado.get(k) ?? null, removeItem: (k) => guardado.delete(k) }
  let reemplazo = null
  const historia = { state: null, replaceState: (_s, _t, u) => { reemplazo = u } }
  const pagina = tomarVistaInicial({ ubicacion: new URL('https://dashboard.example.com/?vista=mailing-corregidos'), sesion, historia })
  assert.equal(pagina, 'marketing-v2')
  assert.equal(guardado.get('mkv2-pestana'), 'mailing')
  assert.equal(guardado.get('mkv2-mailing'), 'corregir')
  assert.equal(reemplazo, '/')
  assert.equal(tomarDesplazarCorregidos(sesion), true)
  assert.equal(tomarDesplazarCorregidos(sesion), false)
  assert.equal(tomarVistaInicial({ ubicacion: new URL('https://dashboard.example.com/?vista=otra'), sesion, historia }), null)
  assert.equal(urlVista('https://dashboard.example.com/'), 'https://dashboard.example.com/?vista=mailing-corregidos')
  assert.equal(urlVista(''), '')
})

// ---------------- Incidencias de entrega: los 4 estados suman los enviados (16/12/2026) ----------------
import { partesIncidencias } from './rebotes.js'
import { sumarTotales } from './calculos.js'

test('«Sin confirmación» sale del total: una campaña con −1 ya no infla la suma', () => {
  const c = (id, enviados, entregados, reboteTemporal, rebotePermanente) => ({ id, estado: 'enviada', totales: { enviados, entregados, reboteTemporal, rebotePermanente, sinConfirmacion: Math.max(0, enviados - entregados - reboteTemporal - rebotePermanente) } })
  // Campaña 1: Brevo cuenta un rebote de más (resto −1). Campaña 2: falta confirmar 1 (resto +1).
  const t = sumarTotales([c(1, 100, 90, 6, 5), c(2, 50, 45, 2, 2)])
  assert.equal(t.sinConfirmacion, 0)
  assert.equal(t.entregados + t.reboteTemporal + t.rebotePermanente + t.sinConfirmacion, t.enviados)
})

test('Incidencias usa la clasificación del dashboard y suma exacto los enviados', () => {
  const t = { enviados: 5876, entregados: 5026, reboteTemporal: 450, rebotePermanente: 400 }
  const tr = { duro: { envios: 638 }, temporal: { envios: 212 } }
  const n = partesIncidencias(t, tr)
  assert.deepEqual(n, { entregados: 5026, temporal: 212, duro: 638, sinConfirmacion: 0 })
  assert.equal(n.entregados + n.temporal + n.duro + n.sinConfirmacion, t.enviados)
  // Si el detalle trae más rebotes que Brevo, el total sigue siendo el de Brevo (la suma no se pasa de los enviados).
  const m = partesIncidencias({ enviados: 100, entregados: 90, reboteTemporal: 6, rebotePermanente: 4 }, { duro: { envios: 9 }, temporal: { envios: 5 } })
  assert.deepEqual(m, { entregados: 90, temporal: 1, duro: 9, sinConfirmacion: 0 })
  // Sin detalle por correo: los de Brevo.
  assert.deepEqual(partesIncidencias(t), { entregados: 5026, temporal: 450, duro: 400, sinConfirmacion: 0 })
})

test('cumplimiento por ejecutivo: corregidos ÷ (corregidos + pendientes + avisados); quitados fuera; «a tiempo» solo con avisos', async () => {
  const { cumplimientoEjecutivo, textoCumplimiento, ordenCumplimiento } = await import('./rebotes.js')
  const emp = [{ cliente: 'Empresa Inventada', codigo: 'CL9', pais: 'GT', ejecutivo: 'Eje Inventado' }]
  const per = (correo, correccion = null) => ({ correo, clientes: emp, correccion, personas: [] })
  const g = { clave: 'exacta|Eje Inventado', tipo: 'exacta', ejecutivo: 'Eje Inventado',
    personas: [per('p1@inventado.test'), per('p2@inventado.test'), per('p3@inventado.test'), per('q@inventado.test', { estado: 'quitado', fecha: '2026-12-10T00:00:00Z' })] }
  const corregidos = [
    per('c1@inventado.test', { estado: 'corregido', cerrado: true, fecha: '2026-12-15T10:00:00Z' }),
    per('c2@inventado.test', { estado: 'confirmado', cerrado: true, fecha: '2026-12-15T12:00:00Z' }),
    { correo: 'otro@inventado.test', clientes: [{ ...emp[0], ejecutivo: 'Otra Persona' }], correccion: { estado: 'corregido', cerrado: true, fecha: '2026-12-15T00:00:00Z' } },
  ]
  const c = cumplimientoEjecutivo(g, corregidos)
  assert.deepEqual([c.corregidos, c.abiertos, c.total, c.porcentaje, c.tono, c.aTiempo], [2, 3, 5, 40, 'rojo', null])
  assert.equal(textoCumplimiento(c), 'Cumplimiento 40 % · 2 de 5 corregidos')
  // Con registro de avisos (plazo 1 día hábil): c1 avisado el lunes 14 a las 9:00 y corregido el martes 15 a las 4:00
  // (a tiempo); c2 avisado el jueves 10 a las 9:00 (vencía el viernes 11) y corregido el martes 15 (tarde).
  const avisados = new Map([['c1@inventado.test', '2026-12-14T15:00:00Z'], ['c2@inventado.test', '2026-12-10T15:00:00Z']])
  assert.equal(cumplimientoEjecutivo(g, corregidos, avisados).aTiempo, 1)
  assert.match(textoCumplimiento(cumplimientoEjecutivo(g, corregidos, avisados)), /a tiempo: 1$/)
  // Tonos y orden (el más bajo primero).
  const conN = (n) => ({ ...g, personas: g.personas.slice(0, n) })
  assert.equal(cumplimientoEjecutivo(conN(0), corregidos).tono, 'verde') // 2 de 2 = 100 %
  assert.equal(cumplimientoEjecutivo(conN(2), corregidos).tono, 'ambar') // 2 de 4 = 50 %
  const lista = [conN(0), g, conN(2)].map((x, i) => ({ ...x, clave: String(i) }))
  const cumple = (x) => cumplimientoEjecutivo(x, corregidos)
  assert.deepEqual([...lista].sort(ordenCumplimiento(cumple)).map((x) => x.clave), ['1', '2', '0'])
})

test('«Al día»: quien corrigió todo sigue saliendo con 100 % en verde; no suma correos ni repite a quien tiene tarjeta', async () => {
  const { cumplimientoEjecutivo, ejecutivosAlDia, ejecutivosConPersonas } = await import('./rebotes.js')
  const de = (ejecutivo) => [{ cliente: 'Empresa Inventada', codigo: 'CL9', pais: 'GT', ejecutivo }]
  const per = (correo, campos) => ({ correo, grupo: 'no_existe', campanas: [1], nCampanas: 1, clientes: [], posibles: [], correccion: null, ...campos })
  const ok = (ejecutivo = '') => ({ estado: 'corregido', cerrado: true, fecha: '2026-12-15T10:00:00Z', ejecutivo, pais: 'SV' })
  const corregidos = [per('a@inventado.test', { correccion: ok('Uno Inventado') }), per('b@inventado.test', { clientes: de('Uno Inventado'), correccion: ok() }),
    per('c@inventado.test', { correccion: ok('Dos Inventado') }), per('d@inventado.test', { correccion: ok() })]
  const grupos = ejecutivosConPersonas([per('e@inventado.test', { posibles: de('Dos Inventado') })])
  const lista = ejecutivosAlDia(grupos, corregidos)
  assert.deepEqual(lista.map((g) => [g.ejecutivo, g.corregidos, g.personas.length]), [['Uno Inventado', 2, 0]])
  assert.deepEqual(lista[0].paises, ['GT', 'SV'])
  const c = cumplimientoEjecutivo(lista[0], corregidos)
  assert.deepEqual([c.porcentaje, c.tono, c.total], [100, 'verde', 2])
  // «Dos» solo tiene tarjeta «posible»: ahí cuentan todos sus corregidos (1 de 2).
  assert.equal(cumplimientoEjecutivo(grupos.posible[0], corregidos).porcentaje, 50)
})
