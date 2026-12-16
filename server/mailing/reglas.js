/**
 * Canales de marketing · Mailing: reglas oficiales (docs/marketing/v2/MAILING.md, secciones 2 a 7).
 *
 * Solo cálculos: no se conecta a Brevo ni a Supabase. Lo usan las rutas del servidor de Mailing.
 * Cada función sigue una sección de MAILING.md; si la regla cambia allá, se cambia aquí y en las pruebas
 * (server/mailing/reglas.test.js).
 */

export const SIN_CLASIFICAR = 'Sin clasificar'
export const CARGOS = ['GG', 'GF', 'GO']
/** Envío dirigido a los tres cargos a la vez («… G.G.F.O»). Solo sugerido: a mano se elige uno de los tres. */
export const CARGOS_TODOS = 'GG+GF+GO'
/** Envío de la marca DATA RED a contactos que no son de la cartera (decisión de Keily, 16/12/2026): va aparte. */
export const CARGO_DATA_RED = 'DATA RED'

/** Mayúsculas y sin tildes, para comparar textos sin que importen acentos ni mayúsculas. */
export function normalizar(texto) {
  return String(texto ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase()
}

// --- Sección 2: cargo y sector desde el nombre de la campaña ---

/** Regla oficial: «código correlativo - cargo - sector - asunto» (ej. 001-GG-SEGURIDAD-Asunto). */
const REGLA_OFICIAL = /^\s*(\d+)\s*-\s*(GG|GF|GO)\s*-\s*([^-]+?)\s*-\s*(.+?)\s*$/

/** Formas viejas aceptadas (decisión de Keily, 23/11/2026). Todo lo demás queda «Sin clasificar». */
const FORMAS_VIEJAS = [
  { cargo: 'GG', patron: /\bGERENTE\s+GENERAL\b/ },
  { cargo: 'GF', patron: /\bGERENTE\s+(FINANCIERO|FINACIERO|DE\s+FINANZAS|FINANZAS)\b/ },
  { cargo: 'GO', patron: /\bGERENTE\s+(OPERATIVO|DE\s+OPERACIONES|OPERACIONES)\b/ },
  { cargo: 'GG', patron: /(^|[^A-Z0-9.])G\.\s?G(?![A-Z0-9])/ },
  { cargo: 'GF', patron: /(^|[^A-Z0-9.])G\.\s?F(?![A-Z0-9])/ },
  { cargo: 'GO', patron: /(^|[^A-Z0-9.])G\.\s?O(?![A-Z0-9])/ },
  { cargo: 'GG', patron: /-\s*GG\s*-/ },
  { cargo: 'GF', patron: /-\s*GF\s*-/ },
  { cargo: 'GO', patron: /-\s*GO\s*-/ },
]

/**
 * Cargo y sector sugeridos por el nombre.
 * - Si sigue la regla oficial: código, cargo y sector salen del nombre.
 * - Si no: el cargo se deduce de las formas viejas; si aparecen dos cargos distintos, no se adivina.
 * - El sector solo sale de la regla oficial.
 * @returns {{codigo: string|null, cargo: string|null, sector: string|null, sigueRegla: boolean}}
 */
export function cargoDesdeNombre(nombre) {
  const texto = normalizar(nombre).trim()
  const oficial = texto.match(REGLA_OFICIAL)
  if (oficial) return { codigo: oficial[1], cargo: oficial[2], sector: oficial[3].trim(), sigueRegla: true }
  if (/G\.\s?G\.\s?F\.\s?O(?![A-Z0-9])/.test(texto)) return { codigo: null, cargo: CARGOS_TODOS, sector: null, sigueRegla: false }
  const encontrados = new Set(FORMAS_VIEJAS.filter((f) => f.patron.test(texto)).map((f) => f.cargo))
  return { codigo: null, cargo: encontrados.size === 1 ? [...encontrados][0] : !encontrados.size && /\bDATA\s*RED\b/.test(texto) ? CARGO_DATA_RED : null, sector: null, sigueRegla: false }
}

/** Sección 7.1: lo elegido a mano gana sobre lo sugerido por el nombre; sin ninguno, «Sin clasificar». */
export function cargoFinal(manual, sugerido) {
  if (CARGOS.includes(manual)) return manual
  if (CARGOS.includes(sugerido) || sugerido === CARGOS_TODOS || sugerido === CARGO_DATA_RED) return sugerido
  return SIN_CLASIFICAR
}

// --- Sección 7: campañas de prueba (ocultas por defecto, con opción para verlas) ---

/**
 * Campaña de prueba (oculta por defecto). Decisión de Keily del 24/11/2026 (DECISIONES.md), sin importar mayúsculas ni
 * tildes y también en plural:
 *  - [VALIDACIÓN], [TEST] o [PRUEBA] ENTRE CORCHETES (por ejemplo «[VALIDACIÓN] Gerentes - Test Entregabilidad»), o
 *  - explícitamente de prueba: la palabra TEST o PRUEBA sola, o con número pegado («MARKETING TEST 1», «Prueba2»).
 * «Validación» SIN corchetes NO es prueba: «2da Campaña Validación - GG - Nov19» (77, 78 y 79) se envió a la base real.
 */
export function esCampanaPrueba(nombre) {
  const n = normalizar(nombre)
  return /\[\s*(VALIDACION(ES)?|TESTS?|PRUEBAS?)\s*\]/.test(n) || /\b(TESTS?|PRUEBAS?)\d*\b/.test(n)
}

// --- Sección 3: estado final de cada destinatario ---

export const ESTADOS = {
  entregado: 'Entregado',
  rebote_temporal: 'Rebote temporal',
  rebote_permanente: 'Rebote permanente',
  sin_confirmacion: 'Sin confirmación',
}

const RESULTADO_DE_EVENTO = { delivered: 'entregado', soft_bounce: 'rebote_temporal', hard_bounce: 'rebote_permanente' }

/**
 * Estado final: gana el último evento con fecha entre entrega, rebote temporal y rebote permanente.
 * Empate de resultados distintos en la misma fecha y hora → «Sin confirmación». Sin eventos → «Sin confirmación».
 * @param {Array<{evento: string, fecha_evento: string, motivo?: string|null}>} eventos  de UN destinatario y UNA campaña
 * @returns {{estado: string, motivo: string|null, sinEventos: boolean, empate: boolean}}
 */
export function estadoFinal(eventos = []) {
  const resultados = eventos
    .filter((e) => RESULTADO_DE_EVENTO[e.evento] && !Number.isNaN(Date.parse(e.fecha_evento)))
    .map((e) => ({ estado: RESULTADO_DE_EVENTO[e.evento], tiempo: Date.parse(e.fecha_evento), motivo: e.motivo ?? null }))
  if (!resultados.length) return { estado: 'sin_confirmacion', motivo: null, sinEventos: true, empate: false }
  const ultimo = Math.max(...resultados.map((r) => r.tiempo))
  const finales = resultados.filter((r) => r.tiempo === ultimo)
  if (new Set(finales.map((r) => r.estado)).size > 1) return { estado: 'sin_confirmacion', motivo: null, sinEventos: false, empate: true }
  const final = finales[0]
  return { estado: final.estado, motivo: final.estado === 'entregado' ? null : final.motivo, sinEventos: false, empate: false }
}

// --- Sección 4: grupo del rebote, Status de correo (CORREGIR / MANTENER) y motivo técnico ---

/**
 * Los 5 grupos de rebote (decisión de Keily, 15/12/2026). Solo «Correo no existe» y «Dominio no existe» van a
 * «Correos por corregir»; los demás se muestran aparte porque no prueban que la dirección esté mal escrita.
 */
export const GRUPOS_REBOTE = {
  no_existe: { etiqueta: 'Correo no existe', corregir: true, que: 'Pedir al cliente el correo correcto' },
  dominio: { etiqueta: 'Dominio no existe', corregir: true, que: 'Confirmar con el cliente lo que va después de la @' },
  temporal: { etiqueta: 'Temporal', corregir: false, que: 'Reintentar: buzón lleno o servidor sin respuesta' },
  bloqueo: { etiqueta: 'Bloqueado por filtro o política', corregir: false, que: 'Revisar el envío: filtros, autenticación y reputación' },
  sin_motivo: { etiqueta: 'Brevo no dio motivo', corregir: false, que: 'Revisar a mano' },
}
/** Texto cuando Brevo solo dice «hard bounce» y la persona no tiene un rebote anterior con motivo claro. */
export const SIN_MOTIVO_EXPLICACION = 'Brevo no dio motivo (el correo ya estaba bloqueado por rebotes anteriores)'

/** Tabla 4.2, en orden: gana la primera fila que se cumple (dominio → no existe → bloqueo → temporal). */
const TABLA_MOTIVOS = [
  { patron: /UNABLE TO FIND MX|INVALID MX/, motivo: 'Dominio sin registros MX', grupo: 'dominio' },
  { patron: /\b5\.1\.1\b/, motivo: 'Cuenta destinataria inexistente', grupo: 'no_existe' },
  { patron: /USER UNKNOWN/, motivo: 'Usuario desconocido', grupo: 'no_existe' },
  { patron: /DOES NOT EXIST/, motivo: 'Cuenta no encontrada', grupo: 'no_existe' },
  { patron: /NO SUCH USER/, motivo: 'Usuario inexistente', grupo: 'no_existe' },
  { patron: /NO MAILBOX/, motivo: 'Buzón no encontrado', grupo: 'no_existe' },
  { patron: /MAILBOX UNAVAILABLE|\b5\.5\.0\b/, motivo: 'Buzón no disponible', grupo: 'no_existe' },
  { patron: /SMTP AUTHENTICATION|AUTHENTICATION REQUIRED/, motivo: 'Servidor exige autenticación SMTP', grupo: 'bloqueo' },
  { patron: /RELAY/, motivo: 'Retransmisión SMTP no autorizada', grupo: 'bloqueo' },
  { patron: /ACCESS DENIED/, motivo: 'Acceso denegado por servidor', grupo: 'bloqueo' },
  { patron: /BLOCKED/, motivo: 'Bloqueado por servidor', grupo: 'bloqueo' },
  { patron: /OXSUS|\b5\.5\.1\b/, motivo: 'Bloqueo del servidor receptor', grupo: 'bloqueo' },
  { patron: /SPAM/, motivo: 'Rechazo por filtro antispam', grupo: 'bloqueo' },
  { patron: /\b5\.4\.1\b|POLICY|\b5\.7\.\d+\b|AUTHENTICATION/, motivo: 'Rechazo por política o ruta', grupo: 'bloqueo' },
  { patron: /\b[45]\.2\.2\b|OUT OF STORAGE|OVER ?QUOTA|MAILBOX FULL/, motivo: 'Buzón lleno', grupo: 'temporal' },
  { patron: /TIMEOUT|TIMED OUT/, motivo: 'Tiempo de espera agotado', grupo: 'temporal' },
  { patron: /MESSAGE DELIVERY FAILED/, motivo: 'Fallo de entrega reportado', grupo: 'temporal' },
  { patron: /\b4\.\d{1,3}\.\d{1,3}\b|SYNTAX ERROR|\b5\.5\.2\b/, motivo: 'Rechazo temporal del servidor', grupo: 'temporal' },
]

/**
 * Grupo y motivo técnico de un texto de rebote de Brevo.
 * Vacío o solo «hard bounce» → sin_motivo «Brevo no dio motivo». Texto que no reconoce ninguna fila → sin_motivo
 * «Motivo no reconocido» (hoy no hay ninguno; si aparece, se revisa y se agrega a la tabla).
 * @returns {{grupo: string, motivo: string, reconocido: boolean}}
 */
export function grupoRebote(motivo) {
  const texto = normalizar(motivo).replace(/\s+/g, ' ').trim()
  if (!texto || texto === 'HARD BOUNCE' || texto === 'SOFT BOUNCE') return { grupo: 'sin_motivo', motivo: 'Brevo no dio motivo', reconocido: true }
  const fila = TABLA_MOTIVOS.find((m) => m.patron.test(texto))
  return fila ? { grupo: fila.grupo, motivo: fila.motivo, reconocido: true } : { grupo: 'sin_motivo', motivo: 'Motivo no reconocido', reconocido: false }
}

/** Código SMTP del texto de Brevo (ej. «5.1.1»), o null. */
export function codigoSmtp(motivo) {
  return String(motivo ?? '').match(/\b([245]\.\d{1,3}\.\d{1,3})\b/)?.[1] ?? null
}

/**
 * Lo que dijo Brevo, corto y sin datos personales: correos → [correo], IP → [ip], enlaces fuera. Máximo 110 letras.
 * (Decisión de Keily, 15/12/2026: mostrar lo que dijo Brevo; antes nunca se devolvía el texto.)
 */
export function textoBrevo(motivo) {
  const limpio = String(motivo ?? '')
    .replace(/[^\s@<>()[\]"';:,]+@[^\s@<>()[\]"';:,]+/g, '[correo]')
    .replace(/https?:\/\/\S+/gi, '')
    .replace(/\b\d{1,3}(?:\.\d{1,3}){3}\b/g, '[ip]')
    .replace(/\s+/g, ' ')
    .trim()
  if (!limpio) return null
  return limpio.length > 110 ? `${limpio.slice(0, 109).trimEnd()}…` : limpio
}

const TIPO_REBOTE = new Set(['soft_bounce', 'hard_bounce'])

/**
 * Herencia de motivo: por cada correo, sus rebotes CON motivo claro (todo menos «Brevo no dio motivo»), en orden.
 * Se arma con TODOS los eventos (todas las campañas), para que un «hard bounce» pueda heredar de una campaña anterior.
 * @returns {Map<string, Array<{tiempo: number, motivo: string}>>}
 */
export function indiceMotivos(eventos = []) {
  const indice = new Map()
  for (const e of eventos) {
    if (!TIPO_REBOTE.has(e.evento)) continue
    const tiempo = Date.parse(e.fecha_evento)
    if (!Number.isFinite(tiempo) || grupoRebote(e.motivo).grupo === 'sin_motivo') continue
    const clave = String(e.correo ?? '').trim().toLowerCase()
    const lista = indice.get(clave) ?? []
    lista.push({ tiempo, motivo: e.motivo })
    indice.set(clave, lista)
  }
  for (const lista of indice.values()) lista.sort((a, b) => a.tiempo - b.tiempo)
  return indice
}

/** El rebote con motivo claro más reciente ANTERIOR a «tiempo», o null. */
export function motivoHeredado(indice, correo, tiempo) {
  const lista = indice?.get(String(correo ?? '').trim().toLowerCase())
  if (!lista || !Number.isFinite(tiempo)) return null
  let elegido = null
  for (const r of lista) {
    if (r.tiempo < tiempo) elegido = r
    else break
  }
  return elegido
}

/**
 * Status de correo (reglas 4.1, en orden).
 * 1. Entregado o Sin confirmación → MANTENER, sin motivo.
 * 2. Rebote: grupo según la tabla. CORREGIR solo si el grupo es «Correo no existe» o «Dominio no existe»
 *    (aunque Brevo lo haya marcado temporal: se muestra «Dominio no existe (Brevo lo marcó temporal)»).
 * 3. «Brevo no dio motivo» con un rebote anterior claro (heredado) → toma el grupo y motivo de ese rebote.
 * @param {{estado: string, motivo?: string|null}} final  resultado de estadoFinal
 * @param {{motivo: string, tiempo: number}|null} [heredado]  de motivoHeredado
 * @returns {{status: 'CORREGIR'|'MANTENER', motivoTecnico: string|null, categoria: string|null, grupo: string|null,
 *   codigo: string|null, motivoBrevo: string|null, heredadoDe: string|null}}
 */
export function statusCorreo({ estado, motivo }, heredado = null) {
  const vacio = { status: 'MANTENER', motivoTecnico: null, categoria: null, grupo: null, codigo: null, motivoBrevo: null, heredadoDe: null }
  if (estado !== 'rebote_temporal' && estado !== 'rebote_permanente') return vacio
  let r = grupoRebote(motivo)
  let texto = motivo
  let heredadoDe = null
  if (r.grupo === 'sin_motivo' && heredado) {
    r = grupoRebote(heredado.motivo)
    texto = heredado.motivo
    heredadoDe = new Date(heredado.tiempo).toISOString()
  }
  const g = GRUPOS_REBOTE[r.grupo]
  const categoria = r.grupo === 'dominio' && estado === 'rebote_temporal' && !heredadoDe ? 'Dominio no existe (Brevo lo marcó temporal)' : g.etiqueta
  return {
    status: g.corregir ? 'CORREGIR' : 'MANTENER',
    motivoTecnico: r.motivo,
    categoria,
    grupo: r.grupo,
    codigo: codigoSmtp(texto),
    motivoBrevo: textoBrevo(texto),
    heredadoDe,
  }
}

/**
 * Estado final + status de UN destinatario en UNA campaña, con herencia de motivo.
 * indice = indiceMotivos de TODOS los eventos (si no se da, se arma solo con estos).
 */
export function clasificarEnvio(eventos = [], indice = indiceMotivos(eventos)) {
  const final = estadoFinal(eventos)
  let heredado = null
  if (final.estado === 'rebote_temporal' || final.estado === 'rebote_permanente') {
    const tipo = final.estado === 'rebote_temporal' ? 'soft_bounce' : 'hard_bounce'
    const tiempo = Math.max(...eventos.filter((e) => e.evento === tipo).map((e) => Date.parse(e.fecha_evento)).filter(Number.isFinite))
    heredado = motivoHeredado(indice, eventos[0]?.correo, tiempo)
  }
  return { final, s: statusCorreo(final, heredado) }
}

// --- Sección 5: apertura y clic de cada destinatario ---

/** Con fecha de apertura gana REGISTRADA; sin fecha pero con aperturas automáticas de Apple, AUTOMÁTICA. */
export function estadoApertura({ conFecha = false, automaticas = 0 } = {}) {
  if (conFecha) return 'APERTURA REGISTRADA'
  if (Number(automaticas) > 0) return 'APERTURA AUTOMÁTICA'
  return 'NO REGISTRADA'
}

export function estadoClic(clics = 0) {
  return Number(clics) > 0 ? 'CLIC REGISTRADO' : 'SIN CLIC REGISTRADO'
}

// --- Sección 8: clasificación del cruce con Cumplimiento de Clientes ---

export const CLASIFICACIONES = {
  varias: 'Contacto relacionado con varias empresas',
  objetivo: 'Identificado en cargo objetivo',
  otro: 'Identificado en otro cargo',
  posible: 'Posible cliente (por dominio)',
  sin: 'Sin coincidencia en base de clientes',
}

/**
 * Una sola clasificación por correo, por prioridad: varias empresas › cargo objetivo › otro cargo. Si no hay
 * coincidencia exacta pero sí por dominio, «posible» (nunca se mezcla con una exacta). Si nada, «sin».
 * @param {{clientes?: Array<{cargos: string[]}>, posibles?: any[]}} cruce  resultado del cruce de UN correo
 * @param {string} cargoObjetivo  cargo de la campaña (GG / GF / GO / Sin clasificar)
 */
export function clasificarCruce({ clientes = [], posibles = [] } = {}, cargoObjetivo) {
  if (clientes.length > 1) return 'varias'
  if (clientes.length === 1) return (cargoObjetivo === CARGOS_TODOS ? CARGOS : [cargoObjetivo]).some((c) => clientes[0].cargos?.includes(c)) ? 'objetivo' : 'otro'
  if (posibles.length) return 'posible'
  return 'sin'
}

// --- Sección 6: indicadores y semáforo ---

/** Porcentaje con un decimal; null si el divisor es 0 (no se inventa un 0 %). */
export function porcentaje(parte, total) {
  const p = Number(parte), t = Number(total)
  if (!Number.isFinite(p) || !Number.isFinite(t) || t <= 0) return null
  return Math.round((p / t) * 1000) / 10
}

/**
 * Totales de una campaña desde globalStats de Brevo (campañas viejas: solo hay totales).
 * - Aperturas: uniqueViews = «Aperturas» de la pantalla de Brevo, que INCLUYE las automáticas (confirmado por Keily
 *   con la campaña 74, 23/11/2026). Apple MPP (appleMppOpens) se muestra aparte; no se resta uno del otro.
 *   La apertura registrada (sin automáticas) solo existe con el detalle por persona (webhook o carga inicial).
 * - Clic: clickers (destinatarios que hicieron clic).
 * - Sin confirmación = enviados − entregados − rebotes; si da negativo queda en 0 y se avisa.
 */
export function totalesDesdeBrevo(g = {}) {
  const n = (v) => (Number.isFinite(Number(v)) && Number(v) > 0 ? Number(v) : 0)
  const enviados = n(g.sent), entregados = n(g.delivered), reboteTemporal = n(g.softBounces), rebotePermanente = n(g.hardBounces)
  const resto = enviados - entregados - reboteTemporal - rebotePermanente
  return {
    enviados, entregados, reboteTemporal, rebotePermanente,
    sinConfirmacion: Math.max(0, resto),
    sinConfirmacionAjustado: resto < 0,
    aperturas: n(g.uniqueViews), // «Aperturas (incluye automáticas)»
    aperturasApple: n(g.appleMppOpens), // «Apple MPP», aparte

    clics: n(g.clickers),
    bajas: n(g.unsubscriptions),
    quejas: n(g.complaints), // marcado como spam por el destinatario
  }
}

/** Sección 6: tasas sobre enviados (entrega y rebotes) y sobre entregados (apertura y clic). */
export function tasas(t) {
  return {
    entrega: porcentaje(t.entregados, t.enviados),
    reboteTemporal: porcentaje(t.reboteTemporal, t.enviados),
    rebotePermanente: porcentaje(t.rebotePermanente, t.enviados),
    apertura: porcentaje(t.aperturas, t.entregados),
    clic: porcentaje(t.clics, t.entregados),
  }
}

/**
 * Semáforo de la tasa de entrega: 100 % verde · 90 % a menos de 100 % amarillo · menos de 90 % rojo.
 * Se calcula con los números exactos (no con el porcentaje redondeado): 9 996 de 10 000 es amarillo, no verde.
 */
export function semaforoEntrega(entregados, enviados) {
  const e = Number(entregados), t = Number(enviados)
  if (!Number.isFinite(e) || !Number.isFinite(t) || t <= 0) return null
  if (e >= t) return 'verde'
  if (e * 10 >= t * 9) return 'amarillo'
  return 'rojo'
}
