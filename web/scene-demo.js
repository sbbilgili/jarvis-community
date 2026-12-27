(()=>{
'use strict';
const el=id=>document.getElementById(id);
const statuses={confirmed:'Doğrulandı',waiting:'Bekliyor',offline:'Çevrimdışı',manual:'Kontrol kullanıcıda',
 running:'Geçiş sürüyor',revoked:'Erişim kapalı',uncertain:'Sonuç belirsiz'};
const outcomes={none:'Tamamlanan yok',running:'Geçiş sürüyor',complete:'Sahne tamamlandı',partial:'Kısmi sonuç'};
const recovery=!!el('restart');
let g,plan,last;
function describe(x){
 const text=x.action==='color'?'Renk '+x.value:x.action==='transition'?'4 sn geçiş · %'+x.from+' → %'+x.value:'Parlaklık → %'+x.value;
 return x.id+' · '+x.zone+' · '+text;
}
function draw(message){
 const v=g.view();
 for(const b of v.rows){
   const id=b.id;
   el('glass'+id).setAttribute('fill',b.color||'#ffffff');
   el('glass'+id).setAttribute('fill-opacity',.2+.008*b.level);
   el('level'+id).textContent='%'+b.level;
   el('info'+id).textContent=statuses[b.status]+(!b.online&&b.status!=='offline'?' · Bağlantı yok':'');
   el('stats'+id).textContent='Gönderim '+b.sends+' · Doğrulanan '+b.confirmed+'/'+b.total;
   el('link'+id).textContent=b.online?'Bağlantıyı kes':'Bağlan';
 }
 el('outcome').textContent=outcomes[v.outcome]+' · '+v.complete+'/2 ampul';
 el('outcome').dataset.status=v.outcome;
 el('preview').textContent=plan?plan.items.map(describe).join('\n')+'\nOnay sınırı · '+plan.expires+' sn':
   v.canPreview?'Yalnız bağlı ampullerde bekleyen işlemler listelenecek.':'Onay bekleyen işlem yok.';
 el('grant').disabled=!v.canPreview;
 el('approve').disabled=!plan;
 el('repeat').disabled=!last;
 el('stop').disabled=!plan&&v.outcome!=='running';
 el('trace').textContent='Deneme saati '+v.time+' sn · Engellenen tekrar '+v.duplicates;
 if(recovery){
   el('session').textContent='Merkez · Oturum '+v.boot;
   const pending=v.tasks.filter(t=>t.state==='uncertain');
   el('checkInfo').textContent=pending.length?pending.map(t=>t.id+' · '+(t.interrupted?'Yarım kalan geçiş':'Yanıt yok')+' · Gönderim '+t.sends).join(' / '):'Belirsiz işlem yok.';
   el('check').disabled=!!plan||v.outcome==='running'||!v.rows.some(b=>b.status==='uncertain');
 }
 el('notice').textContent=message;
}
function reset(){
 g=JarvisScenes.create(el('preset').value);plan=last=null;el('preset').disabled=false;
 if(recovery){
   g.online('B',false);
   g.loseNext(g.view().name+'/A/color');
 }
 draw(recovery?'İlk adım için Önizle düğmesini kullan.':'Sahneyi önizle veya önce bir ampulün bağlantısını kes.');
}
function click(id,fn){el(id).onclick=e=>{if(e.isTrusted&&e.detail<2)fn()}}
el('preset').onchange=reset;
click('reset',reset);
if(recovery){
 click('restart',()=>{
   last=plan||last;plan=null;
   g=g.restart();el('preset').disabled=true;
   draw('Eski izinler silindi. Ampullere komut gönderilmedi.');
 });
 click('check',()=>{
   const checked=['A','B'].filter(id=>g.reconcile(id,true));
   draw(checked.length?'Kayıt kontrol edildi. Komut tekrarlanmadı.':'Sonuç doğrulanamadı. Tekrar gönderim yok.');
 });
}
click('grant',()=>{
 plan=g.preview();el('preset').disabled=true;
 draw('Yalnız listelenen işlemler için izin ver.');
});
click('approve',()=>{
 const accepted=g.approve(plan,true);
 if(accepted)last=plan;
 plan=null;
 draw(accepted&&g.view().rows.some(b=>b.status==='uncertain')?'Yanıt yok. Merkezi yeniden başlatıp durumu kontrol et.':accepted?(g.view().outcome==='running'?'Geçişi tamamlamak için saati ilerlet.':'Sonuçlar güncellendi.'):'Önizleme geçersiz.');
});
click('tick',()=>{
 g.tick();if(g.view().reason==='expired')plan=null;
 draw(g.view().reason==='expired'?'İzin süresi doldu. Yeniden önizle.':'Saat ilerledi.');
});
click('repeat',()=>{g.approve(last,true);draw('Tekrar engellendi. Yeni komut gönderilmedi.')});
for(const id of ['A','B']){
 click('link'+id,()=>{
   el('preset').disabled=true;
   const on=!g.view().rows.find(b=>b.id===id).online;
   g.online(id,on);
   if(!on&&plan?.items.some(x=>x.id===id))plan=null;
   draw(on?'Bağlandı. Otomatik tekrar yok.':'Bağlantı kesildi. Bu ampule gönderim durdu.');
 });
 click('take'+id,()=>{
   el('preset').disabled=true;
   g.takeover(id);
   if(plan?.items.some(x=>x.id===id))plan=null;
   draw(id+' kullanıcıda. Bu provada yeniden komut almayacak.');
 });
}
function stop(){g.stop();plan=null;draw('Durduruldu. Önceki değişiklikler korundu.')}
click('stop',stop);
window.addEventListener('keydown',e=>{if(e.key==='Escape')stop()});
reset();
})();
