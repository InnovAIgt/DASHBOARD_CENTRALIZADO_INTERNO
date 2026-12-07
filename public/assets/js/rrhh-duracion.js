// ════════════════════════════════════════════════════════════════════════════════════════════
// Acciones de Personal · cálculo de duración
// - Días de vacaciones contados como días HÁBILES (lunes a viernes, sin feriados del país).
// - Regla general de tiempo: tiempo en horas = horas + (días × HORAS_POR_DIA).
// Lo usa el dashboard (public/dashboards/Recursos Humanos/rrhh_original.html) y también se puede
// importar desde Node para probarlo. No consulta nada: solo hace cuentas con lo que recibe.
// ════════════════════════════════════════════════════════════════════════════════════════════
(function (global) {
  'use strict';

  // Un día de trabajo tiene 8 horas. Si cambia, se cambia SOLO aquí.
  var HORAS_POR_DIA = 8;

  // Las fechas de SharePoint pueden venir en hora UTC (por ejemplo 2026-12-07T06:00:00Z).
  // Guatemala y El Salvador están en UTC-6: se restan 6 horas antes de tomar la fecha.
  var DESFASE_HORAS_LOCAL = -6;

  // ⚠ LISTA PENDIENTE DE CONFIRMAR CON RRHH ⚠
  // Feriados por año y por país. El nombre del país debe ser igual al que trae el campo «pais»
  // («Guatemala» o «El Salvador»). Formato: 'MM-DD'.
  // - completos: ese día no cuenta como día de vacaciones.
  // - medios: si cae dentro de unas vacaciones cuenta como medio día (0.5).
  // Pendiente con RRHH: confirmar la lista completa y cómo tratar el 24 y el 31 de diciembre en Guatemala
  // (por ahora son medio día).
  // Para agregar 2027, copiar el bloque de 2026 con las fechas de ese año.
  // Si un año no tiene lista, se cuentan solo los fines de semana (sin feriados).
  var FERIADOS = {
    2026: {
      'Guatemala': {
        completos: ['01-01', '04-02', '04-03', '04-04', '05-01', '06-30', '09-15', '10-20', '11-01', '12-25'],
        medios: ['12-24', '12-31']
      },
      'El Salvador': {
        completos: ['01-01', '04-02', '04-03', '04-04', '05-01', '05-10', '06-17', '08-06', '09-15', '11-02', '12-25'],
        medios: []
      }
    }
  };

  // TEMPORAL: la API de SharePoint entrega algunas fechas de vacaciones con un día de más. Quitar esta lista
  // cuando la API mande Inicio_vacaciones y Fin_vacaciones con hora y zona.
  // Formato: 'ID': { inicio: 'AAAA-MM-DD', fin: 'AAAA-MM-DD' } con la fecha que se ve en SharePoint.
  // Estas fechas reemplazan a las de la API ANTES de contar los días hábiles.
  var CORRECCIONES_FECHAS = {
    '5516': { inicio: '2026-10-19', fin: '2026-10-19' } // SharePoint dice 19/10/2026; la API manda 20/10/2026
  };

  // Texto del aviso que se muestra en el dashboard.
  var AVISO_VACACIONES = 'Días de vacaciones = días hábiles (lunes a viernes, sin feriados). ' +
    'Lista de feriados PENDIENTE DE CONFIRMAR CON RRHH.';

  // Tipos de acción que no llevan duración: no se cuentan como «sin duración».
  var TIPOS_SIN_DURACION = ['Renuncia'];

  // ── Fechas ──────────────────────────────────────────────────────────────────────────────────
  // Convierte lo que venga de SharePoint a una fecha local 'AAAA-MM-DD'. Devuelve null si no se entiende.
  function fechaLocal(valor) {
    if (valor === null || valor === undefined) return null;
    var t = String(valor).trim();
    if (!t) return null;
    // Solo fecha (2026-12-07): ya es la fecha local.
    if (/^\d{4}-\d{2}-\d{2}$/.test(t)) return t;
    // Fecha con hora y zona (Z o +hh:mm): se pasa a hora local (UTC-6) y se toma el día.
    if (/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}/.test(t) && /(Z|[+-]\d{2}:?\d{2})$/.test(t)) {
      var ms = Date.parse(t.replace(' ', 'T'));
      if (isNaN(ms)) return null;
      return new Date(ms + DESFASE_HORAS_LOCAL * 3600000).toISOString().slice(0, 10);
    }
    // Fecha con hora pero sin zona: ya es hora local, se toma el día tal cual.
    if (/^\d{4}-\d{2}-\d{2}[T ]/.test(t)) return t.slice(0, 10);
    return null;
  }

  // Cuánto vale un día dentro de unas vacaciones: 1 (hábil), 0.5 (medio feriado) o 0 (fin de semana o feriado).
  function valorDelDia(iso, pais) {
    var dia = new Date(iso + 'T00:00:00Z').getUTCDay(); // 0 = domingo, 6 = sábado
    if (dia === 0 || dia === 6) return 0;
    var lista = (FERIADOS[iso.slice(0, 4)] || {})[pais];
    if (!lista) return 1;
    var mmdd = iso.slice(5);
    if (lista.completos.indexOf(mmdd) !== -1) return 0;
    if (lista.medios.indexOf(mmdd) !== -1) return 0.5;
    return 1;
  }

  // Días hábiles entre dos fechas, contando las dos. Devuelve null si falta una fecha o si el fin es antes del inicio.
  function diasHabiles(inicio, fin, pais) {
    var a = fechaLocal(inicio), b = fechaLocal(fin);
    if (!a || !b || b < a) return null;
    var total = 0;
    for (var t = Date.parse(a + 'T00:00:00Z'), finMs = Date.parse(b + 'T00:00:00Z'); t <= finMs; t += 86400000) {
      total += valorDelDia(new Date(t).toISOString().slice(0, 10), pais);
    }
    return total;
  }

  // ── Vacaciones ──────────────────────────────────────────────────────────────────────────────
  // ¿El texto de la solicitud habla de prima vacacional (un pago, no días de descanso)?
  function mencionaPrima(texto) {
    var t = String(texto || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
    return /prima\s+(de\s+)?vacacion/.test(t);
  }

  function numero(v) {
    if (v === null || v === undefined || String(v).trim() === '') return null;
    var n = parseFloat(v);
    return isNaN(n) ? null : n;
  }

  // Fechas de inicio y fin de unas vacaciones, ya pasadas a fecha local y con la corrección temporal aplicada
  // (CORRECCIONES_FECHAS) si el ID está en la lista. Devuelve { inicio, fin, corregida }.
  function fechasVacaciones(id, inicio, fin) {
    var c = CORRECCIONES_FECHAS[String(id == null ? '' : id).trim()];
    return { inicio: fechaLocal(c ? c.inicio : inicio), fin: fechaLocal(c ? c.fin : fin), corregida: !!c };
  }

  // Decide los días de unas «Vacaciones anuales» y de dónde salieron. Orden:
  //   1. «formulario»: el valor que llenó la persona en SharePoint.
  //   2. «prima»: el texto habla de prima vacacional y trae 0 días → se queda en 0 (es un pago).
  //   3. Con fecha de inicio y de fin:
  //      - «medio día»: inicio y fin son el mismo día y el texto dice 0.5 → 0.5.
  //      - «fechas»: días hábiles entre inicio y fin. Si el fin es antes del inicio → sin dato.
  //   4. «texto»: sin fechas, el valor que ya traía dias_vacaciones (leído del texto).
  // Si el ID está en CORRECCIONES_FECHAS se usan esas fechas (origen «fechas corregidas»).
  // datos = { id, diasTexto, diasOrigen, inicio, fin, pais, justificacion }
  // Devuelve { dias, origen, inicio, fin, corregida }
  //   origen: 'formulario' | 'prima' | 'medio día' | 'fechas' | 'fechas corregidas' | 'texto' | 'sin dato'
  //   inicio y fin: las fechas locales que se usaron (ya corregidas), o null
  function diasVacaciones(datos) {
    var d = datos || {};
    var f = fechasVacaciones(d.id, d.inicio, d.fin);
    function salida(dias, origen) { return { dias: dias, origen: origen, inicio: f.inicio, fin: f.fin, corregida: f.corregida }; }
    var valorTexto = numero(d.diasTexto);
    if (d.diasOrigen === 'formulario' && valorTexto !== null) return salida(valorTexto, 'formulario');
    if (valorTexto === 0 && mencionaPrima(d.justificacion)) return salida(0, 'prima');
    if (f.inicio && f.fin) {
      if (f.fin < f.inicio) return salida(null, 'sin dato');
      if (f.inicio === f.fin && valorTexto === 0.5) return salida(0.5, 'medio día');
      return salida(diasHabiles(f.inicio, f.fin, d.pais), f.corregida ? 'fechas corregidas' : 'fechas');
    }
    return valorTexto === null ? salida(null, 'sin dato') : salida(valorTexto, 'texto');
  }

  // ── Tiempo total ────────────────────────────────────────────────────────────────────────────
  // Tiempo en horas = horas + (días × HORAS_POR_DIA). Lo vacío cuenta como 0.
  function tiempoEnHoras(horas, dias) {
    return (Number(horas) || 0) + (Number(dias) || 0) * HORAS_POR_DIA;
  }

  // ¿Este tipo de acción no lleva duración (por ejemplo, una renuncia)?
  function tipoSinDuracion(tipo) {
    return TIPOS_SIN_DURACION.indexOf(String(tipo || '').trim()) !== -1;
  }

  global.RrhhDuracion = {
    HORAS_POR_DIA: HORAS_POR_DIA,
    FERIADOS: FERIADOS,
    AVISO_VACACIONES: AVISO_VACACIONES,
    TIPOS_SIN_DURACION: TIPOS_SIN_DURACION,
    CORRECCIONES_FECHAS: CORRECCIONES_FECHAS,
    fechaLocal: fechaLocal,
    fechasVacaciones: fechasVacaciones,
    diasHabiles: diasHabiles,
    mencionaPrima: mencionaPrima,
    diasVacaciones: diasVacaciones,
    tiempoEnHoras: tiempoEnHoras,
    tipoSinDuracion: tipoSinDuracion
  };
})(typeof window !== 'undefined' ? window : globalThis);
