# Decisiones · Flash de altas

Decisiones tomadas para Flash de altas, con fecha. Lo más reciente va arriba. Las D1–D10 vienen de la rama
`ventas-flash-altas` (18/11/2026); aquí quedan solo las que aplican al Flash de `main` (ver la nota al final).

## D25 · 21/12/2026 · Meta por días trabajados, con la fecha de ingreso y de salida de SAN
Decidido por Keily el 21/12/2026. La API de colaboradores de SAN da el estado y las fechas de ingreso y de salida. La meta de un ejecutivo en un mes es 60 si trabajó el mes completo; el mes en que entró o salió es 60 × días trabajados / días del mes, redondeado (ejemplo: entró el 17/11, 14 de 30 días, meta 28); antes de entrar o después de salir es 0. La meta de varios meses es la suma. Quien no aparece en la API, o si la API no responde, sigue con la regla de antes (D24 y el `activo` de `EJECUTIVOS`). Los inactivos sin fecha de salida válida no llevan meta. Estado «E» (freelance) cuenta como activo.

## D24 · 17/12/2026 · Meta de varios meses según la primera alta
Pedido del ingeniero el 16/12/2026, aprobado por Keily el 17/12. Un solo mes sigue en 60 para todos. Con varios meses, la meta de cada ejecutivo es 60 × los meses de la vista desde su primera alta. Ese mes sale de todos los datos cargados, no solo del período. Mientras no haya fecha de ingreso, la primera alta hace de inicio. Quien no tiene ninguna alta conserva la meta completa del período. Cada tubo lleva su propia línea. La meta del equipo y la del país son la suma de esas metas. «Ejecutivo × mes», el perfil y «Altas por mes» siguen en 60 por mes.

## D23 · 15/12/2026 · Detalle del valor por ejecutivo y moneda real
Aprobado por Keily. El clic en un tubo o en una celda de valor abre el detalle por anexo (SAN) y por preoferta (Workflow), con los
mismos totales que la tabla y siempre en la moneda del país. En «Ingreso mensual promedio por equipo» la conversión se queda, y la
etiqueta dice «· convertido» cuando el monto no está en la moneda del país. Para mostrar el plan, el servidor manda `nomser` y
`disnom`; no se manda ningún otro dato nuevo.

## D22 · 14/12/2026 · «Altas por ejecutivo» compacta: quien no tiene radicadas no lleva tubo
Aprobado por Keily. Reemplaza a D18 en un punto: ya no hay un tubo por cada ejecutivo. Los que tienen 0 en el período salen en una
línea debajo de la gráfica, y siguen contando en «N ejecutivos × 60» y en el semáforo. Tubos de 185 px, nombres
cortos en un renglón y textos largos en el botón ⓘ. Las 4 tarjetas de arriba van en una franja delgada con los mismos datos. Sobre
cada tubo, el número y «faltan N» con el color del semáforo; «cerca» o «lejos», en el globo. Solo dibujo: ningún cálculo cambió.

## D21 · 14/12/2026 · Detalle de la rentabilidad por ejecutivo al dar clic
Aprobado por Keily. Clic en la barra o en el nombre de «Rentabilidad promedio por ejecutivo» (GT y SV) → panel con el
detalle por preoferta, en el mismo modal del ingreso promedio. Usa las mismas preofertas y la misma función que la barra
(el promedio es el mismo). No muestra clientes. El perfil del ejecutivo se abre desde el enlace del panel.

## D20 · 14/12/2026 · Cada radicada cuenta una sola vez: alta o en proceso, nunca las dos
Decisión de Keily. Un anexo en proceso SIN b800 cuyo folio (`anexosTemporales[].folcod`) ya es alta en SAN cuenta solo
como alta y sale de «En proceso» (conteo y valor); si una preoferta tiene unos anexos de alta y otros no, solo salen los
que ya son alta. Es una regla adicional: la b800, BACKUP y RENOVACION siguen igual. Se aplica en `radVigentes()`, que
alimenta `radFiltradas()`. Una preoferta con b800 que todavía no está en SAN no cuenta en ningún lado (hoy 0 anexos:
PENDIENTES). El correo diario todavía no tiene esta regla.

## D19 · 14/12/2026 · Valor de lo «en proceso» estimado con el valor del plan de Workflow
Aprobado por Keily. Valor mensual sin IVA (GT en Q, SV en $, nunca sumados): una línea de plan → `valor_plan × cantidad`;
varias líneas → reparto de los anexos por el precio al final del nombre de su plan (`planam`; GT ÷ 1.12, SV tal cual,
±1 %); si algún anexo no se asigna o falta el dato → «sin valor», contada aparte. Una preoferta en proceso con folios que
ya son alta en SAN queda fuera del valor (no se suma dos veces); su conteo no cambia. (Desde D20 esos anexos ya no están
en proceso: el valor es solo de los que quedan.) Es un **estimado**: se muestra
aparte («Valor en proceso (estimado)») y nunca se suma con el valor de las altas. La vía de la oferta SAN queda pendiente.

## D18 · 14/12/2026 · Nuevo diseño de «Altas por ejecutivo», aprobado por Keily el 14/12/2026
Las barras se cambian por tubos verticales con cuadritos (azul nuevas, morado adiciones, anaranjado en proceso, gris lo
que falta hasta la meta), líneas «Meta 60» y «40 · cerca», total con el color del semáforo y cuatro tarjetas del equipo
(en Unidades, dos), según el mockup aprobado. La tarjeta va a todo lo ancho y no lleva botón «Volver a llenar». En
Unidades no hay meta, líneas ni semáforo. Es solo dibujo: altas, en proceso, radicadas y meta se calculan igual (D14).
Mismo día: en Altas hay un tubo por cada ejecutivo de «N ejecutivos × 60» (los que no tienen nada, vacíos y al final); un
inactivo con altas sigue saliendo con la etiqueta «inactivo», aunque así haya más tubos que N. En Unidades, sin tubos vacíos.

## D17 · 10/12/2026 · «Total del período» con el valor de las altas
En «Ejecutivo × mes», el bloque «Total · sin color» no se entendía. Ahora es «Total del período»: Radicadas | Valor de
las altas (`valnet`, valor mensual de servicios), GT en quetzales y SV en dólares, nunca sumados, con la nota de IVA.
El valor de lo «en proceso» no se calcula: la API de preofertas no trae un campo de valor total confirmado (solo
`detalle[].valor_plan` y `valor_equipo` por línea, sin cantidad por línea). Lo confirma Activaciones (PENDIENTES).

## D16 · 10/12/2026 · Rentabilidad promedio por ejecutivo en lugar del ingreso por grupo
Pedido del ingeniero: las dos gráficas de ingreso promedio decían casi lo mismo. Arriba de cada país va «Rentabilidad
promedio por ejecutivo» (campo `rentabilidadPreOferta`, en %, de la prueba de oferta en Workflow de Activaciones).
Reglas (Keily): preofertas finalizadas y en proceso del período filtrado; se excluyen las de −100 (sin dato) y se dice
en una nota; promedio **ponderado por anexos** (`cantidad`). La dona «Participación por ejecutivo» se queda igual.
Rentabilidad no es facturación: es otra variable.

## D15 · 10/12/2026 · Alexandra Londono inactiva
Confirmado en la reunión con el ingeniero: `ALONDONO` pasa a `activo: false` en `EJECUTIVOS`. Quedan 15 activos (GT 6 ·
SV 9). Sigue apareciendo en SAN como jefa del grupo de Guatemala (`anajef`), que no depende de esta lista.

## D14 · 10/12/2026 · La meta es siempre 60 por mes (sin meta ajustada)
Pedido del ingeniero: evaluar siempre contra 60 radicadas al mes por ejecutivo. Se retira la meta prorrateada por día
que se había puesto el 08/12 (60 × días ÷ días del mes): el mes en curso también se compara contra 60 y solo se marca
con borde punteado. Semáforo igual para todos los meses: verde 60 o más, ámbar 40–59, rojo menos de 40. Con varios
meses, la meta es 60 × meses. Equipo y país: «N ejecutivos × 60».

## D13 · 25/11/2026 · Altas sin «?_=<hora>»
La página pedía las altas con `?_=<hora>` para que nadie guardara copias. Ahora la dirección es siempre la misma
(`/api/ventas/flash-altas`), así la red de Vercel guarda la respuesta 10 min (`s-maxage=600`) y no se pide a SAN cada
vez que alguien abre la página. El navegador sigue sin guardar copia (`cache: 'no-store'`).

## D12 · 25/11/2026 · Tipo de cambio por el servidor
La página pedía la tasa directo a Render (`excel-parser-m9q8`). Si Render estaba dormido, la consulta se cortaba a
los 20 s y la pastilla de estado pasaba a «Sin conexión con el servidor de datos». Ahora la pide a
`/api/ventas/tipo-cambio`: el servidor guarda la última tasa buena 6 h y siempre responde en menos de 10 s (la tasa
guardada, la nueva o «sin tasa»). `estandar.js` no se tocó.

## D11 · 25/11/2026 · Altas de SAN por el servidor del portal
La página leía `datos.json` del repo `InnovAIgt/Dashboard---flash-altas` (GitHub Pages, público). Ahora lee
`/api/ventas/flash-altas`: el servidor pide a SAN con `FLASH_API_KEY` (solo servidor) y devuelve el mismo formato
(`{ ok, actualizado, total, data }`, 16 campos). Caché por mes (cerrados 6 h, actual 15 min), 2 reintentos por mes y,
si algo falla o llegan muchas menos altas, la última copia buena (nunca datos incompletos). Las 3 rutas de Flash van en
una sola función de Vercel (`api/ventas/flash.js`). El robot del otro repo sigue activo por el reporte de correo.
Detalle: [README.md](README.md).

## D5 · 18/11/2026 (aplicada a `main` el 25/11/2026) · Sin copia de respaldo: si las altas no llegan, mensaje claro
El HTML traía una copia de 3,987 altas del 05/10/2026 **con nombres de clientes**, y la usaba sola si la fuente no
respondía (mostraba datos de otro mes como si fueran de hoy). Por decisión de Keily **se quitó**. Ahora, si las altas no
llegan o vienen vacías, la página muestra **«No se pudieron cargar las altas. Intenta más tarde.»**, sin datos viejos y
sin detalles técnicos (quedan en la consola). Lo hace `obtenerAltas()`; lo prueba `server/flashAltas/flashAltas.test.js`.
La fuente `embebido` ya no existe en `CONFIG.FUENTE`. Quitarla del archivo **no** la borra del historial del repo
(PENDIENTES).

## D3 · 18/11/2026 (aplicada a `main` el 25/11/2026) · «En proceso» igual que el correo diario
Regla de la función del correo (`InnovAIgt/Dashboard---flash-altas`, `supabase/functions/reporte-flash-publico`, cambios
del 16/11): **no contar renovaciones** = `RENOVACION` como **valor completo** en `negocio` o `tipoContratacion`
(«RENOVACION Y ADICION» sí cuenta). Antes, `main` quitaba cualquier valor que *contuviera* «renovación». Siguen las
reglas de siempre: `en_proceso`, sin B800, sin BACKUP y dentro del período; la cifra son los **anexos** (suma de
`cantidad`). Orden de los contadores de la consola: B800, BACKUP en negocio, BACKUP en tipoContratacion, renovación.

## D2 · 18/11/2026 · Preofertas por una ruta del servidor (llave fuera del HTML)
La llave de Workflow va solo en la variable de servidor **`WORKFLOW_API_KEY`** (sin `VITE_`). En `main` la ruta es
`/api/ventas/flash-preofertas` (`server/flashPreofertas.js`); la de la rama vieja (`/api/workflow/preofertas`) no se
trajo. Flash de altas ya no tiene la llave; **Activaciones** y `SecretsModal.tsx` todavía sí (PENDIENTES).

## Nota · lo que no se trajo de la rama `ventas-flash-altas`
D1 (orden del diseño aprobado), D4 (medidas Ventas / Anexos / Unidades), D6 (ingreso promedio por unidad, versión de
esa rama), D7 (ejecutivos en 0), D8 (pantalla completa), D9 (detalle del ingreso) y D10 (período del mes actual) son del
diseño de esa rama, distinto del Flash de `main`. Quedan en esa rama por si se quieren retomar.
