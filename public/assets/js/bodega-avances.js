(()=>{
const review=document.getElementById('inventoryReviewMonth');if(!review)return;
const compare=document.getElementById('inventoryCompareMonth');
const operation=document.getElementById('inventoryBusinessLine');
const current=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/El_Salvador',year:'numeric',month:'2-digit'}).format(new Date());
const [year,month]=current.split('-').map(Number);
review.max=compare.max=current;review.value=current;
compare.value=month===1?(year-1)+'-12':year+'-'+String(month-1).padStart(2,'0');
let category='Equipos';
const label=value=>{if(!/^\d{4}-\d{2}$/.test(value))return 'Seleccioná un mes';const [y,m]=value.split('-').map(Number);return new Intl.DateTimeFormat('es-SV',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(Date.UTC(y,m-1,1)));};
function update(){
[review,compare].forEach(input=>{if(input.value>current)input.value=current;});
document.getElementById('inventoryReviewLabel').textContent=label(review.value);
document.getElementById('inventoryCompareLabel').textContent=label(compare.value);
document.querySelectorAll('.advance-comparison article').forEach((card,index)=>{if(index<2)card.querySelector('h3').textContent=([review,compare][index].value===current)?'Unidades al corte de hoy':'Unidades al cierre';});
document.getElementById('inventoryMonthScope').textContent=category+' · '+operation.value+' · '+label(review.value)+' frente a '+label(compare.value)+'. Comparación histórica: API pendiente. Esta selección aplica a esta sección; las existencias actuales se consultan arriba.';
document.getElementById('inventoryCategoryNote').textContent=category==='SIMs'?'SIMs por operador y estado (sin activar, activas y dañadas): API pendiente.':'Clasificación oficial de '+category.toLowerCase()+' y disponibilidad por operación: API pendiente.';
}
document.querySelectorAll('[data-inventory-category]').forEach(button=>button.addEventListener('click',()=>{category=button.dataset.inventoryCategory;document.querySelectorAll('[data-inventory-category]').forEach(item=>item.setAttribute('aria-pressed',String(item===button)));update();}));
[review,compare,operation].forEach(input=>input.addEventListener('change',update));update();
})();
