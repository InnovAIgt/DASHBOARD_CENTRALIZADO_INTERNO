/* Textos de los manuales de uso de los dashboards HTML (18/12/2026). Uno por página; la clave va en
   data-manual del <script src="manual-uso.js">. Formato: intro, y secciones con items (texto con **negrita**,
   o { color, texto } para los colores) y una nota opcional. Solo texto fijo, sin datos de clientes. */
window.MANUALES_DE_USO = {
  'flash-altas': {
    titulo: 'Flash de altas',
    intro: 'Altas registradas por los ejecutivos de ventas en **Guatemala** y **El Salvador**: cuántas, de qué tipo, cuánto valen al mes y cómo va cada ejecutivo contra su meta.',
    secciones: [
      { titulo: 'Para qué sirve', items: [
        'Ver cuántas altas lleva el equipo y cada ejecutivo en el período.',
        'Comparar ejecutivos, meses y países.',
        'Detectar a quién hay que darle seguimiento («Ejecutivos que requieren atención»).',
        'Sacar un PDF, Excel o CSV con los filtros que elegiste.',
      ] },
      { titulo: 'Conceptos clave', items: [
        '**Alta:** un anexo (servicio contratado) que ya quedó registrado.',
        '**En proceso:** un anexo radicado que todavía no se vuelve alta.',
        '**Radicadas:** altas + en proceso. Es el número que se compara con la meta.',
        '**Nueva / Adición:** alta de un cliente nuevo, o servicio que se le suma a un cliente que ya tenía.',
        '**Unidades:** equipos entregados. Un anexo puede llevar varios equipos.',
        '**Valor mensual de servicios:** lo que pagan al mes los servicios de esas altas.',
        '**Fecha de corte:** hasta qué día y hora llegan los datos.',
      ] },
      { titulo: 'Indicadores', items: [
        '**Altas:** anexos ya registrados. **En proceso:** los que van en camino. **Radicadas:** altas + en proceso.',
        '**Unidades (equipos), Clientes, Valor mensual de servicios y % altas nuevas.**',
        '**Top 3 ejecutivos, Altas por ejecutivo** (nuevas y adiciones), **por mes** y **por país**.',
        '**Ingreso mensual promedio por equipo:** valor mensual de servicios entre equipos entregados; clic en la dona para el detalle.',
        '**Ejecutivo × mes:** cada mes con Altas, En proceso y Radicadas, y el color de la meta.',
      ] },
      { titulo: 'Filtros', items: [
        '**Operaciones:** Todos, GT o SV.',
        '**Período:** fecha desde y hasta. El botón **$ / Q** cambia la moneda (tipo de cambio del Banco de Guatemala).',
        '**Filtros:** mes, ejecutivo, tipo de alta y tecnología. Se ven como chips; la flecha circular regresa a los filtros por defecto.',
        '**Contar por:** Altas (cada anexo = 1) o Unidades (suma de equipos).',
      ] },
      { titulo: 'Colores de la meta', items: [
        { color: 'verde', texto: '**Verde:** 60 o más radicadas en el mes · meta cumplida.' },
        { color: 'ambar', texto: '**Ámbar:** de 40 a 59 · cerca.' },
        { color: 'rojo', texto: '**Rojo:** menos de 40 · lejos.' },
      ], nota: 'La meta es de **60 por ejecutivo al mes** y se compara contra **Radicadas** (altas + en proceso). El mes en curso, con borde punteado, también se compara contra 60.' },
      { titulo: 'Cómo usarlo', items: [
        'Elegí país, período y filtros arriba: todo el tablero se actualiza.',
        '**Resumen** muestra las gráficas; **Informe detallado** la tabla completa para exportar.',
        'Clic en un ejecutivo para ver su detalle y su rendimiento del año.',
        '**PDF** te deja escoger qué módulos imprimir.',
      ] },
    ],
  },

  'servicio-cliente': {
    titulo: 'Servicio al cliente',
    intro: 'Reclamos de clientes en **Guatemala** y **El Salvador**: cuántos están abiertos, en qué etapa van y si se están atendiendo dentro del **SLA** (el plazo acordado para resolverlos).',
    secciones: [
      { titulo: 'Para qué sirve', items: [
        'Saber cuántos reclamos hay abiertos y cuántos ya vencieron su plazo.',
        'Ver en qué etapa se están atrasando y qué categorías acumulan más casos.',
        'Revisar caso por caso y exportar la lista.',
      ] },
      { titulo: 'Conceptos clave', items: [
        '**SLA global:** el plazo total para resolver el reclamo, desde que se creó.',
        '**SLA de etapa:** el plazo de cada paso del reclamo (cada área tiene su tiempo).',
        '**Vencido solo por etapa:** un paso se atrasó, pero el reclamo sigue dentro del plazo total.',
        '**Backlog:** los reclamos abiertos que se van acumulando sin resolver.',
        '**Antigüedad:** cuántos días lleva abierto. **Días restantes:** cuánto le queda antes de vencer.',
        '**Tiempo de resolución:** cuánto tardó en cerrarse un reclamo ya terminado.',
      ] },
      { titulo: 'Indicadores', items: [
        '**Abiertos (total actual), En tiempo, Por vencer, Vencidas solo por etapa y Vencido por SLA global.**',
        '**Evolución semanal de casos** (últimas 12 semanas, al cierre de cada semana o por día de esta semana).',
        '**Situación actual de los casos, Reclamos por etapa** y **Cumplimiento SLA por etapa.**',
        '**Backlog abierto por categoría:** dónde se acumulan los reclamos pendientes.',
      ] },
      { titulo: 'Filtros', items: [
        '**País:** Todos, GT o SV.',
        '**Desde / Hasta:** el período de creación de los reclamos.',
        '**Filtros:** categoría, etapa y condición SLA. **Limpiar todo** regresa a los filtros por defecto.',
      ] },
      { titulo: 'Colores del plazo', items: [
        { color: 'verde', texto: '**En tiempo:** todavía tiene días disponibles.' },
        { color: 'amarillo', texto: '**Por vencer:** le quedan 0 días, pero aún no incumple.' },
        { color: 'rojo', texto: '**Vencido global:** ya pasó el SLA total del reclamo.' },
        { color: 'ambar', texto: '**Solo por etapa:** se pasó del plazo de una etapa, pero el SLA global sigue vigente.' },
      ] },
      { titulo: 'Cómo usarlo', items: [
        'Las pestañas **Resumen, Reclamos por etapa, Categorías e Informe detallado** cambian la vista; los filtros aplican a todas.',
        'Clic en una tarjeta o en una barra para filtrar esos casos.',
        'En **Informe detallado** descargá Excel o CSV; **PDF** te deja escoger qué módulos imprimir.',
      ] },
    ],
  },

  'acciones-personal': {
    titulo: 'Acciones de personal',
    intro: 'Solicitudes del personal (permisos, vacaciones, tiempo extra y otras acciones) en **Guatemala** y **El Salvador**, y cómo avanzan por sus dos aprobaciones.',
    secciones: [
      { titulo: 'Para qué sirve', items: [
        'Ver cuántas solicitudes hay y en qué estado van.',
        'Saber quién tiene solicitudes pendientes de aprobar: el **primer aprobador** (jefe inmediato) o el **segundo aprobador** (Recursos Humanos).',
        'Revisar el expediente de un empleado y las acciones con duración (horas y días).',
      ] },
      { titulo: 'Conceptos clave', items: [
        '**Acción de personal:** una solicitud del colaborador: permiso, vacaciones, tiempo extra, etc.',
        '**Primer aprobador:** el jefe inmediato; es el primero que la revisa.',
        '**Segundo aprobador:** Recursos Humanos; la revisa después del jefe.',
        '**Caducada:** se venció el plazo sin que nadie respondiera.',
        '**Duración:** las horas o días que pide la acción.',
        '**Líderes que ya no están:** jefes que salieron de la empresa; se ocultan salvo que marqués la casilla.',
      ] },
      { titulo: 'Indicadores', items: [
        '**Por estado:** pendientes, aprobadas, rechazadas y caducadas.',
        '**Primer aprobador (jefe inmediato)** y **Segundo aprobador (Recursos Humanos):** cuántas aprobó, rechazó, dejó caducar o tiene pendientes.',
        '**Resultado final por jefe, Por área y Por tipo de acción.**',
        '**Duración:** total de acciones, horas y días registrados, pendientes de aprobar y tiempo extra.',
      ] },
      { titulo: 'Filtros', items: [
        '**País:** Todas, GT o SV.',
        '**Filtros:** mes, área y tipo de acción. También podés **incluir líderes que ya no están** en la organización.',
        'En **Duración**, la casilla **Solo con duración** deja solo las acciones con horas o días.',
      ] },
      { titulo: 'Estados', items: [
        { color: 'amarillo', texto: '**Pendiente 1.er aprobador:** espera la aprobación del jefe inmediato.' },
        { color: 'gris', texto: '**Pendiente 2.º aprobador:** el jefe ya aprobó; falta Recursos Humanos.' },
        { color: 'azul', texto: '**Aprobada 2.º aprobador:** aprobada por los dos.' },
        { color: 'naranja', texto: '**Rechazada 1.er aprobador:** el jefe inmediato no la aprobó.' },
        { color: 'rojo', texto: '**Rechazada 2.º aprobador:** Recursos Humanos no la aprobó.' },
        { color: 'morado', texto: '**Caducada:** nadie la aprobó a tiempo (en el 1.er o en el 2.º aprobador).' },
      ] },
      { titulo: 'Cómo usarlo', items: [
        'Las pestañas **Resumen, Informe detallado y Duración** cambian la vista; los filtros de arriba aplican a todas.',
        'Clic en un jefe, un área o un estado para ver el detalle de esas solicitudes.',
        'Descargá **Excel** o **CSV** de la tabla; **PDF** te deja escoger qué módulos imprimir.',
      ] },
    ],
  },
};
