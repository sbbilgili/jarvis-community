'use strict';
(()=>{
 const $=id=>document.getElementById(id);
 let lang='tr',permit=null,version=0,playback,expiry;
 const t=(tr,en)=>lang==='tr'?tr:en;
 const provider=id=>(payload,signal)=>new Promise((resolve,reject)=>{
  const mode=$('scenario').value;
  const timer=setTimeout(()=>{
   if(mode==='error'){reject(Error('fixture'));return}
   const answer=JarvisDialogue.answer(payload);
   resolve(id+' · '+(id==='A'?answer:answer.toLocaleUpperCase(payload.language)));
  },mode==='slow'?5000:850);
  // Deliberately let the slow fixture reply after a cancellation.
  if(mode!=='slow')signal.addEventListener('abort',()=>clearTimeout(timer),{once:true});
 });
 const session=JarvisDialogue.create({respond:provider('A'),alternate:provider('B'),timeout:3000});
 const x=JarvisWakeBridge(session);
 const memory=JarvisTransferPanel(x,t);
 function labels(){
  const text={
   title:['Konuşma provası','Conversation practice'],offline:['Çevrimdışı','Offline'],
   intro:['İki örnek modelle yazılı prova. Mikrofon ve ağ bağlantısı kapalı.','Text practice with two simulated models. Microphone and network off.'],
   profileLabel:['Profil','Profile'],modelLabel:['Yerel deneme modeli','Local demo model'],scenarioLabel:['Yanıt senaryosu','Response scenario'],
   cue:['Uyandırma ifadesi','Wake phrase'],wake:['Uyandır','Wake'],approve:['Bir mesaj için izin ver','Allow one message'],
   msg:['Mesaj','Message'],include:['Önceki üç turu bu mesaja ekle','Include the previous three turns in this message'],
   send:['Gönder','Send'],stop:['Sözünü kes','Interrupt'],sleep:['Uyut','Sleep'],heading:['Son üç tur','Recent turns'],clear:['Yeni oturum','New session'],
   empty:['Jarvis ile uyandır, izin ver ve bir konu yaz. Yanıt okunurken sözünü kes. Yeniden izin verip bağlamı seçerek “Neden?” diye sor.','Wake with Jarvis, allow one message and enter a topic. Interrupt playback, approve again, select context and ask “Why?”'],
   hint:['Gecikme seçeneğinde yanıt 5 saniye sürer, istek 3 saniyede sona erer. Beklerken modeli değiştirerek iptali dene. Profil veya dil değişirse geçmiş silinir.','A slow reply takes 5 seconds and times out at 3 seconds. Switch models mid-request to cancel. Changing profile or language clears history.']};
  for(const [key,pair] of Object.entries(text))$(key).textContent=t(...pair);
  for(const [id,items] of Object.entries({profile:[t('Kişisel','Personal'),t('İş','Work')],model:[t('A · Normal','A · Standard'),t('B · Büyük harf','B · Uppercase')],scenario:[t('Normal','Normal'),t('Gecikme','Slow'),t('Hata','Error')]}))
   items.forEach((name,i)=>$(id).options[i].textContent=name);
  document.documentElement.lang=lang;$('lang').textContent=t('EN','TR');
 }
 function retire(){
  version++;permit=null;clearTimeout(playback);clearTimeout(expiry);
  $('text').value='';$('context').checked=false;$('keyword').value='Jarvis';
 }
 function render(note=''){
  const v=x.view(),s=v.mode;
  const state={asleep:t('Uykuda','Asleep'),ready:t('Onay bekliyor','Awaiting approval'),listening:t('Mesaj yazabilirsin','Ready for input'),waiting:t('Yanıt bekleniyor','Waiting'),reading:t('Okuma provası','Simulated playback')};
  $('state').dataset.mode=v.enabled?s:'off';$('state').textContent=v.enabled?state[s]:t('Kapalı','Off');
  $('toggle').textContent=v.enabled?t('Kapat','Disable'):t('Etkinleştir','Enable');
  $('wake').disabled=!v.enabled;$('approve').disabled=s!=='ready';
  $('text').disabled=$('send').disabled=$('context').disabled=s!=='listening';
  $('stop').disabled=!['reading','waiting'].includes(s);$('notice').textContent=note;
  $('empty').hidden=v.history.length>0;
  $('log').replaceChildren(...v.history.map(row=>{
   const li=document.createElement('li'),p=document.createElement('p');
   li.textContent=row.question;p.textContent=row.answer;li.append(p,memory.buttons(row));return li;
  }));
 }
 function expire(ms){
  clearTimeout(expiry);
  const id=version;
  expiry=setTimeout(()=>{
   if(id!==version)return;
   if(x.view().mode==='asleep'){retire();render(t('Süre doldu. Yeniden uyandır.','Expired. Wake again.'))}
   else expire(25);
  },ms);
 }
 function reset(){
  retire();x.change($('profile').value,lang);$('model').value='A';$('scenario').value='normal';labels();memory.reset();render();
 }
 $('model').onchange=()=>{
  if($('model').value===x.view().model)return;
  if(!x.select($('model').value))return;
  memory.cancel();retire();render(t('Model değişti. Geçmiş bu profilde kaldı. Yeniden uyandır.','Model changed. History stays in this profile. Wake again.'));
 };
 $('profile').onchange=reset;$('clear').onclick=reset;$('lang').onclick=()=>{lang=t('en','tr');reset()};
 $('toggle').onclick=()=>{retire();x.enable(!x.view().enabled);render()};
 $('wake').onclick=()=>{
  const event=x.capture()($('keyword').value);
  if(event==='wake'){retire();expire(10000);render(t('10 saniye içinde izin ver.','Approve within 10 seconds.'))}
  else render(event==='ignored'?t('İfade tanınmadı.','Phrase ignored.'):t('Tekrarlı tetikleme engellendi.','Repeat trigger blocked.'));
 };
 $('approve').onclick=e=>{
  if(!e.isTrusted||document.hidden)return;
  const grant=x.approve(true);if(!grant){render();return}
  permit=grant;expire(15000);render(t('15 saniye içinde tek mesaj gönder.','Send one message within 15 seconds.'));$('text').focus();
 };
 $('send').onclick=async e=>{
  if(!e.isTrusted||document.hidden||!permit)return;
  if(!$('text').value.trim()){render(t('Önce bir mesaj yaz.','Enter a message.'));return}
  const include=$('context').checked;
  if(!permit($('text').value)){retire();render(t('Yeni izin gerekiyor.','New approval required.'));return}
  retire();const id=version;const request=x.send(include);render();const result=await request;
  if(id!==version)return;
  if(result!=='reading'){render(result==='timeout'?t('Zaman aşımı. Tekrar gönderilmedi.','Timed out. No retry.'):t('Yanıt alınamadı.','No response.'));return}
  render();const done=x.completion();
  playback=setTimeout(()=>{if(id===version&&done())render()},4000);
 };
 $('stop').onclick=()=>{if(x.interrupt()){retire();expire(10000);render(t('Durduruldu. Yeni izin gerekiyor.','Stopped. New approval required.'))}};
 function sleep(){memory.cancel();retire();x.sleep();render()}
 $('sleep').onclick=sleep;
 document.addEventListener('visibilitychange',()=>{if(document.hidden)sleep()});
 document.addEventListener('keydown',e=>{if(e.key==='Escape')sleep()});
 window.addEventListener('pagehide',reset);reset();
})();
