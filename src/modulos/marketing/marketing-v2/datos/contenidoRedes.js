// Contenido del Resumen de Redes (17/12/2026, David: «que tengan más sentido y muestren info relevante»).
// No solo cuántas publicaciones hubo: cuánto rinde cada una (alcance promedio y tasa de interacción) por marca y por
// red y formato, y una frase que dice qué conviene hacer. Solo publicaciones ya salidas.
import { numero, pct } from './calculos.js'
import { COLOR_RED, FORMATOS, MARCAS, REDES, tituloLimpio } from './redes.js'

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
  // 17/12/2026 (David): siempre los 8 (red × formato); los que no se usaron van al final con n = 0 («no se usó»).
  const vacios = []
  for (const red of ['fb', 'ig']) for (const formato of Object.keys(FORMATOS)) {
    const clave = `${red}|${formato}`
    if (!grupos.has(clave)) vacios.push({ clave, red, formato, ...rendimiento([]) })
  }
  return { filas: [...filas, ...vacios], mejor: mejor?.clave ?? null }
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
  const masUsado = [...filas].filter((f) => f.n > 0).sort((a, b) => b.n - a.n)[0]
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

const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']
const nombreRF = (red, formato) => `${REDES[red] ?? red} · ${FORMATOS[formato] ?? formato}`
const diaMes = (f) => `${String(f).slice(8, 10)}/${String(f).slice(5, 7)}`
const contra = (v, prom) => (v === null || !prom ? '' : v >= prom ? `▲ ${Math.round(((v - prom) / prom) * 100)} % sobre el promedio` : `▼ ${Math.round(((prom - v) / prom) * 100)} % bajo el promedio`)

/**
 * Ventana de detalle de un formato (red × formato), 17/12/2026 (David: «mejora el detalle al cliquearlos»): cuánto rinde
 * contra el promedio y contra los demás formatos, por marca, por día de la semana y sus publicaciones.
 * Si no se usó en el mes, dice cuánto rinden los demás para decidir si probarlo.
 */
export function detalleFormato(clave, { items = [], mes = '', detalleDe = null, acciones = [] } = {}) {
  const [red, formato] = clave.split('|')
  const todas = hechas(items)
  const suyas = todas.filter((p) => p.red === red && p.formato === formato)
  const r = rendimiento(suyas)
  const general = rendimiento(todas)
  const { filas } = rendimientoPorFormato(items)
  const usados = filas.filter((f) => f.n > 0)
  const comparar = { t: 'Contra los demás formatos · alcance por publicación', grafica: 'meta', ancho: true, vacio: 'Sin publicaciones en el mes',
    filas: usados.map((f) => ({ l: `${f.clave === clave ? '👉 ' : ''}${nombreRF(f.red, f.formato)}`, v: numero(Math.round(f.alcProm ?? 0)), n: f.alcProm ?? 0,
      c: f.clave === clave ? '#f0c341' : COLOR_RED[f.red], sub: `${numero(f.n)} publ. · ${f.tasa === null ? '—' : pct(f.tasa)} interacción` })) }
  const base = { etiqueta: 'Red y formato', titulo: nombreRF(red, formato), chips: [mes, REDES[red]].filter(Boolean), ancho: true, acciones }
  if (!r.n) {
    return { ...base, kpis: [{ t: 'Publicaciones', v: '0', c: '#5b6b84', sub: 'no se usó este mes' },
      { t: 'Promedio de todo', v: general.alcProm === null ? '—' : numero(Math.round(general.alcProm)), c: '#2fb8c4', sub: 'alcance por publicación' }],
      texto: `Este mes no se publicó ningún ${FORMATOS[formato]?.toLowerCase() ?? formato} en ${REDES[red] ?? red}. En la gráfica se ve cuánto rindió cada formato que sí se usó, para decidir si vale la pena probarlo.`,
      bloques: usados.length ? [comparar] : [] }
  }
  const porMarca = Object.keys(MARCAS).map((m) => ({ m, q: suyas.filter((p) => p.marca === m) })).filter((x) => x.q.length)
  const porDia = DIAS.map((d, i) => ({ d, q: suyas.filter((p) => new Date(`${String(p.fecha).slice(0, 10)}T12:00:00Z`).getUTCDay() === i) }))
  const mejorDia = [...porDia].filter((x) => x.q.length).sort((a, b) => rendimiento(b.q).alcProm - rendimiento(a.q).alcProm)[0]
  const parte = todas.length ? Math.round((r.n / todas.length) * 100) : 0
  const lectura = [
    `${nombreRF(red, formato)} es el ${parte} % de lo publicado y cada publicación llega a ${numero(Math.round(r.alcProm))} personas${general.alcProm ? ` (${contra(r.alcProm, general.alcProm).replace(/^[▲▼] /, '')} de todo lo del mes)` : ''}.`,
    mejorDia ? `Rinde más los ${mejorDia.d.toLowerCase()}.` : '',
  ].filter(Boolean).join(' ')
  return {
    ...base,
    kpis: [
      { t: 'Publicaciones', v: numero(r.n), c: COLOR_RED[red], sub: `${parte} % de todo lo publicado` },
      { t: 'Alcance por publicación', v: numero(Math.round(r.alcProm)), c: '#2fb8c4', sub: contra(r.alcProm, general.alcProm) },
      { t: 'Interacción', v: r.tasa === null ? '—' : pct(r.tasa), c: '#9085e9', sub: contra(r.tasa, general.tasa) },
      { t: 'Alcance total', v: numero(r.alcance), c: '#3987e5', sub: `${numero(r.interacciones)} interacciones` },
    ],
    texto: lectura,
    bloques: [
      comparar,
      porMarca.length > 1 ? { t: 'Por marca', grafica: 'dona', centro: numero(r.n), centroSub: 'publicaciones',
        filas: porMarca.map(({ m, q }) => ({ l: MARCAS[m].corto, v: `${numero(q.length)} · ${numero(Math.round(rendimiento(q).alcProm))} por publ.`, n: q.length, c: MARCAS[m].color })) } : null,
      { t: 'Alcance por publicación según el día', grafica: 'columnas',
        filas: porDia.filter((x) => x.q.length).map(({ d, q }) => { const a = rendimiento(q).alcProm; return { l: `${d.slice(0, 3)} (${q.length})`, v: numero(Math.round(a)), n: a, c: COLOR_RED[red] } }) },
      { t: `Las ${numero(r.n)} publicaciones`, grafica: 'pubs', ancho: true, columnas: ['Alcance', 'Interacciones', 'Tasa'],
        filas: [...suyas].sort((a, b) => num(b.alcance) - num(a.alcance)).map((p) => ({ l: tituloLimpio(p.titulo), tip: p.titulo, n: num(p.alcance), c: MARCAS[p.marca]?.color ?? COLOR_RED[red],
          sub: `${MARCAS[p.marca]?.corto ?? ''} · ${diaMes(p.fecha)}`, cols: [numero(num(p.alcance)), numero(num(p.interacciones)), num(p.alcance) ? pct((num(p.interacciones) / num(p.alcance)) * 100) : '—'], ir: detalleDe?.(p) })) },
    ].filter(Boolean),
    nota: 'Alcance por publicación = alcance de cada publicación sumado ÷ número de publicaciones. Clic en una publicación para ver su detalle.',
  }
}
