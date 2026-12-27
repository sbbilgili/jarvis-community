(()=>{
'use strict';
const el=id=>document.getElementById(id);
const labels={select:'1 / 4 · Pencereyi seç',field:'2 / 4 · Taslak alanını doğrula',
 write:'3 / 4 · Metni yaz',verify:'4 / 4 · Sonucu kontrol et',undo:'Sonuç doğrulandı · İsteğe bağlı geri alma',
 verifyUndo:'Geri almayı kontrol et',done:'Geri alma doğrulandı',stopped:'Prova durdu'};
const explain={select:'Yalnız bu pencereye odaklan.',field:'Tek bir boş ve güvenli taslak alanı ara.',
 write:'Türkçe Q ile yalnız taslağa yaz. Gönderim yok.',verify:'İki pencereyi beklenen sonuçla karşılaştır. Tekrar yazma.',
 undo:'Yalnız bu değişikliği geri al. Taslak boşalacak.',verifyUndo:'Önceki durumun geri geldiğini doğrula.'};
const reasons={expired:'İznin süresi doldu.',denied:'İzin verilmedi.',target:'Hedef doğrulanamadı.',
 uncertain:'Sonuç belirsiz. Yazma tekrarlanmadı.',role:'Alan türü değişti.',revoked:'İzin kaldırıldı.',
 switch:'Odak değişti.','external-edit':'İçerik sürümü değişti.'};
let g,plan,timer,expiry;
function show(){
 const v=g?.view(),s=v?.stage,ready=!!explain[s]&&!v.active;
 el('target').disabled=!!g;
 el('stage').textContent=labels[s]||labels.select;
 el('detail').textContent=g?'Rapor '+v.id+' · '+(explain[s]||'Yeni bir prova başlatabilirsin.')+
   (plan?'\nTek kullanım · 30 saniye'+(plan.text?'\n'+plan.text:''):''):'Henüz hedef seçilmedi.';
 el('grant').disabled=!ready||!!plan;
 el('approve').disabled=el('reject').disabled=!plan;
 el('stop').disabled=!explain[s];
 el('trace').textContent=g?'Yazma ve geri alma sayısı · '+v.effects+'　 Basılı tuş · '+v.held.length:'';
 el('status').textContent=!g?'Seçim bekleniyor':v.active?'Yazılıyor · '+v.count:plan?'Onay bekleniyor':
   v.reason?(reasons[v.reason]||'İşlem durduruldu.'):(s==='verify'||s==='verifyUndo')?'Kontrol bekleniyor':
   s==='done'||s==='undo'?'Doğrulandı':s==='stopped'?'Durdu':'İzin bekleniyor';
 ['A','B'].forEach((id,i)=>el(id).textContent=v?.values?.[i]??'Kontrol edilmedi');
}
function halt(kind){
 clearTimeout(timer);clearTimeout(expiry);plan=null;
 g?.interrupt(kind);show();
}
function click(id,fn){el(id).onclick=e=>{if(e.isTrusted&&e.detail<2)fn()}}
el('target').onchange=e=>{
 if(g)return halt('switch');
 if(e.isTrusted&&e.target.value)g=JarvisFlow.create(e.target.value);
 show();
};
click('grant',()=>{
 plan=g.preview(g.view().stage);
 expiry=setTimeout(()=>halt('expired'),30000);
 show();
});
click('approve',()=>{
 if(el('target').value!==plan.id)return halt('switch');
 const session=g,t=g.approve(plan,true);
 plan=null;clearTimeout(expiry);
 function tick(){
   if(g!==session)return;
   if(el('target').value!==g.view().id)return halt('switch');
   if(g.advance(t)==='pending')timer=setTimeout(tick,150);
   show();
 }
 tick();
});
click('reject',()=>{g.approve(plan,false);plan=null;clearTimeout(expiry);show()});
for(const id of ['stop','switch','role','external-edit','takeover','revoked'])click(id,()=>{
 if(g?.view().stage==='field'&&id==='role'||id==='external-edit'&&['verify','verifyUndo'].includes(g?.view().stage)){
   g.interrupt(id);el('status').textContent=reasons[id];return;
 }
 halt(id);
});
click('reset',()=>{halt('stop');g=null;el('target').value='';show()});
window.addEventListener('keydown',e=>{
 if(e.key==='Escape')halt('stop');
 if(e.key==='Enter')e.preventDefault();
});
window.addEventListener('blur',()=>halt('blur'));
document.addEventListener('visibilitychange',()=>{if(document.hidden)halt('blur')});
show();
})();
