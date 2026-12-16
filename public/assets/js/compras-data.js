(function(root){
  const present=value=>value!==null&&value!==undefined&&String(value).trim()!=='';
  const fold=value=>String(value??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toUpperCase();
  const documentPresent=value=>present(value)&&!['0','NO','N','NULL','SIN PAGO','SIN REGISTRO','SIN REGISTRO EN SAP'].includes(fold(value));
  const numeric=value=>present(value)&&Number.isFinite(Number(value))?Number(value):null;
  function payment(raw){
    const status=fold(raw.EstadoPago),document=documentPresent(raw.pagoEfectuado);
    if(/PARCIAL/.test(status))return {label:'Pago parcial',paid:false};
    if(['SIN PAGO','NO PAGADO','PENDIENTE','PENDIENTE DE PAGO'].includes(status))return {label:'No pagada',paid:false};
    if(['PAGADO','PAGADA','PAGO COMPLETO','PAGADO TOTAL','PAGADA TOTAL'].includes(status))return {label:'Pagada',paid:true};
    return {label:document?'Pago registrado · liquidación sin confirmar':present(raw.EstadoPago)?String(raw.EstadoPago):'Pago sin informar',paid:null};
  }
  function lines(payload,order,country){
    const body=payload?.data??payload?.result??payload;
    const list=Array.isArray(body)?body:[body?.Articulos,body?.articulos,body?.DocumentLines,body?.items,body?.detalle].find(Array.isArray);
    if(!list)throw Error('Respuesta de detalle sin líneas reconocibles');
    const get=(row,keys)=>keys.map(k=>row[k]).find(present);
    const seen=new Set();
    return list.filter(row=>row&&(!present(row.PedidoCompra)||String(row.PedidoCompra)===String(order))&&(!present(row.var_pais??row.pais)||fold(row.var_pais??row.pais)===country)).map((row,index)=>{
      const line=get(row,['Linea','LineNum']);
      return {index:line??index,code:get(row,['ItemCode','itemcode','codigo','CodigoArticulo','codigoArticulo']),description:get(row,['ItemDescription','Dscription','descripcion','Descripcion','descripcionArticulo','nombrearticulo','NombreArticulo','nombre']),quantity:numeric(get(row,['Cantidad','Quantity','cantidad'])),open:numeric(row.CantidadAbierta),received:numeric(row.CantidadRecibida),price:numeric(get(row,['Precio','Price','precio'])),total:numeric(get(row,['TotalLinea','LineTotal','totalLinea'])),currency:get(row,['Moneda','Currency']),warehouse:get(row,['Almacen','WarehouseCode']),state:row.EstadoLinea};
    }).filter(row=>{const key=String(row.index);if(seen.has(key))return false;seen.add(key);return true;});
  }
  root.ComprasData={present,documentPresent,payment,lines};
})(typeof window==='undefined'?globalThis:window);
