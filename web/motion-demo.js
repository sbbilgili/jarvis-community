(()=>{
'use strict';
const el=id=>document.getElementById(id);
let h,last;
const messages={needLight:'Önce ışık izni ver. Hareketi bitirip yeniden başlat.',
  daylight:'Ortam aydınlık. Öneri yok.',waiting:'Güncel ışık ölçümü bekleniyor.',
  dark:'Ortam karanlık. Hareket bekleniyor.',idle:'Okuma izni bekleniyor.',ready:'Hareket bekleniyor.',pending:'Karanlıkta hareket algılandı. A ampulünü %70 yapalım mı?',
  repeat:'Hareket sürüyor. Öneri iptal edildi.',duplicate:'Yinelenen ölçüm. Öneri iptal edildi.',
  expired:'Önerinin süresi doldu.',stale:'Eski ölçüm reddedildi. Öneri kapandı.',
  cancelled:'Öneri iptal edildi.',revoked:'İzin iptal edildi.',manual:'Kontrol sende. Öneriler durdu.',
  clear:'Hareket sona erdi.',done:'A ampulünün parlaklığı %70 olarak doğrulandı.',
  offline:'Bağlantı kesildi. İzin kapalı.',bright:'Parlaklık zaten yeterli.',unconfirmed:'Sonuç doğrulanamadı.'};
function sync(){
  const now=Math.floor(performance.now());
  h.advance(Math.max(0,now-last));
  last=now;
}
function render(){
  const s=h.view(),p=s.proposal;
  el('lightStatus').textContent='L1 · '+(!s.online?'Çevrimdışı':!s.lightEnabled?'Işık izni kapalı':
    s.lux===null?'Güncel ölçüm yok':s.lux+' lx · '+(s.lux<=30?'Karanlık':'Aydınlık'));
  el('lightGrant').textContent=s.lightEnabled?'Işık iznini iptal et':'Işık izni ver';
  el('lightGrant').disabled=!s.online;
  for(const id of ['dark','edge','above','day','luxDup','luxOld'])el(id).disabled=!s.lightEnabled;
  el('status').textContent='M1 · '+(!s.online?'Çevrimdışı':s.enabled?'Okuma açık':'Okuma kapalı');
  el('grant').textContent=s.enabled?'İzni iptal et':'Hareket izni ver';
  el('grant').disabled=!s.online;
  el('link').textContent=s.online?'Bağlantıyı kes':'Yeniden bağlan';
  for(const id of ['motion','clear','dup','old'])el(id).disabled=!s.enabled;
  el('level').textContent='%'+s.level+(p?' → %'+p.level:'');
  el('message').textContent=messages[s.reason]||'Ölçüm reddedildi.';
  el('count').textContent='Gönderilen komut '+s.sends+' · Üst kat B %'+s.other;
  for(const id of ['yes','no']){
    const btn=el(id);
    btn.disabled=!p;
    btn.onclick=p?e=>{
      if(!e.isTrusted)return;
      sync();h.decide(p,id==='yes');render();
    }:null;
  }
}
function reset(){h=JarvisMotionLight.create();last=Math.floor(performance.now());render();}
const actions={
  lightGrant:()=>h.view().lightEnabled?h.revokeLight():h.grantLight(),
  dark:()=>h.illuminate(15),edge:()=>h.illuminate(30),above:()=>h.illuminate(31),day:()=>h.illuminate(120),
  luxDup:()=>h.illuminate(0,0,true),luxOld:()=>h.illuminate(15,5000),
  grant:()=>h.view().enabled?h.revoke():h.grant(),motion:()=>h.measure(true),
  clear:()=>h.measure(false),dup:()=>h.measure(true,0,true),old:()=>h.measure(true,5000),
  expire:()=>h.advance(5000),manual:()=>h.takeover(35),link:()=>h.link(!h.view().online),reset};
for(const [id,fn] of Object.entries(actions))el(id).onclick=e=>{
  if(!e.isTrusted)return;
  sync();fn();render();
};
document.addEventListener('keydown',e=>{
  if(e.repeat&&(e.key==='Enter'||e.key===' '))e.preventDefault();
  if(e.key==='Escape'){sync();h.decide(h.view().proposal,false);render();}
});
function stop(){h.revoke();h.revokeLight();render();}
addEventListener('pagehide',stop);
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
reset();
setInterval(()=>{
  const old=h.view();
  if(!old.proposal&&old.lux===null&&old.moving===null)return;
  sync();
  const state=h.view();
  if(state.proposal!==old.proposal||state.lux!==old.lux||state.moving!==old.moving)render();
},100);
})();
