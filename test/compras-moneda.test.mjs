import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {test} from 'node:test';
const html=fs.readFileSync(new URL('../public/dashboards/bodega/ordenesDeCompra.html',import.meta.url),'utf8');
test('GT muestra sus quetzales originales y Todos/SV muestran dólares al cambiar de país',()=>{
 let selected='combined';
 const context=vm.createContext({state:{kpiCurrency:'USD'},$:()=>({value:selected}),EXCHANGE_RATE_GTQ_PER_USD:7.65073});
 for(const name of ['moneyGTQ','moneyUSD','totalGTQ','totalUSD','primaryCurrency','totalForView','primaryMoney','kpiTotal','kpiMoney']){
  const declaration=html.match(new RegExp('const '+name+' = [^\\n]+'))?.[0];
  assert.ok(declaration,name);vm.runInContext(declaration,context);
 }
 const gt={country:'GT',total:1032330},sv={country:'SV',total:1005};
 context.rows=[gt,sv];context.gt=gt;
 assert.equal(vm.runInContext('primaryCurrency()',context),'USD');
 assert.ok(Math.abs(vm.runInContext('totalForView(gt)',context)-1032330/7.65073)<1e-8);
 selected='GT';
 assert.equal(vm.runInContext('primaryCurrency()',context),'GTQ');
 assert.equal(vm.runInContext('totalForView(gt)',context),1032330);
 assert.match(vm.runInContext('primaryMoney(totalForView(gt))',context),/Q/);
 assert.equal(vm.runInContext('kpiTotal([gt])',context),1032330);
 assert.match(vm.runInContext('kpiMoney(kpiTotal([gt]))',context),/Q/);
 selected='SV';assert.equal(vm.runInContext('primaryCurrency()',context),'USD');
 selected='combined';assert.equal(vm.runInContext('primaryCurrency()',context),'USD');
 assert.ok(Math.abs(vm.runInContext('kpiTotal(rows)',context)-(1032330/7.65073+1005))<1e-8);
});
