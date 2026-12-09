import test from 'node:test';
import assert from 'node:assert/strict';
import {queryOrders} from '../server/bodega-ordenes.mjs';
import handler from '../api/bodega-ordenes.js';
test('rechaza país y orden inválidos antes de consultar SAP',async()=>{
 const fetchImpl=()=>assert.fail('No debe consultar');
 assert.equal((await queryOrders({country:'XX',key:'test',fetchImpl})).status,400);
 assert.equal((await queryOrders({country:'SV',docnum:'../',key:'test',fetchImpl})).status,400);
 assert.equal((await queryOrders({country:'GT',fetchImpl})).status,503);
});
test('consulta una ruta fija y conserva las órdenes recibidas',async()=>{
 const result=await queryOrders({country:'SV',docnum:'3055',key:'test',fetchImpl:async(url,options)=>{
  assert.equal(url,'https://sapapi.red.com.sv/api/Procesos/numerodeorden?var_pais=SV&docnum=3055');
  assert.equal(options.headers['X-API-KEY'],'test');
  return {ok:true,json:async()=>[{ItemCode:'articulo'}]};
 }});
 assert.equal(result.status,200);assert.deepEqual(result.body,[{ItemCode:'articulo'}]);
});
test('fallos de SAP no se convierten en lista vacía ni exponen errores internos',async()=>{
 for(const fetchImpl of [async()=>({ok:false,status:500}),async()=>{throw new Error('secret');},async()=>({ok:true,json:async()=>null})]) {
  const result=await queryOrders({country:'GT',key:'test',fetchImpl});
  assert.equal(result.status,502);assert.ok(result.body.error);assert.ok(!JSON.stringify(result).includes('secret'));
 }
});
test('la función publicada rechaza métodos de escritura',async()=>{
 const headers={};let status;let body;
 await handler({method:'POST'},{setHeader:(k,v)=>headers[k]=v,status:s=>{status=s;return {json:b=>body=b};}});
 assert.equal(status,405);assert.equal(headers.Allow,'GET');assert.ok(body.error);
});

test('la clave de compras tiene prioridad y puede usar la clave general',async()=>{
 const {ordersApiKey}=await import('../server/bodega-ordenes.mjs');
 assert.equal(ordersApiKey({SAP_COMPRAS_API_KEY:'compras',SAP_API_KEY:'general'}),'compras');
 assert.equal(ordersApiKey({SAP_COMPRAS_API_KEY:'',SAP_API_KEY:'general'}),'general');
 assert.equal(ordersApiKey({}),undefined);
});
