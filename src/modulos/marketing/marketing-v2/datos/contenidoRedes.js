// Contenido del Resumen de Redes (17/12/2026, David: «que tengan más sentido y muestren info relevante»).
// No solo cuántas publicaciones hubo: cuánto rinde cada una (alcance promedio y tasa de interacción) por marca y por
// red y formato, y una frase que dice qué conviene hacer. Solo publicaciones ya salidas.

const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0)
const hechas = (pubs) => pubs.filter((p) => p.estado === 'publicada')

/** Resumen de un grupo: cuántas, alcance total y promedio, interacciones y tasa (interacciones ÷ alcance). */
export function rendimiento(pubs = []) {
  const n = pubs.length
  const alcance = pubs.reduce((s, p) => s + num(p.alcance), 0)
  const interacciones = pubs.reduce((s, p) => s + num(p.interacciones), 0)
  const mejor = [...pubs].sort((a, b) => num(b.alcance) - num(a.alcance))[0] ?? null
  return { n, alcance, interacciones, alcProm: n ? alcance / n : null, tasa: alcance ? (interacciones / alcance) * 100 : null, mejor }
}

/** Por marca: cuántas publicó en cada red y cuánto rinde cada publicación. */
export function rendimientoPorMarca(pubs = [], marcas = []) {
  const h = hechas(pubs)
  return marcas.map((m) => {
    const suyas = h.filter((p) => p.marca === m)
    return { marca: m, fb: suyas.filter((p) => p.red === 'fb').length, ig: suyas.filter((p) => p.red === 'ig').length, ...rendimiento(suyas) }
  })
}

/** Por red y formato, ordenado por alcance promedio. «mejor» = el de más alcance promedio con 2 o más publicaciones. */
export function rendimientoPorFormato(pubs = []) {
  const grupos = new Map()
  for (const p of hechas(pubs)) {
    const k = `${p.red}|${p.formato}`
    if (!grupos.has(k)) grupos.set(k, [])
    grupos.get(k).push(p)
  }
  const filas = [...grupos].map(([clave, q]) => { const [red, formato] = clave.split('|'); return { clave, red, formato, ...rendimiento(q) } })
    .sort((a, b) => num(b.alcProm) - num(a.alcProm))
  const mejor = filas.find((f) => f.n >= 2) ?? null
  return { filas, mejor: mejor?.clave ?? null }
}

/** Frase de lectura de las marcas: quién publica más y a quién le rinde más cada publicación. */
export function lecturaMarcas(filas = [], nombre = (m) => m) {
  const con = filas.filter((f) => f.n > 0 && f.alcProm)
  if (con.length < 2) return ''
  const masPub = [...con].sort((a, b) => b.n - a.n)[0]
  const rinde = [...con].sort((a, b) => b.alcProm - a.alcProm)[0]
  const veces = rinde.alcProm / masPub.alcProm
  if (masPub.marca === rinde.marca) return `${nombre(rinde.marca)} publica más y además cada publicación llega a más gente (${Math.round(rinde.alcProm).toLocaleString('en-US')} en promedio).`
  return `${nombre(masPub.marca)} publica más, pero cada publicación de ${nombre(rinde.marca)} llega a más gente${veces >= 1.2 ? ` (${veces.toFixed(1)} veces lo de cada publicación de ${nombre(masPub.marca)})` : ''}.`
}

/** Frase de lectura de los formatos: cuál rinde más contra el que más se usa. */
export function lecturaFormatos({ filas = [], mejor }, nombre = (f) => f.clave) {
  const m = filas.find((f) => f.clave === mejor)
  if (!m) return ''
  const masUsado = [...filas].sort((a, b) => b.n - a.n)[0]
  if (masUsado.clave === m.clave) return `${nombre(m)} es lo que más se usa y también lo que más alcance da por publicación.`
  const veces = masUsado.alcProm ? m.alcProm / masUsado.alcProm : null
  return `${nombre(m)} llega a más gente por publicación${veces && veces >= 1.2 ? ` (${veces.toFixed(1)} veces ${nombre(masUsado)}, que es lo que más se usa)` : ''}. Vale la pena usarlo más.`
}

/** Alcance de cada día del mes de las cuentas de una marca (para la mini línea). */
export function alcanceDiarioMarca(cuentas = [], mes, marca) {
  const dias = new Map()
  for (const c of cuentas.filter((x) => x.marca === marca)) {
    for (const [d, v] of Object.entries(c.alcancePorDia ?? {})) if (String(d).startsWith(mes)) dias.set(d, num(dias.get(d)) + num(v))
  }
  return [...dias].sort((a, b) => a[0].localeCompare(b[0])).map(([, v]) => v)
}

/**
 * Cambio contra el mes anterior para mostrar: % normal, o «×N» cuando el mes anterior casi no tuvo (un 82 750 % no
 * dice nada). null si no hay con qué comparar.
 */
export function cambioLegible(actual, anterior) {
  if (anterior === null || anterior === undefined) return null
  const a = num(actual)
  const b = num(anterior)
  if (b <= 0) return null // sin dato del mes anterior: no se inventa un cambio
  const v = ((a - b) / b) * 100
  if (Math.abs(v) < 0.5) return null
  if (v >= 300) return { texto: `×${Math.round(a / b).toLocaleString('en-US')}`, sube: true, tip: `de ${b.toLocaleString('en-US')} a ${a.toLocaleString('en-US')}` }
  return { texto: `${Math.abs(v).toFixed(0)} %`, sube: v > 0 }
}

/** Días del mes con su alcance ([fecha, alcance]) de las cuentas de una marca, en orden. */
export function diasAlcanceMarca(cuentas = [], mes, marca) {
  const dias = new Map()
  for (const c of cuentas.filter((x) => x.marca === marca)) {
    for (const [d, v] of Object.entries(c.alcancePorDia ?? {})) if (String(d).startsWith(mes)) dias.set(d, num(dias.get(d)) + num(v))
  }
  return [...dias].sort((a, b) => a[0].localeCompare(b[0]))
}

/** Alcance del mes de una marca separado por red (de las métricas de sus cuentas). */
export function alcanceRedMarca(cuentas = [], mes, marca) {
  const r = { fb: 0, ig: 0 }
  for (const c of cuentas.filter((x) => x.marca === marca)) if (c.red in r) r[c.red] += num(c.metricas?.[mes]?.alcanceDiario)
  return r
}

/**
 * Mapa de marcas: dónde cae cada una entre «cuánto publica» y «cuánto rinde cada publicación», contra el promedio de
 * las marcas. cuadrante: 'estrella' (mucho y rinde) | 'joya' (poco y rinde) | 'volumen' (mucho, rinde poco) | 'baja'.
 */
export function mapaMarcas(filas = []) {
  const con = filas.filter((f) => f.n > 0 && f.alcProm)
  if (!con.length) return { puntos: [], promN: 0, promAlc: 0 }
  const promN = con.reduce((s, f) => s + f.n, 0) / con.length
  const promAlc = con.reduce((s, f) => s + f.alcProm, 0) / con.length
  const puntos = con.map((f) => {
    const mucho = f.n >= promN
    const rinde = f.alcProm >= promAlc
    return { ...f, cuadrante: rinde ? (mucho ? 'estrella' : 'joya') : (mucho ? 'volumen' : 'baja') }
  })
  return { puntos, promN, promAlc }
}
