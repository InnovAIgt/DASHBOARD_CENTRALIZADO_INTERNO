// Función de Vercel: GET/POST /api/facturacion/dte-no-entregados → webhook n8n de DTE SV no recibidos.
import { obtenerDteNoEntregados } from '../../server/facturacionDte.js';

export default async function handler(request, response) {
  const resultado = await obtenerDteNoEntregados({ method: request.method });
  for (const [clave, valor] of Object.entries(resultado.headers)) {
    response.setHeader(clave, valor);
  }
  return response.status(resultado.status).send(resultado.body);
}
