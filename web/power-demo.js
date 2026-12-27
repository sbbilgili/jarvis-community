(()=>{
'use strict';
const el=id=>document.getElementById(id);
const power={running:'Açık',loss:'Güç kesildi',shutdown:'Güvenli kapandı'};
const phases={preview:'Önizleme',queued:'Kuyrukta',accepted:'Kabul edildi',applied:'Uygulandı · Yanıt bekleniyor',
 matched:'Yanıt eşleşti',uncertain:'Belirsiz',revoked:'İptal edildi',stopped:'Durdu'};
let g,plan,packet,old;
function draw(message){
 const {bulbs:[a,b],command:c}=g.view(),running=a.power==='running';
 const live=['preview','queued','accepted','applied'].includes(c?.phase);
 el('level').textContent='Ayar %'+a.level;
 el('other').textContent='Ayar %'+b.level;
 el('lamp').dataset.off=String(!a.level);
 el('power').textContent=power[a.power]+' · '+(!a.paired?'İzin yok':a.online?'Bağlı':'Bağlantı yok');
 el('boot').textContent=String(a.boot);
 el('effects').textContent=String(a.effects);
 el('last').textContent=a.receipt?'#'+a.receipt.id:'—';
 el('grant').disabled=!running||!a.paired||a.review||live;
 el('approve').disabled=c?.phase!=='preview';
 el('apply').disabled=c?.phase!=='accepted';
 el('ack').disabled=c?.phase!=='applied';
 for(const id of ['stop','shutdown','restart'])el(id).disabled=!running;
 el('start').disabled=running;
 el('connect').disabled=!running||!a.paired;
 el('connect').textContent=a.online?'Bağlantıyı kes':'Bağlan';
 el('revoke').disabled=!a.paired;
 el('review').disabled=!a.online||!a.review||live||!a.paired;
 el('replay').disabled=!old;
 el('trace').textContent=c?'#'+c.id+' · A · %'+c.from+' → %'+c.level+' · '+phases[c.phase]:'Etkin komut yok.';
 el('status').textContent=message;
 if(!a.paired)el('audit').textContent='Erişim kaldırıldı.';
 else if(a.review)el('audit').textContent=live?'Yanıt bekleniyor.':'Yanıt yok. Bağlanıp işlem kaydını kontrol et. Yeni yazma kapalı.';
}
function reset(){
 g=JarvisBulbs.create();g.select('A');plan=packet=old=null;
 el('audit').textContent='Henüz işlem yok.';draw('A ampulü hazır.');
}
function click(id,fn){el(id).onclick=e=>{if(e.isTrusted&&e.detail<2)fn()}}
click('grant',()=>{plan=g.preview(30);draw('A · %30 için yeni izin gerekiyor.')});
click('approve',()=>{
 packet=g.approve(plan,true);plan=null;
 const state=g.deliver(packet,'A');
 draw(state==='queued'?'Komut çevrimdışı kuyrukta.':'Komut kabul edildi. Henüz uygulanmadı.');
});
click('apply',()=>{if(g.apply(packet))draw('Uygulandı. Yanıt henüz ulaşmadı.')});
click('ack',()=>{
 if(g.report(packet,'A',30)){
  el('audit').textContent='Yapay değer %30 ile eşleşti.';draw('Yanıt alındı.');
 }
});
function interrupt(mode){
 if(packet)old=packet;
 packet=plan=null;
 if(mode==='restart')g.restart('A');else g.powerDown('A',mode);
 const a=g.view().bulbs[0];
 if(!a.review)el('audit').textContent=a.receipt?'Son uygulama · #'+a.receipt.id+' · %'+a.receipt.level+' · Geçmiş kayıt':'Kayıtlı uygulama yok.';
 draw(mode==='restart'?'Yeniden başladı. Eski izin geçersiz.':power[mode]+'. Bekleyen komutlar silindi.');
}
click('stop',()=>interrupt('loss'));
click('shutdown',()=>interrupt('shutdown'));
click('restart',()=>interrupt('restart'));
click('start',()=>{g.start('A');draw('Yeni açılış · Bağlantı kapalı.')});
click('connect',()=>{
 const online=!g.view().bulbs[0].online;
 g.online('A',online);draw(online?'Yapay bağlantı kuruldu.':'Yapay bağlantı kesildi.');
});
click('revoke',()=>{g.revoke('A');plan=packet=null;draw('Erişim kaldırıldı.')});
click('replay',()=>{
 const result=g.deliver({...old},'A');
 draw(result==='blocked'||result==='duplicate'?'Eski komut engellendi.':'Beklenmeyen sonuç.');
});
click('review',()=>{
 const r=g.review('A',true);
 if(r){
  el('audit').textContent='Açılış '+r.receipt.boot+' · #'+r.receipt.id+' · Uygulanan %'+r.receipt.level+'\nŞimdiki ayar %'+r.current+' · Tekrar yok.';
  draw('Kayıt okundu. Yeni işlem için yeni izin gerekli.');
 }
});
click('reset',reset);
reset();
})();
