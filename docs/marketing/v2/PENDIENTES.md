# Pendientes · Marketing v2

Aquí solo queda lo que **depende de otros** (Ismael, Eduardo, Marketing, el ingeniero, TI, Prospekt IA) o de la
**publicación en producción**. Lo resuelto y las tareas que son solo de Keily están en [BITACORA.md](BITACORA.md)
(entrada del 2026-11-23 «Mailing terminado»). Cuando algo se resuelva, se quita de aquí y se anota en la bitácora con
la fecha.

## Ismael / Marketing

| Pendiente | A quién se le pidió | Fecha | Estado |
|---|---|---|---|
| Exportar a mano en Brevo la campaña 74 (solo rebotes temporales) y pasar solo los nombres de las columnas, sin valores | Ismael | Por confirmar | Pendiente |
| ¿La campaña 70 («DASHBOARD CAMPAIGN OCT 23», 36 destinatarios, 23/10) fue real o de prueba? Su CSV está listo pero no se cargó; si fue real, se carga | Ismael | 2026-11-24 | Pendiente |
| ¿La campaña #74 fue solo para El Salvador? (de 169 destinatarios, 146 son de clientes de SV y solo 2 de GT) | Ismael | 2026-11-23 | Pendiente |
| Revisar la lista de objetivos y sus reglas (8 objetivos creados por Keily el 23/11/2026; DECISIONES.md) | Ismael | 2026-11-23 | Pendiente |
| Mailing por campaña, país y mes: hecho en el dashboard (DECISIONES.md, 16/12). Falta confirmar con Eduardo que los 3 envíos de «Gerentes noviembre» son una campaña y cómo nombrará Marketing las próximas | Keily / Eduardo | 2026-12-16 | Pendiente |
| Mailing · clics y aperturas por persona incompletos: el detalle trae 59 de 217 clics y 1,403 de 1,610 aperturas de Brevo (también en envíos con webhook). Revisar por qué | Keily | 2026-12-16 | Pendiente |
| Confirmar quién puede editar el cargo y el objetivo (y recibir la clave de Marketing) | Ismael | Por confirmar | Pendiente |
| Regla de nombres de campaña entregada a Marketing | Ismael / Laura | Por confirmar | Pendiente |
| Explicar a Marketing las diferencias de clasificación con la plantilla (MAILING.md, sección 9) | Ismael / Laura | Por confirmar | Pendiente |
| Acceso al CRM o bot de leads | Ismael | Por confirmar | Pendiente |
| Acceso a G24 para la calificación de leads (¿quién lo administra?) | Ismael | Por confirmar | Pendiente |
| Códigos por publicación para unir cada lead con su publicación (Redes) | Ismael + equipo Prospekt IA | Por confirmar | Pendiente |
| Leads · pedir que **Prospekt guarde el correo del lead siempre que exista**, para poder cruzarlo con las campañas (hoy solo 29 de 291 calificados lo traen) | Ismael → equipo Prospekt IA | 2026-11-24 | Pendiente |
| Leads · hay leads «PostIAlo Mailing» de **junio y julio de 2026**, antes de las campañas de esta cuenta de Brevo (empiezan en agosto). ¿Hubo otra cuenta o herramienta de correo, o el origen está mal anotado? | Ismael | 2026-11-24 | Pendiente |
| Leads · hay **contactos que fueron leads antes de recibir campañas** (4 leads con correo en campañas enviadas 126 a 163 días después). ¿Se agregan los leads a la base de correos? Si es así, esos casos no cuentan como leads de campaña | Ismael | 2026-11-24 | Pendiente |
| Leads · **fuente de teléfonos** de los destinatarios de las campañas (sin ella, el cruce exacto es solo por correo) | Ismael / Marketing | 2026-11-24 | Pendiente |
| Leads · agregar `validator_source` y `pais` a `/api/audit/leads-no-calificados` (sin eso, los no calificados no se pueden mostrar por campaña) | Administrador de Prospekt IA | 2026-11-24 | Pendiente. Revisado otra vez el 08/12/2026: sigue sin origen ni país (ignora parámetros como `origen`). Hoy el cuadrito «No calificados» de Redes muestra los del mes **de todos los canales**; cuando llegue el origen, se cambia a solo Redes (y por país) |
| Leads · confirmar si el status «cerrado» / etapa 6 es **venta ganada** | Administrador de Prospekt IA / Ismael | 2026-11-24 | Pendiente |
| Redes · acceso total de Keily a «Negocio de Red Intelfon» (Administradora) **o** los códigos de la cuenta de Laura; y la lista marca → país → página de Facebook → Instagram → cuenta publicitaria (REDES.md, sección 3) | Erick (o Laura) | 2026-11-20 | Pendiente |
| Redes · crear la app de Meta (tipo Empresa), el usuario del sistema de solo lectura y su token; poner `META_TOKEN`, `META_APP_SECRET` y `META_API_VERSION` en .env.local y en Vercel (Secret). Las partes (1), (2) con datos reales, (4) Facebook y (6) esperan este token | Keily | 2026-11-24 | Hecho: token de usuario (app «Automatizacion RRSS RED») en .env.local y en Vercel Preview y Production; probado en la parte (1) (REDES.md, 7.1) |
| Redes · ¿Marketing tiene un **plan de publicaciones programadas**? ¿En qué formato (Excel, calendario, Meta Business Suite)? Si no hay plan, no se hace «Plan del mes» (REDES.md, secciones 4 y 8) | Ismael | 2026-11-24 | Resuelto (08/12/2026, reunión con el ingeniero y Eduardo): Marketing **no programa**. Se cuentan solo las hechas, con meta 3 por semana (REDES.md, 7.11) |
| Redes · ¿Programan desde Meta Business Suite? (para saber si la API de Facebook `scheduled_posts` las verá; se prueba en la parte (1)) | Ismael | 2026-11-24 | Pendiente: `scheduled_posts` sí se lee en las 3 páginas, pero hoy hay 0 programadas; programar una de prueba para confirmar que aparece. 08/12/2026: Marketing no programa, así que ya no hace falta |
| Redes · fase 2 (solo anotado): lo de Ismael (edad, sexo, horarios, CTR, segmentaciones y presupuestos) y leads; se planea después de publicar la fase 1 | Ismael | 2026-11-24 | Para después |
| Confirmar si hay anuncios pagados fuera del Business Manager (agencia o cuenta personal) y quién programa las publicaciones y con qué herramienta | Marketing (Erick / Ismael) | Por confirmar | Pendiente |
| Confirmar la lista de páginas, cuentas de Instagram y cuentas de anuncios que vea el token de Meta (la parte (1) las lista primero) | Marketing, con Keily | Cuando exista el token | En curso: están las 3 páginas y sus 3 Instagram (REDES.md, 7.1). Faltan las cuentas publicitarias (fila siguiente) |
| Redes · cuentas publicitarias: confirmar **a qué marca va cada cuenta**, si `act_1657231285337963` (GTQ, asignada al usuario, con nombre de persona) **es de la empresa**, y si existe una cuenta publicitaria de **«RED Intelfon Guatemala»** a la que el token no tiene acceso. Mientras tanto se usa solo `act_2035747430056013` (USD, «Negocio de Red Intelfon») | Marketing (Erick / Ismael) | 2026-11-24 | Averiguado con el token (REDES.md, 7.2): la USD es del negocio y promociona RED SV (81 anuncios) y DATA RED (2); la GTQ es personal, sin gasto ni campañas (queda fuera); el negocio GT no tiene cuentas ni páginas. Falta que Keily apruebe la propuesta de 7.2 |
| Redes · ¿**RED GT** hace pauta pagada en otro lado? | Marketing (Erick / Ismael) | 2026-11-24 | Hecho (25/11/2026): la cuenta del negocio «RED Intelfon Guatemala» (`act_2226740844336751`, GTQ) ya se lee con el token y está integrada (REDES.md, 7.10) |
| Redes · **datos completos de clientes** (nombre, teléfono, correo, gestiones) en la lista de leads y la ficha, sin clave ni login (decisión de Keily, DECISIONES.md). **Confirmar con Eduardo antes de activar en producción** | Keily → Eduardo | 2026-11-24 | Pendiente |
| Redes · **ganados y perdidos**: Prospekt no los distingue (los cerrados vienen con status «cerrado» y etapa 6, sin campo de resultado; `cierre_estimado` vacío). Preguntar si se puede enviar el resultado del cierre. Hoy la pantalla dice «Cerrados (ganados o perdidos)» | Administrador de Prospekt IA | 2026-11-24 | Pendiente |
| Redes · pedir a Prospekt que envíe la **empresa** del lead (hoy la ficha dice «Prospekt no lo envía») | Administrador de Prospekt IA | 2026-11-24 | Pendiente |
| Redes · texto promocionado de las campañas: de 24 filas de anuncios (oct–nov), 20 traen el texto en la creatividad y solo 4 encuentran su publicación entre las del mes (las demás promocionan publicaciones más viejas). Si no hay texto, la tabla muestra solo el objetivo | Keily | 2026-11-24 | Para revisar |
| Redes · **Prospekt sin calificados de diciembre**: al 08/12/2026 hay 0 calificados de diciembre (el último, del 30/11), pero sí llegaron 230 **no calificados** (todos los canales) del 1 al 8 de diciembre: la calificación parece detenida. Además salieron 7 calificados de la lista entre el 24/11 y el 08/12 (291 → 284; 6 de Redes de noviembre, que bajó de 19 a 13). ¿Por qué? | Ismael → Administrador de Prospekt IA | 2026-12-08 | Pendiente |
| Mailing · **avisar a Marketing** que desde el 15/12/2026 Mailing solo cuenta las campañas lanzadas desde el 01/11/2026 y los leads asignados a ellas (los «sin campaña» ya no cuentan); las cifras bajan respecto a antes (DECISIONES.md) | Keily → Ismael / Marketing | 2026-12-15 | Pendiente |
| Otros · la pestaña se quitó (25/11/2026, DECISIONES.md). Retomarla si aparece una fuente con actividad: Analytics de la web, registros del PBX o referidos | Ismael / Marketing | 2026-11-25 | En espera |

## Keily (decisiones de rebotes, 15/12/2026)

| Pendiente | A quién se le pidió | Fecha | Estado |
|---|---|---|---|
| Rebotes · correo de **Marketing para el CC** del aviso a ejecutivos (hoy se escribe a mano en la ventana y se recuerda en el navegador) | Keily | 2026-12-15 | Pendiente |
| Rebotes · guardar **«Avisado» y el historial** en la base (hoy solo en el navegador de quien lo marca). Haría falta una tabla nueva en «Dashboard Canales de marketing» (ejecutivo, correo, fecha, quién avisó) y una ruta del servidor para escribirla. No se creó | Keily | 2026-12-15 | Pendiente de decisión |
| Rebotes · **«Corregido dd/mm»**: se detecta leyendo el historial del Store (solo lectura); la fecha sale de ahí, no hace falta tabla (MAILING.md, 4.5) | Keily | 2026-12-15 | Resuelto (15/12) |
| Rebotes · el Store de Contactos Clientes **no tiene dirección para abrir un cliente por su código**; «Corregir ›» abre el inicio. Si el equipo del Store la agrega, se cambia en una sola constante | Equipo del Store | 2026-12-15 | Pendiente |
| Rebotes · avisar al ingeniero y a Eduardo del cambio de números: «Correos por corregir» baja de 259 a 154; aparece «Personas con rebote» (308); las tarjetas de Resultados generales ahora dicen **Rebote duro 259 personas · 11.0 % de los envíos** (antes 400 · 6.8 %) y **Rebote temporal 49 personas · 3.4 %** (antes 450 · 7.7 %). La tasa de entrega, «Incidencias de entrega» y los números por campaña no cambian | Keily | 2026-12-15 | Pendiente |
| Rebotes · «Por comercial» usaba el aviso anterior: ahora usa la misma ventana y plantilla dinámica de «Correos por corregir» | Keily | 2026-12-15 | Resuelto (15/12) |
| Reemplazo de ejecutivos · **poner el correo de Eduardo Méndez** en `server/clientes/reemplazoEjecutivos.js`: se usa el que ya tiene en Cumplimiento (correos_usuarios), confirmado por Keily | Keily | 2026-12-15 | Resuelto (15/12) |
| Alexandra Londoño Rubio sigue registrada como **contacto Gerente General del cliente INTELFON GUATEMALA, S.A (CL000001)** en el Store (y su correo recibe las campañas: 4 entregados). No es su papel de ejecutiva, por eso el dashboard no lo cambia. Decidir si se corrige en el Store y en Brevo | Keily / equipo del Store | 2026-12-15 | Pendiente de decisión |
| Registros de prueba · **borrar del Store** el ejecutivo «Ejecutivo Prueba Repetidos» (prueba_repetidos@intelfon.local), el cliente TEST-REPETIDOS-001 «Empresa Inventada Prueba Repetidos» con sus contactos (ana.prueba@test.local, luis.diferente@test.local) y su historial, y el ejecutivo «Zoe Prueba Automatica». Lo hace Keily con permiso; mientras, el dashboard los quita al leer (`registrosPrueba.js`) | Keily | 2026-12-15 | Pendiente |
| Registros de prueba · pedir a Marketing que **quite de las listas de Brevo** ana.prueba@test.local y luis.diferente@test.local (5 envíos cada uno con rebote) | Keily → Marketing | 2026-12-15 | Pendiente |
| Registros de prueba · avisar al ingeniero y a Eduardo: por corregir 110 → 108, personas con rebote 308 → 306, duro 259 → 257 · 10.9 %, temporal 49 · 3.4 %. Desde el 16/12 también se restan los 10 envíos de prueba de los totales: enviados 5,876 → 5,866, entregados 5,026 (85.7 %); el dashboard puede diferir de Brevo por 10 | Keily | 2026-12-15 | Pendiente |
| Reemplazo de ejecutivos · **reasignar los clientes de Alexandra Londoño Rubio a Eduardo Méndez en el Store** (hoy 14 clientes, GT) y luego **quitar el reemplazo** | Keily / equipo del Store | 2026-12-15 | Pendiente |
| Ejecutivos que parecen inactivos o de prueba en la cartera (no se cambió nada): sin correo con clientes (Cesar Augusto Renderos Escamilla, Jorge Mariano Serrano Henriquez, «Marketing»); de prueba (Ejecutivo Prueba Repetidos, Zoe Prueba Automatica, inactiva); comodines (-Ningún empleado…-, Vendedor RED); Mario Ceron sin clientes | Keily | 2026-12-15 | Por revisar |
| Avisos · correr `docs/marketing/v2/sql/006_avisos_ejecutivos.sql` en «Dashboard Canales de marketing» (sin esa tabla, «activo» no envía) | Keily | 2026-12-15 | Pendiente de decisión |
| Avisos · para probar: en Vercel poner la clave SMTP de Brevo (`BREVO_SMTP_USUARIO`, `BREVO_SMTP_CLAVE`), `MAILING_AVISOS_REMITENTE` (verificado en Brevo), `MAILING_AVISOS_CC` y `MAILING_AVISOS_CORREO_PRUEBA`; luego `MAILING_AVISOS_MODO=prueba`. Hoy todo está **apagado** | Keily | 2026-12-15 | Pendiente |
| Quitar `VITE_BREVO_API_KEY` de Vercel, del Dockerfile y del texto de ayuda de SecretsModal (de `.env.example` ya se quitó; ningún código la lee) | Keily / TI | 2026-12-15 | Pendiente |
| Correos corregidos (estados, sección «Corregidos», resumen diario y recordatorio 24 h): hecho, con el envío **apagado** (MAILING.md, 4.5) | Keily | 2026-12-15 | Resuelto (15/12) |
| Correos corregidos · correr `sql/007_correos_corregidos.sql` (después del 006) para que el registro guarde el **tipo** (aviso / recordatorio / resumen). Sin él, el recordatorio y el resumen en «activo» no envían. La tabla `mkt_correos_corregidos` del mismo archivo hoy **no la usa el código** (las fechas salen del historial del Store): se puede correr solo la parte del «tipo» | Keily | 2026-12-15 | Pendiente de decisión |
| Correos corregidos · para encender: en Vercel `MAILING_URL_DASHBOARD` (https://dashboardcentralizadointerno.vercel.app/), `MAILING_RESUMEN_DIARIO=si` y/o `MAILING_RECORDATORIO=si`, con `MAILING_AVISOS_MODO` en prueba o activo. Hoy todo está **apagado** | Keily | 2026-12-15 | Pendiente |
| Correos corregidos · «Avisado» en pantalla sale del navegador; mostrar el registro del servidor (mkt_avisos_ejecutivos) en pantalla queda para después | Keily | 2026-12-15 | Pendiente |
| Correos corregidos · avisar al ingeniero y a Eduardo: «Correos por corregir» baja de 154 a 110 (cuenta solo pendientes y avisados) y «sin identificar» de 52 a 4. Personas con rebote (308), duro (259) y temporal (49) no cambian | Keily | 2026-12-15 | Pendiente |

## Ingeniero

| Pendiente | A quién se le pidió | Fecha | Estado |
|---|---|---|---|
| Confirmar la definición de «Lectura estimada» (aperturas de Brevo menos las automáticas de Apple MPP, campaña por campaña, sobre entregados; MAILING.md, sección 5) y los indicadores de Redes; meta de costo por mensaje y de costo por clic para el semáforo | Ingeniero | 2026-11-23 | Pendiente: la lectura estimada ya se muestra con esa regla |
| Redes · meta de **costo por mensaje** por moneda para la pauta (hoy US$ 1.50 y «cerca» hasta US$ 2.50, tomadas del mockup; sin meta en Q no hay color) | Ingeniero / Keily | 2026-11-24 | Pendiente |
| Redes · caso B: confirmar en la parte (1) que las publicaciones de Facebook traen `scheduled_publish_time` (sin eso, lo programado que ya salió no se puede reconocer y el caso B solo muestra pendientes vencidas y por venir) | Keily (con el token) | Parte (1) | Pendiente |
| Redes · fase 2 con datos de ejemplo: horarios (por hora), edad y sexo, segmentaciones (conjuntos de anuncios), plataforma y ubicación y formularios. Conectar solo si Meta los da sin complicar la fase 1 | Keily / Ismael | Después de la fase 1 | Hecho (24/11/2026): todo con datos reales, formularios solo el conteo (REDES.md, 7.4) |
| Redes · el cuadro marca → cuentas (server/redes/cuadroMarcas.js) se llena en la parte (1) con la lista que confirme Marketing | Keily / Marketing | Parte (1) | Hecho (24/11/2026): 3 páginas, 3 Instagram y la cuenta USD (REDES.md, 7.3) |
| Redes · **comentarios de Facebook**: el conteo de comentarios (y `reactions.summary`) pide el permiso `pages_read_user_content`. Hoy las interacciones de Facebook son reacciones + compartidos. 15/12/2026: el permiso ya está «Listo para la prueba» en la app; falta **generar el token nuevo** del usuario del sistema con ese permiso y `read_insights` (Meta bloqueó un rato la configuración del negocio por «dispositivo nuevo») y cambiar `META_TOKEN` en .env.local y Vercel. El token actual sigue igual | Keily | 2026-12-15 | En curso |
| Redes · **rediseño «Rendimiento de publicaciones»** (mockup v8: Top 3 con imagen, destacadas, lista con miniatura y ventana de detalle). Revisado y con plan el 15/12/2026. Hecho en la rama `redes-rendimiento` (falta que Keily lo revise y lo suba); sin comentarios de Facebook hasta el token nuevo. La rama vieja `redes-publicaciones` quedó sin cambios | Keily | 2026-12-15 | Hecho (15/12/2026) |
| Redes · umbral del semáforo «¿Cumplimos lo programado?» (propuesta: 100 % verde, 90–99 % amarillo, menos de 90 % rojo; REDES.md, sección 4) y meta de costo por mensaje y por clic | Ingeniero | 2026-11-24 | Pendiente |
| Redes · **PDF en tamaño carta**: la herramienta compartida (public/assets/js/dashboard-pdf.js) descarga siempre en A4 horizontal. Cambiarla a carta afecta también a Mailing y Flujo de ventas: decidir si se cambia para todos o se agrega una opción solo para Redes | Keily | 2026-11-25 | Pendiente |
| Redes · **tipo de cambio GTQ → US$** de la pauta de Guatemala: hoy 7.64 Q por US$ (referencia Banguat, 4/11/2026, valor por defecto). Confirmar qué tipo usar (¿fijo, del mes, de Contabilidad?) y ponerlo en Vercel como `TIPO_CAMBIO_GTQ_USD` si cambia | Isma / Contabilidad | 2026-11-25 | Pendiente |
| Redes · **calificados sin reunión**: según el ingeniero, «calificado» = reunión agendada con fecha y hora, pero 78 de 262 calificados de Redes no la traen en Prospekt (noviembre: 1 de 13). Hoy se siguen contando, con el aviso «sin reunión agendada». ¿Se dejan de contar o se corrige en Prospekt? | Ingeniero (Juan Carlos) | 2026-12-08 | Pendiente |
| Redes · confirmar la regla de la meta semanal: Facebook e Instagram cuentan por separado (una pieza en las dos redes = 2), sin historias (decisión de Keily, 08/12/2026) | Ingeniero / Ismael | 2026-12-08 | Pendiente |

| Portal · avisar a quien hizo el aviso «Cargando filtros… / Data cargada» (commit 5d851b0 de InnovAIgt en main, 08/12/2026) que en Canales de marketing regresaba el mes elegido. Se arregló en `feature/marketing-v2` con una línea en `PortalLayout.tsx` (el aviso se muestra un instante después); hasta que se una a main, **main y producción siguen con el error** | Keily → InnovAIgt | 2026-12-08 | Pendiente |

## Eduardo / TI


| Pendiente | A quién se le pidió | Fecha | Estado |
|---|---|---|---|
| Crear usuario de solo lectura en la base de Cumplimiento de Clientes para el dashboard y cambiar la contraseña principal (estaba en un documento). Hoy el cruce usa `CC_DB_PASSWORD` con candados de solo lectura | Keily / Eduardo | — | Pendiente |
| Informar a Eduardo que los correos se muestran sin inicio de sesión (DECISIONES.md) | Keily → Eduardo | — | Pendiente |
| Confirmar si las rutas de totales de Mailing pueden quedar abiertas en producción hasta tener inicio de sesión real | Eduardo | Antes de publicar | Pendiente |
| ¿El estado «Sin confirmación» se quita del dashboard o se deja? (en la reunión dijo que no debería existir) | Eduardo | Por confirmar | Pendiente |
| ¿Para qué es el proyecto de Vercel `dashboard.centralizado`? (también arma versiones de prueba de este repo) | Eduardo | Por confirmar | Pendiente |
| En Vercel hay una `BREVO_API_KEY` **vieja** (Production y Preview) que Keily no puso; ningún código de `origin/main` la lee. Confirmar de quién es y si se puede borrar (y la llave en Brevo, si ya no se usa). Al publicar, Production debe quedar con la llave nueva | Keily / Eduardo | Antes de publicar | Pendiente |
| Valores reales en .env.example del historial del repo (SAP, Workflow, contraseñas maestras, webhooks de Make, llaves públicas de Supabase/Firebase), también en origin/main; llave tipo Google escrita directo en `src/config/env.ts`; contraseña escrita en `src/context/AuthContext.tsx` (usuario semilla) y contraseñas `VITE_MASTER_*`, que llegan al navegador. El login del portal acepta cualquier usuario y contraseña (no se verifica en el servidor): TI debe cambiarlos | Eduardo / TI | 2026-11-20 | Pendiente |
| Vaciar .env.example en main con un PR aparte y pequeño | Keily, con OK de Eduardo | — | Pendiente |

## Redes · pedidos de David (16/12/2026)

Mockups en las imágenes `real_*.png` del proyecto. Falta su visto bueno para programarlos.

| Pendiente | A quién se le pidió | Fecha | Estado |
|---|---|---|---|
| Filtro **Meses** con casillas (varios meses a la vez) en la barra de Redes | David | 2026-12-16 | 2026-12-17: hecho dentro de Histórico (casillas de meses en Resumen → Histórico); el filtro «Mes» de la barra sigue siendo de un mes |
| Filtro **Tipo** (pauta normal o ADS) y tarjeta «Pautas normales vs ADS» en Anuncios, con leads y costo por lead de cada tipo | David | 2026-12-16 | Hecho en la rama `claude/project-thread-chm0ej` (sin publicar) |
| Segmentaciones ganadoras separadas por tipo (ADS vs pauta normal) y columna Tipo en la tabla Campañas | David | 2026-12-16 | Hecho en la rama (sin publicar) |
| Confirmar que Meta manda `boosted_object_id` en las campañas de «Promocionar» (base de pauta vs ADS) | Keily | 2026-12-16 | Pendiente: consulta de prueba a Meta, necesita su «sí» |
| Mostrar Guatemala en Q y El Salvador en US$ (cambia la decisión del 25/11 de todo en US$) | David | 2026-12-17 | Hecho en la rama. Avisar a Keily del cambio; el tipo de cambio 7.64 sigue por confirmar |
| Confirmar que Prospekt manda país o teléfono de los no calificados (para contarlos por país) | Keily | 2026-12-16 | Pendiente de revisar con datos reales |
| Embudo con forma de embudo, tarjeta «Calidad de los leads» (Resumen) y «¿Cuándo publicar?» (Anuncios) | David | 2026-12-16 | Hecho en la rama (sin publicar) |
| Pestaña **Histórico** (varios meses, Guatemala vs El Salvador en su moneda, alertas mes a mes), con la lógica del bot de Meta Ads | David | 2026-12-16 | 2026-12-17: en rama (Resumen → Histórico, en lugar de «Año»; el año completo sigue abajo). Solo meses del año actual. Por confirmar con datos reales contra el bot |
| **Estado de la cuenta en Meta** (cambios, recomendaciones, anuncios con problemas) y **vista previa del anuncio** | David | 2026-12-17 | En rama. Antes de publicar: consulta de prueba a Meta con el «sí» de Keily (permisos de `/activities` y `/recommendations`; REDES.md 7.13). Comparación con la industria y competencia: no se pueden con el acceso del dashboard |
| Mejorar «Mejor campaña» de Presupuestos (dos por país: más conversaciones y más barata, con la pieza) | David | 2026-12-16 | Para después |

## Al publicar en producción

| Pendiente | Quién | Cuándo | Estado |
|---|---|---|---|
| Borrar el código de bypass de Vercel (Settings → Deployment Protection → Protection Bypass for Automation): el webhook de Brevo ya apunta a producción (confirmado en Brevo, 25/11/2026), así que el bypass ya no hace falta | Keily | Ya se puede | Pendiente |
| Tarea diaria para que el proyecto Supabase Free no se pause (cron de vercel.json, 6:00 a. m. UTC−6, /api/marketing/mantener-supabase) | Keily | Al publicar | En producción con `CRON_SECRET`: falta confirmar en Vercel → Cron Jobs que corrió bien |
| Quitar de Vercel las variables viejas: `GOOGLE_SERVICE_ACCOUNT_JSON`, `MARKETING_DRIVE_FOLDER_ID`, `MARKETING_LOCAL_CSV_DIR`, `MARKETING_DETALLE_CLAVE` y `VITE_BREVO_API_KEY`. `origin/main` ya no lee ninguna (25/11/2026; `VITE_BREVO_API_KEY` solo aparece como texto de ayuda y en el Dockerfile, que Vercel no usa) | Keily / TI | Ya se puede | Pendiente |
| Conflicto vite/esbuild en instalación limpia: Vercel instala con **bun** (hay `bun.lock`), que lo tolera; con `npm` limpio falla (vite 8.3.8 pide esbuild 0.27/0.28 y el portal fija 0.25). `bun.lock` ya incluye `pg` | Keily / Eduardo | Antes de publicar | Pendiente |
| Renovar la llave de Brevo antes del 2027-11-20 | Keily | 2027-11-01 | Pendiente |
| **Aviso · token de Meta:** el acceso a datos vence cerca del **22/02/2027**. Renovarlo antes del **15/02/2027** (.env.local y Vercel Preview y Production) o cambiarlo por el token de usuario del sistema del ticket | Keily | 2027-02-15 | Pendiente |
- [ ] Confirmar en producción por qué «Cambios este mes» salía en 0 (rango del mes ya agregado, 17/12/2026). Confirmar con Keily las consultas nuevas de 7.13 en REDES.md.
