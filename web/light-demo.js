(()=>{
'use strict';
const el=id=>document.getElementById(id);
let g,plan,packet;
const names={on:'Aç',off:'Kapat',brightness:'Parlaklık',color:'Renk',transition:'Geçiş'};
const current=()=>{const v=g.view();return v.bulbs.find(b=>b.id===v.selected)};
function draw(message){
 const b=current(),c=g.view().command,k=el('action').value,moving=c?.phase==='transitioning';
 for(const id of ['A','B'])el(id).setAttribute('aria-pressed',String(b.id===id));
 el('location').textContent=b.zone+' · '+b.id;
 el('light').textContent=b.lit?'Açık · %'+b.level:'Kapalı';
 el('color').textContent=b.color||'Sabit beyaz';
 el('link').textContent=b.online?'Bağlı':'Bağlantı yok';
 el('effects').textContent='Uygulanan komut · '+b.effects;
 const color=b.color||'#FFFFFF';
 for(const id of ['center','edge'])el(id).setAttribute('stop-color',color);
 el('halo').setAttribute('opacity',b.lit?b.level/100:0);
 el('glass').setAttribute('fill',b.lit?color:'#35485a');
 el('glass').setAttribute('fill-opacity',b.lit?0.18+b.level*0.0082:1);
 el('rgbBox').hidden=k!=='color';el('levelBox').hidden=!['transition','brightness'].includes(k);
 el('pct').textContent='%'+el('level').value;
 for(const id of ['action','level','rgb'])el(id).disabled=!!plan||moving;
 el('approve').disabled=!plan;
 el('grant').disabled=!!plan||moving||!b.online;
 el('stop').disabled=!plan&&!moving;
 el('replay').disabled=!packet;
 el('toggle').textContent=b.online?'Bağlantıyı kes':'Yeniden bağlan';
 el('trace').textContent='Saat '+g.view().time+' sn'+(c?.action==='transition'?' · Geçiş '+c.steps+' / 4':'');
 el('detail').textContent=plan?plan.bulb+' · '+names[plan.action]+
    (typeof plan.value==='number'?' → %'+plan.value:typeof plan.value==='string'?' → '+plan.value:'')+
    ' · Son sınır '+plan.expires+' sn':b.product.capabilities.map(x=>names[x]).join(' · ');
 el('status').textContent=message;
}
function choose(id){
 plan=packet=null;g.select(id);draw('Ampul '+id+' seçildi.');
}
function reset(){
 g=JarvisBulbs.create();el('action').value='transition';el('level').value='20';el('rgb').selectedIndex=0;choose('A');
}
function click(id,fn){el(id).onclick=e=>{if(e.isTrusted&&e.detail<2)fn()}}
for(const id of ['A','B'])click(id,()=>{if(id!==current().id)choose(id)});
el('level').oninput=()=>draw('Hedefi önizle.');
el('action').onchange=()=>draw('Komutu önizle.');
function value(k){
 if(k==='color')return el('rgb').value;
 if(k==='transition'||k==='brightness')return Number(el('level').value);
}
click('grant',()=>{
 const k=el('action').value,b=current();
 packet=null;plan=g.previewAction(k,value(k));
 draw(plan?'Bu komut için onay gerekiyor.':!b.product.capabilities.includes(k)?'Desteklenmeyen komut engellendi.':
   !b.lit?'Önce ampulü aç.':'Ayar zaten geçerli veya komut uygun değil.');
});
function result(){
 const c=g.view().command,b=current();
 if(c?.phase==='applied'){
   const observed=c.action==='color'?b.color:typeof c.value==='boolean'?b.lit:b.level;
   g.report(packet,b.id,observed);
   return g.view().command.phase==='matched'?'Yapay durum doğrulandı.':'Durum uyuşmadı.';
 }
 if(c?.phase==='transitioning')return 'Geçiş sürüyor. Saati ilerlet.';
 if(c?.phase==='expired')return 'Süre doldu. Yeni izin gerekli.';
 return 'Saat ilerledi. Yeni işlem yok.';
}
click('approve',()=>{
 const k=el('action').value;
 if(k!==plan.action||plan.bulb!==current().id||(value(k)!==undefined&&value(k)!==plan.value)){
   g.stop();plan=null;draw('Komut değişti. Tekrar önizle.');return;
 }
 packet=g.approve(plan,true);plan=null;
 if(packet&&g.deliver(packet,current().id)==='accepted'&&g.apply(packet))draw(result());
 else draw('Komut engellendi.');
});
click('tick',()=>{
 g.advance(1);
 if(plan&&g.view().command.phase!=='preview')plan=null;
 draw(plan?'Onay bekleniyor.':result());
});
click('toggle',()=>{
 const b=current();g.online(b.id,!b.online);plan=null;
 draw(b.online?'Bağlantı kesildi. İşlem durdu.':'Bağlı. Eski komut sürdürülmedi.');
});
click('manual',()=>{g.manual(current().id,75);plan=null;draw('Kontrol kullanıcıda · %75')});
click('replay',()=>{
 const r=g.deliver({...packet},current().id);
 draw(['duplicate','blocked'].includes(r)?'Tekrar engellendi.':'Beklenmeyen sonuç.');
});
function stop(){g.stop();plan=null;draw('Durduruldu. Yeni izin gerekli.')}
click('stop',stop);click('reset',reset);
window.addEventListener('keydown',e=>{if(e.key==='Escape')stop()});
reset();
})();
