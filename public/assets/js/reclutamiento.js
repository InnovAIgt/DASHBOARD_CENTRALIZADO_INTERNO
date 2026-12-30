(function(){
  'use strict';
  const status=document.getElementById('atsStatus');
  const message=document.getElementById('atsMessage');
  const refresh=document.getElementById('refreshAts');
  const label=refresh.querySelector('span');
  const scope=document.getElementById('scopeDescription');
  const countries={all:'Guatemala y El Salvador',GT:'Guatemala',SV:'El Salvador'};
  let selected='all',busy=false;
  for(const button of document.querySelectorAll('[data-country]'))button.addEventListener('click',()=>{
    selected=button.dataset.country;
    document.querySelectorAll('[data-country]').forEach(other=>other.setAttribute('aria-pressed',String(other===button)));
    scope.textContent=countries[selected]+' · pendiente de información';
  });
  async function checkConnection(){
    if(busy)return;
    busy=true;refresh.disabled=true;label.textContent='Revisando…';
    status.replaceChildren();
    const dot=document.createElement('span');dot.className='status-dot';status.append(dot,'Revisando conexión al ATS…');
    try{
      const response=await fetch('/api/rrhh/reclutamiento',{headers:{Accept:'application/json'},signal:AbortSignal.timeout(15000),cache:'no-store'});
      const payload=await response.json();
      if(response.status===503&&payload.state==='pending'&&payload.source==='ATS'){
        status.replaceChildren(dot,'ATS · conexión pendiente');
        message.textContent='Pendientes las APIs y los datos oficiales de Recursos Humanos. Los espacios vacíos no representan cero vacantes.';
      }else{
        // La conexión real y el formato del ATS se habilitan después de validar su contrato con IT.
        status.replaceChildren(dot,'ATS · integración por validar');
        message.textContent='La conexión aún no está validada. Los indicadores permanecerán pendientes hasta confirmar la información del ATS.';
      }
    }catch{
      status.replaceChildren(dot,'ATS · consulta no disponible');
      message.textContent='No se pudo revisar la conexión. Puede reintentar; las vacantes y el semáforo siguen pendientes de información.';
    }finally{busy=false;refresh.disabled=false;label.textContent='Revisar conexión';}
  }
  refresh.addEventListener('click',checkConnection);
  checkConnection();
})();
