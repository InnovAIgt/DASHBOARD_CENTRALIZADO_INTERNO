import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {test} from 'node:test';
const repo=new URL('../',import.meta.url);
vm.runInThisContext(fs.readFileSync(new URL('public/assets/js/compras-data.js',repo),'utf8'));
const api=globalThis.ComprasData;
test('orden cerrada no implica pago; diferencia ausencia, parcial y pago confirmado',()=>{
 assert.equal(api.payment({estado:'CERRADO',EstadoPago:'SIN PAGO'}).label,'No pagada');
 assert.equal(api.payment({estado:'CERRADO'}).paid,null);
 assert.equal(api.payment({EstadoPago:'PAGO PARCIAL'}).paid,false);
 assert.equal(api.payment({EstadoPago:'PAGADO'}).paid,true);
 assert.equal(api.payment({pagoEfectuado:'1234'}).paid,null);
});
test('combina el detalle real de 3055 y conserva cero, precio, moneda y cantidad',()=>{
 const data=[{PedidoCompra:'3055',Linea:0,ItemCode:'N-730002',Descripcion:'Artículo de prueba',Cantidad:545,CantidadAbierta:0,CantidadRecibida:545,Precio:1,TotalLinea:545,Moneda:'USD',Almacen:'B01',EstadoLinea:'CERRADA'}];
 const [line]=api.lines(data,'3055','SV');
 assert.equal(line.quantity,545);assert.equal(line.open,0);assert.equal(line.price,1);assert.equal(line.total,545);assert.equal(line.currency,'USD');
 assert.equal(api.lines(data,'9999','SV').length,0);
});
test('separa país y orden; deduplica por línea sin perder artículos repetidos en líneas distintas',()=>{
 const data=[{PedidoCompra:'1',pais:'GT',Linea:0,ItemCode:'A',Cantidad:0,Precio:0},{PedidoCompra:'1',pais:'GT',Linea:0,ItemCode:'A'},{PedidoCompra:'1',pais:'GT',Linea:1,ItemCode:'A'},{PedidoCompra:'1',pais:'SV',Linea:2,ItemCode:'B'}];
 const rows=api.lines(data,'1','GT');assert.equal(rows.length,2);assert.equal(rows[0].quantity,0);assert.equal(rows[0].price,0);assert.equal(rows[1].price,null);
});
test('el HTML y sus scripts tienen sintaxis válida y cargan el módulo de compras',()=>{
 const html=fs.readFileSync(new URL('public/dashboards/bodega/ordenesDeCompra.html',repo),'utf8');
 for(const block of html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g))if(block[1].trim())new vm.Script(block[1]);
 assert.ok(html.includes('compras-data.js'));assert.ok(!html.includes('Ver estructura de etapas pendiente de integración'));
});
