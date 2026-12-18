// Canales de marketing · textos del MANUAL DE USO (botón «i» del encabezado, 18/12/2026). Uno por pestaña: el botón
// abre el de la pestaña activa (Mailing o Redes sociales). Mismo formato que public/assets/js/manuales.js.
export const MANUALES_MARKETING = {
  mailing: {
    titulo: 'Mailing',
    intro: 'Resultados de las campañas de correo enviadas con **Brevo** a los clientes de **Guatemala** y **El Salvador**, cruzados en solo lectura con la cartera del Store de clientes.',
    secciones: [
      { titulo: 'Para qué sirve', items: [
        'Ver cuántos correos llegaron, cuántos se abrieron y cuántos tuvieron clic.',
        'Comparar campañas y comerciales, y saber **quién abrió y quién hizo clic** en cada envío.',
        'Encontrar los correos que rebotaron para que el ejecutivo los corrija en el Store.',
      ] },
      { titulo: 'Conceptos clave', items: [
        "**Rebote duro (permanente):** el servidor del cliente dice que la dirección **no existe** (código 5.1.1 o «user unknown») o que el dominio (lo que va después de la @) no tiene correo. Reenviar no sirve: **hay que corregir el correo**.",
        "**Rebote temporal:** buzón lleno, servidor que no respondió o rechazo pasajero. **El correo puede estar bien**: se reintenta. Si el dominio no existe, el dashboard lo cuenta como duro aunque Brevo diga temporal.",
        "**Bloqueado por filtro o política:** el antispam o las reglas del servidor del cliente lo rechazaron. **No prueba** que la dirección esté mala.",
        "**Sin confirmación:** enviados que Brevo todavía no confirmó como entregados ni como rebote.",
        "**Apertura automática (Apple):** iPhone y Mac abren el correo solos para cargar las imágenes; **no es una persona leyendo**.",
        "**Correos vs. Personas:** Correos = envíos hechos; Personas = direcciones distintas (una persona puede recibir varias campañas).",
        "**Pendiente → Avisado → Corregido → Confirmado:** se avisa al ejecutivo; pasa a Corregido cuando cambia el correo en el Store, y a Confirmado cuando al correo nuevo le llega una campaña. Si solo lo borra sin poner otro, queda **Quitado** y sigue pendiente.",
      ] },
      { titulo: 'Indicadores', items: [
        '**Entrega:** de cada 100 enviados, cuántos llegaron al buzón.',
        '**Apertura** y **Clic:** de cada 100 entregados, cuántos se abrieron o tuvieron clic. Ojo: la apertura registrada **incluye** las automáticas de Apple; en «¿Quién abrió y quién hizo clic?» se ven aparte.',
        '**Rebotes:** correos que no llegaron (temporal o permanente). **Por corregir:** los que el ejecutivo tiene que cambiar.',
      ] },
      { titulo: 'Subpestañas', items: [
        '**Resultados generales:** los totales del período.',
        '**Comparar campañas:** ranking por campaña y por comercial; clic en una fila para su detalle.',
        '**Correos por corregir:** rebotes por ejecutivo, con su aviso y el estado Pendiente, Corregido o Confirmado.',
        '**Detalle por correo, Relación con clientes, Leads** y **Cargo y objetivo.**',
      ] },
      { titulo: 'Filtros', items: [
        '**País** (GT o SV) y **Cliente** (empresa, código o ejecutivo).',
        'Las campañas con menos de 20 envíos se ocultan del ranking hasta que las incluyas.',
      ] },
      { titulo: 'Colores de la entrega', items: [
        { color: 'verde', texto: '**Verde:** 100 %.' },
        { color: 'amarillo', texto: '**Amarillo:** de 90 % a 99,9 %.' },
        { color: 'rojo', texto: '**Rojo:** menos de 90 %.' },
      ], nota: 'La meta de entrega es **90 %**.' },
      { titulo: 'Cómo usarlo', items: [
        'Elegí una subpestaña y ajustá los filtros de arriba.',
        'Clic en una campaña o en un comercial para ver su detalle ahí mismo.',
        'Las tablas de personas se descargan en **Excel**. Nada de esta pantalla envía correos por sí solo.',
      ] },
    ],
  },
  redes: {
    titulo: 'Redes sociales',
    intro: 'Facebook e Instagram de **RED GT**, **RED SV** y **DATA RED**: publicaciones, anuncios pagados y mensajes, con datos de Meta en solo lectura.',
    secciones: [
      { titulo: 'Para qué sirve', items: [
        'Ver cómo le fue a cada marca en el mes y compararlo con otros meses.',
        'Saber qué publicaciones y formatos funcionan mejor.',
        'Revisar la inversión en anuncios, cuántos mensajes trajo y cuántos se volvieron lead.',
      ] },
      { titulo: 'Conceptos clave', items: [
        "**Alcance:** cuántas personas distintas vieron el contenido. **Frecuencia:** cuántas veces, en promedio, lo vio cada una.",
        "**Interacciones:** reacciones, comentarios y compartidos.",
        "**Pauta normal vs. ADS:** pauta normal = anuncio hecho con el botón «Promocionar»; ADS = anuncio creado en el Administrador de anuncios.",
        "**Mensaje:** conversación que alguien inicia desde un anuncio. **Costo por mensaje** = inversión ÷ mensajes.",
        "**Lead:** un mensaje que se volvió prospecto calificado. **Tasa** = leads ÷ mensajes: dice qué tan buenos son los mensajes.",
        "**Reclutamiento:** los anuncios de empleo no se cuentan en la inversión ni en los mensajes.",
      ] },
      { titulo: 'Indicadores', items: [
        '**Alcance, interacciones, publicaciones** y **mensajes** por marca y red.',
        '**Inversión, costo por mensaje** y **mensajes que se volvieron lead** (calidad de los mensajes).',
        '**Proyección del próximo mes** con tres escenarios: si seguimos igual, lo más probable y si mejoramos.',
      ] },
      { titulo: 'Subpestañas', items: [
        '**Resumen:** lo importante del mes, hallazgos, embudo y ¿qué mes fue mejor?',
        '**Publicaciones:** rendimiento por formato, semanas y ¿Cómo lanzar?',
        '**Anuncios:** pautas normales vs ADS, período, proyección y estado de la cuenta en Meta.',
      ] },
      { titulo: 'Filtros', items: [
        '**Mes:** podés marcar uno o varios meses para comparar.',
        '**País** y **marca** según la vista.',
      ] },
      { titulo: 'Cómo usarlo', items: [
        'Elegí el mes arriba y recorré las subpestañas.',
        'Clic en una tarjeta o en una columna del embudo para abrir su detalle.',
        'Si sale «No se pudieron leer los datos de Meta», la conexión con Meta falló: recargá más tarde.',
      ] },
    ],
  },
}
