(()=>{
'use strict';
const hub=JarvisSensors.create(),el=id=>document.getElementById(id);
const faults=['stale','duplicate','invalid','rollback'];
const messages={stale:'Eski ölçüm',duplicate:'Yinelenen ölçüm',invalid:'Geçersiz güç',energy:'Tutarsız enerji sayacı'};
let channel=null,timer=null,last=null,seq=0,elapsed=0,origin=0;
function show(note){
  const v=hub.view(),meter=v.readings.plug,value=meter.sample?.value;
  el('state').textContent=meter.enabled?'Okuma izni açık':'Okuma izni kapalı';
  el('grant').disabled=meter.enabled;
  el('revoke').disabled=!meter.enabled;
  for(const id of faults)el(id).disabled=!value;
  el('power').textContent=value?String(value.watts):'—';
  el('energy').textContent=value?(value.mWh/1000000).toFixed(6).replace('.',','):'—';
  el('count').textContent='Kabul edilen ölçüm · '+meter.count;
  el('commands').textContent='Komut · '+v.sends;
  if(note)el('log').textContent=note;
}
function stop(){
  clearInterval(timer);
  hub.revoke('plug');
  channel=timer=last=null;
  seq=elapsed=origin=0;
  show('Veri akışı durdu. Ölçümler temizlendi.');
}
function tick(stream){
  if(!stream||channel!==stream)return;
  const ms=Math.floor(performance.now()-origin);
  hub.advance(ms-elapsed);
  elapsed=ms;
  // 360 W adds 100 mWh per second. Each run starts with a synthetic baseline.
  last=stream.capture({seq:++seq,value:{watts:360,mWh:1250000+Math.floor(ms/10)}});
  if(stream(last)!=='accepted')return stop();
  show();
}
el('grant').onclick=e=>{
  if(!e.isTrusted||channel||document.hidden)return;
  const stream=hub.grant('plug',true);
  if(!stream)return;
  channel=stream;origin=performance.now();
  timer=setInterval(()=>tick(stream),1000);
  show('Yalnız P1 ölçümleri okunuyor.');tick(stream);
};
el('revoke').onclick=stop;
for(const id of faults)el(id).onclick=e=>{
  if(!e.isTrusted||!channel||!last)return;
  const packet=id==='duplicate'?last:channel.capture({seq:seq+1,age:id==='stale'?5000:0,
    value:{watts:id==='invalid'?-1:360,mWh:id==='rollback'?0:last.value.mWh}});
  const status=channel(packet);
  show(messages[status]?messages[status]+' reddedildi.':'Beklenmeyen ölçüm sonucu.');
};
addEventListener('pagehide',stop);
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
document.addEventListener('keydown',e=>{if(e.key==='Escape')stop();});
show();
})();
