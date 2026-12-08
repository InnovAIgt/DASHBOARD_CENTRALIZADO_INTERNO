# Bitácora · Flash de altas

Lo más reciente va arriba.

## 2026-12-08 · Ingreso promedio: nota de IVA, nombre de jefe y etiqueta de moneda (rama `flash-meta`)

- **IVA:** el monto sale de `valnet` («VALOR TOTAL SERVICIOS»); ni el código ni SAN dicen si trae IVA. Decisión de
  Keily: los sistemas lo registran mayormente sin IVA. En «Ingreso promedio por grupo comercial» y «Participación
  por ejecutivo» de cada país va la nota «Montos sin IVA. En Guatemala y El Salvador los sistemas registran el valor
  mayormente sin IVA.» Ninguna cifra suma ni resta IVA.
- **Nombres de jefes:** nueva lista `NOMBRES_JEFES` (aparte de `EJECUTIVOS`, porque no son ejecutivos de ventas) con
  `CABREGO: 'Carlos Cabrego'`. El grupo comercial busca ahí primero, después en `EJECUTIVOS`; si no está, sale el
  código. No cambia la meta, el conteo ni el filtro de estado.
- **Etiqueta USD/GTQ de cada país:** ahora dice la moneda en la que sale la cifra. Sin tipo de cambio, cada país en su
  moneda original (Guatemala GTQ, El Salvador USD); con tipo de cambio, la del interruptor $/Q. Antes, sin tipo de
  cambio, Guatemala decía USD con cifras en Q. Solo cambió la etiqueta.
- Se anotó en PENDIENTES la duda de moneda de MDMARROQUIN (sus altas de GT se suman como dólares en SV).
- **Acomodo sin huecos** (elegido por Keily): arriba, lado a lado, «Altas por ejecutivo» y «Altas por mes» (miden
  casi lo mismo); abajo, «Altas por país» a todo lo ancho. Antes la columna derecha llevaba mes + país y dejaba un
  hueco junto a «Altas por ejecutivo». Solo cambió el acomodo del HTML.
- **Comprobación** (datos inventados): cifras de ingreso promedio idénticas a antes en 3 casos (sin tipo de cambio,
  con $ y con Q); la nota sale en los 4 recuadros; etiquetas correctas; las 6 tarjetas iguales; En proceso cuadra;
  11 de 11 detalles; conteo 16 / 7 / 9; revisado en Chrome sin ventana.

## 2026-12-08 · Filtro de estado, colores del perfil y barras limpias (rama `flash-meta`)

- **Filtro «Estado del ejecutivo»** (Todos / Activos / Inactivos) arriba de la columna «Ejecutivo» del panel de
  Filtros. Marca los códigos de `EJECUTIVOS` con ese estado (`codigosDelEstado`) y se aplica como una selección a mano
  del filtro de ejecutivo; no calcula nada. Quien no está en la lista o «(sin vendedor)» solo sale en «Todos».
  «Limpiar todo», la × de la pastilla y el botón de volver a los filtros por defecto lo regresan a Todos. La pastilla
  dice «Ejecutivo: Activos». Con Activos la meta cuenta 16 / 7 / 9.
- **«Evolución mensual» del perfil con colores:** mes cerrado en verde (60 o más), ámbar (40 a 59) o rojo (menos de
  40) según `estadoMeta` sobre **radicadas**; mes en curso con borde punteado, sin juzgar; línea punteada «meta 60» y
  leyenda. El número de cada barra no cambia (siguen siendo altas); el globito dice «altas X + en proceso Y =
  radicadas Z». El cálculo del perfil se sacó tal cual a `medidorPerfil` para no repetirlo («Meta mensual» sale
  idéntica). En «Unidades», como antes.
- **«Altas por ejecutivo» en barras limpias** (opción A): franja gris hasta la meta, una sola línea punteada con «Meta
  15», barras apiladas redondeadas con el número de cada tramo adentro, total al final y a la derecha solo texto
  («+9 sobre la meta» en verde, «Le faltan N» en ámbar o gris). Arriba a la derecha «N de M ya van al día» con barrita
  de segmentos. Subtítulo con los números de `metaDelMes` (o del período, si hay varios meses), leyenda y pie. Sin los
  puntitos de color. El nombre sigue abriendo el perfil. En «Unidades», la gráfica de siempre.
- **Adición pasó de rojo a morado** (`--s2: #7a52c7`) en todo el dashboard, para no confundirla con el rojo de «lejos».
  Se eligió con la prueba de daltonismo junto al azul de Nueva (el #9B6BDE propuesto no la pasaba; Keily eligió
  quedarse con #7a52c7).
- **En proceso pasó de dorado a anaranjado** (`--ep: #F2762E`, color nuevo aparte) en la tarjeta de arriba, «Altas por
  ejecutivo», «Altas por mes», «Altas por país», el avance por semana del perfil, las mini barras de «Unidades» y las
  pastillas de «Ejecutivo × mes». El dorado de los avisos (`--warn-ink`) no se tocó. Rojo, ámbar y verde quedan solo
  para el semáforo de la meta.
- **«Evolución mensual» del perfil, barra apilada:** altas abajo (color del semáforo del mes) y en proceso encima
  (anaranjado), así el alto de la barra = las radicadas que se comparan con 60; el número de arriba = radicadas
  (el mes en curso, hasta hoy). Subtítulo «Radicadas por mes (altas + en proceso) · el color compara con la meta de
  60» y arriba «N altas en el año». Se quitó la nota de «puede quedar debajo de la línea y salir verde». Sin la API
  de preofertas, o si la meta se midiera solo sobre altas, la barra sigue siendo solo altas. Solo cambió el dibujo:
  los números salen de `medidorPerfil`. En meses cerrados el tramo anaranjado es chico, porque Workflow solo devuelve
  lo que sigue abierto hoy (PENDIENTES).
- «Altas por ejecutivo»: el número de cada tipo va **encima** de su tramo, en un tono claro del mismo color (si un
  tipo vale 0, no lleva tramo ni número; si dos números chocan, el de la derecha se corre). Pie con «El número encima
  de cada color es cuántas lleva de ese tipo.»
- **Comprobación** (datos inventados): Activos + Inactivos = Todos en las 6 tarjetas, en 6 escenarios (Clientes:
  Todos ≤ la suma, porque un cliente puede tener dos ejecutivos); las 6 tarjetas iguales a antes; En proceso cuadra;
  11 de 11 detalles; 39 de 39 en la prueba nueva; revisado en Chrome sin ventana.

## 2026-12-08 · Meta mensual por ejecutivo (rama `flash-meta`)

- **Constantes arriba** en `flash-altas.html`: `META_MENSUAL_POR_EJECUTIVO = 60`, `META_UMBRAL_CERCA = 40`,
  `META_SE_MIDE_SOBRE = 'radicadas'`, `COLOREAR_ALTAS_ESCALA_VIEJA = false`. La meta está pendiente de confirmar con
  los gerentes (PENDIENTES).
- **Meta prorrateada**, una sola fórmula: 60 × días del mes dentro del período y ya transcurridos ÷ días del mes
  (`metaDelMes`). Mes completo = 60; diciembre al día 8 = 15. Para varios meses, la suma. En pantalla dice «meta
  ajustada: 15 de 60».
- **Semáforo** (`estadoMeta`): verde «meta cumplida», ámbar «cerca», rojo «lejos». Con los colores que ya tenía el
  tablero (`.sem-v`, `.sem-a`, `.sem-r`).
- **«Ejecutivo × mes»:** cada mes en Altas | En proceso | Radicadas; el semáforo va en Radicadas; el Total sin color.
  La columna En proceso del Total sigue abriendo las radicaciones del ejecutivo.
- **«Altas por ejecutivo»:** barra apilada Nueva + Adición + En proceso (a escala) y línea punteada en la meta.
- **«Altas por mes» y «Altas por país»:** meta del equipo = meta × ejecutivos con movimiento en el período
  (`ejecutivosDelGrupo`), con la cuenta escrita en pantalla. Nota si los países tienen distinta cantidad de ejecutivos.
- **Perfil:** meta del mes en curso con semáforo, meses cerrados con meta (X de N) y avance acumulado por semana
  (bloques 1-7, 8-14, 15-21, 22-28 y 29-fin).
- **«Contar por: Unidades»:** sin meta ni semáforo, con una nota (un anexo puede llevar varios equipos).
- **Comprobación** con datos inventados: las 6 tarjetas de arriba dan lo mismo que antes en 6 escenarios; En proceso
  por mes y por ejecutivo × mes suma lo mismo que la tarjeta; 11 de 11 detalles por clic cuadran.
- No se cambió ningún cálculo existente, el período por defecto, el PDF ni el reporte por correo.
- **Ajustes del mismo día:** la meta del equipo cuenta a los **activos de hoy** (verdes) del grupo, no a los que
  vendieron en el período; con el filtro de ejecutivo, a los seleccionados. La escala vieja 50/20 se retiró: en
  «Unidades», «Ejecutivo × mes» muestra unidades pero el color sale de la meta en anexos (con nota). El perfil dice
  que su meta es del año completo.
- La etiqueta de la meta del equipo avisa «incluye N ejecutivo inactivo» si el filtro de ejecutivo elige a un gris. En
  «Unidades», la fila de quien solo tiene anexos en proceso se pinta con la meta, igual que en «Altas» (antes iba con
  rayas). Revisado en Chrome sin ventana con datos inventados.
- **Lista oficial de ejecutivos:** `NOMBRES_EJECUTIVOS` (los 19 con altas) es la lista oficial. Nuevo
  `CONFIG.PAIS_EJECUTIVOS` con el país de cada uno (9 GT, 10 SV), que **solo** se usa para la meta y no cambia el país
  de ninguna alta. Activos = lista oficial menos `EJECUTIVOS_INACTIVOS`: **GT = 7, SV = 9** (16 en total),
  comprobado. Ya no depende de quién vendió. Un activo sin altas sale en «Ejecutivo × mes» con 0, en «Altas» y en
  «Unidades» (cierra «Vendedores en 0»). Si alguien tiene altas y no está en la lista, la nota de la meta lo avisa.
  Comentario sobre `EJECUTIVOS_INACTIVOS`: es el único lugar donde se mantiene quién está activo.
  Comprobación de nuevo: 6 tarjetas iguales en 6 escenarios, En proceso cuadra, 11 de 11 detalles, sin NaN en
  gráficas, pruebas del servidor 7 de 7.
- **Una sola lista de ejecutivos:** nueva `EJECUTIVOS` (antes de `CONFIG`), un renglón por persona con nombre, país y
  activo; GT primero y SV después, en orden alfabético. Es la única que se mantiene a mano. `CONFIG.NOMBRES_EJECUTIVOS`,
  `CONFIG.PAIS_EJECUTIVOS` y `EJECUTIVOS_INACTIVOS` siguen con el mismo nombre y forma, pero ahora se arman desde ella;
  el resto del código no se tocó. `PAIS_POR_EJECUTIVO` no se tocó; si un día da otro país que `EJECUTIVOS`, la nota
  de la meta lo avisa. Comprobado: las listas armadas son idénticas a las escritas a mano (19 códigos, nombres, países
  e inactivos), la pantalla sale idéntica en 6 escenarios, conteo 16 / 7 / 9 y las comprobaciones de siempre pasan.

## 2026-11-25 · En proceso, sin copia de respaldo, pruebas y documentos (rama `feature/flash-altas-servidor`)

- **En proceso:** regla del correo del 16/11 (renovación = valor completo `RENOVACION`; «RENOVACION Y ADICION» sí
  cuenta), traída de la rama vieja (DECISIONES D3).
- **Sin copia de respaldo:** se quitó de `flash-altas.html` la copia del 05/10/2026 con nombres de clientes (3,987
  filas; el archivo bajó de ~880 KB a ~167 KB). Si las altas no llegan: «No se pudieron cargar las altas. Intenta más
  tarde.» (D5).
- **Caché de Vercel:** la consulta de altas ya no lleva `?_=<hora>` (D13).
- **Pruebas:** `server/flashAltas/flashAltas.test.js` rehecho con **datos inventados** sobre el código real de la
  página (traducción de campos, BACKUP, En proceso, B800, preofertas, mensaje sin altas, rutas). No se trajo
  `datos-fijos-2026-11-18.json`.
- **Documentos:** se juntaron los de la rama vieja con estos (README, DECISIONES, PENDIENTES); lo que era solo del
  diseño de esa rama quedó anotado en DECISIONES. Nuevo pendiente: el repo es público (decidir con Eduardo).
- No se tocaron Activaciones, `SecretsModal.tsx` ni otros dashboards.

## 2026-11-25 · Altas y tipo de cambio por el servidor (rama `feature/flash-altas-servidor`)

- Nueva ruta `/api/ventas/flash-altas`: lee SAN con `FLASH_API_KEY` y devuelve el mismo formato que `datos.json`
  (16 campos). Caché por mes (cerrados 6 h, actual 15 min), 2 reintentos por mes y la última copia buena si algo falla.
- Nueva ruta `/api/ventas/tipo-cambio`: el servidor guarda la tasa de Render 6 h y responde en menos de 10 s, para que
  la pastilla no pase a «Sin conexión» cuando Render está dormido. `estandar.js` no se tocó.
- `api/ventas/flash-preofertas.js` pasó a ser el despachador `api/ventas/flash.js` (3 rutas, 1 función; `main` sigue
  con 7). La ruta de preofertas responde igual. `server.ts` atiende las 3 rutas en local.
- En `flash-altas.html` cambiaron `API_URL` y la dirección del tipo de cambio. La base es el Flash de `main`.
- El robot y `datos.json` del otro repo siguen activos por el reporte de correo.
- Revisión (solo lectura): el repo es **público**; `datos-fijos-2026-11-18.json` (commit `b416984`) no llegó a `main`
  pero está en la rama `ventas-flash-altas` y en el PR #8 (abierto). La llave de Workflow sigue escrita en
  `activaciones.html` y `SecretsModal.tsx` de `main` (PENDIENTES).

## 2026-11-18 · Rama `ventas-flash-altas` (resumen; el detalle está en esa rama)

- Orden del diseño aprobado, medidas Ventas / Anexos / Unidades, ingreso promedio por unidad con detalle, ejecutivos en
  0, período del mes actual, preofertas por `/api/workflow/preofertas`, «En proceso» como el correo y sin copia de
  respaldo. De eso, el 25/11 se trajo a `main` solo «En proceso» (D3) y quitar la copia (D5).
