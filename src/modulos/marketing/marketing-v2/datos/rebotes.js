// Canales de marketing · Mailing · rebotes POR PERSONA (decisión de Keily, 15/12/2026; MAILING.md sección 4).
// Brevo cuenta rebotes por envío: si una persona rebota en 5 campañas, son 5 rebotes. Aquí cada persona (correo)
// cuenta UNA vez: «Personas con rebote», el listado de «Correos por corregir» (una fila por correo) y los «Otros
// rebotes» (temporales, bloqueados y sin motivo), que no son correos mal escritos.
// Solo cálculos con las filas de /api/marketing/mailing/detalle (correo + campaña); no cambia los totales de Brevo.
// Desde el 15/12/2026 también los ESTADOS (pendiente, avisado, corregido, confirmado, quitado) con «correccion»,
// que el servidor calcula leyendo el Store (server/mailing/corregidos.js).
import { avisoVencido, venceAviso } from './diasHabiles.js'
import { empresasDe } from './calculos.js'
import { HORAS_PLAZO } from './plazo.js'

/** Los 5 grupos (mismos ids que server/mailing/reglas.js → GRUPOS_REBOTE). */
export const GRUPOS = {
  no_existe: { etiqueta: 'Correo no existe', icono: '✉', tono: 'rojo', corregir: true },
  dominio: { etiqueta: 'Dominio no existe', icono: '🌐', tono: 'ambar', corregir: true },
  temporal: { etiqueta: 'Temporal', icono: '⏳', tono: 'azul', corregir: false, que: 'Reintentar en el próximo envío: buzón lleno o servidor sin respuesta. No hace falta corregir el correo.' },
  bloqueo: { etiqueta: 'Bloqueado por filtro', icono: '🛡', tono: 'morado', corregir: false, que: 'Revisar el envío (filtros, autenticación y reputación del remitente). El correo puede estar bien escrito.' },
  sin_motivo: { etiqueta: 'Brevo no dio motivo', icono: '?', tono: 'gris', corregir: false, que: 'Revisar a mano: Brevo solo dijo «hard bounce» y la persona no tiene un rebote anterior con motivo.' },
}
export const OTROS = ['temporal', 'bloqueo', 'sin_motivo']
export const SIN_MOTIVO_EXPLICACION = 'Brevo no dio motivo (el correo ya estaba bloqueado por rebotes anteriores)'
/** Desde cuántas campañas con rebote se marca en rojo y el aviso dice «Urgente». */
export const MUCHAS_CAMPANAS = 3

const esRebote = (f) => f.estado === 'rebote_temporal' || f.estado === 'rebote_permanente'
const clave = (correo) => String(correo ?? '').trim().toLowerCase()
const DIA_MES = new Intl.DateTimeFormat('en-US', { day: 'numeric', month: 'numeric', timeZone: 'America/Guatemala' })
/** «01/12» (día/mes, hora de Guatemala) o «—». */
export function diaMes(iso) {
  const t = Date.parse(iso)
  if (!Number.isFinite(t)) return '—'
  const p = Object.fromEntries(DIA_MES.formatToParts(new Date(t)).map((x) => [x.type, x.value]))
  return `${p.day.padStart(2, '0')}/${p.month.padStart(2, '0')}`
}

/**
 * Una fila por persona (correo) con rebote. El motivo sale de:
 *  - si tiene algún envío CORREGIR: el más reciente de esos (va a «Correos por corregir»);
 *  - si no: su rebote más reciente (va a «Otros rebotes»).
 * campanas = campañas con rebote de esa persona (todas, no solo las CORREGIR), de la más reciente a la más vieja.
 */
export function personasConRebote(filas = []) {
  const porCorreo = new Map()
  for (const f of filas) {
    if (!esRebote(f)) continue
    const k = clave(f.correo)
    const lista = porCorreo.get(k) ?? []
    lista.push(f)
    porCorreo.set(k, lista)
  }
  const reciente = (a, b) => String(b.fechaRebote ?? '').localeCompare(String(a.fechaRebote ?? '')) || b.campana_id - a.campana_id
  return [...porCorreo.values()].map((lista) => {
    const orden = [...lista].sort(reciente)
    const base = orden.find((f) => f.status === 'CORREGIR') ?? orden[0]
    const campanas = [...new Set(orden.map((f) => f.campana_id))]
    return {
      correo: base.correo,
      grupo: base.grupo ?? 'sin_motivo',
      corregir: base.status === 'CORREGIR',
      motivoTecnico: base.motivoTecnico ?? null,
      categoria: base.categoria ?? null,
      codigo: base.codigo ?? null,
      motivoBrevo: base.motivoBrevo ?? null,
      heredadoDe: base.heredadoDe ?? null,
      estadoTexto: base.estadoTexto,
      campanas,
      nCampanas: campanas.length,
      ultimo: { fecha: orden[0].fechaRebote, campana_id: orden[0].campana_id },
      clientes: base.clientes ?? null,
      posibles: base.posibles ?? null,
      // ¿Ya se corrigió en el Store? (server/mailing/corregidos.js) — igual en todas las filas del correo.
      correccion: lista.find((f) => f.correccion)?.correccion ?? null,
      filas: orden,
    }
  })
}

/** Orden del listado: más campañas con rebote primero; luego el rebote más reciente; luego el correo. */
export const ordenPersonas = (a, b) => b.nCampanas - a.nCampanas
  || String(b.ultimo.fecha ?? '').localeCompare(String(a.ultimo.fecha ?? '')) || a.correo.localeCompare(b.correo)

/**
 * Todo lo de la pestaña con las filas de las campañas filtradas.
 * rebotes = envíos con rebote (correo + campaña) en el detalle; los totales oficiales siguen siendo los de Brevo.
 */
export function resumenRebotes(filas = []) {
  const personas = personasConRebote(filas)
  // Los corregidos (y confirmados) en el Store salen de «por corregir»; los «quitados» siguen (para revisar).
  const porCorregir = personas.filter((p) => p.corregir && !p.correccion?.cerrado).sort(ordenPersonas)
  const corregidos = personas.filter((p) => p.corregir && p.correccion?.cerrado && ['corregido', 'confirmado'].includes(p.correccion.estado))
    .sort((a, b) => String(b.correccion.fecha ?? '').localeCompare(String(a.correccion.fecha ?? '')) || a.correo.localeCompare(b.correo))
  const otros = Object.fromEntries(OTROS.map((g) => [g, personas.filter((p) => !p.corregir && p.grupo === g).sort(ordenPersonas)]))
  return {
    personas: personas.length,
    rebotes: filas.filter(esRebote).length,
    tresOMas: personas.filter((p) => p.nCampanas >= MUCHAS_CAMPANAS).length,
    porCorregir,
    noExiste: porCorregir.filter((p) => p.grupo === 'no_existe').length,
    dominio: porCorregir.filter((p) => p.grupo === 'dominio').length,
    corregidos,
    otros,
  }
}

// ---------------- Estados de un correo por corregir (15/12/2026) ----------------

/** Horas de plazo desde el aviso (datos/plazo.js): después, «Pendiente +N h». */
export const HORAS_PLAZO_AVISO = HORAS_PLAZO
export const ESTADOS = {
  pendiente: { etiqueta: 'Pendiente', icono: '🔴', tono: 'rojo' },
  avisado: { etiqueta: 'Avisado', icono: '🟡', tono: 'ambar' },
  corregido: { etiqueta: 'Corregido', icono: '🟢', tono: 'verde' },
  confirmado: { etiqueta: 'Confirmado', icono: '✅', tono: 'verde' },
  quitado: { etiqueta: 'Quitado', icono: '⚪', tono: 'gris' },
}

/** {ejecutivo: [{fecha, correos}]} (avisos marcados o enviados) → Map correo → fecha del último aviso. */
export function avisadosDe(avisos = {}) {
  const m = new Map()
  for (const lista of Object.values(avisos ?? {})) for (const h of lista ?? []) for (const correo of h.correos ?? []) {
    const k = clave(correo)
    if (!m.has(k) || String(h.fecha) > String(m.get(k))) m.set(k, h.fecha)
  }
  return m
}

/**
 * Estado de una persona: corregido / confirmado (ya cambió en el Store), quitado (se borró sin poner otro),
 * avisado (aviso hace menos de HORAS_PLAZO) o pendiente (con «+N h» si el aviso ya venció).
 * @returns {{clave: string, fecha?: string, vencido?: boolean, campana?: number, nota?: string|null}}
 */
export function estadoPersona(p, avisados = new Map(), ahora = Date.now()) {
  const c = p.correccion
  if (c?.cerrado && c.estado === 'confirmado') return { clave: 'confirmado', fecha: c.fecha, campana: c.confirmacion?.campana_id ?? null }
  if (c?.cerrado && c.estado === 'corregido') return { clave: 'corregido', fecha: c.fecha }
  if (c?.estado === 'quitado') return { clave: 'quitado', fecha: c.fecha, nota: 'Se borró el correo en el Store y no se puso otro.' }
  const nota = c?.estado === 'nuevo_reboto' ? `Se cambió por ${c.nuevo} el ${diaMes(c.fecha)}, pero el correo nuevo también rebotó.` : null
  const aviso = avisados.get(clave(p.correo))
  if (aviso) {
    const vencido = avisoVencido(aviso, ahora, p.empresas?.[0]?.pais) // 1 día hábil (18/12/2026)
    return vencido ? { clave: 'pendiente', vencido: true, avisado: aviso, nota } : { clave: 'avisado', fecha: aviso, nota }
  }
  return { clave: 'pendiente', nota }
}

/** «Pendiente +24 h», «Avisado 15/12», «Corregido 16/12», «Confirmado (#123)», «Quitado 10/12». */
export function textoEstado(e) {
  const base = ESTADOS[e.clave]?.etiqueta ?? '—'
  if (e.clave === 'pendiente') return e.vencido ? `${base} +${HORAS_PLAZO_AVISO} h` : base
  if (e.clave === 'confirmado') return e.campana ? `${base} (#${e.campana})` : base
  return e.fecha ? `${base} ${diaMes(e.fecha)}` : base
}

/** Botones del listado: qué estados entran en cada uno. */
export const FILTROS_ESTADO = [
  { id: 'pendientes', etiqueta: 'Pendientes', icono: '🔴', claves: ['pendiente', 'quitado'] },
  { id: 'avisados', etiqueta: 'Avisados', icono: '🟡', claves: ['avisado'] },
  { id: 'corregidos', etiqueta: 'Corregidos', icono: '🟢', claves: ['corregido'] },
  { id: 'confirmados', etiqueta: 'Confirmados', icono: '✅', claves: ['confirmado'] },
  { id: 'todos', etiqueta: 'Todos', icono: '', claves: null },
]

const MES = new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', timeZone: 'America/Guatemala' })
/** «2026-12» (mes de Guatemala) o ''. */
export const mesGuatemala = (iso) => { const t = Date.parse(iso); return Number.isFinite(t) ? MES.format(new Date(t)).slice(0, 7) : '' }

/** Conteos de corregidos: total, este mes (Guatemala), por actualizar en Brevo y confirmados. */
export function cuentasCorregidos(corregidos = [], ahora = Date.now()) {
  const mes = mesGuatemala(new Date(ahora).toISOString())
  return {
    total: corregidos.length,
    esteMes: corregidos.filter((p) => mesGuatemala(p.correccion?.fecha) === mes).length,
    porActualizar: corregidos.filter((p) => p.correccion?.estado === 'corregido').length,
    confirmados: corregidos.filter((p) => p.correccion?.estado === 'confirmado').length,
  }
}

/** Corregidos de un ejecutivo: el del cambio en el historial del Store o el del cliente en la cartera. */
export const corregidosDe = (corregidos = [], ejecutivo = '') => corregidos.filter((p) => p.correccion?.ejecutivo === ejecutivo
  || empresasDe(p).empresas.some((e) => (e.ejecutivo || SIN_EJECUTIVO) === ejecutivo))

/** Columnas de la «lista para Brevo» (CSV): correo viejo, correo nuevo, cliente, cargo, ejecutivo y fecha. */
export const COLUMNAS_BREVO = [
  { label: 'Correo viejo', valor: (p) => p.correo },
  { label: 'Correo nuevo', valor: (p) => (p.correccion?.nuevos ?? []).join(' / ') },
  { label: 'Cliente', valor: (p) => p.correccion?.cliente ?? '' },
  { label: 'Código', valor: (p) => p.correccion?.codigo ?? '' },
  { label: 'País', valor: (p) => p.correccion?.pais ?? '' },
  { label: 'Cargo', valor: (p) => p.correccion?.cargo ?? '' },
  { label: 'Ejecutivo', valor: (p) => p.correccion?.ejecutivo ?? '' },
  { label: 'Fecha de corrección', valor: (p) => String(p.correccion?.fecha ?? '').slice(0, 10) },
  { label: 'Estado', valor: (p) => (p.correccion?.estado === 'confirmado' ? 'Confirmado (ya llega)' : 'Por actualizar en Brevo') },
]

/** Qué se muestra debajo de la etiqueta del motivo. */
export function textoMotivo(p) {
  if (p.heredadoDe) return `según su rebote del ${diaMes(p.heredadoDe)}${p.codigo ? ` (${p.codigo})` : ''}`
  if (p.grupo === 'sin_motivo') return p.motivoTecnico === 'Motivo no reconocido' ? `Motivo no reconocido: «${p.motivoBrevo ?? ''}»` : SIN_MOTIVO_EXPLICACION
  return p.motivoBrevo ? `Brevo: «${p.motivoBrevo}»` : p.motivoTecnico ?? '—'
}

/** Etiqueta del motivo («Dominio no existe (Brevo lo marcó temporal)» incluido). */
export const etiquetaMotivo = (p) => p.categoria ?? GRUPOS[p.grupo]?.etiqueta ?? '—'

/** Países de la persona (de sus empresas exactas o posibles). */
export const paisesDe = (p) => [...new Set(empresasDe(p).empresas.map((e) => e.pais).filter(Boolean))]

/** Filtro del listado: '' | 'no_existe' | 'dominio' | 'GT' | 'SV', más el buscador. */
export function filtrarPersonas(personas = [], { chip = '', texto = '' } = {}, campanaDe = () => null) {
  const q = normalizar(texto)
  return personas.filter((p) => {
    if (chip === 'no_existe' || chip === 'dominio') { if (p.grupo !== chip) return false }
    else if (chip && !paisesDe(p).includes(chip)) return false
    if (!q) return true
    const empresas = empresasDe(p).empresas.map((e) => `${e.cliente} ${e.codigo} ${e.ejecutivo}`).join(' ')
    const campanas = p.campanas.map((id) => `${id} ${campanaDe(id)?.asunto ?? ''} ${campanaDe(id)?.nombre ?? ''}`).join(' ')
    return normalizar(`${p.correo} ${empresas} ${campanas}`).includes(q)
  })
}
const normalizar = (t) => String(t ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()

export const SIN_EJECUTIVO = 'Sin ejecutivo asignado'

/**
 * Grupos por ejecutivo con las PERSONAS por corregir (cada correo una vez por ejecutivo).
 * tipo: 'exacta' (el correo está en la cartera) | 'posible' (solo coincide el dominio) | 'sin' (no se identificó).
 * Cada persona lleva «empresas»: solo las de ESE ejecutivo (para agrupar por cliente en la ventana y en el aviso).
 */
export function ejecutivosConPersonas(personas = []) {
  const mapas = { exacta: new Map(), posible: new Map() }
  const sin = []
  for (const p of personas) {
    const { tipo, empresas } = empresasDe(p)
    if (tipo === 'sin') { sin.push({ ...p, empresas: [] }); continue }
    const porEjecutivo = new Map()
    for (const e of empresas) {
      const nombre = e.ejecutivo || SIN_EJECUTIVO
      porEjecutivo.set(nombre, [...(porEjecutivo.get(nombre) ?? []), e])
    }
    for (const [nombre, suyas] of porEjecutivo) {
      const g = mapas[tipo].get(nombre) ?? { personas: [], correoEjecutivo: '', paises: new Set() }
      g.personas.push({ ...p, empresas: suyas })
      for (const e of suyas) { if (!g.correoEjecutivo && e.correoEjecutivo) g.correoEjecutivo = e.correoEjecutivo; if (e.pais) g.paises.add(e.pais) }
      mapas[tipo].set(nombre, g)
    }
  }
  const armar = (tipo, ejecutivo, g) => {
    const lista = [...g.personas].sort(ordenPersonas)
    return {
      clave: `${tipo}|${ejecutivo}`, tipo, ejecutivo, correoEjecutivo: g.correoEjecutivo ?? '', paises: [...(g.paises ?? [])].sort(),
      personas: lista,
      // Su única tarjeta (exacta o posible): en ella cuentan TODOS sus corregidos.
      unica: tipo !== 'sin' && !(mapas.exacta.has(ejecutivo) && mapas.posible.has(ejecutivo)),
      noExiste: lista.filter((p) => p.grupo === 'no_existe').length,
      dominio: lista.filter((p) => p.grupo === 'dominio').length,
      campanas: new Set(lista.flatMap((p) => p.campanas)).size,
      clientes: new Set(lista.flatMap((p) => p.empresas.map((e) => `${e.pais}|${e.codigo}`))).size,
    }
  }
  const lista = (tipo) => [...mapas[tipo]].map(([nombre, g]) => armar(tipo, nombre, g))
    .sort((a, b) => b.personas.length - a.personas.length || a.ejecutivo.localeCompare(b.ejecutivo, 'es'))
  return { exacta: lista('exacta'), posible: lista('posible'), sin: sin.length ? [armar('sin', SIN_EJECUTIVO, { personas: sin })] : [] }
}

// ---------------- Cumplimiento por ejecutivo (16/12/2026) ----------------

/** Corregidos que le tocan a la tarjeta g (cada corregido cuenta en una sola tarjeta del ejecutivo). */
function corregidosDelGrupo(g, corregidos = []) {
  if (g.tipo === 'sin') return corregidos.filter((p) => empresasDe(p).tipo === 'sin' && !p.correccion?.ejecutivo)
  if (g.tipo === 'aldia' || g.unica) return corregidosDe(corregidos, g.ejecutivo)
  return corregidosDe(corregidos, g.ejecutivo).filter((p) => (g.tipo === 'posible'
    ? empresasDe(p).tipo === 'posible' && !p.correccion?.ejecutivo
    : empresasDe(p).tipo !== 'posible' || Boolean(p.correccion?.ejecutivo)))
}

/**
 * Cumplimiento = corregidos ÷ (corregidos + pendientes + avisados). Los «quitados» no cuentan como corregidos (ni
 * entran en la base). «a tiempo» (corregido dentro del plazo desde el aviso) solo si hay registro de aviso de esos
 * correos; si no, queda null (no se inventa).
 * @returns {{corregidos: number, abiertos: number, total: number, porcentaje: number|null, tono: string, aTiempo: number|null}}
 */
export function cumplimientoEjecutivo(g, corregidos = [], avisados = new Map()) {
  const suyos = corregidosDelGrupo(g, corregidos)
  const abiertos = g.personas.filter((p) => ['pendiente', 'avisado'].includes(estadoPersona(p, avisados).clave)).length
  const total = suyos.length + abiertos
  const porcentaje = total ? Math.round((100 * suyos.length) / total) : null
  const tono = porcentaje == null ? 'gris' : porcentaje >= 80 ? 'verde' : porcentaje >= 50 ? 'ambar' : 'rojo'
  const conAviso = suyos.filter((p) => avisados.has(clave(p.correo)))
  const aTiempo = conAviso.length
    ? conAviso.filter((p) => {
      const a = Date.parse(avisados.get(clave(p.correo))); const f = Date.parse(p.correccion?.fecha)
      return Number.isFinite(a) && Number.isFinite(f) && f >= a && f <= venceAviso(a, p.empresas?.[0]?.pais)
    }).length
    : null
  return { corregidos: suyos.length, abiertos, total, porcentaje, tono, aTiempo }
}

/**
 * Ejecutivos «Al día» (decisión de Keily, 15/12/2026): corrigieron todo, así que ya no tienen tarjeta en ningún grupo.
 * Más corregidos primero. No suman correos por corregir.
 * @param grupos lo que devuelve ejecutivosConPersonas()
 */
export function ejecutivosAlDia(grupos, corregidos = []) {
  const conTarjeta = new Set([...grupos.exacta, ...grupos.posible].map((g) => g.ejecutivo))
  const nombres = new Set(corregidos.flatMap((p) => [p.correccion?.ejecutivo, ...empresasDe(p).empresas.map((e) => e.ejecutivo)]))
  return [...nombres].filter((n) => n && n !== SIN_EJECUTIVO && !conTarjeta.has(n)).map((ejecutivo) => {
    const suyos = corregidosDe(corregidos, ejecutivo)
    const empresas = suyos.flatMap((p) => empresasDe(p).empresas.filter((e) => e.ejecutivo === ejecutivo))
    return {
      clave: `aldia|${ejecutivo}`, tipo: 'aldia', ejecutivo, correoEjecutivo: empresas.find((e) => e.correoEjecutivo)?.correoEjecutivo ?? '',
      paises: [...new Set([...suyos.map((p) => p.correccion?.pais), ...empresas.map((e) => e.pais)].filter(Boolean))].sort(),
      personas: [], noExiste: 0, dominio: 0, campanas: 0, clientes: 0, corregidos: suyos.length,
    }
  }).sort((a, b) => b.corregidos - a.corregidos || a.ejecutivo.localeCompare(b.ejecutivo, 'es'))
}

/** «Cumplimiento 40 % · 2 de 5 corregidos» (+ « · a tiempo: N» si hay registro de avisos). */
export function textoCumplimiento(c) {
  if (!c?.total) return 'Cumplimiento —'
  return `Cumplimiento ${c.porcentaje} % · ${c.corregidos} de ${c.total} ${c.total === 1 ? 'corregido' : 'corregidos'}${c.aTiempo != null ? ` · a tiempo: ${c.aTiempo}` : ''}`
}

/** Orden por cumplimiento: el más bajo primero; sin datos al final. */
export const ordenCumplimiento = (cumple) => (a, b) => (cumple(a).porcentaje ?? 101) - (cumple(b).porcentaje ?? 101)
  || b.personas.length - a.personas.length

/**
 * Correos de un ejecutivo agrupados por cliente (para la ventana y el aviso). Una persona en 2 empresas del mismo
 * ejecutivo aparece en las 2. Sin empresa → «Cliente sin identificar».
 * @returns {Array<{cliente, codigo, pais, personas: Array<persona & {cargo: string}>}>}
 */
export function porCliente(personas = []) {
  const mapa = new Map()
  for (const p of personas) {
    const empresas = p.empresas?.length ? p.empresas : [{ cliente: 'Cliente sin identificar', codigo: '', pais: '' }]
    for (const e of empresas) {
      const k = `${e.pais}|${e.codigo}|${e.cliente}`
      const c = mapa.get(k) ?? { cliente: e.cliente, codigo: e.codigo, pais: e.pais, personas: [] }
      c.personas.push({ ...p, cargo: cargoDe(e, p.clientes?.length ? 'exacta' : 'posible') })
      mapa.set(k, c)
    }
  }
  return [...mapa.values()].sort((a, b) => b.personas.length - a.personas.length || a.cliente.localeCompare(b.cliente, 'es'))
}

const NOMBRES_CARGO = { GG: 'Gerente General', GF: 'Gerente Financiero', GO: 'Gerente de Operaciones' }
/** Cargo del contacto en la cartera (solo en coincidencia exacta; por dominio no se sabe quién es). */
export function cargoDe(empresa, tipo = 'exacta') {
  if (tipo !== 'exacta' || !empresa?.cargos) return 'Contacto por confirmar'
  const cargos = empresa.cargos.filter((c) => NOMBRES_CARGO[c])
  return cargos.length ? cargos.map((c) => NOMBRES_CARGO[c]).join(' / ') : 'Contacto'
}

// ---------------- Tarjetas «Rebote duro» y «Rebote temporal» de Resultados generales (15/12/2026) ----------------

/**
 * Tipo de UN envío con rebote según NUESTRA clasificación:
 *  - Correo no existe y Dominio no existe → duro (aunque Brevo marque el dominio como temporal);
 *  - Temporal → temporal;
 *  - Bloqueado y «Brevo no dio motivo» sin herencia → lo que dijo Brevo (duro si fue rebote permanente).
 * El motivo heredado ya viene en f.grupo (server/mailing/reglas.js).
 */
export function tipoRebote(f) {
  if (f.grupo === 'no_existe' || f.grupo === 'dominio') return 'duro'
  if (f.grupo === 'temporal') return 'temporal'
  return f.estado === 'rebote_permanente' ? 'duro' : 'temporal'
}

/**
 * Números de las 2 tarjetas.
 * - personas: cada persona una vez; si tuvo rebote duro y temporal, cuenta solo en duro.
 * - envios: envíos con rebote de ese tipo (nuestra clasificación). Si a una campaña le faltan rebotes en nuestra tabla
 *   frente a Brevo, los que faltan se suman como Brevo los marcó (decisión de Keily, opción A): así la suma da igual
 *   que los rebotes de Brevo.
 * - pct: envios ÷ total de envíos de Brevo.
 * @param {object[]} filas  detalle por correo de las campañas filtradas
 * @param {object[]} campanas  campañas filtradas (con totales de Brevo)
 */
export function tarjetasRebote(filas = [], campanas = []) {
  const rebotes = filas.filter(esRebote)
  const tipoPersona = new Map()
  for (const f of rebotes) {
    const k = clave(f.correo)
    if (tipoPersona.get(k) !== 'duro') tipoPersona.set(k, tipoRebote(f))
  }
  const envios = { duro: 0, temporal: 0 }
  for (const f of rebotes) envios[tipoRebote(f)] += 1
  let enviados = 0
  for (const c of campanas) {
    const t = c.totales ?? {}
    enviados += Number(t.enviados) || 0
    const deC = rebotes.filter((f) => f.campana_id === c.id)
    envios.duro += Math.max(0, (Number(t.rebotePermanente) || 0) - deC.filter((f) => f.estado === 'rebote_permanente').length)
    envios.temporal += Math.max(0, (Number(t.reboteTemporal) || 0) - deC.filter((f) => f.estado === 'rebote_temporal').length)
  }
  const personas = personasConRebote(filas).map((p) => ({ ...p, tipo: tipoPersona.get(clave(p.correo)) }))
  const armar = (tipo) => {
    const lista = personas.filter((p) => p.tipo === tipo).sort(ordenPersonas)
    return { personas: lista.length, lista, envios: envios[tipo], pct: enviados ? (100 * envios[tipo]) / enviados : null }
  }
  return { duro: armar('duro'), temporal: armar('temporal'), enviados }
}

/** Nota gris al pie del detalle de cada tarjeta (y del PDF). */
/** Nota mini cuando se descontaron envíos a correos de prueba (opción B, 16/12/2026). '' si no hubo. */
export const notaPruebas = (n) => (Number(n) > 0 ? `No incluye ${Number(n).toLocaleString('es-GT')} envíos a correos de prueba o internos de RED; por eso puede diferir de Brevo por ${Number(n).toLocaleString('es-GT')}.` : '')

export const notaPersonas = (envios) => `Cada persona se cuenta una vez. Brevo cuenta ${Number(envios).toLocaleString('es-GT')} envíos con rebote porque una misma persona puede rebotar en varias campañas.`

// ---------------- «Incidencias de entrega» (16/12/2026) ----------------

/**
 * Duro y temporal con la clasificación del DASHBOARD (la misma de las tarjetas de rebote: «Dominio no existe» cuenta
 * como duro aunque Brevo lo marque temporal). Sin detalle por correo, quedan los de Brevo.
 * El TOTAL de rebotes es siempre el de Brevo; solo se reparte entre duro y temporal con nuestra clasificación. Así los 4
 * estados suman exactamente los enviados: «Sin confirmación» = enviados − entregados − rebotes.
 */
export function partesIncidencias(t, tr = null) {
  const rebotes = (Number(t.reboteTemporal) || 0) + (Number(t.rebotePermanente) || 0)
  const duro = tr ? Math.min(tr.duro.envios, rebotes) : t.rebotePermanente
  const temporal = rebotes - duro
  return { entregados: t.entregados, temporal, duro, sinConfirmacion: Math.max(0, t.enviados - t.entregados - rebotes) }
}
