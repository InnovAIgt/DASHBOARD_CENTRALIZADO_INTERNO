/**
 * Ventas · Flash de altas: UNA sola función de Vercel para sus 3 rutas (el plan Hobby permite máximo 12 funciones).
 * vercel.json manda estas URLs a api/ventas/flash.js con ?ruta=… (rewrite); las URLs no cambian:
 *
 *   GET /api/ventas/flash-altas       → server/flashAltasSan.js (altas de SAN, FLASH_API_KEY)
 *   GET /api/ventas/flash-renovaciones → server/flashRenovacionesSan.js (renovaciones de SAN, misma FLASH_API_KEY)
 *   GET /api/ventas/flash-preofertas  → server/flashPreofertas.js (Workflow, WORKFLOW_API_KEY; igual que antes)
 *   GET /api/ventas/tipo-cambio       → server/flashTipoCambio.js (tasa de Render, guardada 6 h)
 *   GET /api/ventas/ofertas-san       → server/ofertasSan.js (ofertas SAN consultaofertassan, SAP_API_KEY)
 *   GET /api/ventas/colaboradores     → server/flashColaboradores.js (colaboradores de SAN, COLABORADORES_API_KEY)
 *
 * En local, server.ts atiende las mismas rutas con responderFlash. Documentación: docs/ventas-flash-altas/README.md
 */
import { responderFlashAltas } from './flashAltasSan.js'
import { responderFlashRenovaciones } from './flashRenovacionesSan.js'
import { obtenerPreofertas } from './flashPreofertas.js'
import { obtenerOfertasSan } from './ofertasSan.js'
import { responderTipoCambio } from './flashTipoCambio.js'
import { responderColaboradores } from './flashColaboradores.js'

/** Preofertas con soporte de caché breve (?refresh=1 para forzar, ?iniciadas=1 para filtrar). */
export async function responderPreofertas({ method = 'GET', query = {}, url = '/' } = {}) {
  const parsed = new URL(url, 'http://localhost');
  const qRefresh = query?.refresh ?? parsed.searchParams.get('refresh');
  const qIniciadas = query?.iniciadas ?? parsed.searchParams.get('iniciadas');
  const refresh = qRefresh === '1' || qRefresh === 'true';
  const iniciadas = qIniciadas === '1' || qIniciadas === 'true';
  const r = await obtenerPreofertas({ method, refresh, iniciadas });
  const cacheHeader = r.status === 200 && !refresh
    ? 'public, max-age=0, s-maxage=60, stale-while-revalidate=300'
    : 'no-store, max-age=0';
  return {
    status: r.status,
    headers: {
      'Cache-Control': cacheHeader,
      'Content-Type': 'application/json; charset=utf-8',
      'X-Content-Type-Options': 'nosniff',
      ...(r.status === 405 ? { Allow: 'GET' } : {}),
    },
    body: JSON.stringify(r.body),
  };
}

/** Ofertas SAN (consultaofertassan) con caché y filtros opcionales (?refresh=1, ?desde=YYYY-MM-DD&hasta=YYYY-MM-DD). */
export async function responderOfertasSan({ method = 'GET', query = {}, url = '/' } = {}) {
  const parsed = new URL(url, 'http://localhost');
  const qRefresh = query?.refresh ?? parsed.searchParams.get('refresh');
  const desde = query?.desde ?? parsed.searchParams.get('desde') ?? '';
  const hasta = query?.hasta ?? parsed.searchParams.get('hasta') ?? '';
  const refresh = qRefresh === '1' || qRefresh === 'true';
  const r = await obtenerOfertasSan({ method, refresh, desde, hasta });
  const cacheHeader = r.status === 200 && !refresh
    ? 'public, max-age=0, s-maxage=300, stale-while-revalidate=600'
    : 'no-store, max-age=0';
  return {
    status: r.status,
    headers: {
      'Cache-Control': cacheHeader,
      'Content-Type': 'application/json; charset=utf-8',
      'X-Content-Type-Options': 'nosniff',
      ...(r.status === 405 ? { Allow: 'GET' } : {}),
    },
    body: JSON.stringify(r.body),
  };
}

/** Las rutas y su manejador: (request) → { status, headers, body }. */
export const RUTAS_FLASH = {
  'flash-altas': (req) => responderFlashAltas({ method: req.method }),
  'flash-renovaciones': (req) => responderFlashRenovaciones({ method: req.method }),
  'flash-preofertas': (req) => responderPreofertas({ method: req.method, query: req.query, url: req.url }),
  'tipo-cambio': (req) => responderTipoCambio({ method: req.method }),
  'ofertas-san': (req) => responderOfertasSan({ method: req.method, query: req.query, url: req.url }),
  'colaboradores': (req) => responderColaboradores({ method: req.method }),
}

/** Qué ruta se pidió: el parámetro «ruta» del rewrite o, si no viene, la dirección original (/api/ventas/<ruta>). */
export function rutaFlashDe(request) {
  const url = new URL(request.url ?? '/', 'http://localhost')
  const desdeQuery = typeof request.query?.ruta === 'string' ? request.query.ruta : url.searchParams.get('ruta')
  return String(desdeQuery || url.pathname.replace(/^\/api\/ventas\/?/, '')).replace(/^\/+|\/+$/g, '')
}

/** Responde una ruta de Flash (también la usa server.ts). Ruta desconocida → 404. */
export async function responderFlash(ruta, request) {
  const manejar = Object.hasOwn(RUTAS_FLASH, ruta) ? RUTAS_FLASH[ruta] : null
  if (manejar) return manejar(request)
  return { status: 404, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }, body: JSON.stringify({ error: 'Ruta de Flash desconocida' }) }
}

/** Manejador de la función de Vercel (api/ventas/flash.js). */
export async function manejarFlash(request, response) {
  const resultado = await responderFlash(rutaFlashDe(request), request)
  for (const [clave, valor] of Object.entries(resultado.headers ?? {})) response.setHeader(clave, valor)
  return response.status(resultado.status).send(resultado.body)
}
