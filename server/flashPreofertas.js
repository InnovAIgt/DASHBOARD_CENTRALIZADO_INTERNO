/**
 * Proxy de solo lectura para la API de preofertas de Workflow.
 * La llave se obtiene únicamente de WORKFLOW_API_KEY (variable de servidor).
 * Mantiene caché breve en memoria (60 s) y respaldo ante fallos (30 min) para
 * responder rápido sin saturar Workflow; ?refresh=1 fuerza consulta fresca.
 */
export const PREOFERTAS_URL = 'https://workflow.red.com.gt/api/integraciones/dashboard/preofertas';
export const PREOFERTAS_CACHE_MS = 60 * 1000;
export const PREOFERTAS_RESPALDO_MS = 30 * 60 * 1000;
export const PREOFERTAS_ESPERA_MS = 50 * 1000; // api/ventas/flash.js tiene maxDuration: 60 en vercel.json

let cachePreofertas = null; // { lista, meta, t }
let consultaEnVuelo = null;

export function vaciarCachePreofertas() {
  cachePreofertas = null;
  consultaEnVuelo = null;
}

function normalizarLista(lista, { iniciadas = false } = {}) {
  if (!iniciadas) return lista;
  return lista.filter((item) => item && item.iniciada !== false && item.estado !== 'no_iniciada');
}

function construirBody(entry, { iniciadas = false, cached = false, stale = false } = {}) {
  const data = normalizarLista(entry.lista, { iniciadas });
  const meta = {
    ...(entry.meta && typeof entry.meta === 'object' ? entry.meta : {}),
    generadoEn: entry.meta?.generadoEn || new Date(entry.t).toISOString(),
    cached,
    stale,
  };
  return { data, meta };
}

async function consultarUpstream(apiKey, { fetchFn = fetch, esperaMs = PREOFERTAS_ESPERA_MS, ahoraFn = Date.now } = {}) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), esperaMs);
  try {
    const response = await fetchFn(PREOFERTAS_URL, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        DASHBOARD_API_KEY: apiKey,
        'X-API-KEY': apiKey,
        Accept: 'application/json'
      },
      cache: 'no-store',
      signal: controller.signal
    });

    const bodyText = await response.text();
    let body;
    try { body = bodyText ? JSON.parse(bodyText) : null; }
    catch { body = null; }

    if (!response.ok) {
      const status = response.status >= 500 ? 502 : response.status;
      return { ok: false, status, error: `Workflow respondió HTTP ${response.status}.` };
    }

    const lista = Array.isArray(body) ? body : (body && Array.isArray(body.data) ? body.data : null);
    if (!lista) {
      return { ok: false, status: 502, error: 'La respuesta de Workflow no contiene una lista de preofertas.' };
    }

    const meta = body && !Array.isArray(body) && body.meta ? body.meta : null;
    const entry = { lista, meta, t: ahoraFn() };
    cachePreofertas = entry;
    return { ok: true, entry };
  } catch (error) {
    const timeoutError = error?.name === 'AbortError';
    return {
      ok: false,
      status: 502,
      error: timeoutError
        ? 'Workflow tardó demasiado en responder.'
        : 'No fue posible conectar con Workflow.'
    };
  } finally {
    clearTimeout(timeout);
  }
}

export async function obtenerPreofertas({
  method = 'GET',
  refresh = false,
  iniciadas = false,
  fetchFn = fetch,
  ahora = Date.now(),
  ahoraFn = Date.now,
  esperaMs = PREOFERTAS_ESPERA_MS,
} = {}) {
  if (method !== 'GET') {
    return { status: 405, body: { error: 'Método no permitido' } };
  }

  const apiKey = process.env.WORKFLOW_API_KEY;
  if (!apiKey) {
    console.error('[Flash] Falta configurar WORKFLOW_API_KEY en el entorno del servidor.');
    return { status: 503, body: { error: 'La integración de Workflow no está configurada en el servidor.' } };
  }

  if (!refresh && cachePreofertas && ahora - cachePreofertas.t < PREOFERTAS_CACHE_MS) {
    return { status: 200, cached: true, body: construirBody(cachePreofertas, { iniciadas, cached: true, stale: false }) };
  }

  if (!consultaEnVuelo || refresh) {
    const promesa = consultarUpstream(apiKey, { fetchFn, esperaMs, ahoraFn }).finally(() => {
      if (consultaEnVuelo === promesa) consultaEnVuelo = null;
    });
    consultaEnVuelo = promesa;
  }

  const res = await consultaEnVuelo;
  if (res.ok) {
    return { status: 200, cached: false, body: construirBody(res.entry, { iniciadas, cached: false, stale: false }) };
  }

  console.error(`[Flash] ${res.error}`);
  if (!refresh && cachePreofertas && ahora - cachePreofertas.t < PREOFERTAS_RESPALDO_MS) {
    return { status: 200, cached: true, stale: true, body: construirBody(cachePreofertas, { iniciadas, cached: true, stale: true }) };
  }

  return { status: res.status, body: { error: res.error } };
}

