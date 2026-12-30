import {recruitmentResponse} from '../server/reclutamiento.mjs';
export default function handler(request,response){
  const result=recruitmentResponse(request.method);
  if(result.status===405)response.setHeader('Allow','GET');
  response.setHeader('Cache-Control','no-store');
  return response.status(result.status).json(result.body);
}
