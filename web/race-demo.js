(()=>{
'use strict';
const el=id=>document.getElementById(id),names={desktop:'Masaüstü',mobile:'Mobil'};
let hub,client,session,motion,light,prior,late,last;
function reset(){
  hub=JarvisPairRace.create();last=Math.floor(performance.now());
  clear();prior=late=null;
}
function clear(){client=session=motion=light=null;}
function sync(){
  const now=Math.floor(performance.now());
  hub.advance(Math.max(0,now-last));last=now;
}
function race(first){
  const second=first==='desktop'?'mobile':'desktop';
  const requests={desktop:hub.desktop.begin(),mobile:hub.mobile.begin()};
  const {bulb,room}=hub.view();
  client=hub[first];
  session=client.confirm(requests[first],bulb,room,true);
  const loser=hub[second];
  late=()=>loser.confirm(requests[second],bulb,room,true);
  late();
  return 'Yalnız ilk geçerli istek kabul edildi. İki okuma izni ayrı verilir.';
}
function render(note){
  const v=hub.view(),p=client?.preview(session);
  el('owner').textContent=v.manual?'Kontrol kullanıcıda':v.owner?'Bağlı · '+names[v.owner]:'Eşleştirme yok';
  el('count').textContent='Komut '+v.sends+' · Uygulama '+v.effects;
  el('level').textContent='%'+v.level;
  el('boot').textContent='Merkez oturumu '+v.boot;
  for(const id of Object.keys(names)){
    el(id).disabled=!!v.owner||v.manual;
    el(id).setAttribute('aria-pressed',String(v.owner===id));
    el(id==='desktop'?'deskStatus':'phoneStatus').textContent=v.owner===id?'Tek yetkili':v.owner?'İstek reddedildi':'Yetki yok';
  }
  el('motion').textContent=motion?'Hareket iznini kaldır':'Hareket izni ver';
  el('light').textContent=light?'Işık iznini kaldır':'Işık izni ver';
  el('motion').disabled=el('light').disabled=el('release').disabled=!session;
  el('sense').disabled=!motion||!light||!!p;
  el('late').disabled=!late;
  el('repeat').disabled=!prior||prior.ticket===p;
  el('decision').textContent=p?names[v.owner]+' · SIM-1 · %'+p.from+' → %'+p.level:'2 · Aydınlatma önerisi';
  el('message').textContent=note||(p?'Açık onay için 5 saniye var.':'Yeni ölçüm ve açık onay olmadan komut gönderilmez.');
  const c=client,s=session;
  if(p)prior={client:c,session:s,ticket:p};
  for(const id of ['yes','cancel']){
    const button=el(id);
    button.disabled=!p;
    button.onclick=p?e=>{
      if(!e.isTrusted)return;
      sync();
      const ok=c.decide(s,p,id==='yes');
      render(ok?'SIM-1 parlaklığı doğrulandı.':'Öneri kapandı. Yeni komut yok.');
    }:null;
  }
}
function toggle(channel,source){
  if(!channel)return client.grant(session,source);
  client.revoke(session,channel);return null;
}
const actions={
  desktop:()=>race('desktop'),mobile:()=>race('mobile'),
  motion:()=>{motion=toggle(motion,'M1');},light:()=>{light=toggle(light,'L1');},
  sense:()=>{
    motion.deliver(motion.capture(false));
    light.deliver(light.capture(15));
    if(motion.deliver(motion.capture(true))==='bright')return 'Parlaklık zaten yeterli.';
  },
  release:()=>{client.release(session);clear();return 'Eski istekler ve izinler kapandı.';},
  manual:()=>{hub.takeover(35);clear();return 'Elle ayar korunuyor. Yeni prova ile sıfırla.';},
  restart:()=>{hub.restart();clear();return 'Merkez yeniden başladı. İzinler kapalı.';},
  late:()=>late()?'Beklenmeyen sonuç.':'Gecikmiş eşleştirme reddedildi.',
  repeat:()=>{
    if(prior&&prior.ticket!==client?.preview(session)){
      const ok=prior.client.decide(prior.session,prior.ticket,true);
      return ok?'Beklenmeyen sonuç.':'Eski onay reddedildi.';
    }
  },reset
};
for(const [id,fn] of Object.entries(actions))el(id).onclick=e=>{
  if(!e.isTrusted)return;
  sync();render(fn());
};
function stop(){hub.restart();clear();prior=late=null;render();}
addEventListener('pagehide',stop);
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape')stop();
  if(e.repeat&&(e.key==='Enter'||e.key===' '))e.preventDefault();
});
reset();render();
setInterval(()=>{
  if(!client?.preview(session))return;
  sync();if(!client.preview(session))render('Öneri süresi doldu.');
},100);
})();
