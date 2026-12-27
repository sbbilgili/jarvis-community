(()=>{
'use strict';
const el=id=>document.getElementById(id);
const labels={choose:'Kat ve ampul seç.',selected:'Hedef seçildi.',preview:'Tek kullanımlık onay bekleniyor.',
 queued:'Çevrimdışı · Komut bekliyor.',accepted:'Komut kabul edildi. Henüz uygulanmadı.',
 applied:'Ayar uygulandı. Durum bekleniyor.',matched:'Bildirilen değer eşleşti.',
 mismatch:'Uyuşmazlık · Başarı doğrulanmadı.',expired:'Süre doldu. Komut uygulanmadı.',
 stopped:'Durduruldu.',revoked:'Erişim kaldırıldı.',uncertain:'Sonuç belirsiz. Tekrar uygulanmadı.',
 disconnected:'Bağlantı kesildi. İşlem durdu.',ambiguous:'İki oda aynı adlı. Birini seç.'};
let g,plan,packet;
function draw(message){
 const v=g.view(),b=v.bulbs.find(x=>x.id===v.selected),c=v.command;
 const live=['preview','queued','accepted','applied'].includes(c?.phase);
 for(const row of v.bulbs){
   const button=el(row.id);
   button.setAttribute('aria-pressed',String(row.id===v.selected));
   button.dataset.off=String(!row.online||!row.paired);
   el('state'+row.id).textContent=(row.paired?(row.online?'Bağlı':'Çevrimdışı')+' · Ayar %'+row.level:'İzin yok');
 }
 el('level').textContent='%'+el('slider').value;
 el('slider').disabled=live;
 el('grant').disabled=live||b?.paired===false||!!b?.review;
 el('review').hidden=!b?.review||live||!b.paired;
 el('review').disabled=!b?.online;
 el('approve').disabled=c?.phase!=='preview';
 el('toggle').disabled=el('revoke').disabled=!b?.paired;
 el('toggle').textContent=b&&!b.online?'Yeniden bağlan':'Bağlantıyı kes';
 el('apply').disabled=c?.phase!=='accepted';
 el('match').disabled=el('mismatch').disabled=c?.phase!=='applied';
 el('stop').disabled=!live;
 el('repeat').disabled=!packet||!b?.paired;
 el('trace').textContent='Saat '+v.time+' sn'+(c?' · #'+c.id+' · '+c.zone+' / '+c.bulb+' · %'+c.from+' → %'+c.level+' · Son sınır '+c.expires+' sn':'');
 el('goal').textContent=c?'%'+c.level:'—';
 el('actual').textContent=c?.reported!=null?'%'+c.reported:'—';
 el('count').textContent=b?String(b.effects):'—';
 el('audit').textContent=c?'Kabul '+(c.accepted?'var':'yok')+' · Uygulama '+(c.applied?'var':'yok')+' · '+labels[c.phase]:'Komut yok';
 el('status').textContent=message||labels[v.reason];
 el('status').dataset.warn=String(['mismatch','uncertain','expired','ambiguous','revoked'].includes(c?.phase||v.reason));
}
function reset(){
 g=JarvisBulbs.create();plan=packet=null;el('slider').value='30';draw();
}
function click(id,fn){el(id).onclick=e=>{if(e.isTrusted&&e.detail<2)fn()}}
for(const id of ['A','B'])click(id,()=>{
 if(g.view().selected===id)return;
 g.select(id);plan=packet=null;draw();
});
el('slider').oninput=()=>draw();
click('grant',()=>{
 if(!g.view().selected)g.select('Çalışma odası');
 plan=g.preview(Number(el('slider').value));packet=null;draw();
});
click('approve',()=>{
 if(!plan||plan.level!==Number(el('slider').value)){g.stop();draw();return}
 packet=g.approve(plan,true);plan=null;
 if(packet)g.deliver(packet,g.view().selected);
 draw();
});
click('apply',()=>{g.apply(packet);draw()});
for(const id of ['match','mismatch'])click(id,()=>{
 const {command,selected}=g.view();
 g.report(packet,selected,id==='match'?command.level:command.level===65?30:65);
 draw();
});
click('repeat',()=>{
 const result=g.deliver({...packet},g.view().selected);
 draw(result==='duplicate'?'Yinelenen komut engellendi.':result==='blocked'?'Geçersiz komut engellendi.':null);
});
click('review',()=>{
 const r=g.review(g.view().selected,true);
 if(r)draw('İşlem #'+r.receipt.id+' kayıtta. Yeniden uygulanmadı.');
});
click('time',()=>{g.advance(10);draw()});
click('toggle',()=>{
 const v=g.view(),b=v.bulbs.find(row=>row.id===v.selected);
 g.online(b.id,!b.online);draw();
});
click('revoke',()=>{g.revoke(g.view().selected);draw()});
function stop(){g.stop();draw()}
click('stop',stop);click('reset',reset);
window.addEventListener('keydown',e=>{if(e.key==='Escape')stop()});
reset();
})();
