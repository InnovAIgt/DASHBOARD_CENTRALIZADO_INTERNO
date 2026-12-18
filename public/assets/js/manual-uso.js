/* Manual de uso de los dashboards HTML (18/12/2026).
   Uso en cada página, al final del <body>:
     <link rel="stylesheet" href="../../assets/css/manual-uso.css">
     <script src="../../assets/js/manuales.js"></script>
     <script src="../../assets/js/manual-uso.js" data-manual="flash-altas"></script>
   Pone el botón «i» arriba a la derecha y abre SOLO el manual de esa página (window.MANUALES_DE_USO[clave]).
   Se cierra con la X, con Escape o con clic afuera. No lee ni envía datos: solo muestra texto fijo. */
(function () {
  var guion = document.currentScript;
  var clave = guion && guion.getAttribute('data-manual');
  var COLORES = { rojo: '#d94a5f', ambar: '#d9a520', amarillo: '#e6c229', verde: '#2fae74', gris: '#8c93a3', naranja: '#e08a3c', azul: '#4f8fd8', morado: '#a855f7' };

  // Cada sección con su color e ícono (por el título). Iconos de línea, estilo lucide.
  var ICONOS = {
    objetivo: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
    conceptos: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
    indicadores: '<path d="M3 3v18h18"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>',
    filtros: '<path d="M22 3H2l8 9.46V19l4 2v-8.54L22 3z"/>',
    colores: '<rect x="7" y="2" width="10" height="20" rx="5"/><circle cx="12" cy="7" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="12" cy="17" r="1.6"/>',
    pestanas: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18"/><path d="M9 3v6"/>',
    uso: '<path d="M9 18h6"/><path d="M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2z"/>',
    otro: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
  };
  var COLOR_SECCION = { objetivo: '#4f8fd8', conceptos: '#2fb8c4', indicadores: '#8b74ff', filtros: '#2fb3a3', colores: '#e0a526', pestanas: '#e0526a', uso: '#3fbf7f', otro: '#8c93a3' };
  function tipoSeccion(t) {
    var x = String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    if (x.indexOf('para que') === 0) return 'objetivo';
    if (x.indexOf('concepto') === 0) return 'conceptos';
    if (x.indexOf('indicador') === 0) return 'indicadores';
    if (x.indexOf('filtro') === 0) return 'filtros';
    if (x.indexOf('color') === 0 || x.indexOf('estado') === 0) return 'colores';
    if (x.indexOf('subpesta') === 0 || x.indexOf('pesta') === 0) return 'pestanas';
    if (x.indexOf('como usar') === 0) return 'uso';
    return 'otro';
  }

  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  // Texto con **negrita** (lo demás se escapa).
  function texto(t) { return esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>'); }
  function item(x) {
    if (typeof x === 'string') return '<li>' + texto(x) + '</li>';
    var c = COLORES[x.color] || x.color || COLORES.gris;
    return '<li class="is-color"><span class="mu-color" style="background:' + esc(c) + ';box-shadow:0 0 0 3px rgba(255,255,255,.06),0 0 10px ' + esc(c) + '"></span>' + texto(x.texto) + '</li>';
  }
  function html(m) {
    return '<div class="mu-cabeza"><div><span class="mu-rotulo">Manual de uso</span><h2 class="mu-titulo" id="muTitulo">' + esc(m.titulo) + '</h2></div>'
      + '<button type="button" class="mu-cerrar" aria-label="Cerrar el manual">×</button></div>'
      + (m.intro ? '<p class="mu-intro">' + texto(m.intro) + '</p>' : '')
      + (m.secciones || []).map(function (s) {
        var k = tipoSeccion(s.titulo);
        return '<section class="mu-seccion is-' + k + '" style="--mu-c:' + COLOR_SECCION[k] + '"><h3><span class="mu-ico" aria-hidden="true"><svg viewBox="0 0 24 24">' + ICONOS[k] + '</svg></span>' + esc(s.titulo) + '</h3>'
          + (s.items && s.items.length ? '<ul>' + s.items.map(item).join('') + '</ul>' : '')
          + (s.nota ? '<p class="mu-nota">' + texto(s.nota) + '</p>' : '') + '</section>';
      }).join('');
  }

  var fondo = null, boton = null, antes = null;
  function cerrar() {
    if (!fondo) return;
    fondo.remove(); fondo = null;
    document.removeEventListener('keydown', tecla, true);
    if (antes && antes.focus) antes.focus();
  }
  function tecla(e) { if (e.key === 'Escape') { e.stopPropagation(); cerrar(); } }
  function abrir() {
    var m = (window.MANUALES_DE_USO || {})[clave];
    if (!m || fondo) return;
    antes = document.activeElement;
    fondo = document.createElement('div');
    fondo.className = 'mu-fondo';
    fondo.innerHTML = '<div class="mu-ventana" role="dialog" aria-modal="true" aria-labelledby="muTitulo" tabindex="-1">' + html(m) + '</div>';
    fondo.addEventListener('click', function (e) { if (e.target === fondo) cerrar(); });
    fondo.querySelector('.mu-cerrar').addEventListener('click', cerrar);
    document.body.appendChild(fondo);
    document.addEventListener('keydown', tecla, true);
    fondo.querySelector('.mu-ventana').focus();
  }
  function montar() {
    var m = (window.MANUALES_DE_USO || {})[clave];
    if (!m) { console.warn('[Manual de uso] no hay manual para «' + clave + '»'); return; }
    boton = document.createElement('button');
    boton.type = 'button';
    boton.className = 'mu-boton';
    boton.textContent = 'i';
    boton.setAttribute('aria-label', 'Abrir el manual de uso de ' + m.titulo);
    boton.title = 'Manual de uso';
    boton.addEventListener('click', abrir);
    document.body.appendChild(boton);
  }
  window.ManualUso = { abrir: abrir, cerrar: cerrar };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', montar); else montar();
})();
