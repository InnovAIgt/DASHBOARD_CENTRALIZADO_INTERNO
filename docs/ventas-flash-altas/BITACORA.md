# Bitácora · Flash de altas

Lo más reciente va arriba.

## 2026-12-14 · Cada radicada cuenta una sola vez: alta o en proceso, nunca las dos (DECISIONES D20)

Decisión de Keily. Regla: cada radicada (1 anexo) cuenta UNA sola vez. Sin nombres de clientes ni llaves.

- **Casos:** (1) b800 y ya en SAN → solo alta (ya funcionaba así, no se tocó). (2) Sin b800 y no en SAN → en proceso (no se
  tocó). (3) **Nuevo:** sin b800 pero sus folios (`anexosTemporales[].folcod`) ya son alta en SAN → cuenta solo como alta y
  sale de «En proceso» (conteo y valor); si solo algunos anexos son alta, solo salen esos. (4) Solo revisado: b800 y
  todavía no en SAN → hoy no cuenta en ningún lado (la b800 la saca de «En proceso» y no es alta); en nov y dic hay 0
  anexos así (todos los anexos con b800 ya están en SAN: GT dic 36 de 36, SV nov 146 de 146). Queda en PENDIENTES.
- **Casos reales de la regla 3:** 1 preoferta completa (SV, 8 anexos); mixtas: 0. Ningún folio se repite entre preofertas.
- **Código:** `radVigentes()` (nueva) toma `RAD.data` (que no cambia) y quita los anexos que ya son alta; `radFiltradas()`
  ahora es `filtrarRad(radVigentes())` (mismos filtros de siempre). También la usan el avance por semana del perfil y la
  lista de radicaciones. Sin «cantidad», la preoferta sale solo si todos sus anexos ya son alta. El valor estimado se
  calcula con los anexos que quedan (se quitó la nota «queda fuera del valor»). Nota nueva en «Ejecutivo × mes»: «N
  anexos en proceso sin b800 ya son alta en SAN (unidos por folio): cuentan solo como alta, no en «En proceso»».
- **Conteos con datos reales (código antes → después):**

  | País y mes | Altas | En proceso | Radicadas |
  |---|---|---|---|
  | GT nov | 133 → 133 | 6 → 6 | 139 → 139 |
  | GT dic | 57 → 57 | 6 → 6 | 63 → 63 |
  | SV nov | 272 → 272 | 0 → 0 | 272 → 272 |
  | SV dic | 61 → 61 | 21 → 13 | 82 → 74 |

  Las altas son las mismas (mismos folios) en los cuatro.
- **Pruebas (datos inventados):** prueba nueva de la regla 0 → 23 de 23 (casos 1, 2, 3 completo, 3 mixto de una y de
  varias líneas, sin cantidad, 4, altas iguales, nota, total, recálculo); valor en proceso 40 de 40 (ajustada a la regla
  nueva); tubos 80, tareas 37, conteo 13, clics 11, estado 38, IVA 11, servidor 22: iguales; altas y tarjetas contra
  `main`: «Sin diferencias».
- **Revisión visual (Chrome, 1366 px, diciembre):** Todos 19 en proceso con la nota de 8 anexos; GT 6 (sin nota); SV 13,
  con la nota; el ejecutivo de esa preoferta pasa de 33 a 25 radicadas. Sin errores de JavaScript. (La primera carga del
  portal dio «Workflow tardó demasiado en responder»; al repetir, respondió bien.)
- **Aviso:** el correo diario (Supabase) usa todavía las reglas de antes: en SV diciembre dará 8 radicadas más que Flash
  hasta que se le aplique esta regla. Supabase no se tocó (PENDIENTES).

## 2026-12-14 · Valor de lo «en proceso» (estimado) con el valor del plan de Workflow (Tarea 4, DECISIONES D19)

Pedido de Keily: usar la vía de Workflow, en funciones nuevas aparte; ningún cálculo existente cambia (tarjetas de
arriba y conteos «Sin diferencias»). Sin nombres de clientes ni llaves.

- **Lo que se encontró en Workflow:** `detalle[]` trae `valor_plan` (mensual, sin IVA) por línea de plan, sin decir cuántos
  anexos lleva cada línea. Los nombres de plan de `detalle[]` (`licencia` / `plan_sim`) y de los anexos
  (`anexosTemporales[].planes[].planam`) no se pueden unir (0 de 70 líneas). Pero `planam` termina en el precio del
  plan (1,806 de 1,957 anexos): en GT con IVA (÷ 1.12 ≈ `valnet` del folio en 574 de 685) y en SV sin IVA (≈ `valnet` en
  1,047 de 1,071). `anexosTemporales[]` también trae `ofrcor` (número de oferta SAN) y `folcod` (el folio de la alta).
- **Regla (aprobada por Keily):** una línea → `valor_plan × cantidad`; varias líneas → cada anexo se asigna a la línea
  cuyo `valor_plan` coincide (±1 %) con el precio del nombre de su plan (GT ÷ 1.12, SV tal cual); si algún anexo no se
  asigna, no hay anexos, no son tantos como `cantidad` o no trae `valor_plan`: «sin valor», contada aparte.
- **Prueba con las preofertas que ya son alta** (finalizadas unidas por `folcod` a su alta en SAN, contra `valnet`, ±2 %):
  GT una línea 10 de 11 (estimado 4,830 vs real 4,846); SV una línea 17 de 19 (2,787 vs 2,771); GT varias líneas 6 de 7
  con valor (2 más quedan sin valor); SV varias líneas 1 de 1 (1 más sin valor). Sin `valor_plan`: GT 93 y SV 115.
- **No contar dos veces:** de las 14 preofertas en proceso, la regla b800 deja fuera 6 que ya tienen folios de alta en SAN.
  Pero 1 de SV (8 anexos) tiene folios de alta y NO tiene b800: queda **fuera del valor** y la nota lo dice; su conteo de
  radicadas no se tocó (posible doble cuenta, en PENDIENTES).
- **Dónde se ve:** «Ejecutivo × mes → Total del período»: Radicadas | Valor de las altas | Valor en proceso (estimado),
  por país y nunca sumados, con la nota «Valor en proceso estimado con el valor del plan de Workflow; N preofertas sin
  valor». En el globo de «Altas por ejecutivo» (también en Unidades): «Valor de las altas» y «Valor en proceso
  (estimado)». Sin conexión con preofertas, «—»; mientras carga, «Consultando radicaciones…».
- **Código:** funciones nuevas `guardarDatosValorEp`, `precioNombrePlan`, `valorPreofertaEnProceso`, `foliosDeAlta`,
  `valorEnProcesoPorEjecutivo`, `valorAltasPorEjecutivo`, `textoValorPorPais` y `notaValorEnProceso`; en
  `cargarRadicaciones` solo una línea que guarda los datos aparte (no cambia `RAD.data`).
- **Pruebas antes → después (datos inventados):** prueba nueva del valor 0 → 40 de 40 (una línea, varias que cuadran en GT
  y SV, ±1 %, varias que no cuadran, sin anexos, menos anexos que cantidad, sin precio en el nombre, sin `valor_plan`, sin
  cantidad, b800, ya dada de alta, conteos iguales, tabla, nota y globo); tubos 80 → 80; tareas 37 → 37; conteo 13 → 13;
  clics 11 → 11; estado 38 → 38; IVA 11 → 11; servidor 22 → 22; tarjetas y conteos «Sin diferencias».
- **Revisión visual (Chrome, 1366 px, datos reales de diciembre):** Todos: $234.00 en proceso, 1 sin valor, 1 fuera por
  ser ya alta; GT: «—» y 1 sin valor; SV: $234.00 y 1 fuera. Globo con los dos valores. Sin errores de JavaScript.

## 2026-12-14 · Nuevo diseño de «Altas por ejecutivo», aprobado por Keily el 14/12/2026 (rama `flash-tareas-dic`)

Solo cambia el dibujo: altas, en proceso, radicadas y meta se calculan igual que antes (DECISIONES D18). Pruebas antes →
después (datos inventados): servidor 22 → 22; tarjetas de arriba «Sin diferencias»; clics 11 → 11; conteo 13 → 13;
IVA y jefes 11 → 11; tareas de diciembre 37 → 37; estado y gráficas 49 → 38 (las 11 revisiones de las barras viejas
pasaron a la prueba nueva); prueba nueva de los tubos 40 de 40, más 5 de 5 del cuadrito mínimo.

- **Detalles pendientes:** en «Informe detallado → Radicaciones en proceso» se quitó el texto repetido «N radicaciones»
  (quedan el título grande y el botón «(N)»). Se borró `metaEsAHoy`, que ya nadie usaba.
- **Tubos con cuadritos:** un tubo por ejecutivo, de mayor a menor. Azul = nuevas, morado = adiciones, anaranjado =
  anexos en proceso, gris = lo que falta para la meta. Línea blanca punteada «Meta 60» y amarilla «40 · cerca» (con
  varios meses, «Meta 180» y «120 · cerca»), eje a la izquierda. Arriba, el total con el color del semáforo y
  «Cumplió», «Cerca · faltan N» o «Lejos · faltan N». Debajo, el nombre (el clic abre el perfil, como antes) y el país.
- **Escala:** cada cuadrito vale 1, 2, 3, 4, 5, 10… para que el tubo no pase de 100 cuadritos (noviembre: 2; octubre a
  diciembre: 3). Quien tiene algo nunca queda con el tubo vacío: si redondea a 0, se le dibuja 1 cuadrito. Con más de
  10 ejecutivos la gráfica se desplaza hacia el lado.
- **Cuatro tarjetas arriba:** Radicadas del equipo (anillo, «N de M», «N ejecutivos × 60»), Semáforo del equipo (un
  punto por ejecutivo juzgado), ¿De dónde salen? (nuevas, adiciones y en proceso) y Va adelante.
- **Globo:** nuevas, adiciones, anexos en proceso, radicadas y meta, con una barrita de avance y «N % de la meta».
  Mientras llegan las preofertas dice «Consultando radicaciones…»; sin conexión, «—». Al pasar el mouse los demás
  tubos se apagan. Los cuadritos se llenan con una animación corta, que no corre si la computadora pide «reducir
  movimiento». No hay botón «Volver a llenar».
- **Unidades:** los mismos tubos, solo con nuevas y adiciones en equipos; sin meta, sin líneas ni semáforo. Los anexos
  en proceso salen solo en el globo («anexos (no son equipos)»). Solo las tarjetas «¿De dónde salen?» y «Va adelante».
- **Acomodo:** «Altas por ejecutivo» va a todo lo ancho; debajo, lado a lado, «Altas por mes» y «Altas por país».
- **Arreglo durante la revisión:** sin conexión con preofertas, la tarjeta «Semáforo del equipo» se quedaba en
  «Consultando radicaciones…»; ahora dice «Sin en proceso: no se juzga a nadie».
- **Revisión visual (Chrome, 1366 px, portal local):** Todos, GT y SV en diciembre; Todos en noviembre; octubre a
  diciembre; Unidades en noviembre y SV en diciembre; el globo. En local no hay conexión con preofertas: el anaranjado y
  el semáforo se revisaron cargando preofertas inventadas en la página. Sin errores de JavaScript.
- La función de las barras de antes quedó como `pintarEjecutivosBarras` (sin uso), por si hay que volver atrás.
- **Tubos vacíos (pedido de Keily, mismo día):** al final, con el tubo vacío y por nombre, los ejecutivos de «N ejecutivos ×
  60» que no tienen nada en el período (dicen «0 · Lejos · faltan 60»), para que el número de tubos cuadre con la meta del
  equipo. Salen de `ejecutivosDelGrupo()` (país y filtro de ejecutivo); no cambia ningún cálculo. En «Unidades» no hay
  tubos vacíos. Un inactivo con altas en el período sigue saliendo, ahora con la etiqueta «inactivo» debajo del país
  («(sin vendedor)» sin etiqueta); por eso puede haber más tubos que «N × 60», y la nota de abajo lo dice. El semáforo del
  equipo cuenta a los vacíos como «lejos». Si no hay nada en el período, sigue «Sin datos con estos filtros».
  Acomodo para que quepan: la etiqueta baja a dos renglones solo después del «·» («Lejos ·» / «faltan 60»), espacio a la
  derecha para los letreros «Meta» y «cerca», y 6 px entre columnas (caben 16 tubos a 1366 px sin desplazarse).
  Pruebas: tubos 40 → 80 (con la copia de antes, la prueba nueva da 68 de 80: fallan las 12 nuevas, como se
  esperaba); las demás iguales. Visual con datos reales: Todos dic 15 tubos = «15 × 60», GT 6, SV 9, oct–dic 15,
  septiembre 16 (Alexandra con «inactivo»), Unidades 7; sin errores de JavaScript.

## 2026-12-10 · Tareas del ingeniero: meta 60, fecha de corte, Alexandra, valor y rentabilidad (rama `flash-tareas-dic`)

Rama nueva desde `origin/main` (sin seguir a main). Pruebas antes → después: servidor 22 → 22; tarjetas de arriba
«Sin diferencias»; clics 11 → 11; conteo 13 → 13; IVA y jefes 12 → 11 (se quitó la revisión de la gráfica por grupo,
que ya no existe); estado y gráficas 43 de 49 (6 fallaban por la fecha) → 49 de 49; pruebas nuevas 37 de 37.

- **Meta siempre 60 (Tarea 1, DECISIONES D14):** `metaDelMes` devuelve 60 en todos los meses, también el mes en curso
  (antes, 60 × días ÷ días del mes); `metaDelPeriodo` = 60 × meses. Se quitaron «meta ajustada», la leyenda «mes
  incompleto…», el «*» de «Altas por mes» y la meta ajustada del equipo y el país. El mes en curso conserva el borde
  punteado («mes en curso: también se compara contra 60»). «Altas por ejecutivo»: «Meta 60», franja hasta 60 y «X de N
  ya cumplieron la meta de 60» (con varios meses, «de 180»). Perfil: «Meta de Diciembre 2026 (mes en curso): 60»; la
  «Evolución mensual» colorea el mes en curso contra 60 (antes «todavía no se juzga»); el avance por semana ya comparaba
  contra 60. Funciones viejas sin borrar: `metaEsAHoy` quedó sin uso (se puede quitar si Keily dice).
- **Fecha de corte (Tarea 2):** junto al título, en grande, «Datos al 10/12/2026 · 10:24 a. m.» (de `ACTUALIZADO`, hora
  de Guatemala) o «Fecha de corte no disponible». El PDF lleva la misma fecha. «Ejecutivo × mes» (altas y unidades):
  «DIC 26» → «Diciembre 2026», y el mes en curso dice «datos al 10 dic 2026»; también el perfil. Título duplicado en
  «En proceso»: en «Informe detallado → Radicaciones en proceso» se repite el nombre tres veces (título grande, botón
  «Radicaciones en proceso (7)» y «7 radicaciones»). No se quitó: falta saber cuál quiere quitar el ingeniero.
- **Arreglo durante la revisión:** la fecha de corte trababa la página: `pintarFechaDatos` corre dentro de un
  `MutationObserver` de toda la página y escribir el mismo texto otra vez también cuenta como cambio. Ahora solo se
  escribe si cambió. Las pruebas con datos inventados no lo detectaban (no tienen ese vigilante); se vio en Chrome.
- **Alexandra (Tarea 3):** `ALONDONO` con `activo: false`. Activos: 15 (GT 6 · SV 9). Probado: «Activos» no la incluye,
  «Inactivos» sí, «Todos» todos; con un mes y con varios meses; la meta del equipo de GT = 6 × 60.
- **Total del período (Tarea 4, D17):** «Total · sin color» → «Total del período» con Radicadas | Valor de las altas
  (`valnet`, GT en Q y SV en $, nunca sumados) y la nota de IVA. El botón de «en proceso» se quedó dentro de Radicadas.
  El valor de lo «en proceso» no se calcula (PENDIENTES).
- **Rentabilidad (Tarea 6, D16):** arriba de cada país, «Ingreso promedio por grupo comercial» → «Rentabilidad promedio
  por ejecutivo»: `rentabilidadPreOferta` de las preofertas finalizadas y en proceso del período, ponderada por anexos,
  sin las de −100 (dicho en la nota). Funciones nuevas `normalizarRentab`, `rentabilidadPorEjecutivo`, `rentabFiltradas`
  y `graficaRentabilidad`; `columnas()` (ingreso por grupo) sigue en el código. La dona no cambió. Real, diciembre al
  10: GT 14.3 % · SV 20.3 %; noviembre: GT 24.0 % · SV 8.9 %.
- **Revisado a la vista (local, 1366 px, datos reales):** Todos, GT y SV en diciembre; Todos en noviembre; perfil de un
  ejecutivo. Sin errores de JavaScript. Diciembre: GT 57 radicadas (12 + 45) · SV 53 (33 + 20).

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
