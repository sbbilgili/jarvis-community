(()=>{
'use strict';
const el=id=>document.getElementById(id);
let h,d,m,session,motion,light,old,q,reader,qB,readerB,last;
function clear(){
  session=motion=light=q=reader=qB=readerB=null;
  el('serialB').value='';
  el('serial').value='';
}
function reset(){
  h=JarvisPairRace.create(el('fixture').value);d=h.desktop;m=h.mobile;old=null;clear();last=Math.floor(performance.now());
}
function sync(){
  const now=Math.floor(performance.now());
  h.advance(Math.max(0,now-last));last=now;
  const v=h.view();
  if(q&&!v.pending.includes('mobile'))q=null;
  if(reader&&v.owner!=='mobile'&&!v.verified.includes('mobile'))reader=null;
  if(qB&&!v.pending.includes('mobileB'))qB=null;
  if(readerB&&!v.verified.includes('mobileB'))readerB=null;
}
function show(note){
  const v=h.view(),p=d.preview(session),r=v.outcome;
  const unknown=r?.result==='uncertain';
  const lost=r?.reason==='reply-lost';
  const reasons={'reply-lost':'Okuma yanıtı kayboldu',missing:'Kayıt eksik',corrupt:'Kayıt bozuk',foreign:'Kayıt başka cihaza ait'};
  el('fixture').disabled=!!session||!!v.sends||v.manual;
  el('receipt').classList.toggle('uncertain',unknown);
  el('level').textContent='%'+v.level+(v.manual?' · Elle':'');
  el('count').textContent='Komut '+v.sends+' · Uygulama '+v.effects;
  el('desk').textContent=v.sends?'Bağlantı kesildi · Yanıt yok':session?'SIM-1 bağlı':'Bağlantı yok';
  el('late').hidden=!unknown||lost;
  el('same').disabled=v.lateReady;
  el('other').disabled=v.lateReady||v.otherSeen;
  el('delivery').textContent=v.lateReady?
    (reader?'Kimlik doğrulandı. Kaydı okumak için ayrıca izin ver.':'Kayıt geldi. Mobilde yeni doğrulama başlat ve okuma izni ver.'):
    'Bir kayıt gelişi canlandır. Kayıt kendiliğinden okunmaz.';
  el('phone').textContent=unknown&&v.lateReady?
    (reader?'Kimlik doğrulandı · Okuma izni bekleniyor':q?'Etiketi 15 sn içinde gir':'Yeni kayıt · Kimliği yeniden doğrula'):unknown?'Sonuç belirsiz':r?'Okuma tamamlandı':reader?'Kimlik doğrulandı':q?'Etiketi 15 sn içinde gir':v.awaitingRead?'Yeni doğrulama gerekiyor':'Bekliyor';
  el('second').hidden=!lost&&!v.lateReady&&!v.lastReader;
  el('phoneB').textContent=lost?'Sonuç belirsiz':readerB?'Kimlik doğrulandı · İzin bekleniyor':qB?'Etiketi 15 sn içinde gir':
    v.lateReady?'Bağımsız doğrulama gerekiyor':v.lastReader==='mobileB'?'Okuma tamamlandı':'Kayıt verilmedi';
  if(!v.lateReady&&v.lastReader==='mobileB')el('phone').textContent='Kayıt verilmedi';
  el('beginB').disabled=!v.lateReady||!!qB||!!readerB;
  el('serialB').disabled=el('verifyB').disabled=!qB;
  el('readB').disabled=!readerB;
  el('cancelB').disabled=!qB&&!readerB;
  el('race').hidden=!reader||!readerB;
  el('winner').textContent=lost?
    'Merkez yeniden başladı · Geç okuma sayısı '+v.lateReads+' · Eski izinler kapalı':v.lastReader?
    'Son okuyan mobil '+(v.lastReader==='mobile'?'A':'B')+' · Toplam geç kayıt okuması '+v.lateReads:'';
  el('pair').disabled=!!session||v.manual||!!v.sends;
  el('motion').disabled=!session||!!motion;
  el('light').disabled=!session||!!light;
  el('sense').disabled=!motion||!light||!!p;
  el('send').disabled=!p;
  el('begin').disabled=!v.awaitingRead||!!reader||!!q;
  el('verify').disabled=el('serial').disabled=!q;
  el('read').disabled=!reader;
  el('cancel').disabled=!reader&&!q;
  el('replay').disabled=!old;
  el('receipt').textContent=unknown?
    'Sonuç belirsiz · '+reasons[r.reason]+'. Komut tekrarlanmadı.'+(v.manual?' Elle ayar korundu.':''):
    r?r.bulb+' · İşlem '+r.id+' · Uygulanan %'+r.applied+
    ' · Okuma anında %'+r.current+(r.result==='manual'?' · Elle müdahale':r.result==='confirmed'?' · Doğrulandı':' · Durum değişti'):'Mobil henüz kayıt okumadı.';
  el('message').textContent=note||(p?'5 saniye içinde onayla.':'Yeni komut gönderilmedi.');
  const bound=session;
  el('send').onclick=p?e=>{
    if(!e.isTrusted)return;
    sync();
    if(d.sendWithoutReply(bound,p,true)==='disconnected'){
      old={session:bound,ticket:p};clear();show('Yanıt alınamadı. Mobilde yalnızca kaydı kontrol et.');
    }else show('Onay geçersiz. Komut gönderilmedi.');
  }:null;
}
function arrive(mode){
  return h.arrive(mode)?'Yeni kayıt bekliyor. Sonuç hâlâ belirsiz.':'Kayıt kabul edilmedi.';
}
function race(bFirst){
  if(!reader||!readerB)return 'İki mobil de yeniden doğrulanmalı.';
  const a=()=>m.readReceipt(reader,true),b=()=>h.mobileB.readReceipt(readerB,true);
  const results=bFirst?[b(),a()]:[a(),b()];
  clear();
  if(!results[0]||results[1])return 'Okuma yarışı doğrulanamadı.';
  return results[0].result==='uncertain'?'Sonuç belirsiz.':'Tek okuma yapıldı. Diğer istek reddedildi.';
}
function loseRead(bFirst){
  if(!reader||!readerB)return 'İki mobil de yeniden doğrulanmalı.';
  const [first,proof,peer,stale]=bFirst?[h.mobileB,readerB,m,reader]:[m,reader,h.mobileB,readerB];
  const reply=first.readWithoutReply(proof,true);
  const retry=peer.readReceipt(stale,true);
  clear();
  return !reply&&!retry&&h.view().outcome?.reason==='reply-lost'?
    'Yanıt kayboldu. Diğer mobilin eski oturumu reddedildi.':'Kesinti doğrulanamadı.';
}
const actions={
  lossA:()=>loseRead(false),lossB:()=>loseRead(true),
  beginB:()=>{qB=h.mobileB.begin();el('serialB').value='';},
  verifyB:()=>{
    readerB=h.mobileB.confirm(qB,el('serialB').value.trim(),'ground',true);
    qB=null;el('serialB').value='';
    return readerB?'B için ayrıca okuma izni ver.':'B doğrulanamadı.';
  },
  cancelB:()=>{
    if(readerB)h.mobileB.release(readerB);
    else if(qB)h.mobileB.confirm(qB,'','ground',false);
    clear();return 'İstekler kapandı. İzin devredilmedi.';
  },
  readB:()=>{
    const result=h.mobileB.readReceipt(readerB,true);clear();
    return result?.result==='uncertain'?'Sonuç belirsiz.':result?'Mobil B kaydı okudu.':'Okuma yetkisi yok.';
  },
  raceA:()=>race(false),raceB:()=>race(true),
  same:()=>arrive('valid'),
  other:()=>arrive('wrong-id'),
  pair:()=>{session=d.confirm(d.begin(),'SIM-1','ground',true);},
  motion:()=>{motion=d.grant(session,'M1');},
  light:()=>{light=d.grant(session,'L1');},
  sense:()=>{motion.deliver(motion.capture(false));light.deliver(light.capture(15));motion.deliver(motion.capture(true));},
  begin:()=>{q=m.begin();el('serial').value='';},
  verify:()=>{
    reader=m.confirm(q,el('serial').value.trim(),'ground',true);
    q=null;el('serial').value='';
    return reader?'Okuma için ayrıca izin ver.':'Doğrulama başarısız.';
  },
  read:()=>{
    const result=m.readReceipt(reader,true);clear();
    if(result?.result==='uncertain')return 'Sonuç doğrulanamadı. Komut tekrarlanmadı.';
    return result?'Kayıt okundu. Ampule komut gönderilmedi.':'Okuma yetkisi yok.';
  },
  cancel:()=>{if(reader)m.release(reader);else if(q)m.confirm(q,'','ground',false);clear();return 'Mobil izin kapandı.';},
  replay:()=>d.sendWithoutReply(old.session,old.ticket,true)?'Beklenmeyen sonuç.':'Eski onay reddedildi.',
  manual:()=>{h.takeover(35);clear();return 'Elle ayar korundu. Eski yetkiler kapandı.';},
  restart:()=>{h.restart();clear();return 'Merkez yeniden başladı. Eski izinler kapalı.';},reset
};
for(const [id,fn] of Object.entries(actions))el(id).onclick=e=>{
  if(!e.isTrusted)return;
  sync();
  if((['verify','cancel','read'].includes(id)&&!q&&!reader)||
     (['verifyB','cancelB','readB'].includes(id)&&!qB&&!readerB)){
    show('Süre doldu.');return;
  }
  show(fn());if(id==='beginB')el('serialB').focus();
  if(id==='begin')el('serial').focus();
};
function stop(){h.restart();clear();old=null;show();}
addEventListener('pagehide',stop);
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape')stop();
  if(e.repeat&&(e.key==='Enter'||e.key===' '))e.preventDefault();
});
el('fixture').onchange=()=>{if(!el('fixture').disabled){reset();show();}};
reset();show();
setInterval(()=>{
  const pending=[q,reader,qB,readerB,d.preview(session)].filter(Boolean).length;
  sync();
  if(pending>[q,reader,qB,readerB,d.preview(session)].filter(Boolean).length){
    if(!q)el('serial').value='';
    if(!qB)el('serialB').value='';
    show('Süre doldu.');
  }
},100);

})();
