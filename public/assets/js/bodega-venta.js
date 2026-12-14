(function(root){
  const priorityCodes=['1-P-800003','1-P-800063','1-P-800004','1-P-800056','1-P-800083','1-P-800073','1-P-800044','1-P-800078','1-P-800072','1-P-800023','1-P-800069','1-P-800081','1-P-800036','3-P-800004','2-P-800004','3-P-800056','2-P-800056'];
  const obsoleteCodes=new Set(['2-P-800063','2-P-800003']);
  const models=['FMT-1000','FMT-1001','FMT-1006','FMT-2007','FMT-4000','TAC-3','TAC-7','TCP-7','TCR-200','TCR-300','TSP4-V1','TSP4-V2'];
  const fold=value=>String(value??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase();
  const compact=value=>fold(value).replace(/[^A-Z0-9]/g,'');
  const name=item=>String(item.producto??item.descripcion??item.nombre??'');
  const code=item=>String(item.codigo??item.code??'').trim().toUpperCase();
  const matchingModels=item=>{
    const value=compact(name(item));
    return models.filter(model=>{
      if(model==='TSP4-V1')return /TSP4V1|TSP4P?V1/.test(value);
      if(model==='TSP4-V2')return /TSP4V2|TSP4P?V2/.test(value);
      return value.includes(compact(model));
    });
  };
  function category(item){
    if(priorityCodes.includes(code(item)))return 'Equipos';
    const description=fold(name(item)),group=fold(item.grupo??item.grupoContable);
    const sim=fold(item.simcard??item.simCard);
    if(['SI','S','YES','TRUE','1'].includes(sim)||/SIMCARD|\bSIMS?\b|\bUSIM\b|\bCHIP\b|^TIGO \d|^TIG \d|^CLG[ -]|^CLO \d|G-NAV|FLEXIPOOL|EXTRA DATA|DATOS MOVILES/.test(description))return 'SIMs';
    if(/BATER|CARGADOR|ANTENA|CABLE|ADAPTADOR|CLIP|BASE |TAPA|FUNDA|MICROFONO|AURICULAR|CINTA|TORNILLO|CONECTOR|SOPORTE|PARLANTE|LECTOR|HANDSFREE|MANOS LIBRES|COVER|ETIQUETA|BOTON|PERILLA|TECLADO|POTENCIOMETRO|PANEL|ALTAVOZ/.test(description))return 'Accesorios';
    if(/EQUIPO|HANDSET|RADIO|REPETIDOR|TERMINAL|ROUTER|MODEM/.test(description)||group.includes('VTA EQ'))return 'Equipos';
    if(group.includes('VTA ACC'))return 'Accesorios';
    return 'Sin categoría';
  }
  function condition(item){
    const prefix=code(item).match(/^([123])-/)?.[1];
    return ({1:'Nuevo',2:'Usado',3:'Refurbished'})[prefix]||String(item.inventarioClasificado??item.inventarioclasificado??'Sin clasificación').trim()||'Sin clasificación';
  }
  function eligible(item){
    if(fold(item.bodega??item.Bbodega).trim()!=='B16')return false;
    const description=fold(name(item));
    if(/\b3\s*G\b/.test(description)||obsoleteCodes.has(code(item)))return false;
    if(/ARRUIN|IRREPAR|OBSOLET|GESTION TALLER|TALLER DE GARANTIA/.test(fold(item.condicionOriginal??item.inventarioClasificado??item.inventarioclasificado)))return false;
    const type=category(item);
    if(type==='SIMs')return true;
    if(type==='Equipos')return priorityCodes.includes(code(item))||/\b4\s*G\b/.test(description);
    // Relation by model is not a confirmed technical compatibility.
    return type==='Accesorios'&&matchingModels(item).length>0;
  }
  function prepare(records){return records.filter(eligible).map(item=>({...item,categoria:category(item).toUpperCase(),grupoInventario:category(item),inventarioClasificado:condition(item),clasificacion1:category(item).toUpperCase(),clasificacion2:priorityCodes.includes(code(item))?'EQUIPOS PARA ANÁLISIS DASHBOARD':category(item)==='Accesorios'?'ACCESORIOS RELACIONADOS POR MODELO':category(item)==='SIMs'?'SIMS':'OTROS EQUIPOS 4G',saleModels:matchingModels(item),salePriority:priorityCodes.indexOf(code(item))}));}
  function status(item){
    return item.existencia<=0?{key:'empty',label:'Sin existencias',color:'is-red'}:item.existencia<100?{key:'low',label:'Existencias insuficientes',color:'is-orange'}:item.existencia<110?{key:'near',label:'Cerca del mínimo',color:'is-amber'}:{key:'sufficient',label:'Stock suficiente',color:'is-green'};
  }
  function select(records,options={}){
    const q=fold(options.search).trim();
    return records.filter(item=>(!options.status||status(item).key===options.status)&&(!options.category||item.grupoInventario===options.category)&&(!options.country||item.pais===options.country)&&(!options.condition||item.inventarioClasificado===options.condition)&&(!q||fold(item.codigo+' '+item.producto+' '+item.saleModels.join(' ')).includes(q))).sort((a,b)=>{
      const ap=a.salePriority<0?999:a.salePriority,bp=b.salePriority<0?999:b.salePriority;
      const stockOrder=options.order==='stock-desc'?b.existencia-a.existencia:options.order==='stock-asc'?a.existencia-b.existencia:0;
      return stockOrder||ap-bp||String(a.producto).localeCompare(String(b.producto),'es')||a.pais.localeCompare(b.pais);
    });
  }
  function mergeCountry(items){
    if(!items.length)return null;
    const existencia=items.reduce((sum,item)=>sum+Number(item.existencia||0),0);
    const saleModels=[...new Set(items.flatMap(item=>item.saleModels||[]))];
    const salePriority=Math.min(...items.map(item=>item.salePriority<0?999:item.salePriority));
    return {...items[0],existencia,saleModels,salePriority:salePriority===999?-1:salePriority};
  }
  // Una fila por código, con GT y SV separados. Un país sin registro queda en null: no es existencia cero.
  function compare(records,options={}){
    const byCode=new Map();
    records.filter(item=>item.pais==='GT'||item.pais==='SV').forEach(item=>{
      const key=code(item);
      if(!byCode.has(key))byCode.set(key,[]);
      byCode.get(key).push(item);
    });
    const q=fold(options.search).trim();
    const pairs=[...byCode.entries()].map(([codigo,items])=>{
      const gt=mergeCountry(items.filter(item=>item.pais==='GT'));
      const sv=mergeCountry(items.filter(item=>item.pais==='SV'));
      const sample=gt||sv;
      const priorities=[gt,sv].filter(Boolean).map(item=>item.salePriority<0?999:item.salePriority);
      const best=Math.min(...priorities);
      return {codigo,gt,sv,producto:sample.producto,salePriority:best===999?-1:best,saleModels:[...new Set([...(gt?.saleModels||[]),...(sv?.saleModels||[])])]};
    }).filter(pair=>{
      const sides=[pair.gt,pair.sv].filter(Boolean);
      if(options.category&&!sides.some(item=>item.grupoInventario===options.category))return false;
      if(options.condition&&!sides.some(item=>item.inventarioClasificado===options.condition))return false;
      if(options.status&&!sides.some(item=>status(item).key===options.status))return false;
      if(!q)return true;
      return fold([pair.codigo,...sides.map(item=>item.producto),...pair.saleModels].join(' ')).includes(q);
    });
    const rank=pair=>{
      const qty=[pair.gt,pair.sv].filter(Boolean).map(item=>item.existencia);
      if(!qty.length)return 0;
      return options.order==='stock-asc'?Math.min(...qty):Math.max(...qty);
    };
    return pairs.sort((a,b)=>{
      const stockOrder=options.order==='stock-asc'?rank(a)-rank(b):options.order==='stock-desc'?rank(b)-rank(a):0;
      const ap=a.salePriority<0?999:a.salePriority,bp=b.salePriority<0?999:b.salePriority;
      return stockOrder||ap-bp||String(a.producto).localeCompare(String(b.producto),'es')||a.codigo.localeCompare(b.codigo);
    });
  }
  const api={priorityCodes,models,category,condition,eligible,prepare,select,compare,status};
  if(typeof module!=='undefined')module.exports=api;
  root.BodegaVenta=api;
})(typeof window!=='undefined'?window:globalThis);
