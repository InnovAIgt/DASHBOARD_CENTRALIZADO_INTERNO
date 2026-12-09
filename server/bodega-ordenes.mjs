export const ordersApiKey = (env = process.env) => env.SAP_COMPRAS_API_KEY || env.SAP_API_KEY || env.VITE_SAP_API_KEY;
export async function queryOrders({ country, docnum, key, fetchImpl = fetch }) {
  if (!['GT','SV'].includes(country)) return { status:400, body:{error:'País inválido'} };
  if (docnum !== undefined && !/^\d{1,12}$/.test(String(docnum))) return {status:400,body:{error:'Número de orden inválido'}};
  if (!key) return {status:503,body:{error:'Falta configurar el acceso a SAP'}};
  const params = new URLSearchParams({var_pais:country});
  if(docnum !== undefined) params.set('docnum',String(docnum));
  try {
    const response=await fetchImpl('https://sapapi.red.com.sv/api/Procesos/'+(docnum === undefined ? 'ordenes':'numerodeorden')+'?'+params,{headers:{Accept:'application/json','X-API-KEY':key},signal:AbortSignal.timeout(90000)});
    if(!response.ok) return {status:502,body:{error:'SAP respondió HTTP '+response.status}};
    const body=await response.json();
    if(!body || typeof body !== 'object') return {status:502,body:{error:'SAP no devolvió datos válidos'}};
    return {status:200,body};
  } catch(error) { return {status:502,body:{error:error.name === 'TimeoutError' ? 'SAP tardó demasiado en responder':'No se pudo conectar con SAP'}}; }
}
