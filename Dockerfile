# syntax=docker/dockerfile:1

# ==============================================================================
# Stage 1: Install dependencies & build Vite production bundle
# ==============================================================================
FROM node:22-alpine AS builder

WORKDIR /app

COPY package*.json ./
RUN npm install --no-audit --no-fund

# Build-time variables for Vite (inyectar vía .env / docker compose build args)
ARG VITE_SAP_API_KEY=""
ARG VITE_SAP_API_URL=""
ARG VITE_WORKFLOW_API_KEY=""
ARG VITE_WORKFLOW_API_URL=""
ARG VITE_MARKETING_SUPABASE_URL=""
ARG VITE_MARKETING_SUPABASE_KEY=""
ARG VITE_MARKETING_RRSS_URL=""
ARG VITE_FX_URL=""
ARG VITE_CLIENTES_SUPABASE_URL=""
ARG VITE_CLIENTES_SUPABASE_KEY=""
ARG VITE_RRHH_VIVO_URL=""
ARG VITE_SIMS_API_BASE=""
ARG VITE_BREVO_API_KEY=""
ARG VITE_MAKE_WEBHOOK_URL=""
ARG VITE_HISTORY_WEBHOOK_URL=""
ARG VITE_FIREBASE_API_KEY=""
ARG VITE_FIREBASE_AUTH_DOMAIN=""
ARG VITE_FIREBASE_DATABASE_URL=""
ARG VITE_FIREBASE_PROJECT_ID=""
ARG VITE_FIREBASE_STORAGE_BUCKET=""
ARG VITE_FIREBASE_MESSAGING_SENDER_ID=""
ARG VITE_FIREBASE_APP_ID=""
ARG VITE_FIREBASE_MEASUREMENT_ID=""
ARG VITE_EXCHANGE_RATE_GTQ_USD="7.75"
ARG VITE_MASTER_PASSWORD=""
ARG VITE_MASTER_GT_PASSWORD=""
ARG VITE_MASTER_SV_PASSWORD=""
ARG MKT_REDES_VISIBLE=""

ENV VITE_SAP_API_KEY=$VITE_SAP_API_KEY \
    VITE_SAP_API_URL=$VITE_SAP_API_URL \
    VITE_WORKFLOW_API_KEY=$VITE_WORKFLOW_API_KEY \
    VITE_WORKFLOW_API_URL=$VITE_WORKFLOW_API_URL \
    VITE_MARKETING_SUPABASE_URL=$VITE_MARKETING_SUPABASE_URL \
    VITE_MARKETING_SUPABASE_KEY=$VITE_MARKETING_SUPABASE_KEY \
    VITE_MARKETING_RRSS_URL=$VITE_MARKETING_RRSS_URL \
    VITE_FX_URL=$VITE_FX_URL \
    VITE_CLIENTES_SUPABASE_URL=$VITE_CLIENTES_SUPABASE_URL \
    VITE_CLIENTES_SUPABASE_KEY=$VITE_CLIENTES_SUPABASE_KEY \
    VITE_RRHH_VIVO_URL=$VITE_RRHH_VIVO_URL \
    VITE_SIMS_API_BASE=$VITE_SIMS_API_BASE \
    VITE_BREVO_API_KEY=$VITE_BREVO_API_KEY \
    VITE_MAKE_WEBHOOK_URL=$VITE_MAKE_WEBHOOK_URL \
    VITE_HISTORY_WEBHOOK_URL=$VITE_HISTORY_WEBHOOK_URL \
    VITE_FIREBASE_API_KEY=$VITE_FIREBASE_API_KEY \
    VITE_FIREBASE_AUTH_DOMAIN=$VITE_FIREBASE_AUTH_DOMAIN \
    VITE_FIREBASE_DATABASE_URL=$VITE_FIREBASE_DATABASE_URL \
    VITE_FIREBASE_PROJECT_ID=$VITE_FIREBASE_PROJECT_ID \
    VITE_FIREBASE_STORAGE_BUCKET=$VITE_FIREBASE_STORAGE_BUCKET \
    VITE_FIREBASE_MESSAGING_SENDER_ID=$VITE_FIREBASE_MESSAGING_SENDER_ID \
    VITE_FIREBASE_APP_ID=$VITE_FIREBASE_APP_ID \
    VITE_FIREBASE_MEASUREMENT_ID=$VITE_FIREBASE_MEASUREMENT_ID \
    VITE_EXCHANGE_RATE_GTQ_USD=$VITE_EXCHANGE_RATE_GTQ_USD \
    VITE_MASTER_PASSWORD=$VITE_MASTER_PASSWORD \
    VITE_MASTER_GT_PASSWORD=$VITE_MASTER_GT_PASSWORD \
    VITE_MASTER_SV_PASSWORD=$VITE_MASTER_SV_PASSWORD \
    MKT_REDES_VISIBLE=$MKT_REDES_VISIBLE

COPY . .

RUN npm run build && npm prune --omit=dev

# ==============================================================================
# Stage 2: Production runtime (Node 22 native TypeScript execution)
# ==============================================================================
FROM node:22-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production \
    PORT=3000

COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/public ./public
COPY --from=builder /app/server ./server
COPY --from=builder /app/src/modulos/marketing/marketing-v2/datos/objetivo.js ./src/modulos/marketing/marketing-v2/datos/objetivo.js
COPY --from=builder /app/server.ts ./server.ts

RUN chown -R node:node /app
USER node

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT || 3000) + '/api/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["node", "server.ts"]
