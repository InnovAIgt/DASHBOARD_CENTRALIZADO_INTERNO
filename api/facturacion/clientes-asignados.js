// Función de Vercel: GET /api/facturacion/clientes-asignados?pais=SV|GT|COMBINED
import { obtenerClientesAsignados } from '../../server/clientesAsignados.js'

export default async function handler(request, response) {
  const pais = typeof request.query?.pais === 'string' ? request.query.pais : 'COMBINED'
  const refresh = request.query?.refresh === '1' || request.query?.refresh === 'true'
  const resultado = await obtenerClientesAsignados({
    method: request.method,
    pais,
    refresh,
  })
  for (const [clave, valor] of Object.entries(resultado.headers || {})) {
    response.setHeader(clave, valor)
  }
  return response.status(resultado.status).json(resultado.body)
}
