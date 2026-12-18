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

## Supuesto por confirmar
La documentación de la API no dice qué campos trae `flashApi/renovaciones`. Se supone que son **los mismos que
altas** (`vndcod`, `valnet`, `fecalt`, `folcod`, …). Si alguno tiene otro nombre, llega vacío y se ajusta solo en
`CAMPOS_FLASH` de `server/flashRenovacionesSan.js` y en `CAMPOS_API` de la página.
