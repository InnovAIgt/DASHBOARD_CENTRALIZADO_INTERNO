import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {recruitmentResponse} from '../server/reclutamiento.mjs';
import handler from '../api/rrhh-reclutamiento.js';
test('la integración pendiente no presenta ceros ni datos ficticios como datos reales',()=>{
 const result=recruitmentResponse();assert.equal(result.status,503);assert.equal(result.body.state,'pending');assert.equal(result.body.source,'ATS');
 for(const field of ['vacancies','stages','totals','criteria'])assert.equal(result.body[field],null);
});
test('la ruta sólo permite lectura y evita almacenar respuestas pendientes',()=>{
 for(const method of ['GET','POST','PUT','DELETE']){
  const headers={};let code,body;
  handler({method},{setHeader:(k,v)=>headers[k]=v,status(value){code=value;return this;},json(value){body=value;}});
  assert.equal(code,method==='GET'?503:405);assert.equal(headers['Cache-Control'],'no-store');
  if(method!=='GET')assert.equal(headers.Allow,'GET');
  assert.ok(!JSON.stringify(body).includes('ATS_API_KEY'));
 }
});
test('el módulo se agrega sin reemplazar acciones de personal',()=>{
 const layout=fs.readFileSync(new URL('../src/components/layout/PortalLayout.tsx',import.meta.url),'utf8');
 assert.ok(layout.includes("id: 'rrhh-reclutamiento'"));assert.ok(layout.includes('rrhh_original.html'));assert.ok(layout.includes('reclutamiento.html'));
 const html=fs.readFileSync(new URL('../public/dashboards/Recursos Humanos/reclutamiento.html',import.meta.url),'utf8');
 assert.equal((html.match(/aria-label="Dato pendiente"/g)||[]).length,5);
 assert.ok(html.includes('Ninguna vacante está evaluada todavía.'));
 new vm.Script(fs.readFileSync(new URL('../public/assets/js/reclutamiento.js',import.meta.url),'utf8'));
});
