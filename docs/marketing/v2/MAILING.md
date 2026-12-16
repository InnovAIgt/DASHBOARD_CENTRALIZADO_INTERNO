# Pestaña Mailing (borrador)

> Borrador. Lo marcado «por confirmar» todavía no está decidido. Estado de los accesos: [PENDIENTES.md](PENDIENTES.md).
>
> **Fuente de los criterios:** documento «Criterios de clasificación y análisis de campañas de Brevo» de RED Intelfon
> (`criterios_mailing.txt`, revisado el 20/11/2026). No se sube al repo. Donde el dashboard nuevo se aparta de la
> plantilla HTML anterior, se explica en la sección 9.

## 1. Qué pidió el ingeniero

- Campañas **hechas** y **programadas**.
- Vista **general** y **por territorio de cada comercial**.
- Indicadores: **entrega**, **apertura**, **lectura** y **leads**.

## 2. Regla de nombres de campaña

```
código correlativo - cargo - sector - asunto
```

| Parte | Qué es | Valores |
|---|---|---|
| Código correlativo | Número de la campaña, con ceros a la izquierda | `001`, `002`, … |
| Cargo | A quién va dirigida | `GG` = Gerente General · `GF` = Gerente Financiero · `GO` = Gerente de Operaciones |
| Sector | Sector de las empresas | Texto en mayúsculas, p. ej. `SEGURIDAD` |
| Asunto | Asunto del correo | Texto libre |

Ejemplo: **`001-GG-SEGURIDAD-Asunto`**. El dashboard saca el **cargo** y el **sector** del nombre de la campaña.

**Campañas viejas que no cumplen la regla** (por ejemplo «GERENTE GENERAL NOVIEMBRE 5»). El cargo se **deduce del
nombre** solo con estas formas (sin importar mayúsculas ni tildes; ampliado por Keily el 23/11/2026):

| Forma en el nombre | Cargo |
|---|---|
| «GERENTE GENERAL», «G.G», «- GG -» | GG |
| «GERENTE FINANCIERO», «GERENTE FINACIERO» (mal escrito en Brevo), «GERENTE DE FINANZAS», «GERENTE FINANZAS», «G.F», «- GF -» | GF |
| «GERENTE OPERATIVO», «GERENTE DE OPERACIONES», «GERENTE OPERACIONES», «G.O», «- GO -» | GO |

- Si no encaja en ninguna forma, o si el nombre trae **dos cargos distintos**, el cargo queda **«Sin clasificar»**.
  El sector solo sale de la regla oficial; en las campañas viejas queda «Sin clasificar».
- No se adivina nada más del nombre: lo que no encaja se asigna a mano.
- Resultado con las 54 campañas enviadas (23/11/2026): 31 reales (9 GG, 9 GF, 9 GO y 4 «Sin clasificar») y 23 de
  prueba. Ninguna sigue todavía la regla oficial.
- Código: `server/mailing/reglas.js` (`cargoDesdeNombre`, `cargoFinal`).

La regla se le entrega a Marketing para las campañas nuevas (PENDIENTES). Si el nombre no sigue la regla, Marketing
puede asignar el cargo en la sub-pestaña **Cargo y objetivo** (sección 7.1).

## 3. Qué pasó con cada envío: estado final

Cada destinatario queda en **uno solo** de estos 4 estados. Son excluyentes: suman el total de enviados.

| Estado final | Cuándo |
|---|---|
| **Entregado** | La fecha de entrega es el último evento (entre entrega, rebote temporal y rebote permanente). |
| **Rebote temporal** | La fecha de rebote temporal es el último evento. |
| **Rebote permanente** | La fecha de rebote permanente es el último evento. |
| **Sin confirmación** | No hay fecha de entrega ni de rebote. |

- Gana el **último evento con fecha y hora**. Ej.: entregado y después rebote temporal → Rebote temporal; rebote
  temporal y después entregado → Entregado.
- **Empate:** si dos resultados distintos tienen exactamente la misma fecha y hora, queda **«Sin confirmación»**. No se
  inventa cuál pasó primero. (Conviene distinguirlo de «sin ningún evento» en una versión futura.)

## 4. Qué hacer con la dirección: Status de correo (CORREGIR / MANTENER)

**Estado final** dice qué pasó con el envío. **Status de correo** dice qué debe hacer RED con la dirección. Son
campos distintos: un correo puede rebotar y quedar **MANTENER CORREO** si el motivo no demuestra que la dirección esté mal.

**CORREGIR CORREO** es una instrucción de **revisión de datos**, no una prueba de que la cuenta no existe. Puede
significar: pedir la dirección correcta, confirmar la escritura del dominio, revisar un dominio sin MX o investigar un
rebote permanente sin detalle. **Nunca** se corrige un correo automáticamente ni se cambia un dominio porque «se parece».

### 4.1 Reglas del dashboard nuevo (cambiadas el 15/12/2026: 5 grupos de rebote)

**Por qué cambió (15/12/2026):** la revisión de los rebotes (solo lectura de Supabase y Brevo) mostró que casi no hay
rebotes duplicados (1 en todo el historial). El número se ve grande porque **la misma persona rebota en varias
campañas** y Brevo cuenta cada envío. Además, «Rechazo sin causa específica» casi siempre era un rebote que Brevo solo
describe como «hard bounce», sin motivo: no prueba que el correo esté mal escrito.

Se aplican en este orden:

1. Estado final **Entregado** o **Sin confirmación** → **MANTENER CORREO**, sin grupo.
2. Si es rebote, se busca el **grupo** en la tabla 4.2 (gana la primera fila que se cumple: dominio → correo no existe →
   bloqueo → temporal).
3. Si Brevo **solo dice «hard bounce»** (o no dice nada) y esa persona tiene un **rebote anterior con motivo claro**
   (en cualquier campaña), **hereda ese motivo** y en pantalla dice «según su rebote del dd/mm». Si no tiene, queda en
   «Brevo no dio motivo (el correo ya estaba bloqueado por rebotes anteriores)».
4. **CORREGIR CORREO solo** para **Correo no existe** y **Dominio no existe** (este último aunque Brevo lo marque
   temporal: se muestra «Dominio no existe (Brevo lo marcó temporal)»). Todo lo demás → **MANTENER CORREO** y se
   muestra aparte en «Otros rebotes».

Se usa el **motivo del rebote final**. En pantalla se muestra el grupo, un motivo técnico corto (máximo 5 palabras),
el código SMTP (ej. 5.1.1) y **lo que dijo Brevo**, corto y **sin correos, IP ni enlaces** (decisión del 15/12/2026;
antes nunca se mostraba). El texto original completo no sale del servidor.

**Ningún correo dice «Rechazo sin causa específica»**: esa etiqueta ya no existe (pantalla, CSV/Excel, PDF ni aviso).

**Rebotes por persona:** «Personas con rebote» cuenta cada correo **una vez**, aunque rebote en varias campañas. Los
rebotes de Brevo (Rebote temporal, Rebote duro, por campaña y la tasa de entrega) **no cambian** y siguen cuadrando con
Brevo; se muestran como «N rebotes en total · una misma persona puede rebotar en varias campañas».

**Tarjetas «Rebote duro» y «Rebote temporal» (Resultados generales y PDF, 15/12/2026):** el número es de **personas**
(cada una una vez; si tuvo duro y temporal, cuenta en duro) y el % es de **envíos** con rebote de ese tipo ÷ total de
envíos. Duro = Correo no existe, Dominio no existe (aunque Brevo lo marque temporal) y, en Bloqueado o «Brevo no dio
motivo» sin herencia, lo que Brevo marcó duro. Los envíos con rebote que Brevo cuenta y la tabla no tiene se suman como
Brevo los marcó, así la suma de los dos % es la misma de Brevo. Código: `tarjetasRebote` en `datos/rebotes.js`.

### 4.2 Tabla de motivos (5 grupos)

| Grupo | Texto en el motivo de Brevo | Motivo técnico | ¿Va a Correos por corregir? |
|---|---|---|---|
| Dominio no existe | Unable to find MX / Invalid MX | Dominio sin registros MX | Sí |
| Correo no existe | 5.1.1 | Cuenta destinataria inexistente | Sí |
| Correo no existe | User unknown | Usuario desconocido | Sí |
| Correo no existe | Does not exist | Cuenta no encontrada | Sí |
| Correo no existe | No such user | Usuario inexistente | Sí |
| Correo no existe | No mailbox (550 «No mailbox») | Buzón no encontrado | Sí |
| Correo no existe | Mailbox unavailable / 5.5.0 | Buzón no disponible | Sí |
| Bloqueado por filtro o política | SMTP authentication / authentication required | Servidor exige autenticación SMTP | No (aparte) |
| Bloqueado por filtro o política | Relay | Retransmisión SMTP no autorizada | No (aparte) |
| Bloqueado por filtro o política | Access denied | Acceso denegado por servidor | No (aparte) |
| Bloqueado por filtro o política | Blocked | Bloqueado por servidor | No (aparte) |
| Bloqueado por filtro o política | OXSUS / 5.5.1 | Bloqueo del servidor receptor | No (aparte) |
| Bloqueado por filtro o política | Spam | Rechazo por filtro antispam | No (aparte) |
| Bloqueado por filtro o política | 5.4.1 / policy / 5.7.x | Rechazo por política o ruta | No (aparte) |
| Temporal | 4.2.2 / 5.2.2 / over quota / mailbox full / out of storage | Buzón lleno | No (aparte) |
| Temporal | Connection timeout / timed out | Tiempo de espera agotado | No (aparte) |
| Temporal | Message delivery failed | Fallo de entrega reportado | No (aparte) |
| Temporal | Otro código 4.x.x / syntax error / 5.5.2 | Rechazo temporal del servidor | No (aparte) |
| Brevo no dio motivo | Solo «hard bounce» o vacío, sin rebote anterior claro | Brevo no dio motivo | No (aparte) |
| Brevo no dio motivo | Texto que no reconoce ninguna fila (hoy 0 casos) | Motivo no reconocido | No (aparte); se revisa y se agrega a la tabla |

Código: `server/mailing/reglas.js` (`grupoRebote`, `statusCorreo`, `indiceMotivos`, `clasificarEnvio`). La herencia
usa todos los eventos (todas las campañas), por eso se calcula en el servidor.

### 4.3 Cuándo NO corresponde corregir la dirección

| Situación | Dónde investigar | Acción |
|---|---|---|
| Firewall bloquea la conexión | Infraestructura del destinatario | Pedir revisión de reglas de seguridad |
| Antispam bloquea el mensaje | Servidor o filtro del destinatario | Revisar autenticación, reputación y filtros |
| Buzón sin espacio | Buzón del destinatario | Pedir que libere espacio y reintentar |
| Servidor sin respuesta | Red o servidor de destino | Reintentar después |
| Relay no permitido | Configuración SMTP | Revisar autenticación y permisos |
| Error DNS / MX del dominio | Configuración del dominio | Verificar DNS y confirmar la dirección |

No se culpa automáticamente al cliente ni a RED: el mensaje SMTP dice dónde investigar, no siempre quién es responsable.

### 4.4 Aviso a los ejecutivos: envío (armado pero APAGADO, 15/12/2026)

| Modo (`MAILING_AVISOS_MODO`) | Qué pasa |
|---|---|
| **apagado** (por defecto; también vacío u otro valor) | No se envía nada. «Enviar aviso» sale desactivado con la nota «Envío automático apagado». Copiar diseño y .eml funcionan igual. |
| **prueba** | Va SOLO a `MAILING_AVISOS_CORREO_PRUEBA`, con «[PRUEBA]» en el asunto y una franja que dice a quién iría. Puede funcionar sin la tabla de registro. |
| **activo** | Va al correo del ejecutivo **según la cartera** (con el reemplazo de ejecutivos), con CC y Reply-To a `MAILING_AVISOS_CC`. Exige la tabla `mkt_avisos_ejecutivos` (SQL 006). |

- **Quién envía:** pide la clave de Marketing (`MKT_CLAVE_EDICION`); el nombre queda en el registro.
- **Qué va:** el servidor rearma la lista y el diseño (`avisoCorreo.js`) con SOLO los correos marcados; si alguno no es de
  ese ejecutivo, se rechaza.
- **Protecciones:** no repite el mismo correo al mismo ejecutivo antes de `MAILING_AVISOS_DIAS_SIN_REPETIR` días (7);
  máximo `MAILING_AVISOS_MAX_POR_EJECUCION` avisos por ejecución (10).
- **Programado:** cron de `vercel.json` los lunes a las 8:00 de Guatemala (`/api/marketing/mailing/avisos-programados`,
  protegido con `CRON_SECRET`). Solo envía si `MAILING_AVISOS_PROGRAMADO=si` y el modo no es apagado.
- **SMTP:** `smtp-relay.brevo.com:587` con `BREVO_SMTP_USUARIO` y `BREVO_SMTP_CLAVE` (clave SMTP, solo envío);
  remitente `MAILING_AVISOS_REMITENTE` (verificado en Brevo).
- **Reemplazo de ejecutivos:** `server/clientes/reemplazoEjecutivos.js` (hoy: Alexandra Londoño Rubio → Eduardo Méndez,
  con el correo que Eduardo tiene en Cumplimiento, confirmado por Keily el 15/12). Se aplica al leer Cumplimiento (solo lectura) y llega a todas las pantallas, al aviso, al CSV y al PDF.

### 4.4.1 «Incidencias de entrega» (16/12/2026)

Los 4 estados suman exactamente los enviados. Entregados y el total de rebotes son de Brevo; duro y temporal se reparten
con la clasificación del dashboard (un dominio que no existe cuenta como duro). «Sin confirmación» = enviados −
entregados − rebotes, calculado sobre el total de las campañas filtradas (no campaña por campaña).

Los envíos a correos de prueba (lista de `registrosPrueba.js`) se restan de los totales de Brevo de cada campaña
(`server/mailing/sinPruebas.js`). Hoy son 10; por eso enviados, entregados y rebotes pueden diferir de Brevo por 10.

### 4.4.2 Cumplimiento por ejecutivo (15/12/2026)

Cumplimiento = corregidos ÷ (corregidos + pendientes + avisados). Los «quitados» no cuentan. Verde ≥80 %, ámbar 50–79 %,
rojo <50 %. «A tiempo» (corregido dentro del plazo desde el aviso) solo sale si hay registro de avisos; hoy ese registro es
el del navegador de quien marcó el aviso. Un solo cálculo (`cumplimientoEjecutivo` en `datos/rebotes.js`) para la tarjeta,
la ventana, el CSV y el PDF. Quien corrigió todo sale al final, en verde, en el grupo «Al día» (no suma correos por
corregir). Si todavía le queda un «quitado» por revisar, se queda en su grupo. El plazo es UNA constante: `HORAS_PLAZO` en `datos/plazo.js` (24 h).

### 4.5 Correos corregidos (15/12/2026)

**Cómo se detecta** (`server/mailing/corregidos.js`, solo lectura del Store): un correo por corregir está corregido si ya no
está en ningún contacto de la cartera y el historial del Store (`historial`, campo email) dice que ese contacto
(cliente + cargo) lo cambió por otro. La fecha y quién lo cambió salen del historial.

| Estado | Cuándo | ¿Cuenta en «Correos por corregir»? |
|---|---|---|
| 🔴 Pendiente | No ha cambiado (con «+24 h» si el aviso ya venció) | Sí |
| 🟡 Avisado dd/mm | Se marcó o envió el aviso hace menos de 24 h | Sí |
| 🟢 Corregido dd/mm | Cambió en el Store; falta cambiarlo en Brevo | No |
| ✅ Confirmado | Además, el correo nuevo se entregó en una campaña posterior | No |
| ⚪ Quitado | Se borró el correo y no se puso otro | Sí (para revisar) |

Si el correo nuevo también rebota, el viejo vuelve a «Pendiente» con una nota (o, si el nuevo ya está por corregir, el
caso sigue con el nuevo para no contarlo dos veces). Al corregido se le pone el cliente del historial, así deja de ser
«sin identificar».

**En la pantalla:** tarjeta «Correos por corregir» con barrita verde y «N ya corregidos este mes»; «Personas con rebote»
con «N ya corregidas»; botones de estado en el listado (Pendientes / Avisados / Corregidos / Confirmados / Todos) y
columna «Estado»; sección «🟢 Corregidos · N este mes» con viejo tachado → nuevo y «Descargar lista para Brevo» (CSV);
filtro «Corregidos» en la ventana del ejecutivo.

**Resumen diario y recordatorio** (`server/mailing/resumenDiario.js`, cron `/api/marketing/mailing/resumen-diario` a las
18:00 de Guatemala), ambos **APAGADOS**:
- Resumen a Marketing (`MAILING_RESUMEN_DIARIO=si`): solo si hubo correcciones en las últimas 24 h; va a
  `MAILING_AVISOS_CC` (en prueba, al correo de prueba); lleva el CSV adjunto y los botones a
  `MAILING_URL_DASHBOARD?vista=mailing-corregidos`. Una vez al día (en «activo» exige el registro).
- Recordatorio (`MAILING_RECORDATORIO=si`): a las 24 h del aviso, si sigue pendiente; asunto «Recordatorio: …»; no se
  repite antes de 7 días. Necesita el registro (SQL 006 y 007).

«Avisado» en la pantalla sigue saliendo del navegador (lo que se marcó o envió desde ahí); el registro del servidor todavía
no se muestra en pantalla.

## 5. Aperturas, clics y lectura

**Apertura** (una sola por destinatario):

| Estado | Regla |
|---|---|
| **APERTURA REGISTRADA** | Tiene fecha de apertura. |
| **APERTURA AUTOMÁTICA** | Sin fecha de apertura, pero con aperturas automáticas de Apple (Mail Privacy Protection) mayores que cero. |
| **NO REGISTRADA** | Ni fecha ni señal automática. |

- Si tiene fecha **y** contador automático, gana **APERTURA REGISTRADA** (el contador se guarda aparte).
- Nunca se inventa una fecha de apertura cuando solo hay contador automático.
- La apertura automática **no** cuenta en la tasa de apertura.
- **Señal de Apple** (23/11/2026): cuenta como apertura automática de Apple tanto `apple_mpp` (historial, CSV) como
  `proxy_open` («cargado por proxy», webhook). En Detalle por correo, la apertura lleva una marca pequeña **«Apple»**
  si hubo alguna apertura de Apple (también cuando además hubo una apertura real) y el filtro **«Tipo de apertura»**
  deja ver solo las aperturas reales (APERTURA REGISTRADA) o solo las que tuvieron Apple.

**Clic:**

| Estado | Regla |
|---|---|
| **CLIC REGISTRADO** | Uno o más clics en enlaces. |
| **SIN CLIC REGISTRADO** | Ningún clic. |
| **CLIC AUTOMÁTICO** | **No aplica en esta versión**: solo existía al importar un Excel ya clasificado, y ahora todo viene directo de Brevo. |

**Ni una apertura ni un clic prueban actividad humana:** un sistema de seguridad puede abrir el correo o revisar los
enlaces. Se muestran como «actividad detectada», no como «interés confirmado».

**Lectura estimada** (23/11/2026; falta que el ingeniero confirme la definición): **aperturas sin contar las
automáticas de Apple**. Por campaña: `uniqueViews` (personas que abrieron, incluye automáticas) − `appleMppOpens`
(aperturas automáticas de Apple MPP), nunca menos de 0; se suma campaña por campaña y se divide entre los entregados.
Es **estimada** porque Brevo da Apple MPP como total de la campaña, no persona por persona. En los CSV del historial
(74, 75 y 76) se comprobó, solo con conteos, que Apple MPP va **incluido** en el total de aperturas y que la fecha de
apertura solo aparece cuando hubo una apertura no automática. Igual que la apertura, no confirma una lectura humana.
Se ve en Resultados generales (tarjeta «Lectura estimada»).

## 6. Indicadores

| Indicador | Cálculo |
|---|---|
| Enviados | Destinatarios de la campaña |
| Tasa de entrega | Entregados ÷ Enviados × 100 |
| Tasa de rebote temporal | Rebotes temporales ÷ Enviados × 100 |
| Tasa de rebote permanente | Rebotes permanentes ÷ Enviados × 100 |
| Tasa de apertura registrada | Destinatarios con apertura registrada ÷ Entregados × 100 |
| Tasa de clic | Destinatarios con clic registrado ÷ Entregados × 100 |
| % por corregir | Destinatarios con CORREGIR CORREO ÷ Enviados × 100 |
| Lectura estimada | Σ por campaña de máx(0, `uniqueViews` − `appleMppOpens`) ÷ Entregados × 100 (sección 5) |

- **Campañas con solo totales** (`globalStats` de Brevo):
  - **«Aperturas (incluye automáticas)»** = `uniqueViews`. Confirmado por Keily el 23/11/2026 con la campaña 74: la
    pantalla de Brevo muestra Entregados 157, Aperturas 45 («aperturas automatizadas incluidas»), Apple MPP 11, Total
    de aperturas 62 y Clics 3; `uniqueViews` = 45 y `viewed` = 62.
  - **«Apple MPP»** = `appleMppOpens`, se muestra **aparte**. **No se resta** uno del otro.
  - La **apertura registrada** (sin automáticas) solo existe con el detalle por persona: webhook o carga inicial del
    historial. Con solo totales, la tasa de apertura se muestra como «Aperturas (incluye automáticas) ÷ Entregados».
  - Clic = `clickers` (destinatarios que hicieron clic).
  - Sin confirmación = enviados − entregados − rebotes (si da negativo queda en 0 con aviso).
- Los porcentajes llevan un decimal; si el divisor es 0 se muestra «—» (no 0 %).
- Los 4 **estados finales** se excluyen entre sí (suman los enviados).
- **Enviados → entregados → aperturas → clics** son **etapas**: sus porcentajes **no** se suman.

**Semáforo de la tasa de entrega:**

| Tasa de entrega | Color |
|---|---|
| 100 % | Verde |
| 90 % a menos de 100 % | Amarillo |
| Menos de 90 % | Rojo |

El semáforo se calcula con los números exactos, no con el porcentaje redondeado (9 996 de 10 000 es amarillo aunque
se vea «100,0 %»).

## 7. Filtros y pestañas

**Corte del 01/11/2026 (decisión de Keily, 15/12/2026; DECISIONES.md):** todo Mailing trabaja **solo con las campañas
lanzadas desde el 1 de noviembre de 2026** (fecha de envío en hora de Guatemala; las programadas a futuro también entran).
Las anteriores no se muestran ni se cuentan en ninguna sub-pestaña ni en el PDF; sus filas por correo tampoco. El corte
se hace en un solo lugar (`datos/corteMailing.js`, `INICIO_MAILING`, aplicado en `datos/useMailingDatos.js`); no se
borra nada en Brevo, Prospekt ni el servidor. Para moverlo basta cambiar esa fecha.

**Filtros globales** (aplican a todas las vistas):

| Filtro | Qué hace |
|---|---|
| Campaña | Lista con casillas: **varias a la vez** (ninguna marcada = todas). Cada campaña con su asunto, «#número · nombre real» y la **fecha en que se lanzó** a la derecha; la más reciente arriba. Buscador, «Marcar todas» (o «las encontradas») y «Limpiar» (15/12/2026). Con varias marcadas, las cifras suman esas campañas; «Filtrado por» muestra una etiqueta por campaña (más de 3: «N campañas») y el PDF las lista |
| Cargo | GG, GF, GO o Sin clasificar |
| Asunto | El mensaje enviado |
| País | País del cliente identificado |
| Cliente | Busca por empresa, código, contacto, correo o ejecutivo |
| Desde / Hasta | Fechas de envío (no deja elegir antes del 01/11/2026) |
| Campañas de prueba | Ocultas por defecto las campañas con **[VALIDACIÓN], [TEST] o [PRUEBA] entre corchetes**, o con la palabra **TEST** o **PRUEBA** sola (también en plural, sin importar mayúsculas ni tildes), con un interruptor para verlas. «Validación» sin corchetes no oculta (77, 78 y 79 son reales). Decisión del 24/11/2026 (DECISIONES.md). |

**Las 7 sub-pestañas** (dentro de Mailing). Todas las cifras son clicables y llevan al detalle de los destinatarios.

| Pestaña | Qué tiene |
|---|---|
| **Resultados generales** | Indicadores (enviados, entregados, apertura, clic, rebote temporal y permanente), lectura estimada (sección 5), tasa de entrega con semáforo, correos por corregir, recorrido envío → entrega → apertura → clic, gráfico de incidencias de entrega (4 estados), análisis por cargo, tabla por campaña (con la columna **«Enviada»**: fecha y hora de envío, ordenable; 15/12/2026) y **campañas programadas** (estado en cola de Brevo, solo lectura: asunto, nombre, cargo y fecha de envío). |
| **Comparar campañas** | «Por campaña» y «Por comercial» lado a lado (con acordeón de detalle), **por ejecutivo y territorio** (sección 8), resultados por cargo y la comparación detallada: código y asunto, cargo, envíos y entregados, tasa de apertura, tasa de clic, rebotes, % por corregir y fecha. La comparación por asunto es descriptiva: no prueba que el asunto sea la causa (las audiencias cambian). |
| **Correos por corregir** | Correo, cliente, ejecutivo, status (CORREGIR), motivo técnico, estado final, campaña y asunto, fecha de rebote; agrupado por ejecutivo con direcciones únicas; aviso al ejecutivo (sección 8) y descarga CSV global o por ejecutivo. **Muestra correos: requiere inicio de sesión** (sección 10). |
| **Detalle por correo** | Tarjetas por estado (clic = filtro), **motivos técnicos** de CORREGIR y de MANTENER (clic = filtro por motivo) y la tabla: correo, cliente y país, ejecutivo, campaña, cargo, estado final, status, motivo técnico, indicación, apertura, clic, origen, fecha de envío y ficha. Búsqueda, filtros y descarga a Excel. Muestra correos sin inicio de sesión (DECISIONES.md). |
| **Relación con clientes** | Correo, campaña y cargo objetivo, clasificación del cruce (sección 8), cliente(s), ejecutivo(s), código(s), cargo(s) en la base y estado del mailing; detalle clicable y descarga CSV. **Muestra correos: requiere inicio de sesión.** |
| **Leads** | Leads calificados de Prospekt: código, fecha, país, asesor, etapa, campaña asignada y tipo de atribución (exacta o estimada), con los filtros de Mailing. Solo leads de campañas desde el 01/11/2026. Ver sección 11. |
| **Cargo y objetivo** | Para Marketing: cada campaña de Brevo con su cargo y su objetivo (sugeridos o elegidos a mano) y un botón Guardar protegido con la clave de Marketing. Ver sección 7.1. |

### 7.1 Cargo y objetivo (antes «Asignar cargo a campañas»)

Pedida por **Eduardo**, para que **Marketing (Ismael)** asigne el cargo y el objetivo de cada campaña.

- Muestra las campañas de Brevo (asunto arriba y «#id · nombre» abajo) con su **cargo** (GG, GF, GO o «Sin
  clasificar») y su **objetivo** (los 8 de Keily + «Promoción general de RED», o uno nuevo escrito a mano).
- **Sugerido:** el cargo por el nombre (`código-cargo-sector-asunto`); el objetivo por el asunto, el nombre o el
  contenido del correo (DECISIONES.md). Si ninguna regla coincide: «Promoción general de RED» con estado «Revisar».
- **Regla (Keily, 20/11/2026):** lo elegido **a mano gana** y queda **«Confirmado · por <nombre> · <fecha>»**. Se
  refleja al instante en todo el dashboard (filtro Cargo, Análisis por cargo, acordeón de la campaña).
- **Guardar sin inicio de sesión, con clave de Marketing** (Keily, 23/11/2026): la primera vez se pide la clave y «Tu
  nombre»; los valida el servidor (`MKT_CLAVE_EDICION`, sin `VITE_`) y la pestaña recuerda solo un permiso firmado
  de 8 horas. 5 claves incorrectas en 15 minutos bloquean 15 minutos (en Vercel, por instancia). Sin la variable,
  Guardar queda deshabilitado. «Guardar» tal cual confirma lo sugerido; «Volver a lo sugerido» borra lo elegido.
- **Dónde se guarda:** tabla `mkt_campana_cargo` del proyecto «Dashboard Canales de marketing» (`campana_id`, `cargo`,
  `objetivo`, `asignado_por`, `asignado_en`, `objetivo_asignado_en`; SQL 001 y 004). Ruta
  `POST/DELETE /api/marketing/mailing/cargo` (server/mailing/cargoEditar.js). Solo escribe en esa tabla; nunca en
  Cumplimiento de Clientes ni en Brevo (a Brevo solo se le lee la lista de campañas para rechazar campañas inexistentes).

## 8. Territorio por comercial: cruce con Cumplimiento de Clientes

La base viene de la app **CumplimientoClientes** (Supabase). **SOLO LECTURA** (regla de CLAUDE.md): nunca se
escribe, cambia ni borra nada en ese proyecto. Decisión de Keily, administradora de la app (23/11/2026).

**Cómo se lee (implementado el 23/11/2026):**
- La llave anon no sirve: el candado (RLS) de `clientes`, `contactos` y `ejecutivos` solo deja leer a usuarios con
  sesión de la app. Se usa la **contraseña de la base** (`CC_DB_PASSWORD`, solo servidor), con el pooler de
  transacciones `aws-0-us-east-1.pooler.supabase.com:6543` y el usuario `postgres.<código del proyecto>`.
- Candados: la conexión pide `default_transaction_read_only=on`; cada consulta corre en `BEGIN TRANSACTION READ ONLY`
  con `statement_timeout` y **siempre termina con ROLLBACK**; solo se acepta UNA consulta SELECT / WITH; la prueba
  `server/clientes/soloLectura.test.js` **falla** si algún archivo de `server/clientes/` contiene una escritura.
- Tablas (repo InnovAIgt/CumplimientoClientes, `supabase/schema.sql`): `clientes` (`pais`, `codigo`, `nombre`,
  `ejecutivo_id`), `ejecutivos` (`nombre`, `usuario`) y `contactos` (`cliente_id`, `cargo` gg/gf/go, `email`).
- Caché de 30 min en el servidor. Al navegador solo llegan los clientes de los correos de las campañas, nunca la base.
- Código: `server/clientes/cumplimiento.js` (lectura) y `server/clientes/cruce.js` (cruce); la ruta `/detalle` agrega
  `clientes` y `posibles` a cada fila. Si Cumplimiento falla, el detalle sigue y avisa.

**Posible cliente por dominio (pedido por Keily, 23/11/2026):** solo para los correos **sin** coincidencia exacta. Si
el dominio del correo (lo que va después de @) coincide con el de algún contacto de Cumplimiento, se muestra
«Posible cliente: <Empresa> (por dominio)» con su ejecutivo, **en otro color (ámbar, borde punteado)** y nunca igual
que una coincidencia exacta. Si el dominio está en varias empresas, se muestran todas como posibles. Nunca para
dominios de correo personal (gmail, hotmail, outlook, yahoo, icloud, live y similares). Es una pista para confirmar,
no una identificación.

**Resultado del 23/11/2026 (campañas reales con detalle, solo conteos):** 547 correos distintos; **405** con
coincidencia exacta (SV 245 · GT 160), 18 de ellos en varias empresas; de los **142 sin coincidencia exacta**, **35**
quedan como posible por dominio y 107 sin identificar (32 de ellos con dominio personal). De los **85 correos por
corregir sin coincidencia exacta**, **19** quedan como posible por dominio. Muchos correos por corregir no están en la
base, probablemente porque ya se corrigieron en Cumplimiento.

**Campos que se usan** (los teléfonos y demás campos no hacen falta): País, Código de cliente, Cliente, Ejecutivo,
y los correos y nombres de **GG**, **GF** y **GO**. «Usuario ejecutivo» es un identificador interno, no un correo.

**Cómo se cruza:**
1. Cada correo se compara por **coincidencia exacta**, en **minúsculas** y **sin espacios al inicio ni al final**.
2. Si una celda trae varios correos (separados por coma, punto y coma o espacio), se revisa cada uno.
3. No se asume que dos correos son de la misma empresa solo porque comparten dominio.

**Clasificación del cruce** (una sola por correo; gana la de mayor prioridad):

| Prioridad | Clasificación | Cuándo |
|---|---|---|
| 1 | Contacto relacionado con varias empresas | El correo aparece en más de un código de cliente |
| 2 | Identificado en cargo objetivo | Aparece en el cargo al que iba la campaña |
| 3 | Identificado en otro cargo | Aparece, pero en otra gerencia |
| 4 | Sin coincidencia en base de clientes | No está en ninguna de las 3 columnas de correo |

«Sin coincidencia» **no** significa correo inválido: solo que no está en la base.

**Ejecutivo (territorio):** sale de la **cuenta del cliente** con la clave **País + Código de cliente**, no del nombre
del destinatario.

| Situación | Se muestra |
|---|---|
| Cliente con ejecutivo | El ejecutivo |
| Mismo correo en varias empresas | Todos sus ejecutivos (no se elige uno) |
| Cliente sin ejecutivo | Sin identificar |
| Correo sin coincidencia | Sin identificar |

**Vista por ejecutivo y territorio** (pedido del ingeniero; en «Comparar campañas», 23/11/2026):
- Una tarjeta por **territorio** (país del cliente en Cumplimiento): tasa de entrega con semáforo, destinatarios y
  ejecutivos; clic = filtro País de arriba.
- Una fila por **ejecutivo + país**: cartera (clientes asignados en ese país), clientes alcanzados, destinatarios
  (correo + campaña), entrega con semáforo, apertura registrada, clic y direcciones por corregir. Ordenable; clic en
  una fila abre su cartera en Relación con clientes.
- Solo coincidencia **exacta**; lo demás va a «Sin identificar» (al final). Un correo con clientes de dos ejecutivos o
  países cuenta en cada uno; el subtotal por país no lo repite. Cálculo: `metricasPorTerritorio` (datos/porEjecutivo.js).

**Aviso a los ejecutivos** (desde «Correos por corregir»):
- Correos **CORREGIR CORREO** agrupados por ejecutivo, **direcciones únicas** (sin repetir entre campañas), con
  cliente, campañas y motivo resumido.
- Asunto: «CORREOS POR CORREGIR», con el número de casos y **plazo máximo de 24 horas** (`datos/plazo.js`).
- Botón **IR A CORREGIR** → https://cumplimientoclientes-88n2.onrender.com (el enlace de la plantilla anterior está
  desactualizado; ver PENDIENTES).
- Se prepara un **borrador**: Marketing lo revisa y lo envía. **No** hay envío automático.
- El correo de cada ejecutivo se configura a mano (la base de clientes no lo trae).

## 9. Diferencias con la plantilla anterior (para Marketing)

> Para Ismael y Laura. El dashboard nuevo sigue el **documento de criterios**. La página HTML que ya conocen
> («dashboard de mailing» con el botón IR A CORREGIR) se aparta de esos criterios en 3 puntos, por eso **las cifras de
> «Correos por corregir» pueden cambiar** respecto a lo que ya vieron. No es un error: es la regla oficial aplicada
> igual a todos.

1. **«No such user» ahora se marca para corregir.** El documento dice que ese mensaje significa «el usuario no
   existe». La página anterior no lo reconocía y dejaba esos correos como «mantener».
   → Puede **subir** un poco el número de correos por corregir.
2. **Bloqueos y problemas pasajeros ya no se marcan para corregir, aunque el rebote sea permanente.** Si el servidor
   del cliente rechazó el correo por antispam, por tiempo de espera, por buzón lleno, por autenticación o relay, o
   por un «fallo de entrega» sin explicación, la dirección **se mantiene**: el problema no es el correo escrito,
   sino el servidor o la red. La página anterior solo respetaba 4 tipos de bloqueo y los demás los mandaba a corregir.
   → Puede **bajar** el número de correos por corregir.
3. **Se mira el motivo del último rebote.** Si un correo tuvo un rebote permanente y después uno temporal, se
   revisa el motivo del **temporal**, que es lo último que pasó. La página anterior miraba primero el del permanente.
   → Puede cambiar el motivo y la decisión en pocos casos. *(Por confirmar con datos reales de la API de Brevo.)*

## 10. Fuente: API de Brevo y seguridad

- Se consulta **desde nuestro servidor** con `BREVO_API_KEY` (solo servidor, nunca `VITE_`), con caché en el servidor.
- Ya no hay importación de CSV ni de Excel: todo viene directo de Brevo.
- Llave **dashboard-marketing-lectura**: solo lectura de campañas de email y contactos, caduca el **2027-11-20**
  (renovarla antes; ver PENDIENTES). En Brevo está desactivado el bloqueo de IP para claves API porque Vercel cambia
  de IP.
- Las pestañas **Correos por corregir**, **Detalle por correo** y **Relación con clientes** muestran correos de
  personas. **Decisión de Keily (23/11/2026, [DECISIONES.md](DECISIONES.md)):** se muestran **sin inicio de sesión**
  en todos los ambientes, con el interruptor de servidor `MKT_MOSTRAR_CORREOS` (por defecto «si»; con «no» solo
  conteos).
- Las rutas de totales (sin correos) no devuelven ningún dato personal.
- **`GET /api/marketing/mailing/campanas`** (`server/mailing/campanas.js`): campañas enviadas y programadas con id,
  nombre, asunto limpio (`{{ contact.NOMBRE }}` → `[NOMBRE]`), fecha, código, sector, cargo sugerido / manual / final,
  si es de prueba, totales, tasas y semáforo. Nunca remitente, respuesta, contenido ni correos. Caché de 10 min en el
  servidor y 5 min en Vercel; si Brevo falla y hay una copia anterior, se usa con aviso. La primera carga tarda unos
  10 s (Brevo calcula los totales), por eso la función tiene 60 s de tiempo máximo en `vercel.json`.
- **`GET /api/marketing/mailing/resumen`** (`server/mailing/resumen.js`), con `?campanas=12,13` opcional: con los
  eventos del webhook, **solo conteos** por campaña: destinatarios, estados finales (y empates), CORREGIR / MANTENER,
  motivos técnicos, apertura registrada (evento `opened`), `proxy_open` aparte (por confirmar qué es), clic, spam,
  bajas, eventos con nombre nuevo y primera / última fecha. Los correos se usan solo dentro del servidor para agrupar;
  **nunca salen**. Con la tabla vacía responde `hayDatos: false` y «Sin datos del webhook todavía.». Caché de 2 min.
  Los destinatarios sin ningún evento no están en la tabla: la pantalla los calcula con los enviados de Brevo.
- **`GET /api/marketing/mailing/detalle`** (`server/mailing/detalle.js`), con `?campanas=` opcional: una fila por
  correo y campaña (historial importado y webhook) con estado final, CORREGIR / MANTENER, motivo técnico, **indicación**,
  apertura, clic, baja, spam, origen y fechas. Nunca el texto original del motivo (puede traer correos). `no-store` y
  `noindex`; caché de 2 min en el servidor. Alimenta «Correos por corregir» (una fila por dirección única) y «Detalle
  por correo», con buscador, filtros, páginas y **Exportar a Excel** (hoja de datos + «Filtros aplicados»).

  | Caso | Indicación |
  |---|---|
  | Dominio no existe | Confirmar con el cliente lo que va después de la @ |
  | Correo no existe | Pedir al cliente el correo correcto |
  | Temporal · Buzón lleno | Pedir que libere espacio y reintentar |
  | Temporal · otros | Reintentar: buzón lleno o servidor sin respuesta |
  | Bloqueado por filtro o política | Revisar el envío: filtros, autenticación y reputación |
  | Brevo no dio motivo | Revisar a mano |
  | Entregado / Sin confirmación | Sin acción |

  Cliente y Ejecutivo dicen «Pendiente del cruce» hasta conectar Cumplimiento de Clientes (sección 8).
- Nunca se guardan correos ni datos de clientes en el repo, las pruebas ni las capturas.

### 10.1 Qué trae y qué no trae la API (prueba del 20/11/2026)

**Campañas** — `GET /v3/emailCampaigns`: id, nombre, asunto, estado y fechas (`sentDate`, `scheduledAt`,
`createdAt`). Ese día: 59 campañas, 54 enviadas (`sent`) y 5 borradores (`draft`).

- Las **programadas** se piden con `status=queued` (Brevo no acepta `scheduled`: responde 400). Ese día había 0.
- Los nombres casi nunca siguen la regla de la sección 2, por eso hace falta «Asignar cargo a campañas» (7.1).
- Algunos asuntos traen `{{ contact.NOMBRE }}` (Brevo pone ahí el nombre de cada persona) o saltos de línea: hay que
  limpiarlos para mostrarlos.
- Hay campañas de prueba (TEST, VALIDACIÓN) mezcladas con las reales (ver filtro «Campañas de prueba», sección 7).

**Estadísticas de una campaña** — `GET /v3/emailCampaigns/{id}?statistics=…`:

| Opción | Qué trae |
|---|---|
| `globalStats` | **La que se usa.** También llega en la **lista** de campañas (`GET /v3/emailCampaigns?statistics=globalStats`, hasta 100 por página): no hace falta pedir campaña por campaña. `sent`, `delivered`, `softBounces`, `hardBounces`, `uniqueViews`, `viewed`, `trackableViews`, `estimatedViews`, `opensRate`, `uniqueClicks`, `clickers`, `appleMppOpens` (aperturas automáticas de Apple, solo el total), `unsubscriptions`, `complaints` |
| `campaignStats` | Los mismos totales por lista, más `deferred` (envío demorado). En la campaña 74 no coinciden con `globalStats`; **se usa `globalStats`**, que coincide con la pantalla de Brevo (comparado por Keily el 23/11/2026). |
| `linksStats` | Clics por enlace |
| `statsByDomain`, `statsByDevice`, `statsByBrowser` | Totales por dominio, dispositivo y navegador (`statsByDomain` muestra dominios de clientes: no se guardan en docs ni pruebas) |

**Detalle por destinatario:**

- **No hay** una llamada de lectura que dé todos los destinatarios de una campaña con su resultado (la lista de la
  campaña puede ya no existir en Brevo).
- Por contacto sí: `GET /v3/contacts/{id}` → `statistics` con `messagesSent`, `delivered`, `softBounces`,
  `hardBounces` (cada uno con `campaignId` y `eventTime`), `opened` (`campaignId`, `ip`, `count`, `eventTime`) y
  `clicked` (`campaignId`, `links` con `url`, `count`, `ip`, `eventTime`). El contacto trae `email`, `listIds`,
  `emailBlacklisted` y los atributos `EMPRESA` y `NOMBRE`. Habría que consultar contacto por contacto (1,755 ese día).
- **No trae:** el **motivo del rebote** (necesario para CORREGIR / MANTENER, sección 4) ni la **marca de apertura
  automática de Apple** por persona.
- **Motivos de rebote agrupados por campaña:** la pantalla de Brevo los muestra (por ejemplo, en la campaña 74:
  Conexión 8, Usuario 2, Desconocido 2), pero la **API de solo lectura no trae ese resumen** (revisado el
  23/11/2026: ningún campo de la campaña tiene motivos, y `/emailCampaigns/{id}/bounces`, `/statistics` y `/reports`
  no existen). Para las campañas viejas, los motivos solo pueden llegar con la **carga inicial del historial** (CSV de
  Brevo, ver PENDIENTES).
- **Exportación de destinatarios** (`POST /v3/emailCampaigns/{id}/exportRecipients`): probada el 20/11/2026 con la
  campaña 74 (solo rebotes temporales) → **403 `permission_denied`** en `campaigns.email`: la llave de solo lectura
  no permite exportar. No se creó ningún proceso ni se descargó nada. Las columnas del archivo siguen sin confirmar
  (Ismael puede exportarla a mano en Brevo y pasar solo los nombres de las columnas; ver PENDIENTES).
- **Llave con permiso de escritura: descartada** (podría también modificar o enviar campañas).

**Decisión (20/11/2026): el detalle por correo sale de los webhooks de marketing de Brevo, solo para campañas nuevas.**

- Con un webhook, **Brevo avisa a nuestro servidor** cada vez que pasa algo con un correo de una campaña (entregado,
  abierto, clic, rebote temporal, rebote permanente, spam, baja). Según la documentación de Brevo, los eventos
  `hard_bounce` y `soft_bounce` traen el campo **`reason`** (motivo del rebote); con eso se aplica CORREGIR / MANTENER
  (sección 4). El formato real del motivo se confirma con la primera campaña de prueba.
- El evento «abierto» **no trae** la marca de apertura automática de Apple; existe un evento `proxy_open` que la
  documentación no explica (por confirmar).
- Solo sirve **hacia adelante**: las campañas enviadas antes de crear el webhook se muestran **solo con totales**
  (`globalStats`), sin detalle por correo ni CORREGIR / MANTENER.
- Hace falta una ruta en nuestro servidor que reciba los avisos (protegida con una clave secreta) y un lugar donde
  guardar los eventos (ver PENDIENTES).
- El webhook lo crea **Keily** en la pantalla de Brevo, **avisando a Ismael**.

### 10.2 Dónde se guardan los eventos (decisiones del 20/11/2026)

- Proyecto Supabase **«Dashboard Canales de marketing»**, solo para este dashboard. Variables de servidor (solo
  nombres): `MKT_SUPABASE_URL` y `MKT_SUPABASE_SECRET_KEY`. Plan Free: se pausa tras una semana sin actividad y no
  tiene respaldos.
- Tablas (archivo [`sql/001_tablas_webhook.sql`](sql/001_tablas_webhook.sql), lo corre Keily en el SQL Editor):
  - `mkt_brevo_eventos`: tipo de evento, campaña, correo (minúsculas), fecha del evento y del envío, motivo (solo
    rebotes y spam) y hora de llegada. Una **huella** única (evento + campaña + correo + fecha) evita duplicados
    cuando Brevo reintenta. El tipo de evento **no se limita**: si Brevo manda uno nuevo, se guarda y se filtra
    después.
  - `mkt_campana_cargo`: cargo GG / GF / GO elegido a mano por campaña.
- **Protección:** RLS (el candado de Supabase) activado sin reglas de acceso y sin permisos para `anon` ni
  `authenticated`: solo nuestro servidor, con la llave secreta, puede leer y escribir. El portal nunca habla directo
  con Supabase.
- **No se guarda:** la URL del clic (por ahora), la IP de envío, segmentos ni listas.
- **Ruta que recibe los avisos:** `POST /api/marketing/brevo-webhook` (`server/brevoWebhook.js`). Clave en
  `BREVO_WEBHOOK_SECRET`, por el encabezado `x-webhook-token` o como usuario:clave en la dirección. Responde 401 sin la
  clave correcta (no guarda nada) y 429 si el fallo es nuestro (falta configuración o Supabase no responde), que es el
  único error con el que Brevo reintenta. Los eventos de contactos (sin campaña) se ignoran.
- **Estado final** y **CORREGIR / MANTENER** se calculan al leer (secciones 3 y 4); no se guardan.
- Se guardan **12 meses**; la limpieza mensual se programa más adelante.
- Datos de la prueba: en las mismas tablas, y se borran al terminar la prueba.
- **Tarea diaria** (Vercel cron, protegida con `CRON_SECRET`) que hace una lectura mínima para que el proyecto Free
  no se pause.
- Hasta que el portal tenga **inicio de sesión real**, las rutas de Correos por corregir, Detalle por correo y
  Relación con clientes devuelven **solo totales**, sin correos (hoy el inicio de sesión solo existe en el navegador).

**Permisos:** `/v3/smtp/statistics/events` responde 403 porque la llave no cubre los correos transaccionales. Es lo
esperado: el dashboard no los usa.

### 10.3 Carga inicial del historial (CSV de Brevo)

Para las campañas enviadas **antes** del webhook, el detalle por persona sale de los CSV que se exportan desde Brevo
(uno por campaña, columnas `Email_ID`, `Send_Date`, `Delivered_Date`, `Open_Date`, `Total Opens`,
`Total Apple MPP Opens`, `Hard_Bounce_Date` / `Reason`, `Soft_Bounce_Date` / `Reason`, `Clicked_Links_Count`,
`Unsubscribe_Date`, `Complaint_date`). Las fechas vienen como día-mes-año en hora de Guatemala.

- Se importan con `node scripts/importar-historial-brevo.mjs --carpeta "<carpeta fuera del repo>" --campanas 1,2,3`
  (prueba en seco por defecto; solo escribe con `--cargar`; correrlo dos veces no duplica). La lógica está en
  `server/mailing/historialCsv.js`, con pruebas sobre un CSV inventado. Los CSV **nunca** entran al repo.
- **Clics:** cada enlace es una columna del CSV y su celda trae la **fecha real del clic**; el clic se guarda con esa
  fecha y con su destino limpio (en YouTube solo el ID del video, parámetro `v`). Solo si el CSV no trae fecha se usa
  la de apertura o envío, marcada como aproximada. Los 12 clics de 74, 75 y 76 se pasaron a su fecha real el
  23/11/2026.
- Columnas nuevas (`sql/002_historial_importado.sql`): `origen` (`webhook` / `historial`), `cantidad` (aperturas o
  aperturas Apple MPP) y `fecha_aproximada`.
- Cada persona se convierte en eventos con `origen = 'historial'`: `delivered`, `soft_bounce` y `hard_bounce` (con su
  **motivo**), `opened` (con fecha y total de aperturas), **`apple_mpp`** (aperturas automáticas de Apple por persona),
  `click` (el CSV no trae la fecha del clic: se usa la de apertura o la de envío, con `fecha_aproximada = true`),
  `unsubscribe` y `spam`. No se guardan IP, URL ni nombre de campaña.
- **Sin duplicados:** la misma huella del webhook (evento + campaña + correo + fecha). Correr la carga dos veces no
  agrega nada; lo que llegue después por el webhook se cuenta por persona.
- **Apertura automática** por persona (sección 5): con `apple_mpp` y sin `opened`.
- Se deshace con un solo borrado de `origen = 'historial'` de las campañas cargadas.
- **Hueco conocido:** aperturas y clics entre la exportación del CSV y la activación del webhook no están en ninguna
  fuente (no cambia el estado final ni CORREGIR).

**Cargadas (24/11/2026):** campañas 77, 78, 79, 71, 68 y 66 desde CSV exportados «por contacto» el 24/11 (2 686
nuevos de 2 707 eventos: en 77, 78 y 79 se saltaron 8, 7 y 6 que ya habían llegado por el webhook, por la huella).
Entregas y rebotes coinciden con Brevo (salvo 1 rebote temporal de la 77 que después se entregó); aperturas un poco
menores y **clics bastante menores en 77–79** (el propio CSV trae menos personas con clic que `clickers` de Brevo).
La 70 no se cargó (PENDIENTES).

**Cargadas (23/11/2026):** campañas 74, 75 y 76 (1 076 eventos). El estado final coincide exacto con `globalStats`
(74: 157 / 12 / 0 · 75: 308 / 37 / 26 · 76: 254 / 33 / 27) y dan **101 correos por corregir** (6 + 49 + 46). Las
aperturas y clics del CSV son menores que los de Brevo hoy porque el CSV se exportó el 16/11.

**Cómo exportar las demás (siguen 1, 2, 3, 68 y 71):**

1. En Brevo: Campañas → Email → abrir la campaña **enviada** → su **informe** → exportar los **destinatarios con
   todos sus datos** en **CSV**, igual que con 74, 75 y 76. Un archivo por campaña.
2. El archivo trae estas columnas (las de 74, 75 y 76): `Campaign ID`, `Campaign Name`, `Email_ID`, `Send_Date`,
   `Delivered_Date`, `Open_Date`, `Total Opens`, `Total Apple MPP Opens`, `Unsubscribe_Date`, `Hard_Bounce_Date`,
   `Hard_Bounce_Reason`, `Soft_Bounce_Date`, `Soft_Bounce_Reason`, `Open_IP`, `Click_IP`, `Unsubscribe_IP`,
   `Clicked_Links_Count`, `Complaint_date` y una columna por enlace. Las IP no se guardan.
3. Guardarlo en `C:\Users\KeilyGarcia\Downloads\datos-marketing\brevo\` (fuera del repo, junto a los de 74, 75 y
   76) **sin cambiar** la parte `campaign-[ID]` del nombre (por ejemplo `… campaign-[68]….csv`): el importador busca
   el archivo por esa parte.
4. Avisar a Claude: primero la prueba en seco (`--campanas 1,2,3,68,71`, sin `--cargar`), que muestra solo conteos;
   con el «sí» de Keily, la carga.

Después siguen 70, 42, 41, 40, 39, 38, 37, 36, 35, 33, 32, 31, 30, 29, 28, 27, 26, 25, 24, 23, 22, 21 y 20.

## 11. Leads (Prospekt IA)

- Un lead es **calificado** si el bot de WhatsApp le da **75 puntos o más**, y **no calificado** si le da **menos de 75**.
- Después pasa a un **CRM**. Los **calificados** alimentan el embudo de **Flujo de ventas**.
- Pedido del ingeniero: «De las hechas, ver resultados de apertura, lectura y generación de leads no calificados y
  calificados», también por territorio de cada comercial.

**Fuente (24/11/2026):** API de Prospekt IA, solo lectura (GET), solo desde nuestro servidor:
`https://prospektia.red.com.sv/api/external/leads-calificados?limite=5000` con la llave en el encabezado `X-API-Key`
(variable `PROSPEKT_API_KEY`, sin `VITE_`, aparte de `RED_API_KEY` de Flujo de ventas aunque pueda tener el mismo
valor). No tiene páginas. Trae cada lead **dos veces** (en `leads` y en `por_pais`): se juntan y se quitan los
repetidos por `codigo_prospecto`. Lo que se sabe de la API está en [OTROS.md](OTROS.md).

**Ruta nuestra:** `GET /api/marketing/mailing/leads` (server/mailing/leads.js y server/mailing/prospekt.js; en Vercel
api/marketing/mailing/leads.js). **Nunca devuelve el correo ni el teléfono del lead**: solo código, fecha de creación,
país, asesor, ejecutivo cruzado, etapa, status, origen, si trae correo (sí / no) y la atribución.

### 11.1 Atribución a campañas (reglas de Keily, 24/11/2026)

Se cruza con los destinatarios de `mkt_brevo_eventos` (historial importado y webhook).

1. **Exacta:** el correo del lead (en minúsculas y sin espacios) es destinatario de una campaña enviada **antes** de
   la creación del lead y **como máximo 30 días antes**. Si hay varias: la que tuvo **clic** > la que tuvo **apertura**
   real (la automática de Apple no cuenta) > la **más reciente**. El cruce es **solo por correo**: no hay una fuente de
   teléfonos de los destinatarios (PENDIENTES).
2. **Estimada:** origen (`validator_source`) «PostIAlo Mailing» sin coincidencia exacta → la **última campaña enviada
   antes** de la creación del lead, **dentro de 7 días**. Si ese mismo día (hora de Guatemala) se enviaron varias, el
   lead va al **grupo** (ej. «19 nov (77–79)»), sin repartirlo.
3. **Sin campaña:** todo lo demás.

- Las **campañas de prueba** (sección 7) y las **programadas** no reciben leads.
- `fecha_creado` y `hora_creado` vienen en **UTC** y se comparan en UTC con la hora de envío de Brevo
  (DECISIONES.md).
- **Cerrado** = `opportunity_stage` 6 (status «cerrado»). Pendiente confirmar si es venta ganada.

### 11.2 Asesor de Prospekt ↔ ejecutivo de Cumplimiento

El `asesor_nombre` de Prospekt se cruza con los ejecutivos de Cumplimiento de Clientes (solo lectura):

- Los dos nombres se pasan **sin tildes**, en **mayúsculas**, solo letras y **un espacio** entre palabras.
- **Exacta:** iguales, o con **las mismas palabras en otro orden** («PEREZ JUAN» = «JUAN PEREZ»).
- **Posible** (en ámbar): todas las palabras del asesor (2 o más) están dentro del nombre de **un solo** ejecutivo
  («JUAN PEREZ» en «JUAN CARLOS PEREZ LOPEZ»). Si encaja en dos o más, no se asigna.
- Lo demás: **«Asesor sin cruce»**. Nunca se adivina por parecido.
- El **territorio** de los leads es el **país del lead** en Prospekt.

### 11.3 En la pantalla

- **Solo leads de campañas desde el 01/11/2026 (Keily, 15/12/2026):** en la tarjeta, la sub-pestaña Leads y Comparar
  solo cuentan los leads **asignados (exacta o estimada) a una campaña lanzada desde el 01/11/2026**. Los «sin campaña»
  no cuentan («no sabemos de dónde vinieron») y tampoco los que se asignan a una campaña anterior. Si el grupo de un lead
  tiene campañas viejas y nuevas, se queda solo con las nuevas. Se quitaron la cifra «Sin campaña» y el interruptor «Ver
  leads de todos los orígenes» (con esta regla ya no mostraría nada). Antes (24/11/2026): campaña asignada u origen
  «PostIAlo Mailing», con el interruptor para revisión.
- **Resultados generales → Leads de Mailing:** total, exactos, estimados, cerrados (etapa 6) y el espacio
  «No calificados: pendiente — Prospekt no envía origen ni correo». Nota: «Leads de correo: X. Solo N de M leads de
  Prospekt traen correo». Cada cifra abre la sub-pestaña Leads ya filtrada.
- **Comparar campañas:** en la comparación detallada, columnas **Leads** (exactos + estimados de esa campaña),
  **Cerrados** y **Conversión** (leads ÷ clics de Brevo). Los **grupos** del mismo día van en su propia tabla, con los
  clics sumados del grupo. Tarjeta **«Leads por ejecutivo y territorio»**: una fila por ejecutivo y país con leads,
  exactos, estimados y cerrados, más el conteo del cruce de asesores.
- **Sub-pestaña «Leads»:** código, fecha (hora de Guatemala), país, asesor, etapa, campaña asignada, tipo de
  atribución y origen; barras por tipo y por etapa (clic = filtro), buscar y paginación. Sin correo ni teléfono.
- **Filtros de Mailing:** País = país del lead; Período = fecha de creación del lead; Campaña, Cargo y Asunto = la
  campaña asignada; Buscar = código, asesor o ejecutivo. Como en las
  demás vistas, País y Buscar solo aplican donde el país está activo (Comparar y Leads).

### 11.4 Errores y caché

- El servidor guarda la lectura **10 minutos** (2 minutos si hubo avisos); al navegador, sin copia (`no-store`).
- **Sin llave:** responde «sin llave» y la pantalla dice «Leads no disponibles: falta configurar la llave de Prospekt».
- **Llave rechazada (401 / 403), Prospekt caído, más de 10 s sin responder o respuesta rara:** si hay una lectura
  anterior, se usa con el aviso «se muestran los leads de hace N min»; si no, la parte de leads muestra el aviso.
- Si fallan Brevo, Supabase o Cumplimiento, los leads se muestran igual con un aviso (sin campaña o sin cruce).
- **El resto de Mailing nunca se detiene** por los leads: se piden aparte.
- Prueba de lectura que solo imprime conteos: `node scripts/probar-leads.mjs`.

### 11.5 Primera lectura (24/11/2026, solo conteos)

- 582 registros = **291 leads únicos** (177 SV, 114 GT), creados de abril a noviembre de 2026; 186 en etapa 6.
- **0 exactos, 0 estimados, 291 sin campaña.** Por qué:
  - Solo **29 de 291** traen correo.
  - Los 4 leads cuyo correo sí está entre los destinatarios se crearon **126 a 163 días antes** de esas campañas
    (primero fueron leads y después entraron a la base de correos).
  - 5 de los 6 «PostIAlo Mailing» son de **junio y julio**, antes de las campañas de 2026 de esta cuenta de Brevo
    (empiezan en agosto; antes solo hay 3 de 2024). El de octubre quedó a unas horas de una campaña enviada después.
  - Preguntas para Ismael en PENDIENTES.
- Cruce de asesores: 110 leads con el mismo nombre, 135 posibles y 46 sin cruce (4 de 14 asesores sin cruce).

### 11.6 No calificados

Pendiente. `/api/audit/leads-no-calificados` no trae origen, país ni correo (OTROS.md): no se pueden atribuir a
campañas. Se pidió al administrador de Prospekt agregar `validator_source` y `pais` (PENDIENTES).
