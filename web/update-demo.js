(()=>{
'use strict';
const el=id=>document.getElementById(id);
let g,plan,ticket,old;
const labels={
 idle:'A ampulü hazır.',preview:'Güncelleme için ayrı izin gerekiyor.',
 writing:'Paket uygun. Yedek alana yazılabilir.',staged:'Yazıldı. İçerik yeniden kontrol edilecek.',
 trial:'Deneme açılışı · Son sağlam sürüm korunuyor.',confirmed:'Açılış başarılı. Yeni sürüm doğrulandı.',
 failed:'Açılış başarısız. Son sağlam sürüme dönüldü.',corrupt:'Bozuk paket reddedildi.',
 incompatible:'Donanım uyumsuz. Paket reddedildi.',old:'Sürüm daha yeni değil. Paket reddedildi.',
 untrusted:'Yapay kaynak kontrolü başarısız.',timeout:'Süre doldu. Son sağlam sürüm korundu.',
 interrupted:'Kesinti sonrası son sağlam sürüm açıldı.',revoked:'Erişim iptal edildi.',
 cancelled:'Güncelleme durdu. Sağlam sürüm korundu.',denied:'İzin verilmedi.'
};
function draw(){
 const s=g.firmwareState('A'),v=g.view(),[a,b]=v.bulbs;
 const active=!!s.candidate,on=a.power==='running';
 el('stable').textContent=s.stable;
 el('running').textContent=s.running||'Kapalı';
 el('candidate').textContent=s.candidate||'—';
 el('trace').textContent='Sağlam alan '+(s.slot+1)+' · Ayar %'+a.level+' · '+(a.online?'Bağlı':'Bağlantı yok')+' · '+v.time+' sn';
 el('status').textContent=!on?'Güç kesildi.':!a.paired?labels.revoked:labels[s.phase];
 el('grant').disabled=el('fixture').disabled=active||!on||!a.paired;
 el('approve').disabled=s.phase!=='preview';
 el('write').disabled=s.phase!=='writing';
 el('trial').disabled=s.phase!=='staged';
 el('health').disabled=s.phase!=='trial';
 el('loss').disabled=!on;
 el('start').disabled=on;
 el('revoke').disabled=!a.paired;
 el('stop').disabled=el('time').disabled=!active;
 el('replay').disabled=!plan||active||!on;
 el('plan').textContent=active?'A · '+plan.from+' → '+plan.firmware+' · Son sınır '+plan.expires+' sn':'Bekleyen güncelleme yok.';
 el('audit').textContent='A · Uygulama sayısı '+a.effects+'\nB · Kontrol ampulü %'+b.level;
}
function reset(){
 g=JarvisBulbs.create();g.select('A');plan=ticket=null;
 old=g.approve(g.preview(30),true);g.deliver(old,'A');
 el('fixture').value='good';
}
function click(id,fn){
 el(id).onclick=e=>{
   if(!e.isTrusted||e.detail>1)return;
   const message=fn();draw();
   if(typeof message==='string')el('audit').textContent+='\n'+message;
 };
}
click('grant',()=>{plan=g.propose('A',el('fixture').value);ticket=null});
click('approve',()=>{ticket=g.authorizeUpdate(plan,plan.fixture===el('fixture').value)});
click('write',()=>g.progress(ticket));
click('trial',()=>g.progress(ticket));
click('health',()=>g.health(ticket,true));
click('loss',()=>g.powerDown('A','loss'));
click('start',()=>g.start('A'));
click('time',()=>g.advance(30));
click('stop',()=>g.stop());
click('revoke',()=>g.revoke('A'));
click('replay',()=>g.deliver(old,'A')==='blocked'&&!g.apply(old)?'Eski komut engellendi.':'Beklenmeyen sonuç.');
click('reset',reset);
reset();draw();
})();
