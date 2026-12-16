// Pruebas de server/mailing/reglas.js con datos INVENTADOS (nombres de campaña y motivos de ejemplo).
// Siguen docs/marketing/v2/MAILING.md, secciones 2 a 7.
import assert from 'node:assert/strict'
import test from 'node:test'
import {
  cargoDesdeNombre, cargoFinal, CLASIFICACIONES, clasificarCruce, esCampanaPrueba, estadoApertura, estadoClic, estadoFinal, normalizar,
  porcentaje, semaforoEntrega, SIN_CLASIFICAR, statusCorreo, tasas, totalesDesdeBrevo,
  clasificarEnvio, codigoSmtp, grupoRebote, GRUPOS_REBOTE, indiceMotivos, motivoHeredado, SIN_MOTIVO_EXPLICACION, textoBrevo,
} from './reglas.js'

test('normalizar: mayúsculas y sin tildes', () => {
  assert.equal(normalizar('Validación Operación'), 'VALIDACION OPERACION')
  assert.equal(normalizar(null), '')
})

// --- Sección 2: cargo ---

test('regla oficial código-cargo-sector-asunto', () => {
  assert.deepEqual(cargoDesdeNombre('001-GG-SEGURIDAD-Asunto inventado'), { codigo: '001', cargo: 'GG', sector: 'SEGURIDAD', sigueRegla: true })
  assert.deepEqual(cargoDesdeNombre(' 012 - gf - logística - Otro asunto - con guion '), { codigo: '012', cargo: 'GF', sector: 'LOGISTICA', sigueRegla: true })
  assert.equal(cargoDesdeNombre('003-GO-CONSTRUCCION-Asunto').cargo, 'GO')
})

test('formas viejas escritas completas', () => {
  const casos = [
    ['GERENTE GENERAL MES INVENTADO', 'GG'],
    ['Gerente Financiero con costo', 'GF'],
    ['GERENTE DE FINANZAS SIN COSTO', 'GF'],
    ['GERENTE FINANZAS CON COSTO', 'GF'],
    ['GERENTE FINACIERO NOVIEMBRE', 'GF'], // mal escrito, aceptado por Keily (23/11/2026)
    ['GERENTE OPERACIONES SIN COSTO', 'GO'], // sin «DE», aceptado por Keily (23/11/2026)
    ['GERENTE OPERATIVO NOVIEMBRE', 'GO'],
    ['DASHBOARD GERENTE DE OPERACIONES', 'GO'],
  ]
  for (const [nombre, cargo] of casos) {
    const r = cargoDesdeNombre(nombre)
    assert.equal(r.cargo, cargo, nombre)
    assert.equal(r.sector, null)
    assert.equal(r.sigueRegla, false)
  }
})

test('formas viejas abreviadas: G.G, G.F, G.O y «- GG -»', () => {
  const casos = [
    ['BASE COMPLETA G.F - MES INVENTADO', 'GF'],
    ['BASE COMPLETA - G.O  - MES INVENTADO', 'GO'],
    ['BASE COMPLETA - G.G - RADIOS', 'GG'],
    ['BASE G. F INVENTADA', 'GF'],
    ['2da Campaña inventada - GG - Nov19', 'GG'],
    ['Campaña inventada - GF - Nov19', 'GF'],
    ['Campaña inventada -GO- Nov19', 'GO'],
  ]
  for (const [nombre, cargo] of casos) assert.equal(cargoDesdeNombre(nombre).cargo, cargo, nombre)
})

test('lo que no encaja queda sin cargo (Sin clasificar)', () => {
  for (const nombre of [
    'CONSTRUCCION ABRIL INVENTADO',
    'GERENTE FINANCIEROS INVENTADO', // otra palabra
    'GERENTE DE OPERACION', // forma no aceptada
    'GG CAMPAÑA SIN GUIONES',
    'ALGO-GGX-OTRO',
    'GOOGLE ADS INVENTADO',
    'G.FX INVENTADO',
    '',
  ]) assert.equal(cargoDesdeNombre(nombre).cargo, null, nombre)
})

test('si el nombre trae dos cargos distintos, no se adivina', () => {
  assert.equal(cargoDesdeNombre('GERENTE GENERAL Y GERENTE FINANCIERO').cargo, null)
  assert.equal(cargoDesdeNombre('BASE - GG - y G.F').cargo, null)
  assert.equal(cargoDesdeNombre('GERENTE GENERAL - GG - INVENTADO').cargo, 'GG')
})

test('cargoFinal: lo elegido a mano gana; sin ninguno, «Sin clasificar»', () => {
  assert.equal(cargoFinal('GF', 'GG'), 'GF')
  assert.equal(cargoFinal(null, 'GO'), 'GO')
  assert.equal(cargoFinal(undefined, null), SIN_CLASIFICAR)
  assert.equal(cargoFinal('XX', null), SIN_CLASIFICAR)
})

// --- Sección 7: campañas de prueba ---

test('campañas de prueba: [VALIDACIÓN], [TEST] o [PRUEBA] entre corchetes, o TEST / PRUEBA sola; «Validación» sin corchetes es real', () => {
  for (const nombre of ['MARKETING TEST 1', '[VALIDACIÓN] Gerentes - Entregabilidad', '[ validaciones ]', '[PRUEBA] Webhook dashboard', '[Test] envío', 'pruebas internas', 'Tests de envío', 'Campaña de prueba'])
    assert.equal(esCampanaPrueba(nombre), true, nombre)
  for (const nombre of ['2da Campaña Validación - GG - Nov19', 'Validacion de datos', 'GERENTE GENERAL NOVIEMBRE', 'TESTIMONIOS DE CLIENTES', 'COMPROBACION', '001-GG-SEGURIDAD-Asunto', ''])
    assert.equal(esCampanaPrueba(nombre), false, nombre)
})

// --- Sección 3: estado final ---

const ev = (evento, fecha, motivo = null) => ({ evento, fecha_evento: fecha, motivo })

test('estado final: gana el último evento', () => {
  assert.equal(estadoFinal([ev('delivered', '2026-11-20T10:00:00Z'), ev('soft_bounce', '2026-11-20T11:00:00Z', 'mailbox full')]).estado, 'rebote_temporal')
  assert.equal(estadoFinal([ev('soft_bounce', '2026-11-20T10:00:00Z', 'x'), ev('delivered', '2026-11-20T11:00:00Z')]).estado, 'entregado')
  assert.equal(estadoFinal([ev('hard_bounce', '2026-11-20T10:00:00Z', 'user unknown')]).estado, 'rebote_permanente')
})

test('estado final: guarda el motivo del rebote final; entregado no tiene motivo', () => {
  const r = estadoFinal([ev('soft_bounce', '2026-11-20T09:00:00Z', 'primero'), ev('hard_bounce', '2026-11-20T10:00:00Z', 'final')])
  assert.equal(r.motivo, 'final')
  assert.equal(estadoFinal([ev('soft_bounce', '2026-11-20T09:00:00Z', 'x'), ev('delivered', '2026-11-20T10:00:00Z')]).motivo, null)
})

test('estado final: empate de resultados distintos → Sin confirmación; sin eventos → Sin confirmación', () => {
  const empate = estadoFinal([ev('delivered', '2026-11-20T10:00:00Z'), ev('hard_bounce', '2026-11-20T10:00:00Z', 'x')])
  assert.deepEqual([empate.estado, empate.empate, empate.sinEventos], ['sin_confirmacion', true, false])
  const vacio = estadoFinal([])
  assert.deepEqual([vacio.estado, vacio.sinEventos], ['sin_confirmacion', true])
  // aperturas y clics no cuentan para el estado final
  assert.equal(estadoFinal([ev('opened', '2026-11-20T12:00:00Z'), ev('click', '2026-11-20T12:01:00Z')]).sinEventos, true)
  // el mismo resultado repetido en la misma hora no es empate
  assert.equal(estadoFinal([ev('delivered', '2026-11-20T10:00:00Z'), ev('delivered', '2026-11-20T10:00:00Z')]).estado, 'entregado')
})

// --- Sección 4: grupos de rebote, CORREGIR / MANTENER y herencia de motivo ---

test('regla 1: Entregado o Sin confirmación → MANTENER sin grupo', () => {
  assert.equal(statusCorreo({ estado: 'entregado' }).status, 'MANTENER')
  assert.equal(statusCorreo({ estado: 'sin_confirmacion', motivo: 'user unknown' }).status, 'MANTENER')
  assert.equal(statusCorreo({ estado: 'sin_confirmacion', motivo: 'user unknown' }).grupo, null)
})

test('tabla de motivos 4.2: cada fila cae en su grupo (textos inventados)', () => {
  const casos = [
    // [texto de Brevo, motivo técnico, grupo]
    ['Unable to find MX of domain inventado.test', 'Dominio sin registros MX', 'dominio'],
    ['Invalid MX record for inventado.test', 'Dominio sin registros MX', 'dominio'],
    ['550 5.1.1 recipient rejected', 'Cuenta destinataria inexistente', 'no_existe'],
    ['User unknown in virtual table', 'Usuario desconocido', 'no_existe'],
    ['The account does not exist', 'Cuenta no encontrada', 'no_existe'],
    ['No such user here', 'Usuario inexistente', 'no_existe'],
    ['550 No mailbox by that name is currently available', 'Buzón no encontrado', 'no_existe'],
    ['Requested action not taken: mailbox unavailable', 'Buzón no disponible', 'no_existe'],
    ['550 5.5.0 Requested action not taken', 'Buzón no disponible', 'no_existe'],
    ['452 4.2.2 The email account is over quota', 'Buzón lleno', 'temporal'],
    ['552 5.2.2 Mailbox full', 'Buzón lleno', 'temporal'],
    ['Out of storage space', 'Buzón lleno', 'temporal'],
    ['OverQuota', 'Buzón lleno', 'temporal'],
    ['Over quota', 'Buzón lleno', 'temporal'],
    ['Connection timeout', 'Tiempo de espera agotado', 'temporal'],
    ['Operation timed out', 'Tiempo de espera agotado', 'temporal'],
    ['Message delivery failed', 'Fallo de entrega reportado', 'temporal'],
    ['421 4.4.1 Try again later', 'Rechazo temporal del servidor', 'temporal'],
    ['SMTP Authentication required', 'Servidor exige autenticación SMTP', 'bloqueo'],
    ['Not permitted to relay', 'Retransmisión SMTP no autorizada', 'bloqueo'],
    ['Access denied', 'Acceso denegado por servidor', 'bloqueo'],
    ['Message blocked by policy', 'Bloqueado por servidor', 'bloqueo'],
    ['550 5.5.1 OXSUS001 inventado', 'Bloqueo del servidor receptor', 'bloqueo'],
    ['550 5.4.1 Recipient address rejected: Access denied', 'Acceso denegado por servidor', 'bloqueo'],
    ['550 5.4.1 rejected by routing', 'Rechazo por política o ruta', 'bloqueo'],
    ['550 5.7.1 Rejected by policy', 'Rechazo por política o ruta', 'bloqueo'],
    ['Rejected as spam', 'Rechazo por filtro antispam', 'bloqueo'],
    ['hard bounce', 'Brevo no dio motivo', 'sin_motivo'],
    ['  Hard   Bounce ', 'Brevo no dio motivo', 'sin_motivo'],
    ['', 'Brevo no dio motivo', 'sin_motivo'],
    ['algo raro inventado', 'Motivo no reconocido', 'sin_motivo'],
  ]
  for (const [motivo, motivoTecnico, grupo] of casos) {
    for (const estado of ['rebote_temporal', 'rebote_permanente']) {
      const r = statusCorreo({ estado, motivo })
      assert.equal(r.motivoTecnico, motivoTecnico, motivo)
      assert.equal(r.grupo, grupo, `${motivo} (${estado})`)
      assert.equal(r.status, grupo === 'no_existe' || grupo === 'dominio' ? 'CORREGIR' : 'MANTENER', `${motivo} (${estado})`)
    }
  }
  assert.equal(grupoRebote('algo raro inventado').reconocido, false)
  assert.equal(grupoRebote('hard bounce').reconocido, true)
})

test('solo «Correo no existe» y «Dominio no existe» van a Correos por corregir', () => {
  assert.deepEqual(Object.entries(GRUPOS_REBOTE).filter(([, g]) => g.corregir).map(([id]) => id), ['no_existe', 'dominio'])
})

test('«no existe» gana aunque también diga «blocked»; dominio marcado temporal se explica', () => {
  assert.equal(statusCorreo({ estado: 'rebote_temporal', motivo: '550 5.1.1 user unknown; blocked' }).grupo, 'no_existe')
  const dom = statusCorreo({ estado: 'rebote_temporal', motivo: 'Unable to find MX of domain inventado.test' })
  assert.deepEqual([dom.status, dom.categoria], ['CORREGIR', 'Dominio no existe (Brevo lo marcó temporal)'])
  assert.equal(statusCorreo({ estado: 'rebote_permanente', motivo: 'Unable to find MX of domain inventado.test' }).categoria, 'Dominio no existe')
})

test('código SMTP y lo que dijo Brevo, sin correos, IP ni enlaces', () => {
  assert.equal(codigoSmtp('550 5.1.1 <ana@inventado.test>: user unknown'), '5.1.1')
  assert.equal(codigoSmtp('hard bounce'), null)
  const t = textoBrevo('550 5.1.1 <ana@inventado.test>: user unknown [10.1.2.3] https://inventado.test/ayuda')
  assert.equal(t, '550 5.1.1 <[correo]>: user unknown [[ip]]')
  assert.ok(!t.includes('@'))
  assert.equal(textoBrevo(''), null)
  assert.equal(textoBrevo('x'.repeat(300)).length, 110)
})

test('herencia: «hard bounce» toma el motivo del rebote anterior claro, con su fecha', () => {
  const ev = (campana_id, evento, fecha, motivo) => ({ campana_id, correo: 'Persona@Inventado.test', evento, fecha_evento: fecha, motivo })
  const todos = [
    ev(1, 'hard_bounce', '2026-11-11T10:00:00Z', '550 5.1.1 user unknown'),
    ev(2, 'soft_bounce', '2026-11-20T10:00:00Z', 'Mailbox full'),
    ev(3, 'hard_bounce', '2026-12-01T10:00:00Z', 'hard bounce'),
    ev(4, 'hard_bounce', '2026-11-01T10:00:00Z', 'hard bounce'),
  ]
  const indice = indiceMotivos(todos)
  assert.equal(motivoHeredado(indice, 'persona@inventado.test', Date.parse('2026-12-01T10:00:00Z')).motivo, 'Mailbox full', 'el más reciente anterior')
  assert.equal(motivoHeredado(indice, 'persona@inventado.test', Date.parse('2026-11-01T10:00:00Z')), null, 'nada anterior')
  // campaña 3: hereda «Buzón lleno» del 20/11 (temporal → MANTENER)
  const c3 = clasificarEnvio(todos.filter((e) => e.campana_id === 3), indice).s
  assert.deepEqual([c3.grupo, c3.motivoTecnico, c3.heredadoDe, c3.status], ['temporal', 'Buzón lleno', '2026-11-20T10:00:00.000Z', 'MANTENER'])
  // campaña 4: primer rebote, sin nada anterior → «Brevo no dio motivo»
  const c4 = clasificarEnvio(todos.filter((e) => e.campana_id === 4), indice).s
  assert.deepEqual([c4.grupo, c4.heredadoDe, c4.status], ['sin_motivo', null, 'MANTENER'])
  // herencia de un «no existe» → CORREGIR, con el código del rebote heredado
  const solo = [todos[0], ev(5, 'hard_bounce', '2026-11-12T10:00:00Z', 'hard bounce')]
  const c5 = clasificarEnvio([solo[1]], indiceMotivos(solo)).s
  assert.deepEqual([c5.grupo, c5.status, c5.codigo, c5.heredadoDe], ['no_existe', 'CORREGIR', '5.1.1', '2026-11-11T10:00:00.000Z'])
  // un motivo claro nunca hereda
  assert.equal(clasificarEnvio([todos[1]], indice).s.heredadoDe, null)
  assert.match(SIN_MOTIVO_EXPLICACION, /^Brevo no dio motivo \(el correo ya estaba bloqueado/)
})

test('ningún texto dice «Rechazo sin causa específica»', () => {
  for (const motivo of ['', 'hard bounce', 'algo raro', 'Message delivery failed', null]) {
    for (const estado of ['rebote_temporal', 'rebote_permanente']) assert.doesNotMatch(JSON.stringify(statusCorreo({ estado, motivo })), /sin causa/i)
  }
})

test('el motivo técnico nunca pasa de 5 palabras', () => {
  for (const motivo of ['Unable to find MX', '5.1.1', 'user unknown', 'does not exist', 'no such user', 'no mailbox by that name', 'mailbox unavailable',
    'timed out', 'mailbox full', 'smtp authentication', 'not permitted to relay', 'access denied', 'blocked', 'oxsus', '5.4.1', 'spam',
    'message delivery failed', '4.4.1', 'otro', '']) {
    for (const estado of ['rebote_temporal', 'rebote_permanente']) {
      const { motivoTecnico } = statusCorreo({ estado, motivo })
      assert.ok(motivoTecnico.split(/\s+/).length <= 5, motivoTecnico)
    }
  }
})

// --- Sección 5: apertura y clic ---

test('apertura: fecha gana; sin fecha y con automáticas → AUTOMÁTICA; nada → NO REGISTRADA', () => {
  assert.equal(estadoApertura({ conFecha: true, automaticas: 3 }), 'APERTURA REGISTRADA')
  assert.equal(estadoApertura({ conFecha: false, automaticas: 1 }), 'APERTURA AUTOMÁTICA')
  assert.equal(estadoApertura({}), 'NO REGISTRADA')
  assert.equal(estadoClic(2), 'CLIC REGISTRADO')
  assert.equal(estadoClic(0), 'SIN CLIC REGISTRADO')
})

// --- Sección 8: clasificación del cruce ---

test('clasificarCruce: varias empresas › cargo objetivo › otro cargo › posible por dominio › sin coincidencia', () => {
  const emp = (cargos) => ({ cargos })
  assert.equal(clasificarCruce({ clientes: [emp(['GG']), emp(['GF'])] }, 'GG'), 'varias')
  assert.equal(clasificarCruce({ clientes: [emp(['GG', 'GF'])] }, 'GF'), 'objetivo')
  assert.equal(clasificarCruce({ clientes: [emp(['GO'])] }, 'GG'), 'otro')
  assert.equal(clasificarCruce({ clientes: [emp(['GO'])] }, 'Sin clasificar'), 'otro')
  assert.equal(clasificarCruce({ clientes: [], posibles: [emp(['GG'])] }, 'GG'), 'posible')
  assert.equal(clasificarCruce({ clientes: [emp(['GG'])], posibles: [emp(['GG'])] }, 'GG'), 'objetivo', 'la exacta gana sobre la posible')
  assert.equal(clasificarCruce({}, 'GG'), 'sin')
  assert.deepEqual(Object.keys(CLASIFICACIONES), ['varias', 'objetivo', 'otro', 'posible', 'sin'])
})

// --- Sección 6: indicadores y semáforo ---

test('porcentaje: un decimal y null si se divide entre 0', () => {
  assert.equal(porcentaje(157, 169), 92.9)
  assert.equal(porcentaje(0, 10), 0)
  assert.equal(porcentaje(5, 0), null)
  assert.equal(porcentaje(5, undefined), null)
})

test('totales desde globalStats (números inventados) y tasas', () => {
  const t = totalesDesdeBrevo({ sent: 200, delivered: 180, softBounces: 12, hardBounces: 3, uniqueViews: 50, appleMppOpens: 9, clickers: 4, uniqueClicks: 6, unsubscriptions: 2, complaints: 1 })
  assert.equal(t.bajas, 2)
  assert.equal(t.quejas, 1)
  assert.equal(t.sinConfirmacion, 5)
  assert.equal(t.sinConfirmacionAjustado, false)
  assert.equal(t.aperturas, 50) // incluye automáticas
  assert.equal(t.aperturasApple, 9) // aparte, no se resta
  assert.equal(t.clics, 4)
  assert.deepEqual(tasas(t), { entrega: 90, reboteTemporal: 6, rebotePermanente: 1.5, apertura: 27.8, clic: 2.2 })
  const raro = totalesDesdeBrevo({ sent: 10, delivered: 9, softBounces: 3, hardBounces: 0 })
  assert.equal(raro.sinConfirmacion, 0)
  assert.equal(raro.sinConfirmacionAjustado, true)
  assert.deepEqual(tasas(totalesDesdeBrevo({})), { entrega: null, reboteTemporal: null, rebotePermanente: null, apertura: null, clic: null })
})

test('semáforo de entrega con números exactos: bordes 100, casi 100, 90 y casi 90', () => {
  assert.equal(semaforoEntrega(100, 100), 'verde')
  assert.equal(semaforoEntrega(9996, 10000), 'amarillo') // 99,96 % se vería «100,0 %» redondeado, pero no es verde
  assert.equal(semaforoEntrega(90, 100), 'amarillo')
  assert.equal(semaforoEntrega(899, 1000), 'rojo')
  assert.equal(semaforoEntrega(0, 10), 'rojo')
  assert.equal(semaforoEntrega(5, 0), null)
})
