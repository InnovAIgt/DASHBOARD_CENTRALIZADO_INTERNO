# Pestaña Redes sociales

> **Plan v2 (24/11/2026), igual que Mailing:** por partes, un commit por parte, con fuentes, qué se puede y qué no.
> Reemplaza el plan del 23/11 en lo que ya no aplica. **Todavía no se escribe código de esta fase:** se espera el «sí»
> de Keily. Estado de los accesos: [PENDIENTES.md](PENDIENTES.md).
> Lo de la API de Meta se confirma en la parte (1): Meta cambia seguido los nombres y la disponibilidad de sus métricas
> (en 2025 retiró varias de páginas e Instagram y pasó de «impressions» a «views»).

## 1. Objetivo

**Lo que pidió el ingeniero (fase 1):** publicaciones **hechas** y **programadas**, en **Facebook** e **Instagram**, por
**marca** y por **país**:

| Marca | País |
|---|---|
| RED GT (RED Intelfon Guatemala) | GT |
| RED SV (RED Intelfon El Salvador) | SV |
| DATA RED | **SV** (confirmado el 23/11/2026) |

Con alcance, interacciones, seguidores y, para los anuncios pagados, gasto, clics y mensajes.

**Fase 2 (solo anotado, no se hace ahora):**
- **Leads** calificados / no calificados (sección 9).
- **Lo de Ismael:** edad, sexo, horarios, CTR, segmentaciones y presupuestos. Parte sale de los anuncios (desglose por
  edad y sexo, por hora, CTR, presupuesto); los públicos de las publicaciones normales tienen menos detalle. Se planea
  después de publicar la fase 1.

**Diseño:** mockup **v4** (`Descargas\datos-marketing\plantilla\mockup_redes_v4.html`, fuera del repo; solo se lee,
nunca se copia). **Pendiente:** el archivo no está en esa carpeta (24/11/2026); hasta tenerlo, la parte (3) no empieza.
Lo que se sabe del v4: barra de filtros, tarjetas, «Lo importante del mes» y 4 secciones, una de ellas «¿Cumplimos lo
programado?» (sección 4).

## 2. Fuentes y qué da cada una

### 2.1 API de Meta (solo lectura)

Una sola llave: el token de un **usuario del sistema** de solo lectura (sección 3). Cada consulta va firmada con
`appsecret_proof`. **Campos que se pedirán** (se confirman en la parte (1) contra la versión vigente; si un campo ya
no existe, se usa su reemplazo y se anota aquí):

| Qué | Consulta (Graph API) | Campos |
|---|---|---|
| Cuentas que ve el token | `GET /me/accounts`, `GET /{business-id}/owned_pages`, `GET /{business-id}/owned_ad_accounts` | `id`, `name`, `instagram_business_account{id,username}` (páginas); `id`, `name`, `currency`, `account_status`, `timezone_name` (cuentas publicitarias) |
| Seguidores Facebook | `GET /{page-id}` | `followers_count`, `fan_count` |
| Seguidores Instagram | `GET /{ig-user-id}` | `username`, `followers_count`, `media_count` |
| Publicaciones hechas · Facebook | `GET /{page-id}/published_posts?since=…&until=…` | `id`, `created_time`, `message` (solo el inicio, para el título), `permalink_url`, `status_type`, `attachments{media_type,type}`, `shares`. **Sin** `reactions.summary` ni `comments.summary`: piden `pages_read_user_content` (probado 24/11/2026); las reacciones salen de `post_reactions_by_type_total` |
| Métricas de cada publicación · Facebook | `GET /{post-id}/insights` | v25: alcance `post_total_media_view_unique` (reemplaza a `post_impressions_unique`), vistas `post_media_view` (reemplaza a `post_impressions`), clics `post_clicks`, reacciones `post_reactions_by_type_total` (**probadas en v25 con `read_insights`**, 7.2; período `lifetime`) |
| Publicaciones hechas · Instagram | `GET /{ig-user-id}/media` | `id`, `timestamp`, `caption` (inicio), `media_type`, `media_product_type` (feed, reel, historia), `permalink`, `like_count`, `comments_count` |
| Métricas de cada publicación · Instagram | `GET /{media-id}/insights` | `reach`, `views`, `total_interactions`, `saved`, `shares` (**`reach`, `views` y `total_interactions` probadas en v25**, 7.2) |
| Métricas de la cuenta · Instagram | `GET /{ig-user-id}/insights?period=day&metric_type=total_value&since=…&until=…` | `reach`, `views`, `total_interactions`, `accounts_engaged` (**probadas en v25**, 7.2). `impressions` ya no existe |
| Métricas de la página · Facebook | `GET /{page-id}/insights?period=day` | v25: `page_total_media_view_unique` (reemplaza a `page_impressions_unique`), `page_media_view` (reemplaza a `page_impressions`), `page_follows` (reemplaza a `page_fans`); `page_post_engagements` sigue vigente (**las 4 probadas en v25 con `read_insights`**, 7.2). `page_follows` es el total de seguidores de cada día: se usa el último valor, no la suma. La suma de `page_total_media_view_unique` por día no es el alcance único del período |
| Programadas · Facebook | `GET /{page-id}/scheduled_posts` | `id`, `message` (inicio), `scheduled_publish_time`, `created_time` |
| Anuncios: cuenta | `GET /act_{id}` | `name`, `currency`, `account_status`, `timezone_name` |
| Anuncios: campañas | `GET /act_{id}/campaigns` | `id`, `name`, `objective`, `status`, `effective_status`, `daily_budget`, `lifetime_budget`, `start_time`, `stop_time` |
| Anuncios: resultados | `GET /act_{id}/insights?level=campaign&time_range=…` | `campaign_id`, `campaign_name`, `spend`, `reach`, `impressions`, `clicks`, `inline_link_clicks`, `actions` (mensajes = `onsite_conversion.messaging_conversation_started_7d`) |

**Nunca se piden** datos personales de quienes comentan o escriben (nombres, perfiles, mensajes).

**Permisos del token (todos de lectura):** `pages_show_list`, `pages_read_engagement`, `read_insights` (en v25 llega al
agregar a la app el caso de uso «Administrar todos los aspectos de tu página»),
`instagram_basic`, `instagram_manage_insights`, `ads_read` y `business_management`. **Nunca** permisos de escritura
(`pages_manage_posts`, `ads_management`).

### 2.2 Programadas: qué existe en cada caso

| Fuente | Qué da | Estado |
|---|---|---|
| a) **Facebook** · `GET /{page-id}/scheduled_posts` | Publicaciones programadas de cada página (fecha y texto) | **A confirmar en la parte (1):** que responda con permisos de lectura y que incluya lo programado desde Meta Business Suite. Si Meta exigiera un permiso de escritura, **no se pide** y se trata como «sin programadas de Facebook» |
| b) **Instagram** | **La API no da programadas** | No existe |
| c) **«Plan del mes»** (carga manual, sección 8) | Lo que Marketing planea publicar: fecha, marca, red y título | **Solo si Marketing tiene un plan** (pregunta a Ismael en PENDIENTES). Si no lo tiene, no se hace |

### 2.3 Dinero y tasas

- **Moneda por cuenta publicitaria** (`currency` de Meta: `GTQ` → «Q», `USD` → «US$»). **Nunca se suman monedas
  distintas:** si un filtro junta varias, los totales de dinero se muestran por moneda. Los presupuestos de Meta vienen
  en centavos (se dividen entre 100 para Q y US$).
- **Las tasas se calculan en el dashboard desde los números crudos** (no se usan las tasas que da Meta), para poder
  sumar bien al filtrar:
  - **CTR** = clics ÷ impresiones × 100;
  - **CPC** = gasto ÷ clics (en la moneda de la cuenta);
  - **Costo por mensaje** = gasto ÷ mensajes;
  - **Tasa de interacción** = interacciones ÷ alcance × 100.
  - Si el divisor es 0 se muestra «—», como en Mailing.

### 2.4 Qué NO se puede sacar de Meta

Leads calificados o no calificados; programadas de Instagram; clics al enlace en publicaciones normales de Instagram;
presupuesto de publicaciones normales (solo los anuncios lo tienen); historias de Instagram después de 24 horas (solo
si se guardan ese día); y anuncios hechos **fuera** del Business Manager (agencia o cuenta personal: pendiente con
Marketing).

## 3. Acceso a Meta: qué hace cada quien

**Acceso al negocio «Negocio de Red Intelfon»:** **Erick** da acceso total a Keily (**Configuración del negocio →
Personas → Administradora**), o bien se usan los **códigos de la cuenta de Laura**. Debe confirmar que estén dentro del
negocio las 3 páginas, sus cuentas de Instagram y las cuentas publicitarias, y pasar la lista **marca → país → página
→ Instagram → cuenta publicitaria**.

**Keily** (con ese acceso):
1. **developers.facebook.com → Crear app**, tipo **«Empresa» (Business)**, conectada al negocio. Queda en modo
   desarrollo (solo lee cuentas del mismo negocio; no hace falta revisión de Meta).
2. **Configuración del negocio → Usuarios del sistema → Agregar** («Dashboard RED (solo lectura)», rol Empleado).
3. **Asignar activos solo para ver:** las 3 páginas («Ver contenido» y «Ver estadísticas»), las cuentas de Instagram y
   las cuentas publicitarias («Ver rendimiento»).
4. **Generar token** con caducidad «Nunca» y los permisos de la sección 2.1.
5. Variables en `.env.local` y en Vercel (Secret), **solo servidor, sin `VITE_`, nunca en el chat**:
   - `META_TOKEN`: token del usuario del sistema;
   - `META_APP_SECRET`: para firmar cada consulta (`appsecret_proof`);
   - `META_API_VERSION`: opcional, fija la versión de la API (por ejemplo, la que se probó en la parte (1)).

## 4. «¿Cumplimos lo programado?» según lo que exista

| Caso | Qué se compara | Cómo se ve |
|---|---|---|
| **A. Con «Plan del mes» cargado** | Plan de Marketing vs publicado (Meta), Facebook **e** Instagram | Por marca, red y semana: «publicadas X de Y» con **semáforo** (100 % verde, 90–99 % amarillo, menos de 90 % rojo; el amarillo se confirma con el ingeniero). Lo programado a futuro se cuenta aparte («por venir») |
| **B. Solo programadas de Facebook (API)** | Programadas de Facebook vs publicadas de Facebook | El mismo semáforo **solo para Facebook**; Instagram aparece con lo publicado y la nota «Instagram no da programadas» |
| **C. Sin programadas** | Nada que comparar | **Sin semáforo:** solo lo publicado por marca, red y semana, con la nota «No hay plan de publicaciones cargado: se muestra solo lo publicado» |

- El caso lo elige el dashboard solo: si hay plan del mes para ese mes → A; si no, si la API dio programadas de
  Facebook → B; si no → C. El caso usado se dice en la sección.
- Lo **programado que ya pasó** se cruza con lo publicado por marca, red y día (± 1 día); la regla exacta del cruce
  se documenta en la parte (4).

## 5. Rutas del servidor y errores

Rutas (solo lectura de Meta, con el token del servidor, nunca desde el navegador):
`/api/marketing/redes/cuentas`, `/api/marketing/redes/publicaciones`, `/api/marketing/redes/anuncios` y
`/api/marketing/redes/programadas` (`?mes=AAAA-MM`; marca, país y red se filtran en el navegador).

- **Caché:** 30 minutos en memoria y 10 en Vercel; pocas consultas, agrupadas (`?ids=` y `fields` anidados), para
  respetar los límites de Meta. Cuadro marca → país → cuentas en un archivo del repo, sin llaves.
- **Errores** (mensaje claro en pantalla, sin mostrar el token ni el texto crudo de Meta):

| Error de Meta | Qué se muestra |
|---|---|
| Token vencido o inválido (código 190) | «El acceso a Meta venció: hay que generar un token nuevo» |
| Permiso faltante (códigos 10, 200 y similares) | «Falta el permiso <nombre> en el token» |
| Límite de llamadas (códigos 4, 17, 32, 613, 80001, 80004) | Se usan los últimos datos guardados en caché, con la hora, y se reintenta más tarde |
| Una cuenta falla | Las demás siguen; aviso con el nombre de la cuenta |
| Sin `META_TOKEN` | Se usan los **datos de ejemplo** (misma forma), con el aviso «Datos de ejemplo» |

- Forma de las respuestas: la misma de `datos/redesEjemplo.js` (cuentas, publicaciones con estado, anuncios con
  `moneda`), más `programadas` y `fuente` (`meta` / `ejemplo`).

## 6. Pantalla

- Igual al **mockup v4** (cuando esté): barra de filtros (País, Marca, Red, Mes, PDF, ↺ y «Filtrado por»), tarjetas,
  «Lo importante del mes» y las 4 secciones, con el estilo de Mailing (tema negro, globos con el valor exacto,
  animaciones que respetan «reducir movimiento»).
- En **Production** la pestaña sigue en «Próximamente» hasta la parte (6) (`MKT_REDES_VISIBLE`, PRODUCCION.md).
- **Ya hecho con datos de ejemplo (23/11/2026, diseño v3):** datos de ejemplo y cálculos (`datos/redes.js`,
  `datos/redesEjemplo.js`, `datos/useRedesDatos.js`), barra de filtros, sub-pestañas y el Resumen. En la parte (3) se
  ajusta al v4 y se reutiliza lo que sirva.

## 7. Partes (un commit por parte)

| Parte | Qué | ¿Necesita el token? |
|---|---|---|
| **(1) Conexión** | Listar las páginas, cuentas de Instagram y cuentas publicitarias que ve el token (nombre e id, sin datos personales) y confirmar las 3 marcas. **Antes de llamar a Meta se muestran las consultas exactas y se espera el «sí» de Keily.** Después, solo conteos y qué métricas existen (incluye probar `scheduled_posts`) | **Sí** |
| **(2) Rutas del servidor** | Las 4 rutas de la sección 5, con caché, errores y pruebas con respuestas inventadas de Meta | Se programa y prueba sin token; se confirma con token |
| **(3) Pantalla** | Datos reales igual al mockup v4: filtros, tarjetas, «Lo importante del mes» y las 4 secciones. Sin token, con datos de ejemplo de la misma forma | No (necesita el **mockup v4**) |
| **(4) Programadas** | Casos A, B y C de la sección 4: programadas de Facebook por la API y, **solo si Marketing tiene plan**, la carga manual «Plan del mes» | La parte de Facebook, sí; la carga manual, no (espera la respuesta de Ismael) |
| **(5) PDF** | Con la misma herramienta de Mailing (`dashboard-pdf.js`), respetando los filtros y la moneda por separado | No |
| **(6) Publicar** | Pruebas, push, PR (merge commit), `MKT_REDES_VISIBLE = si` en Production y checklist en PRODUCCION.md | Sí (para probar con datos reales) |

### 7.1 Resultado de la parte (1) · 24/11/2026

Token: **de usuario** (app «Automatizacion RRSS RED»), caducidad «Nunca», pero el **acceso a datos vence cerca del
22/02/2027** (renovar antes del 15/02/2027 o cambiar por el token de usuario del sistema; PENDIENTES). API **v25.0**.
Siete consultas GET firmadas con `appsecret_proof`; las de página, con el page token que da `/me/accounts`.

**Permisos concedidos:** `pages_show_list`, `pages_read_engagement`, `instagram_basic`,
`instagram_manage_insights`, `ads_read`, `business_management` (y `public_profile`). `ads_management`
aparece **rechazado** (bien: no se quiere escritura). `read_insights` no está disponible en el explorador con v25.

**Lo que ve el token** (ids públicos de Meta, sin llaves):

| Marca | Página de Facebook (id) | Instagram (id) |
|---|---|---|
| DATA RED (SV) | DATA RED · 1380958005335649 | @datared.sv · 17841471744067980 |
| RED SV | Red Intelfon El Salvador · 158499677543511 | @red_intelfonsv · 17841452455981746 |
| RED GT | Red Intelfon Guatemala · 254248524588808 | @redguatemala · 17841433874056396 |

- **Están las 3 marcas**, cada una con su página y su Instagram. Las 3 páginas dieron page token.
- **Negocios:** «Negocio de Red Intelfon» (316396702299495) y «RED Intelfon Guatemala» (1180080569316160).
- **Cuentas publicitarias:**
  - `act_2035747430056013` · **USD** · activa · del «Negocio de Red Intelfon» (su nombre es el mismo número).
  - `act_1657231285337963` · **GTQ** · activa · asignada directo al usuario, no a un negocio; su nombre es el de
    una persona. **Falta confirmar con Marketing** si es la pauta de RED GT y a qué marca va cada cuenta.
  - El negocio «RED Intelfon Guatemala» no devolvió cuentas propias.
  - **Decisión de Keily (24/11/2026):** por ahora el dashboard usa **solo `act_2035747430056013`** (USD, «Negocio de
    Red Intelfon»). La `act_1657231285337963` (GTQ) queda **fuera** hasta que Marketing confirme si es de la empresa.
- **Programadas de Facebook (`scheduled_posts`):** **se pueden leer** con estos permisos y el page token, en las 3
  páginas. Hoy hay **0** programadas en cada una; falta confirmar que aparezca algo programado desde Meta Business
  Suite (prueba con una publicación programada).
- **Estadísticas de página (`/{page-id}/insights`):** con `metric=page_impressions_unique,page_post_engagements`,
  `period=day`, `date_preset=last_7d` y el page token de RED GT, Meta respondió **sin error pero con 0 métricas**.
  Probablemente esas métricas ya no existen en v25 (Meta retiró varias métricas de página); hay que probar sus
  reemplazos antes de la parte (2) (PENDIENTES).

### 7.2 Cuentas publicitarias y estadísticas · 24/11/2026

Consultas GET firmadas con `appsecret_proof` (solo nombres, ids, conteos y montos).

**Cuentas publicitarias:**

| Cuenta | Dueño | Moneda · zona | Gasto total | Gasto 90 días | Campañas | Páginas que promociona (anuncios · gasto 90 días) |
|---|---|---|---|---|---|---|
| `act_2035747430056013` | Negocio «Negocio de Red Intelfon» | USD · America/El_Salvador | US$ 1,697.67 | US$ 666.55 | 78 | **Red Intelfon El Salvador** (81 · US$ 657.21) y **DATA RED** (2 · US$ 0) |
| `act_1657231285337963` | **Personal**, sin negocio | GTQ · America/Guatemala | Q 0 | Q 0 | 0 | Ninguna |

- La cuenta USD **no tiene anuncios de RED GT**. De los US$ 666.55 de 90 días, US$ 9.34 son de anuncios que ya no
  aparecen en la lista (borrados o archivados), sin página identificada.
- Entre las campañas recientes de la cuenta USD hay **campañas de reclutamiento** (vacantes, plazas de trabajo,
  «Nueva vacante RH»), además de las comerciales.
- La cuenta GTQ es **personal, sin anuncios de RED**: queda fuera.
- Negocio «RED Intelfon Guatemala» (1180080569316160): **0** cuentas propias, **0** de cliente y **0** páginas; el
  token no dio error de permiso. El «Negocio de Red Intelfon» tampoco tiene cuentas de cliente. Con lo que ve el
  token, **RED GT no tiene pauta**.

**Aprobado por Keily (24/11/2026):** incluir solo `act_2035747430056013` y repartir su gasto **por la página del
anuncio**, no por la cuenta: lo de «Red Intelfon El Salvador» a **RED SV** y lo de «DATA RED» a **DATA RED**. RED GT
se muestra «sin pauta en las cuentas que ve el token». El gasto sin página se muestra aparte («sin página»).
La cuenta GTQ queda fuera.

**Reclutamiento aparte (decisión de Keily, 24/11/2026; DECISIONES.md):** una campaña es de **«Reclutamiento»** si
su nombre contiene alguna de estas palabras (sin importar mayúsculas ni tildes; «RH» como palabra suelta):
`vacante`, `plaza`, `empleo`, `RH`, `reclutamiento`, `trabajo` (también en plural), `contratación`,
`contratando`, y las **frases completas** «ejecutivo de ventas» y «únete» (como palabra suelta, para no marcar
campañas comerciales). La lista vive en **un solo
lugar del código**, fácil de editar. Esas campañas **no cuentan** en inversión, mensajes ni costo por mensaje de
marketing; se muestran **aparte, con su gasto**. Con la lista actual, de las 10 campañas recientes caen en
Reclutamiento: «Nueva vacante RH», «2026 NOVIEMBRE 13 - MARKETING PLAZA», «2026 NOVIEMBRE 6 VACANTES» y «2026 -
NOVIEMBRE - 3 PLAZAS DE TRABAJO», y con «ejecutivo de ventas» (agregada el 24/11/2026) también «2026 NOVIEMBRE 11
EJECUTIVO DE VENTAS».

**Estadísticas (v25, RED GT, page token):**

| Qué | Métricas | Resultado |
|---|---|---|
| Página de Facebook (últimos 7 días) | `page_total_media_view_unique`, `page_media_view`, `page_post_engagements`, `page_follows` | **Sin error, pero vacías** (0 métricas) |
| Seguidores de la página | `followers_count`, `fan_count` | Responden |
| Publicación de Facebook | `post_total_media_view_unique`, `post_media_view`, `post_clicks`, `post_reactions_by_type_total` | **Sin error, pero vacías** (la publicación probada era del mismo día) |
| Publicación de Instagram | `reach`, `views`, `total_interactions` | **Responden** |
| Cuenta de Instagram (7 días, `total_value`) | `reach`, `views`, `total_interactions`, `accounts_engaged` | **Responden** |
| Seguidores de Instagram | `followers_count`, `media_count` | Responden |

- Que Meta acepte los nombres sin error y devuelva vacío indica que las métricas existen pero **el token no puede
  leer las estadísticas de Facebook**.

**Consulta 9 (24/11/2026):**
- Tareas del usuario en las 3 páginas: `CREATE_CONTENT`, `MODERATE`, `MESSAGING`, `ADVERTISE`, **`ANALYZE`**,
  `MANAGE_LEADS`, `VIEW_MONETIZATION_INSIGHTS`. **Sí tiene «Ver estadísticas»**: no es la causa.
- RED SV y DATA RED, rango de hace 10 a hace 3 días: las 4 métricas de página responden **vacías**. Con una
  publicación de hace más de 3 días (RED SV, 14/11; DATA RED, 20/10), las 4 de publicación también **vacías**. **No es
  demora de Meta.**
- Conclusión: es del **token o de la app**, no de las páginas. Lo más probable es que falte el permiso
  `read_insights`, que la app no ofrece en el explorador (Meta lo da al agregar a la app el caso de uso de páginas
  con estadísticas), o que el token de usuario del sistema del ticket sí lo traiga. Hasta resolverlo, Facebook se
  muestra con seguidores y lo que dan `published_posts` (reacciones, comentarios, compartidos), sin alcance ni vistas
  (PENDIENTES).

**Token nuevo con `read_insights` (24/11/2026):** Keily agregó a la app el caso de uso «Administrar todos los
aspectos de tu página» y generó un token nuevo (reemplaza al anterior) con 7 permisos; `/me/permissions` confirma
`read_insights` **concedido** (`ads_management` sigue rechazado). Con él, **las estadísticas de Facebook ya
responden** en las 3 páginas (días: hace 10 a hace 1; publicación de hace más de 3 días):

| Página | Alcance (`page_total_media_view_unique`, suma diaria) | Vistas (`page_media_view`) | Interacciones (`page_post_engagements`) | Seguidores (`page_follows`, último día aprox.) | Publicación: alcance · vistas · clics · reacciones |
|---|---|---|---|---|---|
| DATA RED | 12 | 77 | 0 | ~104 | 11 · 35 · 2 · 0 |
| RED SV | 10,461 | 16,386 | 331 | ~2,475 | 80 · 187 · 2 · 0 |
| RED GT | 13,083 | 18,524 | 416 | ~2,431 | 64 · 95 · 1 · 0 |

- Las métricas de página traen 9 valores diarios; las de publicación, `lifetime` (y `post_total_media_view_unique`
  también 2 valores `day`).
- **Causa de lo vacío:** faltaba `read_insights` (no era la tarea ANALYZE ni demora de Meta).
- `page_follows` es el total de cada día; el dashboard usa el último valor. Sumar el alcance diario cuenta varias
  veces a la misma persona: para el mes se usará el período que dé Meta o se dirá «suma de alcance diario».

**Consulta 10 (24/11/2026) · ¿RED GT pauta desde otra cuenta?**
- `GET /{page-id}/ads_posts` con el page token de RED GT, RED SV y DATA RED: las 3 responden **error 403, código
  200, «Not enough permission to call this endpoint»**. Ese endpoint pide un permiso de anuncios de página que el
  token no tiene (y que no se pide, porque sería más que lectura). **No se pudo concluir** si RED GT pauta desde otra
  cuenta.
- La cuenta USD tiene 83 anuncios que usan 74 publicaciones distintas (dato para el cruce, si se consigue otra vía).
- **Repetida con el token nuevo (con `read_insights`):** `ads_posts` sigue dando **403, código 200** en las 3 páginas.

**Consulta 11 (24/11/2026) · `promotion_status` de las últimas 20 publicaciones:**

| Página | Fechas | Estados | En anuncios de la cuenta USD |
|---|---|---|---|
| RED GT | 09/10 a 24/11/2026 | `inactive` 20 | 0 |
| RED SV | 10/10 a 24/11/2026 | `inactive` 20 | 3 |
| DATA RED | 13/07 a 20/10/2026 | `inactive` 19, `ineligible` 1 | 0 |

- Las 3 publicaciones de RED SV que **sí** están en anuncios de la cuenta USD también dicen `inactive`: el campo no
  distingue «se promocionó» de «nunca se promocionó» (`inactive` = se puede promocionar y hoy no tiene promoción
  activa). **No sirve para saber si hubo pauta.**
- **Conclusión:** con lo que permite el token **no se puede confirmar** si RED GT pauta desde otra cuenta. Lo seguro:
  ninguna de las últimas 20 publicaciones de RED GT se usó en anuncios de la cuenta USD y ningún anuncio de esa
  cuenta es de RED GT. Hoy **ninguna** de las 3 páginas tiene una promoción activa sobre esas publicaciones. Queda la
  pregunta a Marketing (PENDIENTES).

### 7.3 Tarea 2 · Pantalla conectada a Meta · 24/11/2026

Cuatro commits en `feature/marketing-v2` (sin push): servidor con cuentas y métricas v25; anuncios por página y
reclutamiento; pantalla; documentos.

**Servidor** (`server/redes/`):
- `cuadroMarcas.js` lleno: 3 páginas, 3 Instagram y solo `act_2035747430056013` (USD). API **v25.0**.
- `/cuentas`: seguidores y métricas del mes y del anterior. Facebook (con el token de cada página):
  `page_total_media_view_unique` (suma diaria), `page_media_view`, `page_post_engagements`, `page_follows` (último
  valor = seguidores). Instagram: `reach` diario (time_series, suma diaria), `views`, `total_interactions` y
  `accounts_engaged` (total_value, en tramos de hasta 30 días), `followers_count`. Nunca pide fechas futuras.
- `/publicaciones`: Facebook con `post_total_media_view_unique` (alcance, período lifetime), `post_media_view`,
  `post_clicks`, `post_reactions_by_type_total`; interacciones de Facebook = reacciones + compartidos (los
  comentarios piden `pages_read_user_content`). Instagram con `reach`, `views`, `total_interactions`.
- `/programadas`: `scheduled_posts` de cada página (hoy 0).
- `/anuncios`: resultados **por anuncio** (`level=ad`) sumados por campaña, marca y mes según la página de la
  creatividad; «sin página» si no es de RED. Incluye anuncios archivados (`DELETED` no se puede pedir: error 100).
  Cada fila dice si es de **reclutamiento** (`server/redes/reclutamiento.js`, lista editable).
- **Fechas:** Meta da UTC; el servidor pasa todo a **UTC−6** antes de agrupar por día, semana y mes (también la hora
  de cada publicación). Las métricas diarias de página las calcula Meta por su propio día.
- **Caché** de 30 min por recurso y mes; si Meta falla y hay copia, se devuelve con aviso. Errores claros: token
  vencido, falta de permiso, límite de llamadas. Si una cuenta falla, las demás siguen.
- **Secretos:** el token, la clave, el `appsecret_proof` y las URLs firmadas nunca salen en logs, errores ni en la
  respuesta al navegador (prueba automática que lo revisa).

**Pantalla** (`src/modulos/marketing/marketing-v2/`):
- **Siempre Meta.** Sin token, sin servidor o con error de Meta: aviso con «Reintentar». Los datos de ejemplo
  (`datos/redesEjemplo.js`) quedan **solo para pruebas**.
- **Resumen:** tabla **«Publicaciones hechas y programadas · por país y marca»** (Guatemala: RED GT; El Salvador: RED SV
  y DATA RED, con total del país). Facebook: hechas y programadas (pendientes); Instagram: hechas y, en lugar de un 0,
  **«Instagram no permite ver programadas»**. Tarjeta **Alcance = suma de alcance diario** de las cuentas, con nota
  (una persona puede contarse más de una vez); compara con el mes anterior solo si el mes ya cerró. Inversión,
  mensajes y costo por mensaje **sin reclutamiento**; el reclutamiento sale aparte con su gasto. RED GT: «sin pauta en
  las cuentas que ve el token».
- **Publicaciones:** columnas Vistas y Clics; calendario y «Mejor día» en hora de Guatemala/El Salvador. («Mejor día» se quitó el 15/12/2026.)
- **Anuncios:** reclutamiento fuera de los indicadores, con nota aparte; columna Marca «Sin página» cuando aplica.
- **PDF:** igual que la pantalla (tabla por país y marca, alcance como suma diaria, reclutamiento aparte).

**Prueba con datos reales (noviembre 2026, hasta el 24):** RED GT 6 hechas en Facebook y 5 en Instagram; RED SV 7 y 7;
DATA RED 0 y 0; 0 programadas en Facebook. Alcance (suma diaria de las 6 cuentas) 118,940. Inversión de marketing
US$ 142.84 con 93 mensajes; reclutamiento aparte US$ 77.25.

### 7.4 Anuncios fase 2 con datos reales · 24/11/2026

Pedido de Ismael. Solo lectura (GET), solo `act_2035747430056013` (USD), **sin reclutamiento**. Ruta nueva
`GET /api/marketing/redes/anuncios-detalle?mes=AAAA-MM` (`server/redes/detalleAnuncios.js`), con caché de 30 min
y los mismos errores que las demás. Todas las consultas son `/act_…/insights` con `level=ad` (para saber la marca
por la página de cada anuncio) y el rango del **mes elegido en el filtro**, sin pasar de hoy:

| Recuadro | Consulta | Notas |
|---|---|---|
| Edad y sexo | `breakdowns=age,gender` | Mensajes de hombres y mujeres por edad; costo por mensaje |
| Plataforma y ubicación | `breakdowns=publisher_platform,platform_position` | Facebook, Instagram, WhatsApp, Audience Network |
| Horarios | `breakdowns=hourly_stats_aggregated_by_advertiser_time_zone`, `time_increment=1` | Día de la semana × franja de 2 h. **Zona de la cuenta: America/El_Salvador (UTC−6)**, la misma del dashboard |
| Segmentaciones | insights por anuncio y por conjunto (`level=adset`: alcance, frecuencia, clics y horas del mes) + `/act_…/adsets` (`targeting`, estado, fechas, presupuesto) + `/act_…/campaigns` (objetivo, estado) + `/act_…/ads` (nombre, título, texto y formato) | Fila = conjunto de anuncios con el nombre de su **campaña**; «Conjunto: …» si se llama distinto; texto promocionado (del anuncio que más gastó); detalle con sus anuncios. Público del conjunto: edad, sexo (ninguno lo fija: «Ambos»), ubicaciones («Automáticas» si no se eligen), países e intereses (nombres de categorías, no personas) |
| Presupuestos | `/act_…/campaigns` y `/act_…/adsets` | Presupuesto de la campaña o, si está en los conjuntos, la suma de ellos (÷ 100) |
| Formularios | acciones `lead` / `onsite_conversion.lead_grouped` de los insights | **Solo el conteo** (se toma el mayor de los dos: son el mismo envío). No se usa `leads_retrieval` ni se lee el contenido. Si es 0, Conversiones muestra solo mensajes |

- **Resistente (25/11/2026):** las consultas van de a 2 (no todas a la vez); los errores pasajeros de Meta (códigos 1, 2,
  4 y 17) se reintentan con espera de 1 s y 3 s; los horarios se piden por **campaña** día por día (menos filas, con
  límite de 20 s); el detalle tiene un límite total de 45 s (la función corta a los 60 s); cada consulta tiene su caché
  de 30 min y, si una falla, solo su recuadro muestra el error (o la copia guardada).
- **Ventana de una segmentación** (`pantalla/redes/DetalleSegmento.jsx`, cálculos en `datos/segmentoDetalle.js`): encabezado,
  resultados del público, lectura para Marketing (qué funcionó, qué vigilar: frecuencia > 3, quién respondió), público
  configurado y comparación con los otros públicos y la meta, mensajes por edad y sexo, plataforma y momento del día,
  anuncios del conjunto (leads estimados: los de la publicación que promociona) y recomendación calculada (solo con
  5+ mensajes; si no hay datos, no se muestra).
- **Presupuestos más efectivos (25/11/2026)** (`pantalla/redes/Presupuestos.jsx`, cálculos en
  `datos/presupuestoDetalle.js`): resumen (total invertido, mejor campaña con 5+ mensajes, promedio del mes y la meta),
  barras con «US$ X → N mensajes», costo y estado («en meta» o «N % sobre la meta»), pocos datos plegados con su total,
  «¿A dónde fue el dinero y qué trajo?» y frase de lectura. Clic = ventana de la campaña: encabezado, resultado,
  presupuesto del mes (diario × días activos o total; % usado y promedio por día), por semana (Meta no da las semanas
  sin gasto: se muestran en 0; aviso «el anuncio se está cansando» si los mensajes bajan 30 % o más con gasto parecido,
  ±25 %), comparación con las demás, el promedio, la meta y el mes pasado, anuncios y recomendación calculada. Consulta
  nueva a Meta: insights por campaña con `time_increment=7` (solo GET, con caché).
- **Tarjetas compactas (25/11/2026, mockup_anuncios_compacto)** — Presupuestos, Plataformas y Segmentaciones
  (`TarjetaCompacta` en `pantalla/redes/piezasRedes.jsx`, cálculos en `datos/anunciosCompacto.js`): línea de color arriba
  que se desvanece (amarillo, azul, verde), ícono, subtítulo corto, «Ver reparto ›», costos en píldoras (verde en meta,
  ámbar sobre la meta, comparando el costo redondeado a centavos; «pocos datos» con menos de 5), barras finas, números
  con `tabular-nums` y lectura en 1 línea con «Ver más». Las 3 con la misma altura (revisado a 1050, 1366 y 1920 px).
  - Presupuestos: costo promedio por mensaje en grande, invertido y meta al lado, barras con la meta punteada, pocos
    datos plegados con su total. «Ver reparto» = «¿A dónde fue el dinero y qué trajo?» y la lectura completa.
  - Plataformas: pestañas en píldora, dona pequeña y lista (% de mensajes, mensajes, costo). WhatsApp y Otras van juntas
    si las dos tienen menos de 5 mensajes; esa fila abre «Ver reparto» (tabla completa con impresiones, CTR, inversión,
    mensajes y costo; «¿Lo que se vio trajo mensajes?»; clic en una plataforma = su ventana, con «Volver»).
  - Segmentaciones: cada público en una cajita con medalla (aro dorado 1, plateado 2), chips en una línea (marca, edad,
    sexo, ubicaciones, primer interés «+N»), costo y mensajes. Intereses completos y conjunto solo en la ventana. Lectura:
    cuánto más barato escribió el primer público que el segundo (solo con 5+ mensajes).
  - **Títulos en mayúsculas y minúsculas normales:** si un texto llega TODO EN MAYÚSCULAS se pasa a normal; las siglas y
    nombres de `datos/palabrasTalCual.js` (lista fácil de editar: RED, Intelfon, DATA RED, SV, GT, PTToC, PTT, GPS, PBX,
    LTE, 4G, 5G, IA, B2B, BF, WhatsApp, Facebook, Instagram, Black Friday, Cyber Monday, RH) se quedan como están.
    Aplica a campañas y anuncios.
  - Las tablas de la ventana de detalle de Redes («Ver reparto», ubicaciones, anuncios) usan la misma letra que el resto
    con tabular-nums (antes, letra monoespaciada). Solo Redes; Mailing no cambia.
- **¿Dónde se vieron y dónde escribieron? (25/11/2026)** (`pantalla/redes/Plataformas.jsx`, cálculos en
  `datos/plataformasDetalle.js`): dona con pestañas Mensajes (por defecto), Impresiones e Inversión; tabla por
  plataforma (Facebook, Instagram, WhatsApp, Otras) con impresiones, CTR, mensajes (y su %) y costo por mensaje (verde
  en meta, ámbar sobre la meta, «pocos datos» con menos de 5); «¿Lo que se vio trajo mensajes?» con el % de
  impresiones, inversión y mensajes; lectura (qué plataforma trae más mensajes y cuáles se llevan más inversión de la
  que rinden). Clic en una fila o en la dona = ventana: «la más barata del mes» si lo es, mes, marcas, «Sin
  reclutamiento»; resultado (inversión % de la pauta, impresiones % del total, CTR y CPC, mensajes % del mes, costo vs
  promedio); ubicaciones con una descripción corta de qué es cada una; recomendación (priorizar la más barata con 5+
  mensajes, las que están en meta o sobre ella, y las que gastaron y traen menos de 5). Los clics salen de la misma
  consulta de ubicaciones (`publisher_platform,platform_position`, campo `clicks`): no hay consulta nueva.
- **Nombre de cada campaña (25/11/2026)** en Presupuestos, Segmentaciones, tabla de campañas y ventanas: título = texto
  promocionado (título de la publicación o del anuncio que más gastó), una línea con «…» y completo al pasar el mouse;
  debajo, tenue, «Campaña: <nombre limpio> · <objetivo>». Sin texto, el título es el nombre de la campaña. Los
  comodines de Meta (por ejemplo `{{user_first_name}}`) se quitan y no cuentan como texto.
- **«Pocos datos»** (regla de Keily): un grupo con **menos de 5 mensajes** lo dice y **nunca** sale como el mejor
  (horario, edad, ubicación, segmentación, presupuesto).
- Ya no queda nada de ejemplo en Anuncios: se quitaron todas las etiquetas «Ejemplo».
- Si el detalle falla, solo esos recuadros muestran el aviso con «Reintentar»; el resto de Anuncios sigue.

**Prueba con datos reales:**

| Mes | Mensajes | Edad×sexo (5+) | Ubicaciones (5+) | Segmentos (5+) | Presupuestos | Formularios | Mejor horario |
|---|---|---|---|---|---|---|---|
| Noviembre 2026 (hasta el 24) | 97 | 15 (5) | 15 (2) | 5 (2) | 5 | 4 | martes 20:00–22:00 |
| Octubre 2026 | 170 | 18 (8) | 15 (6) | 11 (7) | 10 | 5 | domingo 16:00–18:00 |

### 7.5 Rediseño igual al mockup completo · 24/11/2026

Referencia visual y de comportamiento: `Descargas\datos-marketing\plantilla\mockup_redes_completo.html` (fuera del
repo). Se aplicaron al final de `marketing-v2.css` las mejoras de `redes-mejoras.css` y una capa compacta.

- **Estilo:** letra 13 px, números con ancho fijo, tarjetas y gráficas más bajas, sin emojis ni íconos de colores en
  las tarjetas. La tarjeta que queda sola en su fila ocupa todo el ancho. Revisado a 1050, 1366 y 1920 px.
- **Ventana de detalle** (`pantalla/redes/Detalle.jsx`, contenido en `datos/redesDetalle.js`): tarjetas de indicadores,
  filas de la tabla por país y marca, marcas, publicaciones (Top 5, calendario y tabla), semanas, barras de pauta y
  presupuestos, plataformas, momentos y días, grupos de edad, campañas y leads. Dentro se puede ir a otro detalle (lista
  de leads → ficha del cliente) y volver.
- **Resumen**, en el orden del mockup: tarjetas → tabla de hechas y programadas por país y marca (con **Leads
  calificados**) → píldoras → **Leads de Redes** (del post al cliente y leads del mes) → contenido. «Programado vs
  publicado» se oculta si no hay programadas; «Alcance por semana» ocupa todo el ancho.
- **Anuncios:** presupuestos como barras de costo por mensaje con la línea de la meta; «¿Dónde se vieron?» (Facebook,
  Instagram, WhatsApp y Otras; clic = ubicaciones); «¿Cuándo nos escriben?» (recomendación calculada, 4 momentos del
  día, días de la semana, top 3 y mapa por hora plegado); pirámide de edad y sexo (rayado = pocos datos, frase de
  lectura); tabla de campañas con el **objetivo** (`objective`) y el **texto promocionado** (creatividad o publicación).
- **Publicaciones:** columna de leads estimados por publicación.

### 7.6 Leads de Redes (Prospekt) · 24/11/2026

`GET /api/marketing/redes/leads` (`server/redes/leads.js`, solo lectura, `PROSPEKT_API_KEY`): calificados con
origen «PostIAlo Redes Sociales», sin repetidos y sin LDTEST, con nombre, teléfono, correo, asesor, etapa, estado y
gestiones; y el total de no calificados (`/api/audit/leads-no-calificados`, solo `total`). Caché 10 min.

- Campos de Prospekt revisados (solo nombres): trae `nombre_prospecto`, `telefono`, `email`, `asesor_nombre`,
  `opportunity_stage`, `status` y `gestiones` (fecha, tipo, etapa, notas, próxima, quién). **No trae empresa**
  («Prospekt no lo envía»; pedido en PENDIENTES).
- Conteos al 24/11/2026: **268** leads de Redes (GT 108 · SV 160), 0 con LDTEST; solo 13 con correo válido.
  Noviembre: **19** calificados (GT 7 · SV 12), 12 en proceso, 7 cerrados, 15 con publicación estimada (2 de SV «sin
  marca»). Octubre: 38 (GT 18 · SV 20), 21 cerrados. No calificados: 1,548 en total.
- La estimación por publicación se hace en la pantalla (`datos/redesLeads.js`), con las publicaciones de Meta.
- **Costo por lead** = inversión de la cuenta USD (El Salvador) ÷ leads de SV; Guatemala dice «sin pauta». Noviembre:
  US$ 148.82 ÷ 12 = **US$ 12.40** (antes se dividía entre los 19 leads: US$ 7.83). Octubre: US$ 196.15 ÷ 20 = US$ 9.81.
- **Cerrados (ganados o perdidos):** los 7 de noviembre vienen con status «cerrado» y etapa 6; Prospekt no trae un campo
  de resultado, así que no se pueden separar ganados y perdidos (PENDIENTES).

### 7.7 Todos los meses de 2026 · 25/11/2026

- **Filtro de Mes:** lista de enero 2026 al mes actual (por defecto, el actual). Cada mes se pide a Meta solo cuando
  se elige (`useRedesDatos(mes)`).
- **Caché por mes** (servidor): meses cerrados 24 h, mes actual 30 min (Anuncios en detalle, igual por consulta). Si
  hubo avisos o Meta respondió VACÍO, la copia dura 2 min (el 25/11 enero vino vacío sin error y al rato con datos).
- **Cada consulta por separado:** si una falla (cuentas, publicaciones, programadas o anuncios), solo sale su aviso con
  «Reintentar» y el resto de la pantalla sigue. Marca sin nada en el mes: «Sin datos para este mes».
- **Comparación** contra el mes anterior al elegido, solo si Meta dio datos de ese mes (enero → diciembre 2025: sí).
- **Instagram en meses viejos:** Instagram no filtra /media por fecha (da de la más nueva a la más vieja). Ahora se pide
  la lista liviana (id y fecha) hasta llegar al mes y las estadísticas solo de las del rango, de a 50 (?ids=). Antes,
  enero salía sin las de Instagram de RED SV.
- **«Año 2026» (solo Resumen):** `GET /api/marketing/redes/anio?mes=` (misma función de Vercel): por cuenta y mes,
  publicaciones (solo id y fecha) y alcance (suma del alcance diario), y anuncios por mes (inversión y mensajes, sin
  reclutamiento). La parte cerrada del año se guarda 24 h aparte. Leads: Prospekt por mes (por país; en SV no hay marca).
  Gráfica de barras de una medida a la vez + tabla; clic en un mes = ese mes en Resumen. Solo se pide al elegir «Año».
- **Tiempos reales (25/11/2026, servidor local recién iniciado; las 5 consultas del mes en paralelo):**

| Mes | Primera vez | Desde caché | Publicaciones | Campañas | Mensajes |
|---|---|---|---|---|---|
| Enero 2026 | 12.2 s | 0.03 s | 62 | 4 | 75 |
| Junio 2026 | 9.4 s | 0.03 s | 40 | 5 | 183 |
| Noviembre 2026 | 9.7 s | 0.03 s | 25 | 5 | 101 |
| Año (ene–nov) | 18–21 s | 0.0 s | 596 | — | 1,294 |

  Lo más lento es Anuncios en detalle (9–12 s). Los conteos del mes coinciden con los del año.

### 7.8 Leads estimados por campaña · 25/11/2026

- **Regla (Keily):** cada lead de Redes (Prospekt) se asigna a las campañas del mismo país que tuvieron gasto ese día; si
  varias corrían a la vez, se reparte según los mensajes de cada una ese día (si ninguna tuvo mensajes, según el gasto).
  Costo por lead = gastado ÷ leads estimados. Etiqueta «estimado» con la regla en el globo.
- **Consulta nueva a Meta** (solo GET, con caché): insights por campaña con time_increment=1 (gasto y mensajes día por
  día), dentro de Anuncios en detalle. Si falla, la columna dice «—» y la nota lo explica.
- **Dónde:** tabla de campañas (columnas Leads y Costo por lead) y ventana de cada campaña (arriba). Se quitó la columna
  de leads por anuncio (era otra regla: los de la publicación promocionada).
- **Guatemala:** su cuenta publicitaria no se puede leer: sus leads salen como «sin campaña conectada» en la nota.
- **Noviembre 2026:** 20 leads; 13 de SV repartidos entre 2 campañas (7.5 y 5.5); 7 de GT sin campaña conectada; 0 de SV
  en días sin campaña. **Octubre:** 38 leads; 20 de SV repartidos en 5 campañas; 18 de GT sin campaña conectada.
- Cálculos en datos/leadsCampana.js (probados).

### 7.9 PDF de Redes con lo nuevo · 25/11/2026

- **Resumen:** tabla por país y marca con la columna «Leads calificados» y el bloque «Leads de Redes» (embudo en escala
  logarítmica y tarjetas: calificados, cerrados, costo por lead, no calificados).
- **Anuncios:** tabla de campañas con «Leads (estimado)» y «Costo por lead» (con la regla) y las 3 tarjetas compactas
  (presupuestos, plataformas y segmentaciones) con su lectura. El detalle del mes se pide al armar el PDF (caché).
- **Mismo mes y filtros** que la pantalla. **Sin datos de clientes:** solo conteos (prueba que lo verifica con datos
  inventados; con los datos reales de noviembre: 0 nombres, 0 teléfonos y 0 correos en el PDF).
- **Tamaño:** la herramienta compartida (public/assets/js/dashboard-pdf.js) descarga en **A4 horizontal** (fijo, sin
  opción). No se tocó porque la usan también Mailing y Flujo de ventas. El reporte se revisó al ancho de una hoja carta
  (816 px) y de A4 horizontal: se lee completo; se arreglaron palabras cortadas y montos partidos. Pasar a carta queda
  en PENDIENTES (decide Keily).

### 7.10 Cuenta publicitaria de Guatemala integrada · 25/11/2026

- **Cuenta:** `act_2226740844336751` («RED Intelfon Cuenta publicitaria GT», GTQ, America/Guatemala), en el cuadro de
  RED GT (`server/redes/cuadroMarcas.js`). Solo GET, sin `ads_management`, con el mismo token.
- **Moneda:** todo lo de GTQ se pasa a US$ al leerlo de Meta (`server/redes/moneda.js`): gasto y presupuestos, en
  Anuncios, en el detalle (presupuestos, plataformas, segmentaciones, horarios, edad y sexo, por día y por semana) y en
  el Año. Cada fila guarda su monto original (`gastadoOriginal`, `monedaOriginal`): la tabla de campañas y la ventana
  de campaña muestran «US$ … · Q …». Tipo de cambio: variable de servidor `TIPO_CAMBIO_GTQ_USD` (quetzales por 1 US$);
  sin ella, **7.64** (referencia Banguat del 4/11/2026), **por confirmar** con Isma o Contabilidad. El monto en Q se
  recalcula desde el US$ redondeado (puede diferir unos centavos del de Meta).
- **Detalle de Anuncios con dos cuentas:** se lee cada cuenta por separado (reintentos y caché por consulta y mes, como
  antes) y se juntan en un solo detalle en US$ (`juntarDetalles`); cada fila lleva su marca, así que el filtro de país
  sigue funcionando. Si una consulta de una cuenta falla, solo sus recuadros muestran el error.
- **Reclutamiento:** la misma regla (`reclutamiento.js`) separa las campañas de reclutamiento de GT.
- **DATA RED:** la cuenta GT no tiene anuncios de DATA RED (143 anuncios: 139 de la página RED GT y 4 de otra página sin
  gasto en 2026). Si aparecieran, el gasto va por la página de cada anuncio a la marca correcta.
- **Leads por campaña:** las campañas de GT tienen país GT: sus leads se reparten con la misma regla que SV (ya no
  salen «sin campaña conectada»). **Costo por lead por país:** inversión de cada país ÷ sus leads (Resumen, Anuncios,
  su ventana y el PDF); el total = inversión total ÷ leads totales.
- **Sin funciones nuevas** (sigue el despachador de `api/marketing/canales.js`).

**GT por mes (comercial, sin reclutamiento; 7.64 Q por US$):**

| Mes | Campañas | Anuncios | Gasto | Mensajes | Reclutamiento aparte |
|---|---|---|---|---|---|
| Junio 2026 | 3 | 3 | Q 281.84 · US$ 36.89 | 125 | 1 campaña · US$ 2.81 |
| Julio 2026 | 2 | 2 | Q 356.13 · US$ 46.62 | 148 | 1 · US$ 5.70 |
| Agosto 2026 | 4 | 4 | Q 697.26 · US$ 91.27 | 289 | 2 · US$ 4.17 |
| Septiembre 2026 | 5 | 5 | Q 782.19 · US$ 102.37 | 250 | 3 · US$ 15.24 |
| Octubre 2026 | 9 | 11 | Q 1,183.98 · US$ 154.98 | 201 | 3 · US$ 25.97 |
| Noviembre 2026 (al 25) | 3 | 3 | Q 1,130.00 · US$ 147.92 | 242 | 2 · US$ 37.47 |

Antes de junio la cuenta GT no tiene gasto. **Leads por campaña:** noviembre GT 7 de 7 asignados (SV 13 de 13); octubre
GT 18 de 18 (SV 20 de 20). **Costo por lead** noviembre: GT US$ 21.13 · SV US$ 12.62 · total US$ 15.60; octubre: GT
US$ 8.61 · SV US$ 9.81 · total US$ 9.24.

### 7.11 Mockup v7: seguimiento por semana y mejor publicación · 08/12/2026

Salió de la reunión de seguimiento con el ingeniero (Juan Carlos) y Eduardo. Diseño:
`Descargas\datos-marketing\plantilla\mockup_redes_v7.html` (fuera del repo; datos inventados).

**Ceros de diciembre (conteos del 08/12/2026, solo GET):**

| Qué | Todos | GT | SV |
|---|---|---|---|
| Publicaciones que da Meta | 13 | 6 | 7 |
| Alcance de las cuentas (suma diaria) | 69,830 | 34,248 | 35,582 |
| Campañas (main) / rama vieja | 4 / 3 | 2 / **0** | 3 / 3 |
| Leads **calificados** de Prospekt (cualquier origen) | **0** | 0 | 0 |
| Leads **no calificados** de Prospekt (todos los canales, 1–8 dic) | 230 | — | — |

- Causas: rama sin la cuenta de GT (se arregló al ponerla al día con main), Prospekt sin leads **calificados** de diciembre (el
  último, 30/11), aunque sí recibió 230 no calificados (todos los canales); además salieron 7 calificados de su lista entre
  el 24/11 y el 08/12 (291 → 284; 6 de Redes de noviembre, que bajó de 19 a 13) y publicaciones muy recientes (Meta tarda hasta 48 h).
  No eran la caché (si Meta responde vacío, dura 2 min), el corte del mes (Facebook al día 8, Instagram al 7) ni el filtro
  de país (las 13 traen país).
- En pantalla: aviso «Prospekt todavía no tiene leads calificados de Redes en <mes> (el último llegó el …)»
  (`datos/tarjetasPais.js`, `avisoSinLeads`) y etiqueta «Recién publicada» (`datos/mejorPublicacion.js`).
- Revisión a fondo (08/12/2026, Prospekt directo): el servidor lee los 284 calificados completos (pide hasta 5,000; con un
  límite chico Prospekt deja los más nuevos), usa la fecha de creación en UTC pasada a UTC−6 (con UTC o con UTC−6 diciembre
  da 0) y no hay orígenes «Facebook», «Instagram» ni «Meta Ads». El problema está en Prospekt, no en el dashboard.
- **No calificados del mes** (decisión de Keily): el cuadrito «No calificados» de «Leads del mes» muestra los del **mes
  elegido** (antes, el total desde abril). El servidor los lee de 500 en 500 y solo los cuenta por mes en UTC−6
  (`noCalificados.porMes`); no guarda ni devuelve sus datos. **Son de todos los canales**: Prospekt no manda su origen
  ni su país (probado: ignora parámetros como `origen` o `validator_source`; el código empieza con «LD» en todos). En la
  pantalla no se aclara (decisión de Keily); queda anotado aquí. Al 08/12/2026: octubre 168, noviembre 363, diciembre
  232. El PDF muestra lo mismo (pidió Keily; `datos/pdfRedesExtra.js`).

**Tarjetas por país** (arriba del Resumen; `datos/tarjetasPais.js`): leads calificados de Prospekt (exactos, en grande),
publicaciones hechas, alcance (el mismo cálculo de la tarjeta Alcance) y clics de las publicaciones (Instagram no da
clics). Con el filtro de país, solo ese país.

**Tabla del Resumen «Publicaciones hechas por país y marca · meta 14 al mes»** (reemplaza a «hechas y programadas»;
también en el PDF; `hechasConMeta` en `datos/publicacionesSemana.js`): una cajita por semana (S1 a S4 y Flotantes) con las
hechas y el color de la tabla de semanas (clic = sus publicaciones; en el PDF, número + ✓ ✗ …), total hechas (Facebook e
Instagram en el globo; los conteos de siempre), «Meta del mes» (X de 14 con barrita; el total del país, X de 14 ×
marcas), «Estado» (Al día / Atrasada, con la misma regla de la tabla de semanas) y leads calificados. Sin columnas de
programadas: Marketing no programa.

**Tabla compacta y ventana del día** (15/12/2026, mockup v13; `SemanasPublicaciones.jsx`, `datos/diaPublicaciones.js`): un
cuadrito por día (gris 0, azul suave 1, azul fuerte 2 o más, hoy con borde, futuros apagados). Las metas y
los conteos son los de abajo, sin cambios.

**Ventana de una marca** (`VentanaMarca.jsx`, `datos/ventanaMarca.js`): día, semana o mes según el clic (Publicaciones: día o
semana; Resumen: marca o semana). La misma pieza en Facebook e Instagram es UNA tarjeta con Total. Alcance = suma de las
publicaciones (no el de la cuenta). Leads: en el mes, el número de la tabla del Resumen; en semana o día, estimados y cada lead
una vez. «Mejor del mes» = la mejor de la marca en Rendimiento. Consejo = lo que falta ÷ semanas que quedan (con la actual).

**Publicaciones hechas por semana** (Publicaciones; reemplaza el calendario; `datos/publicacionesSemana.js`):
- `META_PUBLICACIONES_MES = 14`, `META_SEMANAL = 3`, `FLOTANTES = 2`. Semanas 1–7, 8–14, 15–21, 22–28 y flotantes del 29 al
  fin de mes (febrero de 28 días: «no aplica»).
- Solo **hechas** (Marketing no programa). **Facebook e Instagram cuentan por separado**; las historias no cuentan.
- Semana terminada: verde «Cumplió» (3 o más) o rojo «Faltó N». En curso: borde punteado, ámbar «Le falta(n) N esta
  semana». Futura: gris «Todavía no llega». Flotantes: nunca en rojo.
- «Atrasada» si el acumulado de la última semana terminada es menor que 3 · 6 · 9 · 12; si no, «Al día».
- Columna Mes (de 14, con barrita), «N de M marcas atrasadas», «X de 14 × marcas hechas en el mes» y fila «Todas». Clic
  en una celda = sus publicaciones.
- Noviembre 2026: RED GT 13 de 14 (al día), RED SV 15 (al día), DATA RED 0 (atrasada); 28 de 42.

**¿Qué publicación funcionó mejor?** (`datos/mejorPublicacion.js`): impacto = más leads → más clics → más alcance.
#1 del mes con «Trajo X de Y leads calificados de Redes del mes (estimado)»; si el mes no tiene leads, gana por clics y lo
dice. «La mejor en cada cosa»: más clics, alcance e interacciones; peor resultado = menos leads y, en empate, menos
alcance (sin las recién publicadas). Barras de leads por publicación. Los leads por publicación son los **estimados** de
siempre (las publicaciones del mismo día comparten sus leads), así que pueden sumar más que el total del mes.
«Detalle de cada publicación»: la tabla de Publicaciones, ordenada por impacto, con «Mejor de <marca>» y orden por columna.
«Aperturas» no existe en redes: se usan vistas.

### 7.12 Mockup v8: «Rendimiento de publicaciones» y ventana de detalle · 15/12/2026

**Sección** (`pantalla/redes/RendimientoPublicaciones.jsx`, cálculos en `datos/rendimientoPublicaciones.js`): junta
«¿Qué publicación funcionó mejor?», «Leads calificados por publicación» y «Detalle de cada publicación».
- Filtro de red propio (Todas / Facebook / Instagram): solo afecta a esta sección. Si arriba ya hay una red elegida, no
  se muestra. Con una red elegida aquí, el «Total del mes» de leads son los estimados a esa red; con «Todas», los del
  mes exactos de Prospekt (igual que antes).
- Orden: Leads (el ranking de siempre: leads → clics → alcance), Clics o Vistas (en empate, el mismo ranking).
- Top 3 en tarjetas con imagen; la primera más grande, con mini recorrido (vistas → clics → leads) y nota de empate
  si la #2 tiene el mismo valor. La medalla «#1 del mes» y el borde dorado son solo para la ganadora por leads.
- 4 destacadas: más clics, más alcance, más interacciones y «Requiere atención» (el peor resultado de siempre).
- «Todas las publicaciones»: la tabla de antes con miniatura, ícono de la red, leads en pastilla, % de clic con
  barrita, 5 visibles y «Ver todas».

**Diseño compacto (mockup v9, 15/12/2026):** el Top 3 es una franja de 3 tarjetas horizontales del mismo tamaño (imagen
de 92 px con medalla 1-2-3 y la red); el borde dorado es solo para la ganadora real por leads (ordenando por Clics o
Vistas, la primera lleva la medalla «1» sin borde). Sin mini recorrido ni nota larga en la #1: la nota de empate va en
el encabezado del Top 3 en una línea corta. Las 4 destacadas son renglones delgados; la tabla usa miniatura de 40 px
con la red y filas bajas. Sin la franja de 5 números ni «#1 del mes» en la tabla (decisión de Keily).

**Ventana de detalle de una publicación** (`pantalla/redes/DetallePublicacion.jsx`): se abre igual desde Publicaciones
y desde el Resumen. El detalle de una marca y las publicaciones que «no salieron» siguen con la ventana de antes.
- Izquierda: la publicación como se ve (marca, texto completo, imagen, reacciones/comentarios/compartidos si Meta los
  da), «Abrir en Facebook/Instagram», formato, fecha y hora, marca y país, la misma pieza en la otra red (misma marca,
  mismo texto y ±1 día) y la hora en que se actualizó de Meta.
- Derecha: leads, vistas, alcance y clics/% clic con ▲/▼ frente al promedio del mes (dentro de ±5 % = «en el
  promedio»); recorrido vistas → alcance → interacciones → clics → leads; interacciones con su tasa; puesto en el mes;
  tabla de leads atribuidos (lead, ejecutivo, llegó, reunión, estado) con la nota de que es estimado.
- No hay «vistas por día»: Meta no lo da por publicación. Comentarios de Facebook: «sin dato» hasta tener el token con
  `pages_read_user_content`. Guardados de Facebook: «no aplica».

**Servidor**: Facebook pide además `full_picture`; Instagram, `media_url` y `thumbnail_url`, y en una consulta aparte
`shares` y `saved` (si esa consulta falla, las publicaciones salen igual y esos dos dicen «sin dato»). Campos nuevos
de cada publicación: `horaMinuto`, `texto`, `imagen`, `comentarios`, `compartidos`, `guardados`. Los de antes no
cambiaron. Sin permisos nuevos.

**Lead calificado y reunión** (`datos/leadsReunion.js`, `server/redes/leads.js` → `lead.reunion`): según el ingeniero,
calificado = reunión agendada con fecha y hora. Prospekt la manda (`fecha_agendada`, `hora_agendada` en hora local del
país, `tipo_reunion`). Conteo del 08/12/2026: 184 de 262 calificados de Redes con fecha y hora; 78 sin ella.
Por mes, por ejemplo: junio 21, octubre 17 y noviembre 1. En `tipo_reunion`, 28 dicen «(sin reunion)». **No cambia cómo se cuentan:** aviso «N de M
calificados sin reunión agendada», columna «Reunión» en la lista de leads y fila «Reunión agendada» en la ficha.

### 7.13 Estado de la cuenta y vista previa del anuncio · 17/12/2026

Pedido de David: lo que el bot «RED — Meta Ads Intelligence» **lee** y el dashboard no tenía. Solo lectura.

Consultas nuevas a Meta (**por confirmar con una consulta de prueba y el «sí» de Keily antes de publicar**):

| Para qué | Consulta | Dónde se ve |
|---|---|---|
| Vista previa del anuncio | `/act_<id>/ads` ahora también pide `preview_shareable_link` y `creative{thumbnail_url,image_url}` | Miniatura en la tabla de Campañas y la imagen en la ventana de cada campaña |
| Cambios en la cuenta | `GET /act_<id>/activities?fields=event_type,translated_event_type,event_time,actor_name,object_name,object_type,extra_data&limit=200&since=<inicio del mes>&until=<fin del mes o ahora>` (si Meta rechaza el rango, se pide sin él) | Anuncios → «Estado de la cuenta en Meta» → Cambios del mes |
| Recomendaciones de Meta | `GET /act_<id>/recommendations`; puntaje 0–100 con `GET /act_<id>?fields=business` + `GET /<business>/recommendations` | → Recomendaciones (y medidor de puntaje si Meta lo da) |
| Anuncios con problemas | `GET /act_<id>/ads?effective_status=[DISAPPROVED,WITH_ISSUES,PENDING_REVIEW]&fields=id,name,effective_status,configured_status,updated_time,campaign{name,effective_status},adset{effective_status},issues_info,ad_review_feedback,creative{thumbnail_url,image_url}` | → Anuncios con problemas |

Ruta: `GET /api/marketing/redes/estado-cuenta` (`server/redes/saludCuenta.js`). Si Meta niega una parte (permiso), las otras siguen y sale un aviso.

Ajuste 17/12/2026 (David): los anuncios con problemas se agrupan por motivo y solo se muestran los activos (anuncio, conjunto y campaña activos) o los de campañas que gastaron en el mes; los demás quedan en «Ver anuncios viejos con avisos».

No se pueden hacer con el acceso del dashboard:
- **Comparación con la industria** (benchmarks del bot): la documentación pública de la Marketing API no la ofrece; es del conector de Meta para ChatGPT.
- **Competencia (Biblioteca de anuncios)**: fuera de la Unión Europea, la API solo devuelve anuncios políticos o sociales; los comerciales de Guatemala y El Salvador no salen.

## 8. «Plan del mes» (solo si Marketing tiene un plan)

- Pantallita donde **Marketing carga lo programado** del mes: **fecha, marca, red y título** de cada publicación.
- Se guarda con la **clave de Marketing** (`MKT_CLAVE_EDICION`, como «Cargo y objetivo»): la valida el servidor y queda
  «por <nombre> · <fecha>».
- Tabla nueva en «Dashboard Canales de marketing» (SQL que corre Keily). Sirve también para Instagram.
- **Si Marketing no tiene plan, no se hace** y la sección queda en el caso B o C. Se pregunta a Ismael si lo tienen y
  en qué formato (si ya está en un Excel o calendario, se puede cargar igual sin cambiar su forma de trabajo).

## 9. Leads (fase 2)

- Un lead es **calificado** si el bot de WhatsApp le da **75 puntos o más**, y **no calificado** si le da menos. Después
  pasa a un **CRM**; los calificados alimentan el embudo de **Flujo de ventas**.
- Para unir un lead con su publicación hacen falta **códigos por publicación** (Ismael + equipo Prospekt IA) y el
  acceso a **G24** y al CRM o bot. Prospekt guarda el origen (p. ej. «PostIAlo Redes Sociales») pero no la publicación.

## 10. Reglas

- Meta **solo lectura**; nunca se muestran ni se escriben valores de tokens o claves (solo los nombres de las
  variables).
- Si falta el token, se avanza con **datos de ejemplo** con la misma forma, con el aviso visible.
- **No se toca Mailing** ni otros dashboards.
- **Supabase** solo si hace falta guardar algo que Meta no da o que se pierde (Plan del mes; más adelante fotos
  diarias para historias de Instagram). Primera fase sin Supabase, salvo el Plan del mes.
