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

  'activaciones': {
    titulo: 'Control de Clientes y Activaciones',
    intro: 'Seguimiento en tiempo real de clientes radicados en **Guatemala** y **El Salvador**: en qué etapa van, si cumplen con el **SLA** (plazo en horas hábiles L–V 8am–6pm) y qué **equipos** y **SIMs** tienen asignados en Workflow y Ofertas SAN.',
    secciones: [
      { titulo: 'Para qué sirve', items: [
        'Medir el cumplimiento del **SLA global** (< 104 horas laborables) y detectar cuellos de botella por etapa.',
        'Controlar cuántos clientes, altas y equipos están en proceso, finalizados o cancelados.',
        'Revisar la condición de los equipos (**Nuevo**, **Usado**, **Refurbished**) y cruzar **Ofertas SAN** con **Workflow** (modelos, cantidades, bodega, IMEI/series y plan SIM).',
        'Descargar el reporte en **Excel** o **PDF** con los módulos y filtros elegidos.',
      ] },
      { titulo: 'Indicadores', items: [
        '**SLA Global y por Etapa (GT y SV):** porcentaje en tiempo y tarjetas por fase (1. Gestión Inicial: 8h; 2. Petición Recursos, 3. Registro Central, 4. Prep. Técnica y 5. Despliegue: 24h c/u).',
        '**Clientes radicados (Total, En proceso, Finalizados, Cancelados):** muestran clientes, altas (anexos) y equipos; clic en cualquier tarjeta filtra la tabla.',
        '**Equipos (≤ Altas) y SIMs:** los equipos en KPIs siempre respetan las altas anexadas en Workflow y usan la Oferta SAN (vinculada por **ofrcor**) para clasificar **Nuevo**, **Usado** o **Refurbished**. Si una oferta SAN trae más unidades que las altas anexadas, se avisa debajo de Total Equipos. Si hay radios sin SIM registrada en anexos o SAN, se avisa debajo de Total SIMs (sin inventar cifras).',
        '**Volumen de Operaciones por Tipo:** gráfica apilada **Por mes** o **Por semana** dividida en **Adiciones**, **Nuevas** y **Renovaciones** con el total arriba de cada barra.',
        '**Comparativa Mensual por País:** ingresadas, finalizadas, canceladas y en tiempo SLA mes a mes en GT y SV.',
        '**Cuellos de Botella por Etapa:** promedio real en horas contra el límite SLA y mapa de calor mensual; clic en una barra abre las pre-ofertas excedidas.',
        '**Evolución Mensual de Equipos Entregados:** barras apiladas por condición junto con la línea de ciclo promedio en días.',
      ] },
      { titulo: 'Pestañas', items: [
        '**Resumen:** tableros SLA, tarjetas de clientes/equipos/SIMs y todas las gráficas comparativas.',
        '**Clientes por etapa:** las 5 fases operativas (clic abre sus 3 tablas: vencidos, por vencer y en tiempo) + **Listado General de Detalle de Clientes** con buscador.',
        '**Categorías:** tarjetas de **Adición, Venta Nueva, Renovación y Backup**, condición de inventario en Ofertas SAN, **Equipos por Modelo**, **Top 10 Clientes** y auditoría de anexos.',
        '**Informe detallado:** tabla completa para buscar por pre-oferta, cliente, serie/IMEI o bodega y exportar a **Excel**.',
      ] },
      { titulo: 'Filtros', items: [
        '**Operaciones:** Todos, GT o SV.',
        '**Período:** fechas desde y hasta; la flecha circular restablece el mes actual.',
        '**Filtros:** checklist por **Estado**, **Negocio**, **Etapas** y **Condición SLA**.',
      ] },
      { titulo: 'Colores del SLA', items: [
        { color: 'verde', texto: '**En tiempo (< 80% SLA):** avanza dentro del plazo esperado.' },
        { color: 'amarillo', texto: '**Por vencer (80%–100%):** próximo a cumplir el límite de horas.' },
        { color: 'rojo', texto: '**Vencido (> 100%):** superó el SLA de etapa o el SLA global de 104h.' },
        { color: 'azul', texto: '**En proceso / Entregado:** tarjetas e indicadores informativos de avance e inventario.' },
      ] },
      { titulo: 'Cómo usarlo', items: [
        'Elegí país, período y filtros arriba para actualizar todas las pestañas a la vez.',
        'En **Volumen de Operaciones por Tipo**, alterná entre **Por mes** (ideal para varios meses) y **Por semana** (ideal para el mes actual).',
        'Hacé clic en **Ver Ficha** en cualquier fila para abrir el cruce **Oferta SAN vs Workflow** (validación de modelo, condición, **series/IMEI**, **Bodega** y **SIM**), anexos y cronología por fase.',
      ] },
    ],
  },

  'facturacion-linea': {
    titulo: 'Facturación por línea',
    intro: 'Control de facturas emitidas, cobros, saldos pendientes y notas de crédito en **Guatemala** y **El Salvador**, desglosado por **línea de negocio** (**DATARED**, **INFRA**, **RED PTT**) y mostrando montos **Sin IVA** y **Con IVA**.',
    secciones: [
      { titulo: 'Para qué sirve', items: [
        'Saber cuánto se ha facturado (**Sin IVA** arriba y **Con IVA** debajo), cuánto está **pagado al corte** y cuánto sigue **pendiente o vencido**.',
        'Comparar mes a mes por línea de negocio (**DATARED**, **INFRA**, **RED PTT**) y por tipo: **Cíclica** y **Manuales automáticas** (que incluye **Refacturación** dentro).',
        'Distinguir si una **Refacturación** pertenece al **mismo mes** (factura base y reemplazo en el mismo mes), a **otro mes** (anula una factura de otro mes) o si aún **no tiene cruce NC** en SAP.',
        'Detectar **clientes activos no facturados** en el período y auditar **notas de crédito** y refacturaciones.',
        'Exportar reportes a **Excel**, **CSV** o **PDF** con los filtros seleccionados.',
      ] },
      { titulo: 'Indicadores', items: [
        '**Facturas emitidas, Clientes facturados** y **Clientes activos:** clic en Clientes activos lleva a los no facturados; si filtrás **SV**, clic en Facturas emitidas abre el detalle de **DTE de El Salvador**.',
        '**Monto facturado:** muestra dos subcuadros — **Sin IVA** (subtotal neto, cifra principal) y **Con IVA** (total facturado).',
        '**Pagado al corte** y **Saldo pendiente:** montos cobrados, facturas saldadas, saldo por cobrar y saldo vencido.',
        '**Clientes por línea de negocio** y **Desglose por tipo de facturación:** resumen con subcuadritos **Sin IVA / Con IVA** para **DATARED**, **INFRA**, **RED PTT**, **Cíclica** y **Manuales automáticas** (con **Sin refacturación** e **Incluye Refacturación** adentro, separando **Mismo mes**, **Otro mes** y **Sin cruce NC**).',
        '**Facturación mensual y cobro:** barras por mes con pagado, pendiente y vencido; al pasar sobre el vencido ves **activos vs. inactivos** y al hacer clic abrís la tabla de vencidos.',
        '**Facturación mensual por línea de negocio:** barras comparativas por mes con **líneas promedio punteadas** (cuando dos promedios están muy cerca, como DATA e INF, se dibujan como dos líneas paralelas separadas y con guiones alternados para distinguir ambos colores) y detalle **Sin IVA / Con IVA** al pasar el cursor.',
        '**Mix mensual por tipo de facturación:** barras apiladas mes a mes de **Cíclica** y **Manuales automáticas** (con **Refacturación** envuelta dentro del bloque azul).',
        '**Clientes activos no facturados** y **Documentos emitidos:** cruce contra cartera activa de cobros y tabla completa de facturas.',
        '**Notas de crédito y conciliación:** clasifica automáticamente las NC en **Valor diferente**, **Sin refacturación** e **Igual valor**, mostrando motivos y recurrencia.',
      ] },
      { titulo: 'Pestañas', items: [
        '**Facturación:** KPIs, resúmenes por línea y tipo, gráficas mensuales, no facturados, documentos emitidos y auditoría de notas de crédito.',
        '**Informe detallado:** vista **Por cliente** (cuánto facturó, pagó y debe, desplegable por factura) y vista **Por factura** con búsqueda y exportación a **Excel / CSV**.',
      ] },
      { titulo: 'Filtros', items: [
        '**Operaciones:** Todos, GT o SV.',
        '**Divisa ($ / Q):** convierte entre dólares y quetzales usando la tasa oficial del Banco de Guatemala.',
        '**Período:** fechas desde y hasta; la flecha circular vuelve al rango por defecto.',
        '**Filtros:** checklist de **Línea de negocio**, **Tipo de factura** (**Cíclica**, **Manuales automáticas**, **Refacturación (Manuales automáticas)**), **Estado de pago** (Pagadas, Pendientes, Vencidas) y **Cartera clientes** (Activos, Inactivos).',
      ] },
      { titulo: 'Colores y estados', items: [
        { color: 'verde', texto: '**Pagada / Igual valor / Mismo mes:** factura saldada al corte, NC refacturada por el mismo monto o refacturación del mismo mes que la factura base.' },
        { color: 'ambar', texto: '**Pendiente / Valor diferente / Otro mes:** saldo dentro de plazo, refacturación por otro monto o refacturación que anula una factura de otro mes.' },
        { color: 'rojo', texto: '**Vencida / Sin refacturación:** factura con fecha de vencimiento superada o nota de crédito sin reemplazo.' },
        { color: 'azul', texto: '**Manuales automáticas / Sin IVA:** facturación manual automática (incluye refacturación) y cifra principal neta antes de impuestos.' },
      ] },
      { titulo: 'Cómo usarlo', items: [
        'Elegí país, moneda (**$ / Q**), fechas y filtros arriba para actualizar todo el tablero.',
        'Pasá el cursor sobre las gráficas para ver valores **Sin IVA / Con IVA** (y el desglose mismo mes vs. otro mes en Refacturación) y hacé clic en vencidos o tarjetas para abrir su detalle.',
        'Entrá a **Informe detallado** para revisar cliente por cliente y descargar **Excel** o **CSV**; **PDF** te permite elegir qué secciones imprimir.',
      ] },
    ],
  },
};
