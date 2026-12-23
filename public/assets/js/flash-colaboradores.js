// ════════════════════════════════════════════════════════════════════════════════════════════
// Flash de altas y de renovaciones · colaboradores de SAN (21/12/2026, pedido de Keily)
// - Quién está activo o inactivo sale SOLO de la API de colaboradores (ruta /api/ventas/colaboradores).
// - La meta de 60 de un mes se reparte por los días que la persona trabajó ese mes (decisión de Keily, 21/12/2026):
//   si entró el 15 de un mes de 30 días, ese mes su meta es 60 × 16 / 30 = 32. Igual el mes en que salió.
//   Los meses antes de entrar o después de salir no llevan meta (0). Los meses completos, 60.
// - Sin la API (o si la persona no aparece en ella): se usa lo que está escrito a mano en EJECUTIVOS, como antes.
// Lo usan public/dashboards/ventas/flash-altas.html y flash-renovaciones.html; también se puede importar desde Node
// para probarlo. No consulta nada: solo hace cuentas con lo que recibe.
// ════════════════════════════════════════════════════════════════════════════════════════════
(function (global) {
  'use strict';

  var FECHA = /^\d{4}-\d{2}-\d{2}$/;
  var fecha = function (v) { var t = String(v == null ? '' : v).trim().slice(0, 10); return FECHA.test(t) && t >= '1990-01-01' ? t : null; };
  var diasDelMes = function (mes) { var p = mes.split('-'); return new Date(Date.UTC(+p[0], +p[1], 0)).getUTCDate(); };
  var dia = function (f) { return Number(f.slice(8, 10)); };

  // Respuesta de la ruta → { CODIGO: { nombre, pais, estado, area, ingreso, egreso } }. Sin lista útil → null.
  function indice(json) {
    var filas = json && Array.isArray(json.data) ? json.data : null;
    if (!filas || !filas.length) return null;
    var idx = {};
    filas.forEach(function (r) {
      var c = String((r && r.anacod) || '').trim().toUpperCase();
      if (!c || idx[c]) return;
      var estado = String(r.estado || '').trim().toUpperCase();
      idx[c] = {
        nombre: String(r.nombre || '').trim(), pais: String(r.pais || '').trim().toUpperCase(), estado: estado,
        area: String(r.area || '').trim().toUpperCase(),
        ingreso: fecha(r.fecha_ingreso), egreso: estado === 'I' ? fecha(r.fecha_egreso) : null
      };
    });
    return idx;
  }

  // 'activo' / 'inactivo' según la API. Solo «I» es inactivo (los «E», freelance, cuentan como activos).
  function estado(c) { return c && c.estado === 'I' ? 'inactivo' : 'activo'; }

  // Días que trabajó en el mes («AAAA-MM»): { dias, diasMes }. Sin fecha de ingreso, se toma que ya estaba;
  // inactivo sin fecha de egreso → se toma que ya no está (0 días), para no inventar meses de trabajo.
  function diasTrabajados(c, mes) {
    var dm = diasDelMes(mes), ini = mes + '-01', fin = mes + '-' + String(dm).padStart(2, '0');
    if (!c) return { dias: dm, diasMes: dm };
    if (c.estado === 'I' && !c.egreso) return { dias: 0, diasMes: dm };
    var a = c.ingreso && c.ingreso > ini ? c.ingreso : ini;
    var b = c.egreso && c.egreso < fin ? c.egreso : fin;
    return { dias: b < a ? 0 : dia(b) - dia(a) + 1, diasMes: dm };
  }

  // Meta del mes de una persona: metaLlena (60) × días trabajados / días del mes, redondeada.
  function metaMes(c, mes, metaLlena) {
    var d = diasTrabajados(c, mes);
    return d.dias >= d.diasMes ? metaLlena : Math.round(metaLlena * d.dias / d.diasMes);
  }

  // Vendedores activos del área de ventas (VTS) que no están en la lista EJECUTIVOS: para avisar que se agreguen.
  function vendedoresNuevos(idx, lista) {
    if (!idx) return [];
    return Object.keys(idx).filter(function (c) {
      return idx[c].estado === 'A' && idx[c].area === 'VTS' && !Object.prototype.hasOwnProperty.call(lista, c);
    }).sort();
  }

  // De la lista EJECUTIVOS, quién tiene distinto activo/inactivo que la API (para dejar escrito en pantalla qué cambió).
  function diferencias(idx, lista) {
    if (!idx) return [];
    return Object.keys(lista).filter(function (c) {
      return idx[c] && (estado(idx[c]) === 'activo') !== !!lista[c].activo;
    });
  }

  var api = { indice: indice, estado: estado, diasTrabajados: diasTrabajados, metaMes: metaMes, vendedoresNuevos: vendedoresNuevos, diferencias: diferencias };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else global.FlashColaboradores = api;
})(typeof window !== 'undefined' ? window : this);
