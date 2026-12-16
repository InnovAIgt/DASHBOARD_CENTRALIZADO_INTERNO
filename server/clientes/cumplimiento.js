/**
 * Cumplimiento de Clientes · lectura de la base (SOLO LECTURA, regla de CLAUDE.md).
 *
 * Decisión de Keily (administradora de la app): usar su base solo para LEER y llenar Cliente, País y Ejecutivo de
 * cada correo de Mailing. Este archivo nunca escribe, cambia ni borra nada en ese proyecto:
 *  1. La conexión pide `default_transaction_read_only=on` (opción de arranque de Postgres).
 *  2. Cada consulta corre dentro de una transacción `READ ONLY` con `statement_timeout`, y SIEMPRE termina con
 *     ROLLBACK (nunca se confirma nada).
 *  3. `exigirSoloLectura` rechaza cualquier texto que no sea una sola consulta SELECT / WITH.
 *  4. La prueba server/clientes/soloLectura.test.js FALLA si algún archivo de esta carpeta contiene una operación
 *     de escritura.
 *
 * Variable de servidor (sin VITE_): CC_DB_PASSWORD = contraseña de la base (Keily no tiene cuenta en ese Supabase).
 * La conexión se arma aquí con el código del proyecto y el pooler de transacciones (puerto 6543). Se pasan usuario,
 * contraseña y servidor por separado (no en una URL), así la contraseña no necesita codificarse.
 * CC_DB_HOST es opcional: cambia el servidor del pooler si algún día cambia de región.
 * Nunca se usa SUPABASE_ACCESS_TOKEN ni llaves de servicio. Los correos se usan solo dentro del servidor.
 *
 * Tablas (repo InnovAIgt/CumplimientoClientes, supabase/schema.sql): clientes (id, codigo, pais, nombre,
 * ejecutivo_id), ejecutivos (id, nombre, usuario), contactos (cliente_id, cargo gg/gf/go, nombre, email) y
 * correos_usuarios (ejecutivo_id, correo: correo de cada ejecutivo, para prellenar el aviso).
 */
import pg from 'pg'
import { aplicarReemplazoCartera, aplicarReemplazoFilas } from './reemplazoEjecutivos.js'
import { quitarPruebasStore } from './registrosPrueba.js'

/** Código del proyecto Supabase de Cumplimiento de Clientes (no es secreto: aparece en su dirección pública). */
export const CC_PROYECTO = 'grultaxaxbcruzoeljld'
/** Servidor del pooler de transacciones (confirmado el 23/11/2026 probando solo la conexión, sin consultas). */
export const CC_POOLER_HOST = 'aws-0-us-east-1.pooler.supabase.com'
export const CC_POOLER_PUERTO = 6543
export const CC_ESPERA_MS = 10_000
export const CC_CACHE_MS = 30 * 60 * 1000

/**
 * Única consulta que usa el cruce: un renglón por contacto con correo, con su cliente, su ejecutivo, el nombre del
 * contacto en la base y el correo del ejecutivo (correos_usuarios, para prellenar el aviso; puede no existir).
 */
export const CONSULTA_CRUCE = `
  select c.pais, c.codigo, c.nombre as cliente, e.nombre as ejecutivo, e.usuario as usuario_ejecutivo,
         k.cargo, k.email, k.nombre as contacto, cu.correo as correo_ejecutivo
    from public.clientes c
    join public.ejecutivos e on e.id = c.ejecutivo_id
    join public.contactos k on k.cliente_id = c.id
    left join public.correos_usuarios cu on cu.ejecutivo_id = e.id
   where k.email <> ''`

/**
 * Cartera de cada ejecutivo: cuántos clientes tiene asignados por país (aprobada por Keily el 23/11/2026).
 * Solo conteos y el nombre del ejecutivo: ningún correo, cliente ni contacto.
 */
export const CONSULTA_CARTERA = `
  select e.nombre as ejecutivo,
         c.pais,
         count(*) as clientes
    from public.clientes c
    join public.ejecutivos e on e.id = c.ejecutivo_id
   group by e.nombre, c.pais
   order by e.nombre, c.pais`

/** Conteos (sin datos personales) para la primera revisión. */
/**
 * Historial de cambios de CORREO de los contactos (tabla historial del Store; decisión de Keily, 15/12/2026). Solo
 * para saber si un correo por corregir ya se cambió: cliente, cargo, correo anterior, nuevo, fecha y autor.
 */
export const CONSULTA_HISTORIAL_CORREOS = `
  select c.pais, c.codigo, c.nombre as cliente, e.nombre as ejecutivo, h.cargo, h.anterior, h.nuevo,
         h.creado_en, h.autor_nombre
    from public.historial h
    join public.clientes c on c.id = h.cliente_id
    left join public.ejecutivos e on e.id = c.ejecutivo_id
   where h.campo = 'email'`

export const CONSULTA_CONTEOS = `
  select (select count(*) from public.clientes) as clientes,
         (select count(*) from public.ejecutivos) as ejecutivos,
         (select count(*) from public.contactos) as contactos,
         (select count(*) from public.contactos where email <> '') as contactos_con_correo`

const PROHIBIDAS = /\b(insert|update|delete|merge|truncate|alter|create|drop|grant|revoke|call|do|copy|lock|vacuum|refresh|comment|reindex|cluster|listen|notify|prepare|execute|security|set|reset|begin|commit|rollback|savepoint|set_config|dblink\w*|pg_\w+)\b/i

/** Lanza un error si el texto no es UNA sola consulta de lectura (SELECT o WITH … SELECT). */
export function exigirSoloLectura(sql) {
  const limpio = String(sql ?? '').replace(/--[^\n]*/g, ' ').replace(/\/\*[\s\S]*?\*\//g, ' ').trim()
  if (!/^(select|with)\b/i.test(limpio)) throw new Error('Cumplimiento: solo se permiten consultas SELECT.')
  if (limpio.replace(/;\s*$/, '').includes(';')) throw new Error('Cumplimiento: una sola consulta por vez.')
  if (PROHIBIDAS.test(limpio)) throw new Error('Cumplimiento: la consulta tiene una palabra no permitida (solo lectura).')
  if (/\bfor\s+(no\s+key\s+)?(share|key\s+share)\b/i.test(limpio)) throw new Error('Cumplimiento: no se permiten bloqueos.')
  return limpio
}

/** Datos de conexión (sin la contraseña a la vista en ningún mensaje). */
export function datosConexion(env = process.env) {
  const password = String(env?.CC_DB_PASSWORD ?? '')
  if (!password.trim()) throw new Error('Cumplimiento: falta la variable CC_DB_PASSWORD.')
  return {
    host: String(env?.CC_DB_HOST ?? '').trim() || CC_POOLER_HOST,
    port: CC_POOLER_PUERTO,
    user: `postgres.${CC_PROYECTO}`,
    password,
    database: 'postgres',
  }
}

/** Arma el cliente de Postgres en modo solo lectura (no conecta todavía). */
export function clienteSoloLectura(env = process.env, Cliente = pg.Client) {
  return new Cliente({
    ...datosConexion(env),
    ssl: { rejectUnauthorized: false },
    options: '-c default_transaction_read_only=on',
    statement_timeout: CC_ESPERA_MS,
    query_timeout: CC_ESPERA_MS + 2_000,
    connectionTimeoutMillis: CC_ESPERA_MS,
    application_name: 'dashboard-canales-marketing (solo lectura)',
  })
}

/**
 * Corre UNA consulta de lectura en una transacción READ ONLY y siempre deshace al final.
 * @returns {Promise<object[]>} filas
 */
export async function leerSoloLectura(sql, { env = process.env, Cliente = pg.Client } = {}) {
  const consulta = exigirSoloLectura(sql)
  const cliente = clienteSoloLectura(env, Cliente)
  await cliente.connect()
  try {
    await cliente.query('BEGIN TRANSACTION READ ONLY')
    await cliente.query(`SET LOCAL statement_timeout = ${Number(CC_ESPERA_MS)}`)
    const r = await cliente.query(consulta)
    // PUNTOS CENTRALES (toda lectura pasa por aquí): quitar registros de prueba (registrosPrueba.js) y reemplazo de
    // ejecutivos (reemplazoEjecutivos.js).
    return aplicarReemplazoFilas(quitarPruebasStore(r.rows))
  } finally {
    try { await cliente.query('ROLLBACK') } catch { /* la conexión ya se cierra */ }
    await cliente.end().catch(() => {})
  }
}

let copia = null // { filas, vence }

/** Solo para pruebas. */
export function vaciarCacheCumplimiento() { copia = null; copiaCartera = null; copiaHistorial = null }

let copiaHistorial = null // { filas, vence }

/** Cambios de correo del historial del Store (caché de 30 min), con el reemplazo de ejecutivos aplicado. */
export async function historialCorreosCumplimiento({ env = process.env, Cliente = pg.Client, ahora = Date.now() } = {}) {
  if (copiaHistorial && copiaHistorial.vence > ahora) return copiaHistorial.filas
  const filas = await leerSoloLectura(CONSULTA_HISTORIAL_CORREOS, { env, Cliente }) // reemplazo ya aplicado al leer
  copiaHistorial = { filas, vence: ahora + CC_CACHE_MS }
  return filas
}

let copiaCartera = null // { filas, vence }

/** Cartera por ejecutivo y país (caché de 30 min, como los contactos). [{ejecutivo, pais, clientes}] */
export async function carteraCumplimiento({ env = process.env, Cliente = pg.Client, ahora = Date.now() } = {}) {
  if (copiaCartera && copiaCartera.vence > ahora) return copiaCartera.filas
  // El reemplazo de ejecutivos se aplica al leer; aquí solo se juntan las filas del mismo ejecutivo y país.
  const filas = aplicarReemplazoCartera((await leerSoloLectura(CONSULTA_CARTERA, { env, Cliente }))
    .map((f) => ({ ejecutivo: f.ejecutivo, pais: f.pais, clientes: Number(f.clientes) || 0 })))
  copiaCartera = { filas, vence: ahora + CC_CACHE_MS }
  return filas
}

/** Contactos con correo de Cumplimiento (caché de 30 min en el servidor). */
export async function contactosCumplimiento({ env = process.env, Cliente = pg.Client, ahora = Date.now() } = {}) {
  if (copia && copia.vence > ahora) return copia.filas
  // Reemplazo de ejecutivos ya aplicado en leerSoloLectura (nombre nuevo y SOLO el correo del reemplazo).
  const filas = await leerSoloLectura(CONSULTA_CRUCE, { env, Cliente })
  copia = { filas, vence: ahora + CC_CACHE_MS }
  return filas
}
