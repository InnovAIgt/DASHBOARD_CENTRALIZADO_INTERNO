(function(root){
  const storageKey='intelfon-b16-monthly-4g-v1';
  const categories=['Equipos','Accesorios','SIMs'];
  let saved={version:1,cuts:{}};let storageWarning='';
  const localDate=stamp=>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/El_Salvador',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(stamp));
  try{const data=JSON.parse(root.localStorage?.getItem(storageKey)||'null');if(data?.version===1&&data.cuts)saved=data;}catch{storageWarning='No se pudo leer el historial guardado.';}
  function summarize(records){return Object.fromEntries(categories.map(category=>{const rows=records.filter(item=>item.grupoInventario===category);return [category,{units:rows.reduce((sum,item)=>sum+Number(item.existencia),0),records:rows.length}];}));}
  function capture(sources){
    for(const source of sources){
      if(!['GT','SV'].includes(source.country)||!Number.isFinite(source.at))continue;
      const month=localDate(source.at).slice(0,7),key=source.country+':'+month;
      if(saved.cuts[key]?.at>source.at)continue;
      saved.cuts[key]={country:source.country,month,at:source.at,totals:summarize(source.records)};
    }
    try{root.localStorage?.setItem(storageKey,JSON.stringify(saved));storageWarning='';}catch{storageWarning='El navegador no permitió guardar el historial. Este corte solo estará disponible durante esta sesión.';}
    if(typeof document!=='undefined'&&document.getElementById('inventoryReviewMonth')?.value)render();
  }
  function getCut(month,country,category){
    const countries=country? [country]:['GT','SV'];const cuts=countries.map(c=>saved.cuts[c+':'+month]);
    if(cuts.some(c=>!c||!c.totals?.[category]))return null;
    return {units:cuts.reduce((sum,c)=>sum+c.totals[category].units,0),records:cuts.reduce((sum,c)=>sum+c.totals[category].records,0),dates:cuts.map(c=>localDate(c.at)),at:Math.max(...cuts.map(c=>c.at))};
  }
  function monthsBack(current,count){const [year,month]=current.split('-').map(Number);return Array.from({length:count},(_,index)=>new Date(Date.UTC(year,month-1-index,1)).toISOString().slice(0,7)).reverse();}
  let category='Equipos';const number=value=>Number(value).toLocaleString('es-GT',{maximumFractionDigits:2});
  const monthName=value=>{const [year,month]=value.split('-').map(Number);return new Intl.DateTimeFormat('es-SV',{year:'numeric',month:'long',timeZone:'UTC'}).format(new Date(Date.UTC(year,month-1,1)));};
  function render(){
    const $=id=>document.getElementById(id),month=$('inventoryReviewMonth').value,comparison=$('inventoryCompareMonth').value,country=$('inventoryMonthlyCountry').value;
    const current=getCut(month,country,category),previous=getCut(comparison,country,category);
    $('inventoryReviewLabel').textContent=monthName(month);$('inventoryCompareLabel').textContent=monthName(comparison);
    $('inventoryReviewValue').textContent=current?number(current.units):'Sin corte guardado';$('inventoryCompareValue').textContent=previous?number(previous.units):'Sin corte guardado';
    $('inventoryReviewDate').textContent=current?'Cortes: '+[...new Set(current.dates)].join(' y '):'No hay una consulta guardada para este mes y país.';
    $('inventoryCompareDate').textContent=previous?'Cortes: '+[...new Set(previous.dates)].join(' y '):'No hay una consulta guardada para este mes y país.';
    const difference=current&&previous?current.units-previous.units:null;
    $('inventoryMonthDelta').textContent=difference===null?'Falta un corte':(difference>0?'+':'')+number(difference)+' unidades';
    $('inventoryMonthScope').textContent=category+' · '+(country||'GT + SV')+' · Última consulta guardada de cada mes en este navegador. No son cierres contables ni unidades consumidas. '+storageWarning;
    document.querySelectorAll('[data-inventory-category]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.inventoryCategory===category)));
    const months=monthsBack(localDate(Date.now()).slice(0,7),6),cuts=months.map(m=>getCut(m,country,category));const maximum=Math.max(1,...cuts.filter(Boolean).map(c=>Math.max(0,c.units)));
    $('inventoryMonthlyRows').innerHTML=months.map((m,index)=>{const cut=cuts[index];return '<tr><td>'+monthName(m)+'</td><td>'+(cut?number(cut.units):'Sin corte guardado')+'</td><td>'+(cut?[...new Set(cut.dates)].join(' y '):'—')+'</td><td>'+(cut?'<div class="monthly-stock-track"><i style="width:'+Math.max(0,cut.units)/maximum*100+'%"></i></div>':'<span class="monthly-empty">Sin datos</span>')+'</td></tr>';}).join('');
  }
  function init(){
    if(!document.getElementById('inventoryReviewMonth'))return;
    const current=localDate(Date.now()).slice(0,7),months=monthsBack(current,12);
    for(const id of ['inventoryReviewMonth','inventoryCompareMonth'])document.getElementById(id).innerHTML=months.slice().reverse().map(month=>'<option value="'+month+'">'+monthName(month)+'</option>').join('');
    document.getElementById('inventoryReviewMonth').value=current;document.getElementById('inventoryCompareMonth').value=months.at(-2);
    document.querySelectorAll('[data-inventory-category]').forEach(button=>button.addEventListener('click',()=>{category=button.dataset.inventoryCategory;render();}));
    for(const id of ['inventoryReviewMonth','inventoryCompareMonth','inventoryMonthlyCountry'])document.getElementById(id).addEventListener('change',render);
    render();
  }
  root.BodegaMonthly={capture,getCut,summarize,monthsBack};
  if(typeof document!=='undefined'){if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();}
})(typeof window!=='undefined'?window:globalThis);
