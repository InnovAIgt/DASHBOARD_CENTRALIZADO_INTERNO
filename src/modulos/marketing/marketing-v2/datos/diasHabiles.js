// Canales de marketing · Mailing · DÍAS HÁBILES (18/12/2026, decisiones de Keily):
//   - Hábil = lunes a viernes que no sea feriado. Sábado y domingo NO son hábiles.
//   - Feriados de Guatemala (Código de Trabajo, art. 127, con el traslado a lunes del Decreto 19-2018) y de El Salvador
//     (Código de Trabajo, art. 190, más el 3 y 5 de agosto de San Salvador). Cada ejecutivo con los de su país.
//     El 24 y 31 de diciembre de Guatemala son medio día: hábil solo hasta las 12:00.
//   - El plazo es de 1 DÍA HÁBIL: vence el siguiente día hábil a la misma hora (aviso del lunes 9:00 → martes 9:00;
//     del viernes 9:00 → lunes 9:00). Si el aviso quedó fuera del horario, se cuenta desde las 8:00 del día hábil
//     siguiente (venceAviso).
//   - Horario de trabajo: de 8 a. m. a 6 p. m. No se envía ningún correo en día no hábil ni fuera de ese horario
//     (HORA_INICIO_ENVIO y HORA_LIMITE_ENVIO).
// Todo en hora de Guatemala y El Salvador (UTC−6, sin horario de verano). Cálculos puros, probados con node --test.
// ⚠ La lista de feriados se actualiza a mano cada año (FERIADOS). Fechas sin año fijo (Semana Santa) ya van calculadas.

export const HORA_INICIO_ENVIO = 8
export const HORA_LIMITE_ENVIO = 18
const OFFSET_MS = 6 * 3_600_000 // UTC−6
const HORA = 3_600_000
const DIA = 24 * HORA

/** Feriados por país: 'AAAA-MM-DD' → 'dia' (todo el día) o 'medio' (desde las 12:00). */
export const FERIADOS = {
  GT: {
    // 2026 (lo que queda del año)
    '2026-12-24': 'medio', '2026-12-25': 'dia', '2026-12-31': 'medio',
    // 2027
    '2027-01-01': 'dia', '2027-03-25': 'dia', '2027-03-26': 'dia', '2027-03-27': 'dia', '2027-05-01': 'dia',
    '2027-06-28': 'dia', // 30 de junio, se goza el lunes 28 (Decreto 19-2018)
    '2027-09-15': 'dia', '2027-10-20': 'dia', '2027-11-01': 'dia',
    '2027-12-24': 'medio', '2027-12-25': 'dia', '2027-12-31': 'medio',
  },
  SV: {
    '2026-12-25': 'dia',
    '2027-01-01': 'dia', '2027-03-25': 'dia', '2027-03-26': 'dia', '2027-03-27': 'dia', '2027-05-01': 'dia',
    '2027-05-10': 'dia', '2027-06-17': 'dia', '2027-08-03': 'dia', '2027-08-05': 'dia', '2027-08-06': 'dia',
    '2027-09-15': 'dia', '2027-11-02': 'dia', '2027-12-25': 'dia',
  },
}

const paisDe = (pais) => (String(pais || '').toUpperCase() === 'SV' ? 'SV' : 'GT')
/** Fecha local 'AAAA-MM-DD' y hora local (0–24) de un instante. */
function local(t) {
  const d = new Date(t - OFFSET_MS)
  return { fecha: d.toISOString().slice(0, 10), hora: d.getUTCHours() + d.getUTCMinutes() / 60, semana: d.getUTCDay() }
}
/** Inicio (instante UTC) del día local de t. */
const inicioDia = (t) => Math.floor((t - OFFSET_MS) / DIA) * DIA + OFFSET_MS

/** Hasta qué hora (0, 12 o 24) es hábil ese día local. */
export function horasHabilesDelDia(t, pais = 'GT') {
  const { fecha, semana } = local(t)
  if (semana === 0 || semana === 6) return 0
  const f = FERIADOS[paisDe(pais)][fecha]
  return f === 'dia' ? 0 : f === 'medio' ? 12 : 24
}

/** ¿Es hábil ese instante (día hábil y antes del medio día si es medio feriado)? */
export function esHabil(t = Date.now(), pais = 'GT') {
  return local(t).hora < horasHabilesDelDia(t, pais)
}

/** Horas hábiles entre dos instantes (solo cuentan las horas de días hábiles). */
export function horasHabilesEntre(desde, hasta, pais = 'GT') {
  const a = typeof desde === 'number' ? desde : Date.parse(desde)
  const b = typeof hasta === 'number' ? hasta : Date.parse(hasta)
  if (!Number.isFinite(a) || !Number.isFinite(b) || b <= a) return 0
  let total = 0
  for (let dia = inicioDia(a); dia < b; dia += DIA) {
    const fin = dia + horasHabilesDelDia(dia, pais) * HORA
    const x = Math.max(a, dia), y = Math.min(b, fin)
    if (y > x) total += (y - x) / HORA
  }
  return total
}

/** Instante en que se cumplen `horas` hábiles a partir de `desde`. */
export function sumarHorasHabiles(desde = Date.now(), horas = 24, pais = 'GT') {
  let falta = horas * HORA
  let t = desde
  for (let i = 0; i < 400 && falta > 0; i += 1) {
    const dia = inicioDia(t)
    const fin = dia + horasHabilesDelDia(dia, pais) * HORA
    if (t < fin) {
      const usa = Math.min(falta, fin - t)
      falta -= usa
      t += usa
      if (falta <= 0) break
    }
    t = dia + DIA
  }
  return t
}

/** ¿Se puede enviar un correo ahora? Día hábil (de ese país) y dentro del horario de 8 a. m. a 6 p. m. */
export function puedeEnviar(ahora = Date.now(), pais = 'GT') {
  const { hora } = local(ahora)
  if (!esHabil(ahora, pais)) return { ok: false, motivo: 'Hoy no es día hábil: no se envían correos (fin de semana o feriado).' }
  if (hora < HORA_INICIO_ENVIO) return { ok: false, motivo: 'Todavía no son las 8 a. m.: los correos se envían de 8 a. m. a 6 p. m.' }
  if (hora >= HORA_LIMITE_ENVIO) return { ok: false, motivo: 'Ya pasaron las 6 p. m.: no se envían correos hasta el siguiente día hábil.' }
  return { ok: true, motivo: null }
}

/** Primer momento hábil desde t: si t está fuera del horario de 8 a 6 o en día no hábil, las 8:00 del siguiente día hábil. */
export function inicioHabil(t, pais = 'GT') {
  for (let i = 0; i < 60; i += 1) {
    const dia = inicioDia(t)
    const desde = dia + HORA_INICIO_ENVIO * HORA
    const hasta = dia + Math.min(HORA_LIMITE_ENVIO, horasHabilesDelDia(dia, pais)) * HORA
    if (t < hasta) return Math.max(t, desde)
    t = dia + DIA
  }
  return t
}

/** Vencimiento de un aviso: el siguiente día hábil a la misma hora (1 día hábil de plazo). */
export function venceAviso(desde, pais = 'GT') {
  const t0 = inicioHabil(typeof desde === 'number' ? desde : Date.parse(desde), pais)
  if (!Number.isFinite(t0)) return NaN
  const hora = t0 - inicioDia(t0)
  let dia = inicioDia(t0) + DIA
  for (let i = 0; i < 60; i += 1, dia += DIA) {
    if (hora < horasHabilesDelDia(dia, pais) * HORA) return dia + hora
  }
  return dia + hora
}

/** ¿Ya venció el plazo de un aviso? */
export const avisoVencido = (aviso, ahora = Date.now(), pais = 'GT') => ahora > venceAviso(aviso, pais)
