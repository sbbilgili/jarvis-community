(()=>{
'use strict';
const hub=JarvisSensors.create(), el=id=>document.getElementById(id);
const keys=['temperature','motion'], streams=new Map();
const labels={accepted:'kabul edildi',invalid:'hatalı değer',duplicate:'yinelenen ölçüm',
  stale:'eski ölçüm',unit:'yanlış birim',empty:'henüz örnek yok',denied:'izin kapalı'};
const buffer=new Map();
Object.assign(labels,{buffer:'eski tampon reddedildi',skew:'saat kayması reddedildi',order:'sıra hatası'});
let timer=null;
function pause(){
  clearInterval(timer);
  timer=null;
  el('auto').textContent='Akışı başlat';
}
function render(message){
  const state=hub.view();
  el('connection').textContent=state.online?'Bağlı · Yapay merkez':'Bağlantı kesildi';
  el('link').textContent=state.online?'Bağlantıyı kes':'Yeniden bağlan';
  for(const k of keys){
    const card=el(k),{enabled,sample,expired,count}=state.readings[k];
    card.querySelector('output').textContent=!sample?'—':k==='temperature'?
      sample.value.toLocaleString('tr-TR')+' °C':sample.value?'Hareket var':'Hareket yok';
    card.querySelector('p').textContent=enabled?(expired?'Süresi doldu':'İzin açık')+' · '+count+' kabul':'İzin kapalı';
    const btn=card.querySelector('button');
    btn.disabled=!state.online;
    btn.textContent=enabled?'İzni iptal et':'Okumaya izin ver';
    btn.setAttribute('aria-pressed',String(enabled));
    btn.setAttribute('aria-label',(k==='temperature'?'Sıcaklık':'Hareket')+' · '+btn.textContent);
  }
  el('sends').textContent='Oturum '+state.boot+' · Ampul komutu '+state.sends;
  el('log').textContent=message;
}
for(const k of keys){
  const card=el(k);
  card.append(document.querySelector('template').content.cloneNode(true));
  card.querySelector('button').onclick=()=>{
    if(streams.has(k)){
      hub.revoke(k);
      streams.delete(k);buffer.delete(k);
      if(!streams.size)pause();
      render('İzin iptal edildi. İlgili veri akışı durdu ve değer silindi.');
    }else{
      streams.set(k,{send:hub.grant(k),last:null});
      render('Okuma izni verildi. Yeni ölçüm bekleniyor.');
    }
  };
}
function step(mode){
  if(!streams.size)return render('Önce okuma izni ver.');
  hub.advance(1000);
  const messages=[];
  for(const [key,s] of streams){
    const temp=key==='temperature',id=temp?'T1':'M1',seq=(s.last?.seq||0)+1;
    const packet=mode==='repeat'?s.last:mode==='buffer'?buffer.get(key):
      s.send.capture({seq,age:mode==='old'?5000:0,offset:mode==='ahead'?2000:mode==='behind'?-2000:0,
        unit:mode==='unit'?'K':undefined,value:mode==='bad'?999:temp?21+(seq%6)/2:seq%2===1});

    const result=packet?s.send(packet):'empty';
    if(result==='accepted')s.last=packet;
    messages.push(id+' · '+labels[result]);
  }
  render(messages.join(' / '));
}
el('link').onclick=()=>{
  pause();
  const up=!hub.view().online;
  if(!up){
    buffer.clear();
    for(const [key,s] of streams){
      buffer.set(key,s.send.capture({seq:(s.last?.seq||0)+1,value:key==='motion'?true:22}));
    }
    streams.clear();
  }
  hub.link(up);
  render(up?'Yeniden bağlandı. Yeni okuma izni gerekiyor.':'Akış durdu. İzinler kapandı.');
};
for(const mode of ['ahead','behind','buffer','valid','repeat','old','bad','unit'])el(mode).onclick=()=>{pause();step(mode);};
el('auto').onclick=()=>{
  if(timer){pause();return render('Akış duraklatıldı.');}
  if(!streams.size)return render('Önce okuma izni ver.');
  step('valid');
  timer=setInterval(()=>step('valid'),1000);
  el('auto').textContent='Akışı duraklat';
};
el('expire').onclick=()=>{pause();hub.advance(5000);render('Yapay saat 5 saniye ilerledi.');};
function reset(){
  pause();streams.clear();buffer.clear();hub.restart();render('Merkez yeniden başladı. Tüm izinler kapalı.');
}
el('restart').onclick=reset;
addEventListener('pagehide',reset);
render('Başlamak için bir sensöre izin ver.');
})();
