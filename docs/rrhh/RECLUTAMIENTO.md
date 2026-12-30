# Reclutamiento / Vacantes

Módulo adicional a Acciones de personal, solicitado para dar seguimiento a plazas abiertas, cargos, antigüedad y etapas oficiales del ATS.

## Estado de entrega

- Menú: Recursos Humanos → Reclutamiento.
- Vista: `public/dashboards/Recursos Humanos/reclutamiento.html`.
- Fuente prevista: ATS de Recursos Humanos; no se ha recibido su contrato ni se ha consultado un proveedor externo.
- Ruta local y Vercel: `GET /api/rrhh/reclutamiento`.
- Respuesta actual: HTTP 503, `state: pending`, `source: ATS`; vacantes, etapas, totales y criterios son `null`.
- `null` significa pendiente, no cero. No hay datos ficticios, etapas inventadas ni vacantes evaluadas.
- El selector GT/SV cambia el alcance mostrado; los demás filtros permanecen inactivos hasta conectar los datos.
- Las APIs de acciones de personal no se reutilizan como datos de reclutamiento.

## Información requerida a IT / RRHH

1. URL base, endpoints de vacantes, etapas y seguimiento; método de autenticación, cabecera real y llave de sólo lectura por canal seguro.
2. Estados oficiales y criterio de plaza abierta. Confirmar si una requisición puede representar varias plazas; no contar requisiciones como plazas sin ese dato.
3. Identificador estable, cargo, área, país, responsable, plazas solicitadas/abiertas, fecha de apertura y cierre, y estado vigente.
4. Catálogo de etapas con identificador y orden oficiales; etapa actual por vacante e historial de cambios.
5. Última gestión de seguimiento, zona horaria, formato de fechas, política de días hábiles o calendario y tratamiento de vacantes pausadas/reabiertas.
6. Paginación, filtros y frecuencia de actualización, límites y permisos de consulta.
7. Plazos de RRHH para atraso y falta de seguimiento; confirmar si varían por cargo, etapa, área o país.

## Configuración reservada (sólo servidor)

`ATS_BASE_URL`, `ATS_VACANCIES_ENDPOINT`, `ATS_STAGES_ENDPOINT`, `ATS_FOLLOWUP_ENDPOINT`, `ATS_API_KEY`, `ATS_AUTH_HEADER`.

Estos nombres se reservan en `.env.example` con valores vacíos. No usan `VITE_`. Rellenarlos no activa el ATS automáticamente: primero se debe implementar el adaptador y verificar la documentación del proveedor. No se enviarán llaves al navegador ni se permitirá elegir un destino externo desde parámetros de consulta.

## Reglas pendientes del semáforo

- Verde: únicamente con fechas, plazos y seguimiento suficientes para confirmar cumplimiento.
- Rojo: atraso o falta de seguimiento según criterios oficiales aprobados por RRHH.
- Gris: datos, fechas o reglas insuficientes; nunca convertir ausencia de datos en verde.
- No se ha establecido un número de días ni un criterio automático de prioridad.

## Próxima integración

Implementar un adaptador de sólo lectura en `server/reclutamiento.mjs` tras recibir el contrato real. Debe validar los campos, agrupar por ID de vacante, distinguir plazas de requisiciones, recorrer toda la paginación y mantener el país. Añadir pruebas de duplicados, fechas futuras/ausentes, reaperturas, vacantes pausadas y plazos por etapa antes de activar los indicadores. El detalle de personas candidatas queda fuera del alcance de esta entrega.

## Revisión de aceptación

Keily / RRHH debe revisar la ubicación del menú, los nombres de indicadores, las columnas del detalle y la leyenda del semáforo. IT debe confirmar autenticación, endpoints, campos y permisos; RRHH debe aprobar las reglas de atención antes de conectar datos reales.
