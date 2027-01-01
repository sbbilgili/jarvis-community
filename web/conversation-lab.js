'use strict';
(()=>{
 const $=id=>document.getElementById(id),core=JarvisDialogue;
 let language='tr',permit,outputTimer,expiry,revision=0;
 const t=(tr,en)=>language==='tr'?tr:en;
 const app=core.create({respond:payload=>new Promise(resolve=>{
  // A delayed fixture may still resolve after stop. It must never reopen a retired turn.
  setTimeout(()=>resolve(core.answer(payload)),800);
 })});
 function labels(){
  const strings={
   title:['Konuşma provası','Conversation practice'],
   about:['Yazılı simülasyon. Mikrofon ve hoparlör kapalı. Konu yaz, sonra bağlamı açıp bir takip sorusu sor.','Text simulation with microphone and speakers off. Enter a topic, then enable context and ask a follow-up.'],
   profileLabel:['Profil','Profile'],clear:['Yeni oturum','New session'],stop:['Sözünü kes','Interrupt'],
   empty:['İlk mesaj için bir konu seç veya kendin yaz.','Choose a topic or write your own.'],
   topic:['Güneş enerjisi','Solar energy'],example:['Örnek ver','Give an example'],summary:['Özetle','Summarize'],why:['Neden?','Why?'],
   label:['Mesaj taslağı','Message draft'],remember:['Son üç turu bağlama ekle','Include the last three turns'],
   send:['Gönder','Send'],listen:['Bir kez dinle (prova)','Listen once (demo)'],
   notice:['15 saniye içinde örnek sözü yaz. Taslağı ayrıca göndermen gerekir.','Type a simulated utterance within 15 seconds. Send the draft separately.'],
   spoken:['Örnek söz','Simulated speech'],insert:['Taslağa aktar','Use as draft'],
   foot:['Model yalnızca örnek takip sorularını tanır. Dil veya profil değişimi geçmişi ve taslağı siler. Sayfa arka plana geçince bekleyen işlem durur.','The model recognizes only the sample follow-ups. Changing language or profile clears history and drafts. Pending activity stops when the page is hidden.']};
  for(const [id,pair] of Object.entries(strings))$(id).textContent=t(...pair);
  document.documentElement.lang=language;$('lang').textContent=t('EN','TR');
  $('profile').options[0].textContent=t('Kişisel','Personal');$('profile').options[1].textContent=t('İş','Work');
 }
 function render(message){
  const state=app.state(),idle=state==='idle';
  $('state').dataset.mode=state;
  $('state').textContent=message||{idle:t('Hazır','Ready'),waiting:t('Yanıt bekleniyor','Waiting'),reading:t('Okuma provası','Simulated playback'),listening:t('Dinleme provası','Simulated listening')}[state];
  $('send').disabled=$('listen').disabled=!idle;$('stop').disabled=idle;
  $('inputBox').hidden=state!=='listening';
  if($('inputBox').hidden)$('speech').value='';
  const rows=app.recent();$('empty').hidden=!!rows.length;
  $('messages').replaceChildren(...rows.map(({question,answer})=>{
   const li=document.createElement('li'),q=document.createElement('b'),r=document.createElement('p');
   q.textContent=question;r.textContent=answer;li.append(q,r);return li;
  }));
 }
 function stop(){
  revision++;clearTimeout(outputTimer);clearTimeout(expiry);permit=null;
  app.stop();render(t('Durduruldu','Stopped'));
 }
 function reset(){
  stop();app.reset($('profile').value,language);$('question').value='';$('context').checked=false;
  labels();render();
 }
 $('profile').onchange=reset;$('clear').onclick=reset;
 $('lang').onclick=()=>{language=t('en','tr');reset()};
 $('stop').onclick=stop;
 for(const id of ['topic','example','summary','why'])$(id).onclick=()=>{$('question').value=$(id).textContent};
 $('send').onclick=async()=>{
  if(app.state()!=='idle')return;
  const id=++revision;
  const task=app.send($('question').value,$('context').checked);render();
  const result=await task;if(id!==revision)return;
  if(result.status!=='ok'){render(t('Mesajı kontrol et.','Check the message.'));return}
  render();
  outputTimer=setTimeout(()=>{if(app.finish(result.ticket))render()},3000);
 };
 $('listen').onclick=e=>{
  if(!e.isTrusted||document.hidden)return;
  const token=app.listen(true);if(!token)return;
  permit=token;render();$('speech').focus();
  expiry=setTimeout(()=>{if(permit===token){app.stop();permit=null;render(t('Dinleme süresi doldu.','Listening expired.'))}},15000);
 };
 $('insert').onclick=e=>{
  if(!e.isTrusted)return;
  const value=app.draft(permit,$('speech').value);
  clearTimeout(expiry);permit=null;
  if(value!==null)$('question').value=value;
  render(value===null?t('Geçersiz taslak','Invalid draft'):t('Taslak hazır','Draft ready'));
 };
 document.addEventListener('keydown',e=>{if(e.key==='Escape')stop()});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
 window.addEventListener('pagehide',reset);reset();
})();
