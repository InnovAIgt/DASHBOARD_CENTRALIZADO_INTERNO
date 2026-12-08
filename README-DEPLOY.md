# Guía de Despliegue con Docker — Dashboard Centralizado Interno (RED INTELFON)

Portal interno unificado de tableros operativos y gerenciales de **RED INTELFON** (Guatemala y El Salvador): consolidación bancaria, facturación por línea, ventas, activaciones, bodega, clientes, SIMs, servicio al cliente (SAC), recursos humanos y marketing (incluyendo canales de mailing con Brevo y cruce solo lectura con Cumplimiento de Clientes). Se ejecuta como un servidor **Node.js + Express** que entrega el frontend compilado (React + Vite), los tableros estáticos (`public/`) y los proxies de API (`/api/*`).

---

## 1. Requisitos mínimos

- **Docker Engine:** `24.0` o superior (con soporte BuildKit).
- **Docker Compose:** `v2.20` o superior (`docker compose` plugin).
- **Alternativa sin Docker:** Node.js `>= 22.18` (requerido para ejecución nativa de `server.ts`).
- Acceso saliente desde el servidor/contenedor por **HTTPS (puerto 443)** y **PostgreSQL Pooler TCP (puerto 6543)** hacia los servicios listados en la sección 6.

---

## 2. Puertos y acceso

| Servicio | Puerto contenedor | Puerto host (configurable) | URL de acceso / Healthcheck |
|---|---|---|---|
| `red-intelfon-portal` | `3000` | `${PORT:-3000}` (por defecto `3000`) | Portal: `http://<HOST>:3000` · Salud: `http://<HOST>:3000/api/health` |

- El contenedor expone el puerto interno `3000` (`EXPOSE 3000`) y ejecuta un `HEALTHCHECK` automático cada `30s` contra `GET /api/health`.
- Si se despliega detrás de Nginx / Traefik / Coolify / Caddy, apuntar el proxy inverso al puerto configurado del host (`3000` por defecto).

---

## 3. Variables de entorno

Copia `.env.example` a `.env` en la raíz del proyecto antes de construir o levantar:

```bash
cp .env.example .env
```

> **Nota de seguridad:** `.env` nunca debe incluirse en el repositorio ni en la imagen Docker. Las variables con prefijo `VITE_` (y `MKT_REDES_VISIBLE`) se aplican al compilar el frontend (`build`); las demás viven únicamente en el servidor.

### 3.1. Variables de servidor (Runtime — solo backend)

| Variable | Para qué sirve | Obligatoria |
|---|---|---|
| `PORT` | Puerto publicado en el host (mapeado al `3000` interno del contenedor). Por defecto `3000`. | No |
| `NODE_ENV` | Modo de ejecución de Node/Express (`production` en Docker). | Sí (fijada en compose) |
| `APP_URL` | URL pública donde se aloja el portal (uso informativo). | No |
| `SAP_API_KEY` | API Key de SAP usada por `/api/bodega/despachos` (Bodega SLA). | Sí (para Bodega) |
| `SAP_API_URL` | URL base de SAP API en servidor (vacía = `https://sapapi.red.com.sv/api`). | No |
| `WORKFLOW_API_KEY` | Token de Workflow RED usado por `/api/ventas/flash-preofertas`. | Sí (para Flash de altas) |
| `RED_API_KEY` | API Key de Prospekt IA usada por `/api/marketing/reuniones` (Flujo de ventas v2). | Sí (para Flujo de ventas) |
| `BREVO_API_KEY` | API Key de **solo lectura** de Brevo usada por `/api/marketing/mailing/campanas`. | Sí (para Mailing) |
| `BREVO_WEBHOOK_SECRET` | Secreto compartido con Brevo (Basic auth o `x-webhook-token`) en `POST /api/marketing/brevo-webhook`. | Sí (para Webhook Brevo) |
| `MKT_SUPABASE_URL` | URL HTTPS del proyecto Supabase «Dashboard Canales de marketing». | Sí (para Mailing v2) |
| `MKT_SUPABASE_SECRET_KEY` | Llave secreta de servidor de ese proyecto Supabase (`mkt_brevo_eventos` y `mkt_campana_cargo`). | Sí (para Mailing v2) |
| `MKT_CLAVE_EDICION` | Clave de Marketing para guardar cargo y objetivo en Mailing (`POST/DELETE /api/marketing/mailing/cargo`). Vacía = edición deshabilitada. | No |
| `MKT_MOSTRAR_CORREOS` | Controla visibilidad de correos en `/api/marketing/mailing/detalle` (`si`/vacía = muestra; `no` = solo conteos). | No |
| `CC_DB_PASSWORD` | Contraseña de Postgres para cruce **solo lectura** con Cumplimiento de Clientes (`aws-0-us-east-1.pooler.supabase.com:6543`). | Sí (para cruce Cliente/Ejecutivo) |
| `CC_DB_HOST` | Host alternativo del pooler Postgres de Cumplimiento de Clientes. Vacía = pooler por defecto. | No |
| `CRON_SECRET` | Secreto Bearer para endpoint de mantenimiento (`/api/marketing/mantener-supabase`, uso en Vercel Cron). | No (en Docker) |
| `SAC_CORTE_URL` | Override HTTPS para Edge Function `sac-corte-publico` (`/api/sac/corte`). | No |
| `SAC_VIVO_URL` | Override HTTPS para Edge Function `sac-vivo-publico` (`/api/sac/vivo`). | No |
| `SAC_HIST_URL` | Override HTTPS para Edge Function `sac-historico-semanal` (`/api/sac/historico`). | No |
| `MAKE_WEBHOOK_URL` | Webhook de Make.com para envío de reportes bancarios en `/api/make/upload`. | Sí (para Portal Bancario) |
| `HISTORY_WEBHOOK_URL` | Webhook de Make.com para historial bancario en `/api/history`. | Sí (para Historial Bancario) |
| `GEMINI_API_KEY` | Clave de Google Gemini (reservada para funciones de IA en servidor). | No |

### 3.2. Variables de compilación / frontend (`VITE_*` y build args)

| Variable | Para qué sirve | Obligatoria |
|---|---|---|
| `MKT_REDES_VISIBLE` | Flag de compilación para la pestaña Redes Sociales en Marketing v2 (`no` = muestra «Próximamente»; `si` = muestra pantalla). | No (poner `no` en producción si aún no está lista) |
| `VITE_SAP_API_KEY` / `VITE_SAP_API_URL` | Clave y URL base de SAP API en módulos cliente. | Opcional (override) |
| `VITE_WORKFLOW_API_KEY` / `VITE_WORKFLOW_API_URL` | Token y URL de Workflow RED en módulos cliente. | Opcional (override) |
| `VITE_MARKETING_SUPABASE_URL` / `VITE_MARKETING_SUPABASE_KEY` | URL y anon key de Supabase para Marketing CRM. | Opcional (override) |
| `VITE_CLIENTES_SUPABASE_URL` / `VITE_CLIENTES_SUPABASE_KEY` | URL y anon key de Supabase para Store Clientes. | Opcional (override) |
| `VITE_MARKETING_RRSS_URL` | Endpoint de métricas de Redes Sociales. | No |
| `VITE_FX_URL` | Endpoint de tipo de cambio Banguat. | No |
| `VITE_RRHH_VIVO_URL` | Endpoint de Edge Function de Recursos Humanos. | No |
| `VITE_SIMS_API_BASE` | URL base del proxy de SIMs MSO. | No |
| `VITE_BREVO_API_KEY` | Reservada (el módulo de Mailing actual lee Brevo solo desde el servidor con `BREVO_API_KEY`). | No (dejar vacía) |
| `VITE_MAKE_WEBHOOK_URL` | URL del webhook de Make.com usada en el navegador. | Recomendada |
| `VITE_HISTORY_WEBHOOK_URL` | URL del webhook de Make.com para historial bancario en navegador. | Recomendada |
| `VITE_EXCHANGE_RATE_GTQ_USD` | Tasa de cambio por defecto GTQ → USD (`7.75`). | No |
| `VITE_FIREBASE_API_KEY` | Web API Key de Firebase Realtime Database (sincronización bancaria). | Recomendada |
| `VITE_FIREBASE_AUTH_DOMAIN` | Dominio Auth del proyecto Firebase. | Recomendada |
| `VITE_FIREBASE_DATABASE_URL` | URL de Firebase Realtime Database. | Recomendada |
| `VITE_FIREBASE_PROJECT_ID` | ID del proyecto Firebase. | Recomendada |
| `VITE_FIREBASE_STORAGE_BUCKET` | Bucket de Firebase Storage. | No |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | Sender ID de Firebase. | No |
| `VITE_FIREBASE_APP_ID` | App ID web de Firebase. | Recomendada |
| `VITE_FIREBASE_MEASUREMENT_ID` | Measurement ID de Firebase Analytics. | No |
| `VITE_MASTER_PASSWORD` | Contraseña del usuario maestro global (`intelfon`). | Recomendada |
| `VITE_MASTER_GT_PASSWORD` | Contraseña del administrador regional Guatemala (`masterguatemala`). | Recomendada |
| `VITE_MASTER_SV_PASSWORD` | Contraseña del administrador regional El Salvador (`mastersalvador`). | Recomendada |
| `DISABLE_HMR` | Solo desarrollo local Vite (`true` desactiva watcher/HMR). | No |

---

## 4. Comandos de operación (Docker Compose)

```bash
# Construir la imagen y levantar en segundo plano
docker compose up -d --build

# Ver estado y resultado del healthcheck
docker compose ps

# Ver logs en tiempo real
docker compose logs -f red-intelfon-portal

# Reiniciar el contenedor
docker compose restart

# Detener y eliminar el contenedor
docker compose down
```

Si modificas variables `VITE_*` o `MKT_REDES_VISIBLE` en `.env`, debes reconstruir con `docker compose up -d --build`. Si solo cambias variables de servidor (como `BREVO_API_KEY`, `CC_DB_PASSWORD` o `SAP_API_KEY`), basta con `docker compose up -d`.

---

## 5. Volúmenes y datos persistentes

- **Sin volúmenes locales requeridos:** La aplicación no guarda archivos persistentes en disco. La sincronización bancaria vive en Firebase RTDB y los datos/eventos de Marketing Mailing viven en Supabase y Brevo (con caché temporal en memoria del proceso Node).
- *(Opcional fuera de Docker)* La carpeta `scripts/importar-historial-brevo.mjs` sirve únicamente para cargas manuales iniciales de historial desde CSV externos al repositorio.

---

## 6. Servicios externos y requisitos de red

El contenedor (y los navegadores de usuarios internos) requieren salida a internet hacia:

### Puerto **443 (HTTPS)**
- **APIs internas RED / corporativas:**
  - `https://sapapi.red.com.sv` (SAP: facturación por línea, inventario y despachos SLA)
  - `https://workflow.red.com.gt` (Workflow RED: ventas flash y activaciones)
  - `https://prospektia.red.com.sv` (Prospekt IA: reuniones y flujo de ventas — desde el servidor)
- **Brevo:**
  - `https://api.brevo.com` (consulta de campañas y estadísticas desde el servidor; además Brevo debe poder alcanzar `POST https://<TU-DOMINIO>/api/marketing/brevo-webhook` si se reciben eventos en vivo)
- **Supabase:**
  - `<tu-proyecto>.supabase.co` definido en `MKT_SUPABASE_URL` (Marketing v2 — desde el servidor)
  - `https://erjmqjcjggxbktxcogkm.supabase.co` (SAC Edge Functions — desde el servidor `/api/sac/*`)
  - `https://wciyhyyjdpaavbzlwikl.supabase.co` (Marketing CRM)
  - `https://grultaxaxbcruzoeljld.supabase.co` (Store Clientes)
  - `https://alkaqpxcrmbzhgcwpynj.supabase.co` (Recursos Humanos)
- **Firebase / Make / Microservicios:**
  - `https://reportes-bancarios-default-rtdb.firebaseio.com` (Firebase Realtime Database)
  - `https://hook.eu2.make.com` (Webhooks de Make.com)
  - `https://excel-parser-m9q8.onrender.com` / `https://excel-parser-ljgb.onrender.com` (Tipo de cambio Banguat y parser)
  - `https://mso-api-proxy-sims.onrender.com` (Proxy de SIMs por plan)
  - `https://controlapi-oz42.onrender.com` y `https://dashboard-marketing-ks6o.onrender.com`
- **CDNs públicos (navegador):** `cdn.jsdelivr.net`, `cdnjs.cloudflare.com`, `unpkg.com`, `fonts.googleapis.com`, `fonts.gstatic.com`, `res.cloudinary.com`.

### Puerto **6543 (TCP / PostgreSQL SSL)**
- `aws-0-us-east-1.pooler.supabase.com:6543` (o el host configurado en `CC_DB_HOST`): conexión **solo lectura** del servidor hacia Cumplimiento de Clientes para el cruce Cliente/País/Ejecutivo en Mailing.

---

## 7. Despliegue en Coolify (IT)

> **Importante:** Coolify es una plataforma que se instala directamente en el **servidor Linux** (no dentro del archivo ZIP del proyecto). Una vez instalado, este proyecto ya queda listo para importarse y gestionarse desde el panel web de Coolify.

1. **Instalar Coolify en el servidor Linux (si aún no está instalado):**
   ```bash
   curl -fsSL https://cdn.coollabs.io/coolify/install.sh | bash
   ```
   Al finalizar, abre `http://<IP-DEL-SERVIDOR>:8000` para crear la cuenta administradora de IT.

2. **Crear el recurso en Coolify:**
   - **Opción recomendada (`Dockerfile`):** selecciona **Build Pack: Dockerfile**, puerto expuesto **3000** (`Ports Exposes: 3000`), y Healthcheck path `/api/health`.
   - **Opción con Compose:** selecciona **Build Pack: Docker Compose** y apunta a `docker-compose.coolify.yml` (usa `expose: 3000` para que el proxy Traefik de Coolify asigne el dominio HTTPS sin conflictos de puertos).

3. **Variables de entorno en Coolify:**
   - Carga las variables de `.env.example` en **Environment Variables**.
   - Marca todas las variables **`VITE_*`** y **`MKT_REDES_VISIBLE`** como **Available at Buildtime** (o Build Variable) para que queden aplicadas al compilar el frontend, y vuelve a desplegar (**Redeploy**) cuando cambies alguna.

