// Canales de marketing · Redes sociales: de dónde salen los datos.
// SIEMPRE de Meta, a través de NUESTRO servidor (/api/marketing/redes/…; nunca Meta directo desde el navegador; el
// navegador nunca recibe tokens). Si el servidor no tiene token, no responde o Meta falla, la pantalla muestra el error
// con «Reintentar» (decisión de Keily, 24/11/2026). Los datos de ejemplo (redesEjemplo.js) quedan SOLO para pruebas.
import { useCallback, useEffect, useRef, useState } from 'react'
import { respuestaAnuncios, respuestaCuentas, respuestaProgramadas, respuestaPublicaciones } from './redesEjemplo.js'
import { mesAnteriorDe } from './redes.js'

export const RUTAS_REDES = ['cuentas', 'publicaciones', 'programadas', 'anuncios']

export const TEXTO_SIN_TOKEN = 'El servidor todavía no tiene el token de Meta (META_TOKEN). Hay que ponerlo en .env.local o en Vercel.'
export const TEXTO_SIN_SERVIDOR = 'El servidor de datos no respondió. En local, levante el portal con «npm run dev».'

async function pedir(recurso, señal, mes = '') {
  const r = await fetch(`/api/marketing/redes/${recurso}${mes ? `?mes=${encodeURIComponent(mes)}` : ''}`, { headers: { Accept: 'application/json' }, signal: señal })
  let datos = null
  try { datos = await r.json() } catch { /* sin JSON */ }
  if (!r.ok) {
    const e = new Error(r.status === 404 && !datos ? TEXTO_SIN_SERVIDOR : datos?.error || `El servidor respondió HTTP ${r.status}.`)
    throw e
  }
  if (datos?.fuente === 'sin_token') throw new Error(TEXTO_SIN_TOKEN)
  return datos
}

/** Junta las cuatro respuestas en el estado de la pantalla. */
export const armarEstado = (cuentas, publicaciones, programadas, anuncios) => ({
  cargando: false,
  error: null,
  fuente: publicaciones?.fuente ?? 'ejemplo',
  actualizado: publicaciones?.actualizado ?? null,
  hoy: publicaciones?.hoy ?? null,
  meses: publicaciones?.meses ?? [],
  avisos: [...new Set([cuentas, publicaciones, programadas, anuncios].flatMap((r) => r?.avisos ?? []))],
  cuentas: cuentas?.cuentas ?? [],
  publicaciones: publicaciones?.publicaciones ?? [],
  programadas: programadas?.programadas ?? [],
  plan: programadas?.plan ?? [],
  anuncios: anuncios?.anuncios ?? [],
  // Marcas con algún anuncio en las cuentas conectadas, de cualquier mes (null si el servidor no lo dice).
  marcasConAnuncios: anuncios?.marcasConAnuncios ?? null,
  // Quetzales por US$ (17/12/2026): para mostrar lo de Guatemala en Q. Vacío si no hubo cuenta en otra moneda.
  tiposCambio: anuncios?.tiposCambio ?? {},
})

/** Estado vacío mientras carga o si hay error (sin datos inventados). */
export const estadoVacio = () => ({ ...armarEstado(null, null, null, null), fuente: 'meta' })

/** Solo para PRUEBAS: los datos de ejemplo con la misma forma que las rutas. */
export const estadoEjemplo = () => armarEstado(respuestaCuentas, respuestaPublicaciones, respuestaProgramadas, respuestaAnuncios)

/** Nombre de cada consulta para los avisos (si una falla, el aviso dice cuál). */
export const NOMBRE_RUTA = { cuentas: 'Cuentas (alcance, interacciones y seguidores)', publicaciones: 'Publicaciones', programadas: 'Programadas', anuncios: 'Anuncios' }

/**
 * Datos del MES ELEGIDO (enero 2026 → mes actual). Cada mes se pide solo cuando se elige; el servidor guarda los meses
 * cerrados 24 h y el actual 30 min. Cada consulta va por separado: si una falla, `errores[ruta]` dice por qué y el
 * resto de la pantalla sigue. Si fallan TODAS, `error` (por ejemplo, sin token).
 */
export function useRedesDatos(mes) {
  const [estado, setEstado] = useState(() => ({ ...estadoVacio(), cargando: true, errores: {} }))
  const [vuelta, setVuelta] = useState(0)
  const reintentar = useCallback(() => setVuelta((v) => v + 1), [])

  useEffect(() => {
    if (!mes) return undefined
    const control = new AbortController()
    setEstado((e) => ({ ...e, cargando: true, error: null, errores: {} }))
    Promise.allSettled(RUTAS_REDES.map((r) => pedir(r, control.signal, mes)))
      .then((res) => {
        if (control.signal.aborted) return
        const errores = {}
        const valores = res.map((x, i) => {
          if (x.status === 'fulfilled') return x.value
          errores[RUTAS_REDES[i]] = x.reason instanceof TypeError ? TEXTO_SIN_SERVIDOR : x.reason?.message || 'No se pudieron leer los datos de Meta.'
          return null
        })
        if (valores.every((v) => v === null)) { setEstado({ ...estadoVacio(), cargando: false, error: Object.values(errores)[0], errores }); return }
        const armado = armarEstado(...valores)
        setEstado({ ...armado, meses: armado.meses.length ? armado.meses : [mes, mesAnteriorDe(mes)], errores })
      })
    return () => control.abort()
  }, [mes, vuelta])

  return { ...estado, reintentar }
}

/** Lee un mes (las 4 rutas). Devuelve el estado de ese mes; si fallan todas, `error`. */
async function leerMes(mes, señal) {
  const res = await Promise.allSettled(RUTAS_REDES.map((r) => pedir(r, señal, mes)))
  const errores = {}
  const valores = res.map((x, i) => {
    if (x.status === 'fulfilled') return x.value
    errores[RUTAS_REDES[i]] = x.reason instanceof TypeError ? TEXTO_SIN_SERVIDOR : x.reason?.message || 'No se pudieron leer los datos de Meta.'
    return null
  })
  if (valores.every((v) => v === null)) return { ...estadoVacio(), cargando: false, error: Object.values(errores)[0], errores }
  const armado = armarEstado(...valores)
  return { ...armado, meses: armado.meses.length ? armado.meses : [mes, mesAnteriorDe(mes)], errores }
}

const unirPor = (listas, clave) => { const m = new Map(); for (const l of listas) for (const x of l ?? []) m.set(clave(x), x); return [...m.values()] }

/**
 * Junta los estados de varios meses (17/12/2026, comparar meses): cada respuesta trae su mes y el anterior. Lo repetido
 * se cuenta UNA vez (publicaciones y programadas por id, anuncios por id y mes). Cuentas: una por id, con las métricas y
 * el alcance diario de todos los meses; seguidores y nombre, del mes más reciente. `estados` en orden de mes (viejo → nuevo).
 */
export function juntarEstados(estados = []) {
  const ok = estados.filter((e) => e && !e.error)
  if (!ok.length) return estados.at(-1) ?? estadoVacio()
  if (ok.length === 1 && estados.length === 1) return ok[0]
  const cuentas = new Map()
  for (const e of ok) for (const c of e.cuentas ?? []) {
    const antes = cuentas.get(c.id)
    cuentas.set(c.id, antes ? { ...antes, ...c, metricas: { ...antes.metricas, ...c.metricas }, alcancePorDia: { ...antes.alcancePorDia, ...c.alcancePorDia } } : c)
  }
  const ultimo = ok.at(-1)
  const conAnuncios = ok.map((e) => e.marcasConAnuncios).filter(Boolean)
  return {
    ...ultimo,
    meses: [...new Set(ok.flatMap((e) => e.meses ?? []))].sort().reverse(),
    avisos: [...new Set(ok.flatMap((e) => e.avisos ?? []))],
    cuentas: [...cuentas.values()],
    publicaciones: unirPor(ok.map((e) => e.publicaciones), (x) => x.id),
    programadas: unirPor(ok.map((e) => e.programadas), (x) => x.id),
    plan: unirPor(ok.map((e) => e.plan), (x) => x.id),
    anuncios: unirPor(ok.map((e) => e.anuncios), (x) => `${x.id}|${x.mes}`),
    marcasConAnuncios: conAnuncios.length ? [...new Set(conAnuncios.flat())] : null,
    tiposCambio: Object.assign({}, ...ok.map((e) => e.tiposCambio ?? {})),
    errores: Object.assign({}, ...estados.map((e) => e?.errores ?? {})),
  }
}

/**
 * Datos de VARIOS meses (los marcados en el filtro «Mes»). Cada mes se pide una vez y queda guardado en la pantalla;
 * al marcar uno nuevo solo se pide ese (la pantalla no se vacía: `cargandoMas`). Con un solo mes es igual que antes.
 */
export function useRedesDatosMeses(meses = []) {
  const clave = [...new Set(meses)].filter(Boolean).sort().join(',')
  const guardados = useRef(new Map())
  const [estado, setEstado] = useState(() => ({ ...estadoVacio(), cargando: true, errores: {} }))
  const [vuelta, setVuelta] = useState(0)
  const reintentar = useCallback(() => { guardados.current.clear(); setVuelta((v) => v + 1) }, [])

  useEffect(() => {
    const lista = clave.split(',').filter(Boolean)
    if (!lista.length) return undefined
    const control = new AbortController()
    const faltan = lista.filter((m) => !guardados.current.has(m))
    const armar = () => {
      const estados = lista.map((m) => guardados.current.get(m))
      const todosMal = estados.every((e) => e?.error)
      return todosMal ? { ...estados.at(-1), cargando: false } : { ...juntarEstados(estados), cargando: false, error: null }
    }
    if (!faltan.length) { setEstado({ ...armar(), cargandoMas: false }); return undefined }
    setEstado((e) => (lista.some((m) => guardados.current.has(m)) ? { ...e, cargandoMas: true } : { ...e, cargando: true, error: null, errores: {} }))
    Promise.all(faltan.map((m) => leerMes(m, control.signal).then((r) => [m, r])))
      .then((res) => {
        if (control.signal.aborted) return
        for (const [m, r] of res) guardados.current.set(m, r)
        setEstado({ ...armar(), cargandoMas: false })
        for (const [m, r] of res) if (r.error) guardados.current.delete(m) // un mes que falló se vuelve a pedir
      })
    return () => control.abort()
  }, [clave, vuelta])

  return { ...estado, reintentar }
}

/**
 * «Año» de Resumen (enero → mes actual): publicaciones y alcance por cuenta y mes, y anuncios por mes. Solo se pide
 * cuando `activo` (el usuario eligió «Año»); la primera vez tarda, luego sale de la copia del servidor.
 */
export function useAnioRedes(hasta, activo) {
  const [estado, setEstado] = useState({ cargando: false, error: null, anio: null, avisos: [] })
  const [vuelta, setVuelta] = useState(0)
  const reintentar = useCallback(() => setVuelta((v) => v + 1), [])
  useEffect(() => {
    if (!activo || !hasta) return undefined
    const control = new AbortController()
    setEstado((e) => ({ ...e, cargando: true, error: null }))
    pedir('anio', control.signal, hasta)
      .then((d) => { if (!control.signal.aborted) setEstado({ cargando: false, error: null, anio: d?.anio ?? null, avisos: d?.avisos ?? [] }) })
      .catch((err) => { if (!control.signal.aborted) setEstado({ cargando: false, error: err instanceof TypeError ? TEXTO_SIN_SERVIDOR : err.message || 'No se pudo leer el año.', anio: null, avisos: [] }) })
    return () => control.abort()
  }, [hasta, activo, vuelta])
  return { ...estado, reintentar }
}

/**
 * Leads de Redes (Prospekt): se piden aparte; si fallan, solo lo de leads dice «por conectar» o el aviso.
 * Estado: { cargando, fuente ('prospekt' | 'sin_llave' | 'error'), error, leads, noCalificados, avisos }.
 */
export function useLeadsRedes() {
  const [estado, setEstado] = useState({ cargando: true, fuente: null, error: null, leads: [], noCalificados: null, avisos: [] })
  const [vuelta, setVuelta] = useState(0)
  const reintentar = useCallback(() => setVuelta((v) => v + 1), [])
  useEffect(() => {
    const control = new AbortController()
    setEstado((e) => ({ ...e, cargando: true, error: null }))
    fetch('/api/marketing/redes/leads', { headers: { Accept: 'application/json' }, signal: control.signal })
      .then(async (r) => {
        const d = await r.json().catch(() => null)
        if (control.signal.aborted) return
        if (!r.ok || !d) throw new Error(d?.error || (r.status === 404 ? TEXTO_SIN_SERVIDOR : `El servidor respondió HTTP ${r.status}.`))
        setEstado({ cargando: false, fuente: d.fuente, error: d.fuente === 'sin_llave' ? d.aviso : null, leads: d.leads ?? [], noCalificados: d.noCalificados ?? null, avisos: d.avisos ?? [] })
      })
      .catch((err) => { if (!control.signal.aborted) setEstado({ cargando: false, fuente: 'error', error: err instanceof TypeError ? TEXTO_SIN_SERVIDOR : err.message, leads: [], noCalificados: null, avisos: [] }) })
    return () => control.abort()
  }, [vuelta])
  return { ...estado, reintentar }
}

/**
 * Anuncios fase 2 (edad y sexo, ubicaciones, horarios, segmentaciones, presupuestos y formularios) del MES ELEGIDO en
 * el filtro. Se pide aparte: si falla, solo esos recuadros muestran el aviso con «Reintentar».
 */
export function useDetalleAnuncios(mes, activo = true) {
  const [estado, setEstado] = useState({ cargando: true, error: null, detalle: null, avisos: [] })
  const [vuelta, setVuelta] = useState(0)
  const reintentar = useCallback(() => setVuelta((v) => v + 1), [])
  useEffect(() => {
    if (!mes || !activo) return undefined
    const control = new AbortController()
    setEstado({ cargando: true, error: null, detalle: null, avisos: [] })
    pedir('anuncios-detalle', control.signal, mes)
      .then((d) => { if (!control.signal.aborted) setEstado({ cargando: false, error: null, detalle: d?.detalle?.[0] ?? null, avisos: d?.avisos ?? [] }) })
      .catch((err) => {
        if (control.signal.aborted) return
        setEstado({ cargando: false, error: err instanceof TypeError ? TEXTO_SIN_SERVIDOR : err.message || 'No se pudo leer el detalle de anuncios.', detalle: null, avisos: [] })
      })
    return () => control.abort()
  }, [mes, activo, vuelta])
  return { ...estado, reintentar }
}

/**
 * «Estado de la cuenta» (17/12/2026): cambios en la cuenta, recomendaciones de Meta y anuncios con problemas.
 * Estado: { cargando, error, estado: { cuentas, cambios, recomendaciones, problemas }, avisos }.
 */
export function useEstadoCuenta(mes, activo = true) {
  const [estado, setEstado] = useState({ cargando: true, error: null, estado: null, avisos: [] })
  const [vuelta, setVuelta] = useState(0)
  const reintentar = useCallback(() => setVuelta((v) => v + 1), [])
  useEffect(() => {
    if (!mes || !activo) return undefined
    const control = new AbortController()
    setEstado({ cargando: true, error: null, estado: null, avisos: [] })
    pedir('estado-cuenta', control.signal, mes)
      .then((d) => { if (!control.signal.aborted) setEstado({ cargando: false, error: null, estado: d?.estado?.[0] ?? null, avisos: d?.avisos ?? [] }) })
      .catch((err) => {
        if (control.signal.aborted) return
        setEstado({ cargando: false, error: err instanceof TypeError ? TEXTO_SIN_SERVIDOR : err.message || 'No se pudo leer el estado de la cuenta.', estado: null, avisos: [] })
      })
    return () => control.abort()
  }, [mes, activo, vuelta])
  return { ...estado, reintentar }
}
