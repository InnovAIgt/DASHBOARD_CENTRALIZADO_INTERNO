const {test}=require('node:test');const assert=require('node:assert/strict');require('../public/assets/js/bodega-venta.js');const sale=globalThis.BodegaVenta;
const row=(extra={})=>({pais:'GT',bodega:'B16',codigo:'1-P-800003',producto:'EQUIPO FMT-1000 V1 4G SC',inventarioClasificado:'Nuevo',existencia:1,...extra});
test('solo B16 y sin descripciones 3G',()=>{assert.equal(sale.eligible(row({bodega:'B03'})),false);assert.equal(sale.eligible(row({producto:'EQUIPO FMT-1000 3G'})),false);assert.equal(sale.eligible(row()),true);});
test('referencias 3G explícitamente retiradas aunque cambie la descripción',()=>{assert.equal(sale.eligible(row({codigo:'2-P-800003'})),false);assert.equal(sale.eligible(row({codigo:'2-P-800063'})),false);});
test('condición por prefijo sin modificar las existencias',()=>{const records=sale.prepare([row({codigo:'2-P-800004',existencia:0}),row({codigo:'3-P-800004',existencia:7})]);assert.deepEqual(records.map(x=>x.inventarioClasificado),['Usado','Refurbished']);assert.deepEqual(records.map(x=>x.existencia),[0,7]);});
test('no admitir arruinados ni taller aunque el prefijo sea vendible',()=>{assert.equal(sale.eligible(row({condicionOriginal:'ARRUINADO'})),false);assert.equal(sale.eligible(row({condicionOriginal:'Taller de garantía'})),false);});
test('SIMs no pasan a accesorios por el grupo contable',()=>{assert.equal(sale.category(row({codigo:'N-760002',producto:'G-NAV REG COR 1GB ECONOMICO',grupo:'VTA ACC REDPTT'})),'SIMs');});
test('accesorios relacionados sin afirmar compatibilidad técnica',()=>{assert.equal(sale.eligible(row({codigo:'1-ANT',producto:'ANTENA TCR-300'})),true);assert.equal(sale.eligible(row({codigo:'1-ANT',producto:'ANTENA MODELO AJENO'})),false);assert.equal(sale.eligible(row({codigo:'1-ANT',producto:'ANTENA TCR-300 3G'})),false);});
test('prioridades al inicio incluso con stock cero, país y condición independientes',()=>{const data=sale.prepare([row({codigo:'1-X',producto:'EQUIPO OTRO 4G',existencia:999}),row({existencia:0}),row({pais:'SV',existencia:140}),row({codigo:'1-P-800063',existencia:23})]);const records=sale.select(data,{category:'Equipos'});assert.equal(records[0].codigo,'1-P-800003');assert.equal(records[0].existencia,0);assert.equal(sale.select(data,{country:'SV'})[0].existencia,140);assert.equal(sale.select(data,{condition:'Usado'}).length,0);assert.equal(sale.select(data,{search:'800063'})[0].existencia,23);});

test('estado combina categoría y país sin alterar límites del semáforo',()=>{const data=sale.prepare([row({existencia:0}),row({pais:'SV',existencia:99}),row({codigo:'1-P-800063',existencia:100}),row({codigo:'1-P-800004',existencia:110})]);assert.equal(sale.select(data,{status:'empty'}).length,1);assert.equal(sale.select(data,{status:'low',country:'SV'}).length,1);assert.equal(sale.select(data,{status:'near'})[0].existencia,100);assert.equal(sale.select(data,{status:'sufficient'})[0].existencia,110);assert.equal(sale.select(data,{status:'low',country:'GT'}).length,0);});

test('comparar deja el mismo código en GT y SV y no trata el faltante como cero',()=>{
  const data=sale.prepare([
    row({existencia:132}),
    row({pais:'SV',existencia:98}),
    row({codigo:'1-P-800036',producto:'EQUIPO TSP4-V2 4G',existencia:74}),
    row({codigo:'1-P-800036',pais:'GT',existencia:10,producto:'EQUIPO TSP4-V2 4G extra'})
  ]);
  const pairs=sale.compare(data,{category:'Equipos',order:'stock-desc'});
  const fmt=pairs.find(pair=>pair.codigo==='1-P-800003');
  const tsp=pairs.find(pair=>pair.codigo==='1-P-800036');
  assert.equal(fmt.gt.existencia,132);
  assert.equal(fmt.sv.existencia,98);
  assert.equal(tsp.sv,null);
  assert.equal(tsp.gt.existencia,84);
  assert.deepEqual(pairs.map(pair=>pair.codigo),['1-P-800003','1-P-800036']);
});

test('comparar conserva el otro país aunque el texto coincida solo en uno',()=>{
  const data=sale.prepare([row({producto:'EQUIPO FMT-1000 V1 4G SC',existencia:40}),row({pais:'SV',producto:'RADIO DISTINTA 4G',existencia:12})]);
  const pairs=sale.compare(data,{search:'distinta',order:'stock-desc'});
  assert.equal(pairs.length,1);
  assert.equal(pairs[0].gt.existencia,40);
  assert.equal(pairs[0].sv.existencia,12);
});

test('comparar incluye el par si el estado coincide en un solo país',()=>{
  const data=sale.prepare([row({existencia:0}),row({pais:'SV',existencia:140})]);
  const pairs=sale.compare(data,{status:'empty'});
  assert.equal(pairs.length,1);
  assert.equal(pairs[0].gt.existencia,0);
  assert.equal(pairs[0].sv.existencia,140);
  assert.equal(sale.compare(data,{status:'low',order:'stock-asc'}).length,0);
});

test('orden por stock se invierte sobre todos los registros filtrados',()=>{
 const records=[0,140,23,100,109,110].map((qty,index)=>({codigo:String(index),producto:'Equipo '+index,pais:'SV',existencia:qty,grupoInventario:'Equipos',inventarioClasificado:'Nuevo',saleModels:[],salePriority:index}));
 assert.deepEqual(sale.select(records,{order:'stock-desc'}).map(i=>i.existencia),[140,110,109,100,23,0]);
 assert.deepEqual(sale.select(records,{order:'stock-asc'}).map(i=>i.existencia),[0,23,100,109,110,140]);
 assert.deepEqual(sale.select(records,{order:'stock-desc',status:'low'}).map(i=>i.existencia),[23]);
});
