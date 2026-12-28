(()=>{
'use strict';
const el=id=>document.getElementById(id);
let h,last,q,m,l,old,buffer,interrupted;
function sync(){
  const now=Math.floor(performance.now());
  h.advance(Math.max(0,now-last));last=now;
}
function clear(){
  m=l=q=null;
  el('code').value='';
}
function reset(){
  h=JarvisMotionLight.createRebinding();last=Math.floor(performance.now());
  clear();old=buffer=interrupted=null;
}
function render(note){
  const {scope:s,boot,devices,state,manual,level,verified,checking,sends}=h.view(),p=state?.proposal;
  el('boot').textContent='Merkez oturumu '+boot;
  el('partial').disabled=!interrupted;
  el('inventory').replaceChildren(...devices.map(d=>{
    const row=document.createElement('div');
    row.className='device';
    const text=document.createElement('span');
    text.textContent=d.name+' · '+d.id+' · '+d.zone+' · %'+d.level;
    const badge=document.createElement('b');
    badge.textContent=d.retired?'Eski · devre dışı':verified?'Doğrulandı':'Doğrulama bekliyor';
    row.append(text,badge);
    return row;
  }));
  el('room').textContent=s.zone+' · Çalışma odası';
  el('serial').textContent=s.bulb+' · Eşleştirme dönemi '+s.generation;
  el('level').textContent='%'+level;
  el('identity').textContent=manual?'Kontrol sende. Elle ayar korunuyor.':verified?'Kimlik ve kat doğrulandı.':'Kimlik doğrulaması gerekiyor.';
  el('inspect').hidden=verified||checking;
  el('inspect').textContent='Etiketi incele · '+s.bulb;
  el('check').hidden=!checking;
  el('label').textContent=checking?s.zone+' · '+s.bulb+' · 15 saniye içinde doğrula.':'';
  el('sensors').textContent=s.motion+' · Hareket / '+s.light+' · Işık';
  el('motion').textContent=m?'Hareket iznini kaldır':'Hareket izni ver';
  el('light').textContent=l?'Işık iznini kaldır':'Işık izni ver';
  el('motion').disabled=el('light').disabled=!verified||manual;
  el('measure').disabled=!m||!l||!!p;
  el('old').disabled=!old||old.ticket===p;
  el('buffer').disabled=!buffer||!l||buffer.reader===l;
  el('count').textContent='Toplam komut '+sends;
  if(p)old={ticket:p,binding:s};
  el('proposal').textContent=p?'3 · '+p.target+' · '+p.zone+' · %'+p.from+' → %'+p.level:'3 · Bekleyen öneri yok';
  el('message').textContent=note||(p?'Öneri 5 saniye geçerli.':'Eşleştirme tek başına komut göndermez.');
  for(const id of ['approve','cancel']){
    el(id).disabled=!p;
    el(id).onclick=p?e=>{
      if(!e.isTrusted)return;
      sync();
      const ok=h.decide(p,s,id==='approve');
      render(ok?'Parlaklık doğrulandı.':'Öneri kapandı. Komut gönderilmedi.');
    }:null;
  }
}
function change(kind){
  h.change(kind);clear();
  return 'Önceki eşleştirme ve izinler kapandı.';
}
function grant(key,channel){
  if(channel){h.revoke(channel);return null;}
  return h.grant(h.view().scope,key);
}
const actions={
  move:()=>change('move'),replace:()=>change('replace'),stop:()=>change('stop'),
  inspect:()=>{q=h.inspect(h.view().scope.bulb);el('code').value='';},
  restart:()=>{
    interrupted=q;
    h=h.restart();clear();
    return 'Merkez yeniden başladı. Cihaz kimliğini yeniden doğrula ve yeni izin ver.';
  },
  partial:()=>{
    const s=interrupted.scope;
    const ok=h.verify(interrupted,s.bulb,s.id,true);
    return ok?'Beklenmeyen sonuç.':'Yarım eşleştirme reddedildi.';
  },
  verify:()=>{
    const ok=h.verify(q,el('code').value.trim(),q?.scope.id,true);
    q=null;el('code').value='';
    return ok?(h.view().manual?'Kimlik doğrulandı. Elle ayar korunuyor.':'Kimlik doğrulandı. Sensör izinleri bekleniyor.'):'Kimlik uyuşmadı veya süre doldu.';
  },
  motion:()=>{m=grant(h.view().scope.motion,m);},
  light:()=>{l=grant(h.view().scope.light,l);},
  measure:()=>{
    m.deliver(m.capture(false));
    const packet=l.capture(15);
    buffer={reader:l,packet};
    l.deliver(packet);m.deliver(m.capture(true));
    if(h.view().state.reason==='bright')return 'Mevcut parlaklık zaten yeterli.';
  },
  old:()=>{
    if(old&&old.ticket!==h.view().state?.proposal)h.decide(old.ticket,old.binding,true);
    return 'Eski onay reddedildi.';
  },
  buffer:()=>l.deliver(buffer.packet)==='denied'?'Eski ölçüm reddedildi.':'Beklenmeyen sonuç.',
  manual:()=>{h.takeover(35);clear();return 'Elle ayar korunuyor.';},reset
};
for(const [id,fn] of Object.entries(actions))el(id).onclick=e=>{
  if(!e.isTrusted)return;
  sync();render(fn());if(id==='inspect')el('code').focus();
};
function stop(){change('stop');old=buffer=interrupted=null;render();}
addEventListener('pagehide',stop);
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape')stop();
  if(e.repeat&&(e.key==='Enter'||e.key===' '))e.preventDefault();
});
reset();render();
setInterval(()=>{
  const a=h.view();
  if(!a.checking&&!a.state?.proposal)return;
  sync();
  const b=h.view();
  if(a.checking!==b.checking||a.state?.proposal!==b.state?.proposal){
    el('code').value='';render('Süre doldu. Komut gönderilmedi.');
  }
},100);
})();
