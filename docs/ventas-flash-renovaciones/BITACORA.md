# Bitácora · Flash de renovaciones

## 21/12/2026
- Activo/inactivo desde la API de colaboradores de SAN, igual que Flash de altas. Rama `flash-colaboradores-meta`.
- **Sin meta (decisión de Keily, 21/12/2026):** renovaciones NO lleva meta; solo Flash de altas (nuevas y adiciones).
  `HAY_META = false` en `flash-renovaciones.html`: sin línea de meta, sin semáforo, sin tarjetas «Semáforo del equipo»
  ni «Meta mensual» en el perfil. Los números (renovaciones, en proceso, radicadas) no cambian.

## 18/12/2026
- Se creó el dashboard como copia de Flash de altas (rama `flash-altas-renovaciones`). Datos de SAN
  `flashApi/renovaciones`; en proceso = solo preofertas `RENOVACION` exactas; una sola serie «Renovación» (opción A);
  meta 60 / umbral 40 igual. Ruta nueva `/api/ventas/flash-renovaciones` y entrada en el menú.
- Pruebas nuevas con datos inventados; las de Flash de altas siguen pasando.
- En la vista previa salían avisos de meses vacíos desde 2018: `fecalt` en renovaciones es la fecha del alta original.
  Con los campos que pasó Keily, ahora se usa `fecren` y `vendedor_renovacion`.
