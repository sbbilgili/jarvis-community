(()=>{
'use strict';
const el=id=>document.getElementById(id);
const labels={select:'1 · Rapor A’yı seç',field:'2 · Boş taslağı doğrula',write:'3 · Taslağa yaz',
 verify:'4 · Sonucu kontrol et',undo:'5 · İsteğe bağlı geri al',verifyUndo:'6 · Geri almayı doğrula',done:'Geri alındı',stopped:'Durdu'};
let g=JarvisFlow.createPair(),plans={},timer;
function show(message){
 const v=g.view();
 for(const job of v.jobs){
   const {id,stage,active,reason}=job;
   if(stage==='stopped'||v.locked)delete plans[id];
   const plan=plans[id];
   el('step'+id).textContent=v.locked?'Kilitli':reason==='conflict'?'Çakışma · Durdu':labels[stage];
   el('detail'+id).textContent=plan?'Rapor A · v'+plan.revision+'\n'+(plan.text||'Tek kullanımlık izin'):
     active?'Yazılıyor · '+job.count:reason==='expired'?'Süre doldu':reason==='conflict'?'Diğer görev seçildi':'';
   el('plan'+id).disabled=v.locked||!!plan||active||['done','stopped'].includes(stage);
   el('ok'+id).disabled=!plan;
 }
 el('value').textContent=v.value===null?'Kontrol edilmedi':v.value||'Boş';
 el('stats').textContent='Görev yazması · '+v.writes+'　 Sürüm · '+v.revision+'　 Basılı tuş · '+v.held.length;
 el('fault').disabled=v.locked||!v.jobs.some(j=>['verify','verifyUndo'].includes(j.stage));
 el('edit').disabled=el('revoke').disabled=el('stop').disabled=v.locked;
 el('status').textContent=message||(v.owner?'Seçilen görev · '+v.owner:'İzin bekleniyor');
}
function halt(kind){
 clearTimeout(timer);plans={};g.interrupt(kind);
 show(kind==='user-draft'?'Kullanıcı notu korundu. İki görev de durdu.':kind==='revoked'?'İzinler kaldırıldı.':'Durdu. Eski izinler geçersiz.');
}
function click(id,fn){el(id).onclick=e=>{if(e.isTrusted&&e.detail<2)fn()}}
for(const id of ['A','B']){
 click('plan'+id,()=>{
   const job=g.view().jobs.find(j=>j.id===id);
   plans[id]=g.preview(id,job.stage);show('Görev '+id+' · Onay bekleniyor');
 });
 click('ok'+id,()=>{
   const session=g,plan=plans[id],ticket=g.approve(id,plan,true);
   delete plans[id];
   if(!ticket)return show('İzin geçersiz. Durdur ile izinleri yenile.');
   function tick(){
     if(session!==g)return;
     const result=g.advance(id,ticket);
     if(result==='pending')timer=setTimeout(tick,140);
     const job=g.view().jobs.find(j=>j.id===id);
     show(job.reason==='uncertain'?'Sonuç belirsiz. Yalnız kontrolü tekrarla.':
       result==='verify'?'Yazıldı. Kontrol için yeni izin gerekli.':
       result==='undo'?'Doğrulandı. Geri alma isteğe bağlı.':
       result==='done'?'Geri alma doğrulandı.':result==='blocked'?'İzin geçersiz.':null);
   }
   tick();
 });
}
click('edit',()=>halt('user-draft'));
click('revoke',()=>halt('revoked'));
click('fault',()=>{g.interrupt('read-failure');show('Sonraki kontrol başarısız olacak.')});
click('stop',()=>halt('stop'));
click('reset',()=>{clearTimeout(timer);plans={};g=JarvisFlow.createPair();show()});
window.addEventListener('keydown',e=>{
 if(e.key==='Escape')halt('stop');
 if(e.key==='Enter')e.preventDefault();
});
window.addEventListener('blur',()=>halt('blur'));
document.addEventListener('visibilitychange',()=>{if(document.hidden)halt('blur')});
show();
})();
