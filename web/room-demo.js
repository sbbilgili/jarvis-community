(()=>{
'use strict';
const el=id=>document.getElementById(id);
let hub,motion,light,old,last;
function sync(){
  const now=Math.floor(performance.now());
  hub.advance(Math.max(0,now-last));last=now;
}
function render(message){
  const {lamps,selected:r,state:s,sends}=hub.view(),p=s?.proposal;
  const b=lamps.find(x=>x.id===r?.bulb);
  for(const lamp of lamps)el(lamp.id).textContent='%'+lamp.level;
  for(const id of ['ground','upper'])el(id).setAttribute('aria-pressed',String(r?.id===id));
  el('selection').textContent=r?b.zone+' · '+r.motion+' + '+r.light+' → '+r.bulb:'Kat seçilmedi';
  el('motionGrant').textContent=s?.enabled?'Hareket iznini iptal et':'Hareket izni ver';
  el('lightGrant').textContent=s?.lightEnabled?'Işık iznini iptal et':'Işık izni ver';
  el('link').textContent=s&&!s.online?'Yeniden bağlan':'Bağlantıyı kes';
  for(const id of ['motionGrant','lightGrant'])el(id).disabled=!s?.online;
  for(const id of ['dark','bright'])el(id).disabled=!s?.lightEnabled;
  for(const id of ['move','clear'])el(id).disabled=!s?.enabled;
  for(const id of ['link','manual'])el(id).disabled=!r;
  el('old').disabled=!old||old===p;
  el('wrong').disabled=!p;
  el('preview').textContent=p?p.zone+' · '+p.target+' · %'+p.from+' → %'+p.level:'Bekleyen öneri yok';
  el('message').textContent=message||(p?'İki ölçüm de 5 saniyeden gençken onaylayabilirsin.':
    s?.manual?'Elle ayar korunuyor. Yeni prova ile sıfırla.':
    s?.reason==='expired'?'Ölçüm süresi doldu.':s?.reason==='daylight'?'Ortam aydınlık.':
    s?.reason==='repeat'?'Önce hareketi bitir.':s?.reason==='done'?'Parlaklık doğrulandı.':
    s?.reason==='dark'?'Karanlık algılandı. Hareket bekleniyor.':'İşlem için güncel ölçümler ve açık onay gerekir.');
  el('count').textContent='Gönderilen komut '+sends;
  if(p)old=p;
  for(const id of ['approve','cancel','wrong']){
    el(id).disabled=!p;
    el(id).onclick=p?e=>{
      if(!e.isTrusted)return;
      sync();
      hub.decide(p,id==='wrong'?(p.target==='A'?'B':'A'):p.target,id!=='cancel');
      render(id==='wrong'?'Yanlış hedef reddedildi.':null);
    }:null;
  }
}
function reset(){
  hub=JarvisMotionLight.createRooms();motion=light=old=null;last=Math.floor(performance.now());
}
function select(id){
  motion=light=null;
  return hub.select(id)?null:'Oda adı tek başına yetersiz. Kat seç.';
}
function toggle(type){
  const r=hub.view().selected;
  if(type==='motion'){
    if(motion){hub.revoke(r.motion);motion=null;}else motion=hub.grant(r.motion);
  }else{
    if(light){hub.revoke(r.light);light=null;}else light=hub.grant(r.light);
  }
}
const actions={
  ground:()=>select('ground'),upper:()=>select('upper'),ambiguous:()=>select('Çalışma odası'),
  motionGrant:()=>toggle('motion'),lightGrant:()=>toggle('light'),
  dark:()=>{light(15);},bright:()=>{light(120);},move:()=>{motion(true);},clear:()=>{motion(false);},
  manual:()=>{hub.takeover(hub.view().selected.bulb,35);},
  link:()=>{motion=light=null;hub.link(!hub.view().state.online);},
  old:()=>{if(old&&old!==hub.view().state?.proposal)hub.decide(old,old.target,true);return 'Eski onay reddedildi.';},
  reset
};
for(const [id,fn] of Object.entries(actions))el(id).onclick=e=>{
  if(!e.isTrusted)return;
  sync();render(fn());
};
function stop(){hub.stop();motion=light=old=null;render();}
addEventListener('pagehide',stop);
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
document.addEventListener('keydown',e=>{
  if(e.repeat&&['Enter',' '].includes(e.key))e.preventDefault();
  if(e.key==='Escape')stop();
});
reset();render();
setInterval(()=>{
  if(!hub.view().state?.proposal)return;
  sync();if(!hub.view().state?.proposal)render();
},100);
})();
