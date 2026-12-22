(()=>{
  'use strict';
  const el=id=>document.getElementById(id);
  let count=0,review=null,timer,active=null;
  // A session always owns the same receiver. Never route a pending request
  // using the current selector value.
  function provider(id){
    let calls=0;
    const counter=el('count'+id);
    counter.textContent='0';
    const session=JarvisWakeRequest({language:'tr',profile:'Yerel deneme',respond(body){
      el('receipt').textContent='Sağlayıcı '+id+' · '+Object.keys(body).join(', ');
      counter.textContent=String(++calls);
      el('count').textContent=String(++count);
      if(el('mode').value==='silent')return new Promise(()=>{});
      return 'ok';
    }});
    return Object.freeze({name:'Sağlayıcı '+id,session});
  }
  const providers=new Map([['A',provider('A')],['B',provider('B')]]);
  const selected=()=>providers.get(el('provider').value);
  function stop(message){
    clearTimeout(timer);
    active?.session.cancel();
    active=review=null;
    el('question').textContent='';
    el('receipt').textContent='';
    el('card').hidden=true;
    el('approve').disabled=true;
    el('approve').onclick=()=>{};
    el('review').disabled=true;
    el('state').textContent=message;
  }
  const expired='Süre doldu. Yeniden seslen.';
  const changed='Alıcı değişti. Yeniden seslen ve isteği incele.';
  el('wake').onclick=()=>{
    stop('Seslenme algılandı. Henüz istek gönderilmedi.');
    active=selected();
    if(!active)return stop('Geçerli bir alıcı seç.');
    active.session.begin()({text:'Jarvis',final:true});
    el('review').disabled=false;
    timer=setTimeout(()=>stop(expired),30000);
  };
  el('provider').onchange=()=>stop(changed);
  el('mode').onchange=el('choice').onchange=()=>{
    if(review)stop('İstek değişti. Yeniden seslen.');
  };
  el('review').onclick=()=>{
    if(!active||active!==selected())return stop(changed);
    const ticket=active.session.preview(el('choice').value);
    if(!ticket)return stop(expired);
    review=Object.freeze({target:active,ticket,mode:el('mode').value});
    const current=review;
    el('recipient').textContent=active.name;
    el('question').textContent=ticket.question;
    el('card').hidden=false;
    el('approve').textContent=active.name+' için bir kez onayla';
    el('approve').onclick=()=>approve(current);
    el('approve').disabled=false;
    el('state').textContent='Onay bekleniyor. Çağrı yapılmadı.';
  };
  async function approve(current){
    if(current!==review||el('approve').disabled)return;
    if(current.target!==active||current.target!==selected())return stop(changed);
    if(current.ticket.question!==el('choice').value||current.mode!==el('mode').value)
      return stop('İstek geçersiz.');
    clearTimeout(timer);
    el('approve').disabled=true;
    el('review').disabled=true;
    el('state').textContent='Yanıt bekleniyor…';
    const result=await current.target.session.confirm(current.ticket,true);
    if(review!==current)return;
    const receipt=el('receipt').textContent;
    if(result.status==='error')stop(receipt?'İstek iletildi ancak yanıt alınamadı.':'İstek doğrulanamadı. Veri gönderilmedi.');
    else if(result.status==='timeout')stop('3 saniye doldu. Yanıt alınamadı. İstek tekrarlanmadı.');
    else if(result.status==='ok')stop('Bir çağrı yapıldı. Alıcı '+current.target.name+'.');
    else stop(expired);
    el('receipt').textContent=receipt;
  }
  el('cancel').onclick=()=>stop('İptal edildi. Beklemede.');
  const suspend=()=>stop('Prova durdu. Yeniden seslen.');
  document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend()});
  window.addEventListener('pagehide',suspend);
})();
