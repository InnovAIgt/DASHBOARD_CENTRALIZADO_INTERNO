/** Contrato local del módulo. No consulta ningún ATS hasta recibir y validar su documentación. */
export function recruitmentResponse(method='GET'){
  if(method!=='GET')return {status:405,body:{error:'Método no permitido'}};
  return {status:503,body:{state:'pending',source:'ATS',message:'Integración con el ATS pendiente de habilitación.',vacancies:null,stages:null,totals:null,criteria:null}};
}
