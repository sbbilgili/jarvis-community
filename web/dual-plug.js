(()=>{
'use strict';
const hub=JarvisSensors.createPlugPair();
let previous=Math.floor(performance.now());
function sync(){
  const now=Math.floor(performance.now());
  hub.advance(now-previous);
  previous=now;
}
const cards=hub.view().meters.map(({target})=>{
  const panel=document.getElementById('panel').content.firstElementChild.cloneNode(true);
  panel.id=target.id;
  const get=key=>panel.querySelector('.'+key);
  const where=target.id+' · '+(target.room==='ground'?'Giriş katı':'Üst kat');
  panel.setAttribute('aria-label',target.name+' '+where);
  get('where').textContent=where;
  get('limit').value=target.id==='P1'?'0,5':'1,6';
  get('dismiss').onclick=e=>{
    if(e.isTrusted)get('notice').hidden=true;
  };
  document.getElementById('cards').append(panel);
  return {get,stream:null,timer:null,shown:null};
});
const kWh=mWh=>(mWh/1000000).toFixed(6).replace('.',',');
const wh=n=>(n/1000).toLocaleString('tr-TR',{maximumFractionDigits:3,useGrouping:false});
function parseLimit(input){
  const match=/^([0-9]{1,9})(?:[,.]([0-9]{1,3}))?$/.exec(input.trim());
  return match?Number(match[1])*1000+Number((match[2]||'').padEnd(3,'0')):0;
}
function render(){
  const {meters,sends,summary}=hub.view();
  const rows=document.getElementById('rows');
  document.getElementById('total').textContent=summary.entries.length?kWh(summary.totalMWh)+' kWh':'—';
  rows.replaceChildren();
  if(!summary.entries.length)rows.textContent='Özete katılan priz yok.';
  for(const {id,ms,mWh,gaps} of summary.entries){
    const row=document.createElement('div');
    row.className='bar';row.id='row'+id;
    const label=document.createElement('span'),amount=document.createElement('strong');
    label.textContent=id+' · '+(ms/1000).toLocaleString('tr-TR')+' sn'+(gaps?' · '+gaps+' boşluk':'');
    amount.textContent=kWh(mWh)+' kWh';
    row.append(label,amount);rows.append(row);
  }
  document.getElementById('commands').textContent='Komut · '+sends;
  meters.forEach(({target,online,enabled,sample,count,warning,limitMWh},i)=>{
    const {get}=cards[i],value=sample?.value;
    get('status').textContent=!online?'Çevrimdışı':enabled?'Okuma izni açık':'Okuma izni kapalı';
    get('power').textContent=value?String(value.watts):'—';
    get('energy').textContent=value?kWh(value.mWh):'—';
    get('count').textContent='Kabul edilen ölçüm · '+count;
    get('limit').disabled=enabled||!online;
    const entry=summary.entries.find(row=>row.id===target.id);
    get('usage').textContent=entry?'Oturum · '+wh(entry.mWh)+' / '+wh(limitMWh)+' Wh':'İzin vermeden önce sınırı düzenleyebilirsin.';
    if(warning!==cards[i].shown){
      cards[i].shown=warning;
      get('notice').hidden=!warning;
      get('warning').textContent=warning?
        target.id+' sınırı aşıldı. İlk aşımda '+wh(warning.measuredMWh)+' Wh ölçüldü.':'';
    }
    get('grant').disabled=enabled||!online;
    get('revoke').disabled=get('reset').disabled=get('skip').disabled=!enabled;
    get('wrong').disabled=!enabled||!meters[1-i].enabled;
    get('link').textContent=online?'Bağlantıyı kes':'Yeniden bağlan';
    for(const action of ['grant','revoke','link','reset','wrong','skip']){
      get(action).onclick=e=>{
        if(!e.isTrusted||document.hidden||e.currentTarget.disabled)return;
        sync();act(i,target,action,online);render();
      };
    }
  });
}
function clear(card,note){
  clearInterval(card.timer);
  card.timer=card.stream=null;
  card.get('note').textContent=note;
}
function act(i,target,action,online){
  const card=cards[i],note=card.get('note');
  if(action==='grant'){
    const limit=parseLimit(card.get('limit').value);
    if(!limit){note.textContent='Sıfırdan büyük bir Wh değeri gir. En fazla üç ondalık basamak kullan.';return;}
    const stream=hub.grant(target,true,limit);
    if(!stream)return;
    card.stream=stream;
    function tick(){
      if(card.stream!==stream)return;
      sync();
      if(stream.deliver(stream.capture())!=='accepted'){
        hub.revoke(target);clear(card,'Okuma durdu.');
      }
      render();
    }
    note.textContent='Yalnız bu priz okunuyor.';
    card.timer=setInterval(tick,1000);tick();
  }else if(action==='revoke'&&hub.revoke(target)){
    clear(card,'İzin iptal edildi. Ölçüm akışı durdu.');
  }else if(action==='link'&&hub.link(target,!online)){
    clear(card,online?'Bağlantı kesildi.':'Bağlandı. Yeni okuma izni gerekiyor.');
  }else if(action==='reset'&&hub.simulateReset(target)){
    clear(card,'Sayaç sıfırlandı. Yeni dönem için tekrar izin ver.');
  }else if(action==='skip'&&card.stream){
    card.stream.capture();
    note.textContent='Ölçüm atlandı. Sonraki örnek yeni başlangıç olacak.';
  }else if(action==='wrong'&&card.stream&&cards[1-i].stream){
    const status=cards[1-i].stream.deliver(card.stream.capture());
    note.textContent=status==='buffer'?'Yanlış hedef reddedildi.':'Hedef kontrolü başarısız.';
  }
}
function stop(){
  hub.restart();
  for(const card of cards)clear(card,'Okuma durdu. Yeni izin gerekiyor.');
  render();
}
addEventListener('pagehide',stop);
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
document.addEventListener('keydown',e=>{if(e.key==='Escape')stop();});
render();
})();
