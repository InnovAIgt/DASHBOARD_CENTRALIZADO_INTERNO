/**
 * Proxy de solo lectura para consultar documentos DTE de El Salvador no entregados
 * por correo / sin coincidencia en validación (webhook n8n).
 *
 * Evita errores CORS desde el navegador y permite configurar la URL del webhook
 * mediante FACTURACION_DTE_WEBHOOK_URL (solo servidor).
 */

export const DEFAULT_DTE_WEBHOOK_URL = 'https://n8n.red.com.sv/webhook/3dafbc9f-58f2-4b57-9588-60e5fdfdda8a';
export const DTE_ESPERA_MS = 20_000;

export function resolverUrlDteWebhook(env = process.env) {
  const override = String(env?.FACTURACION_DTE_WEBHOOK_URL ?? '').trim();
  if (!override) return DEFAULT_DTE_WEBHOOK_URL;
  try {
    const parsed = new URL(override);
    if (parsed.protocol === 'https:') return parsed.href;
  } catch {
    // Se usa la URL por defecto
  }
  console.warn('[Facturacion DTE] FACTURACION_DTE_WEBHOOK_URL no es una URL https válida; se usa la dirección por defecto.');
  return DEFAULT_DTE_WEBHOOK_URL;
}

export function normalizarRegistroDte(item) {
  if (!item || typeof item !== 'object' || Array.isArray(item)) return null;
  return {
    NUMERO_SAP: item.NUMERO_SAP ?? item.numero_sap ?? '',
    FECHA_EMISION: String(item.FECHA_EMISION ?? item.fecha_emision ?? '').trim(),
    CLIENTE: String(item.CLIENTE ?? item.cliente ?? '').trim(),
    NOMBRE: String(item.NOMBRE ?? item.nombre ?? '').trim(),
    Doctotal: Number(item.Doctotal ?? item.doctotal ?? item.total ?? 0) || 0,
    CODIGO_GENERACION: String(item.CODIGO_GENERACION ?? item.codigo_generacion ?? '').trim(),
  };
}

function respuesta(status, datos, extra = {}) {
  return {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store, max-age=0',
      'X-Content-Type-Options': 'nosniff',
      ...extra,
    },
    body: JSON.stringify(datos),
  };
}

export async function obtenerDteNoEntregados({ method = 'GET', env = process.env, fetchFn = fetch, esperaMs = DTE_ESPERA_MS } = {}) {
  if (method !== 'GET' && method !== 'POST') {
    return respuesta(405, { error: 'Método no permitido. Usa GET o POST.' }, { Allow: 'GET, POST' });
  }

  const webhookUrl = resolverUrlDteWebhook(env);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), esperaMs);

  try {
    const res = await fetchFn(webhookUrl, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: '{}',
      cache: 'no-store',
      signal: controller.signal,
    });

    const rawText = await res.text();
    if (!res.ok) {
      console.error(`[Facturacion DTE] Webhook respondió HTTP ${res.status}.`);
      return respuesta(res.status >= 500 ? 502 : res.status, {
        error: `El servicio de DTE no entregados respondió HTTP ${res.status}.`,
      });
    }

    let parsed;
    try {
      parsed = rawText ? JSON.parse(rawText) : [];
    } catch {
      console.error('[Facturacion DTE] Respuesta no es JSON válido.');
      return respuesta(502, { error: 'El servicio de DTE no entregados devolvió una respuesta inválida.' });
    }

    const lista = Array.isArray(parsed) ? parsed : (parsed && Array.isArray(parsed.data) ? parsed.data : null);
    if (!lista) {
      console.error('[Facturacion DTE] Respuesta sin lista de documentos.');
      return respuesta(502, { error: 'La respuesta de DTE no contiene una lista de documentos.' });
    }

    const data = lista.map(normalizarRegistroDte).filter(Boolean);
    return respuesta(200, { data });
  } catch (error) {
    const isTimeout = error?.name === 'AbortError';
    console.error(`[Facturacion DTE] ${isTimeout ? 'Timeout' : 'Error'}:`, error?.message || 'error desconocido');
    return respuesta(isTimeout ? 504 : 502, {
      error: isTimeout
        ? 'El servicio de DTE no entregados tardó demasiado en responder.'
        : 'No fue posible consultar el servicio de DTE no entregados.',
    });
  } finally {
    clearTimeout(timeout);
  }
}
