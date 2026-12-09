import { queryOrders } from '../server/bodega-ordenes.mjs';
export const config = { maxDuration:120 };
export default async function handler(req,res) {
  res.setHeader('Cache-Control','no-store');
  if(req.method !== 'GET') {res.setHeader('Allow','GET');return res.status(405).json({error:'Método no permitido'});}
  const result=await queryOrders({country:req.query?.var_pais,docnum:req.query?.docnum,key:process.env.SAP_API_KEY || process.env.VITE_SAP_API_KEY || req.headers['x-api-key']});
  return res.status(result.status).json(result.body);
}
