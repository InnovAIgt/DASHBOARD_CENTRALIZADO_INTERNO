# Ventas · Flash de renovaciones

Copia de **Flash de altas** (`docs/ventas-flash-altas/`) que muestra solo **renovaciones**. Se ve y calcula igual
(meta 60 por ejecutivo, umbral 40, regla b800, regla D20, BACKUP fuera), pero con otros datos. Pedido de Keily el
18/12/2026. **Flash de altas no cambia**: no usa ningún archivo de este dashboard.

## Archivos
| Qué | Archivo |
|---|---|
| Página | `public/dashboards/ventas/flash-renovaciones.html` (copia de `flash-altas.html`) |
| Servidor | `server/flashRenovacionesSan.js` (copia de `server/flashAltasSan.js`) |
| Ruta | `GET /api/ventas/flash-renovaciones` (en `server/ventasFlash.js`, `server.ts` y `vercel.json`, misma función de Vercel `api/ventas/flash.js`) |
| Menú | `public/assets/js/dashboards.js` y `src/components/layout/PortalLayout.tsx` |
| Pruebas | `server/flashRenovacionesSan.test.js` y `server/flashAltas/flashRenovaciones.test.js` (datos inventados) |

## De dónde salen los datos
- **Renovaciones:** SAN `flashApi/renovaciones?pais=&anio=&mes=` (en vez de `flashApi/altas`). Misma llave
  `FLASH_API_KEY` y mismo `FLASH_API_SERVIDOR`; no hay variables nuevas.
- **En proceso:** las mismas preofertas de Workflow (`/api/ventas/flash-preofertas`), pero al revés que Flash de altas:
  **solo** las que dicen `RENOVACION` como valor completo en `negocio` o en `tipoContratacion`.
  «RENOVACION Y ADICION» **no** entra (decisión de Keily, 18/12/2026). El panel de rentabilidad usa la misma regla.

## Diferencias con Flash de altas (todo lo demás es igual)
1. Títulos y textos: «Altas» → «Renovaciones».
2. **Opción A:** una sola serie «Renovación» (azul). No hay Nueva/Adición: por dentro todas usan el tipo `NUEVA`
   para no tocar los cálculos copiados.
3. La ruta de datos y el filtro de «En proceso» (arriba).

## Campos de `flashApi/renovaciones` (confirmados el 18/12/2026)
Trae casi los mismos campos que altas (no trae `altcod` ni `tipalt`) y además `fecren`, `azoren`, `mesren`, `diaren`
(fecha de la renovación) y `vendedor_renovacion`. **Ojo:** ahí `fecalt` es la fecha del **alta original** (puede ser
de 2018). Por eso `server/flashRenovacionesSan.js` (función `filaFlash`) entrega a la página:
- `fecalt` = `fecren` (o `azoren-mesren-diaren` si no viene). Nunca la fecha del alta original.
- `vndcod` = `vendedor_renovacion` (si viene vacío, el vendedor original).
- Los originales quedan aparte en `fecha_alta_original` y `vendedor_original`.
No se publican IMEI ni otros datos técnicos.
