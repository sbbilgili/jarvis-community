'use strict';
(()=>{
 const $=id=>document.getElementById(id);
 let lang='tr',session,revision=0;
 const labels={
 title:['Yerel model denemesi','Local model practice'],
 intro:['İki sahte sağlayıcıyla model değişimini dene. Yanıtlar bu sayfada hazırlanır.','Switch between two simulated providers. Replies are made on this page.'],
 provider:['Model','Model'],delay:['Yanıt senaryosu','Response scenario'],prompt:['Mesaj','Message'],
 include:['Önceki turları bu isteğe ekle','Include earlier turns in this request'],
 send:['Gönder','Send'],cancel:['İptal','Cancel'],reset:['Temizle','Clear'],recent:['Son üç tur','Last three turns'],
 hint:['Gecikme seçeneğinde yanıt 4 saniye sürer. İstek 2 saniyede sonlanır. Beklerken modeli değiştirip yeni bir mesaj gönderebilirsin.','Slow replies take 4 seconds. Requests expire after 2 seconds. Switch models while waiting and send another message.']};
 const states={ready:['Hazır','Ready'],busy:['Yanıt bekleniyor…','Waiting…'],switched:['Model değişti.','Model changed.'],cancelled:['İstek iptal edildi.','Request cancelled.'],timeout:['Süre doldu.','Timed out.'],error:['Sağlayıcı yanıt vermedi.','Provider failed.'],invalid:['Bir mesaj yaz.','Enter a message.'],ok:['Yanıt alındı.','Reply received.']};
 const tr=pair=>pair[lang==='tr'?0:1];
 function show(state){
  $('status').dataset.state=state;$('status').textContent=tr(states[state]);
  $('send').disabled=state==='busy';$('cancel').disabled=state!=='busy';
  $('turns').replaceChildren(...session.recent().map(x=>{
   const li=document.createElement('li');li.textContent=x.question+'\n'+x.answer;return li;
  }));
 }
 function fake(id){
  return ({question,history,language},signal)=>new Promise((resolve,reject)=>{
   const mode=$('mode').value;
   const answer=id+' · '+(history?.length||0)+(language==='tr'?' önceki tur':' prior turns')+' · '+(id==='A'?question:question.toLocaleUpperCase(language));
   const timer=setTimeout(()=>mode==='fault'?reject(Error('fixture')):resolve(answer),mode==='slow'?4000:180);
   // Slow replies deliberately ignore cancellation to exercise stale-result protection.
   if(mode!=='slow')signal.addEventListener('abort',()=>clearTimeout(timer),{once:true});
  });
 }
 function reset(){
  revision++;session?.clear();session=JarvisLocalSession.create({language:lang,first:fake('A'),second:fake('B'),timeout:2000});
  document.documentElement.lang=lang;$('lang').textContent=lang==='tr'?'EN':'TR';
  for(const [id,text] of Object.entries(labels))$(id).textContent=tr(text);
  [...$('mode').options].forEach((o,i)=>o.textContent=tr([['Normal','Normal'],['Gecikme','Slow'],['Hata','Error']][i]));
  $('question').value='';$('context').checked=false;$('model').value='A';$('mode').value='normal';show('ready');
 }
 $('send').onclick=async()=>{
  const ticket=++revision;show('busy');
  const result=await session.send($('question').value,$('context').checked);
  if(ticket===revision)show(result.status);
 };
 $('model').onchange=()=>{if(session.select($('model').value)){revision++;show('switched')}};
 $('cancel').onclick=()=>session.cancel();
 $('reset').onclick=reset;
 $('lang').onclick=()=>{lang=lang==='tr'?'en':'tr';reset()};
 window.addEventListener('pagehide',reset);
 reset();
})();
