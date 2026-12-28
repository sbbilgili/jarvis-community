(()=>{
'use strict';
const hub=JarvisHubClients.create(),el=id=>document.getElementById(id);
let held=null,current=null;
let last=Math.floor(performance.now());
const sides=['desktop','mobile'].map(id=>{
  const section=el(id);
  section.append(el('client').content.cloneNode(true));
  section.querySelector('h2').textContent=id==='desktop'?'Masaüstü':'Mobil';
  return {client:hub[id],get:key=>section.querySelector('.'+key)};
});
function sync(){
  const now=Math.floor(performance.now());
  hub.advance(now-last);last=now;
}
function bind(button,fn){
  button.onclick=e=>{
    if(!e.isTrusted||document.hidden||button.disabled)return;
    sync();fn();render();
  };
}
// Draw directly to the only display buffer. No stream, file or copy.
function drawRoom(canvas,home){
  const ctx=canvas.getContext('2d');
  function box(x,y,w,h,color){
    ctx.fillStyle=color;ctx.fillRect(x,y,w,h);
  }
  const sky=ctx.createLinearGradient(0,0,0,180);
  sky.addColorStop(0,home?'#eb9771':'#5483be');
  sky.addColorStop(1,home?'#ffe8ab':'#a1ece4');
  box(0,0,480,240,home?'#4b454d':'#33485e');
  box(0,185,480,55,'#233446');
  box(40,28,180,134,'#182735');box(47,35,166,120,sky);
  ctx.fillStyle='#fff0cb';ctx.beginPath();ctx.arc(159,72,19,0,Math.PI*2);ctx.fill();
  for(let i=0;i<8;i++){
    const h=22+(i*37)%51;
    box(47+i*21,155-h,19,h,'#45556e');box(51+i*21,161-h,6,7,'#ffe9bc');
  }
  box(127,35,6,120,'#182735');
  box(246,71,164,6,'#ac866a');
  for(let i=0;i<6;i++)box(256+i*12,47-i*2,10,24+i*2,['#73c6bd','#df9b77','#e8d3ad'][i%3]);
  box(272,144,9,63,'#192836');box(418,144,9,63,'#192836');
  box(258,138,185,10,'#d29b72');
  if(home){
    box(48,153,180,54,'#21646a');box(57,149,76,35,'#47a8a3');
    box(141,149,76,35,'#47a8a3');box(44,183,190,20,'#70c9bb');
    box(378,101,5,37,'#ffe5ae');box(358,89,45,23,'#ffca75');
  }else{
    box(312,90,80,44,'#121e2a');box(317,95,70,34,'#679bac');
    box(348,134,8,4,'#121e2a');
  }
  box(0,213,480,27,'#0e2234');
  ctx.fillStyle='#ccfff4';ctx.font='bold 13px sans-serif';
  ctx.fillText(home?'EV  /  K1':'İŞ  /  K2',15,231);
  ctx.fillText('YAPAY KARE',378,231);
}
function attachCamera({client,get}){
  const canvas=get('camera').querySelector('canvas');
  const request=get('request'),approve=get('approve'),erase=get('erase');
  let key=null,timer,previous='closed';
  bind(request,()=>{key=client.camera.request();});
  bind(approve,()=>{
    if(client.camera.approve(key,true))drawRoom(canvas,client.camera.state().source==='home');
  });
  bind(erase,()=>client.camera.clear());
  canvas.oncontextmenu=e=>e.preventDefault();
  return ()=>{
    const {source,phase,remaining}=client.camera.state();
    const pending=phase==='pending',show=phase==='visible';
    if(!pending)key=null;
    if(previous!==phase){
      clearTimeout(timer);
      if(phase!=='closed')timer=setTimeout(()=>{sync();paintCameras();},remaining);
      if(previous==='visible')canvas.width=canvas.width;
      previous=phase;
    }
    canvas.hidden=!show;
    request.hidden=phase!=='closed';request.disabled=!source;
    approve.hidden=approve.disabled=!pending;
    erase.hidden=erase.disabled=phase==='closed';
    const profile=client.profile();
    get('source').textContent=profile?(profile==='home'?'Ev · K1':'İş · K2')+' · '+(client.cameraSerial()||'Bağlantı bekleniyor'):'Yapay kamera';
    const label=get('indicator');
    label.classList.toggle('active',show);
    const message=phase==='closed'?'Kare kapalı':(show?'Kare açık':'Onay bekliyor')+' · '+Math.ceil(remaining/1000)+' sn';
    if(label.textContent!==message)label.textContent=message;
  };
}
function attachMotion({client,get}){
  const allow=get('motionAllow'),cancel=get('motionCancel');
  const fresh=get('motionNew'),old=get('motionOld'),repeat=get('motionRepeat');
  const status=get('motionStatus'),feedback=get('motionFeedback');
  let lastEvent=null;
  bind(allow,()=>client.motion.grant(true));
  bind(cancel,()=>client.motion.revoke());
  bind(fresh,()=>{
    lastEvent=client.motion.simulate();
    feedback.textContent=client.motion.receive(lastEvent)?'':'Olay reddedildi.';
  });
  bind(old,()=>{
    if(!client.motion.receive(client.motion.simulate(true)))feedback.textContent='Eski olay reddedildi.';
  });
  bind(repeat,()=>{
    if(!client.motion.receive(lastEvent))feedback.textContent='Yinelenen olay reddedildi.';
  });
  return ()=>{
    const {enabled,active,remaining}=client.motion.state();
    if(!enabled){lastEvent=null;feedback.textContent='';}
    allow.hidden=enabled;
    allow.disabled=enabled||!client.cameraSupports('event');
    cancel.hidden=cancel.disabled=!enabled;
    get('motionTrial').hidden=!enabled;
    old.disabled=fresh.disabled=!enabled;
    repeat.disabled=!lastEvent;
    status.classList.toggle('active',active);
    const text=active?'Hareket algılandı · '+Math.ceil(remaining/1000)+' sn':enabled?'Olay bekleniyor':'İzin yok';
    if(status.textContent!==text)status.textContent=text;
  };
}
const cameras=sides.flatMap(side=>[attachCamera(side),attachMotion(side)]);
function paintCameras(){for(const paint of cameras)paint();}
function paint(output,row){
  const text=!row.target.verified?'Kimlik doğrulanmadı':!row.supported?'Desteklenmiyor':row.value??(row.enabled?'Yenileme gerekli':'İzin yok');
  if(output.textContent!==text)output.textContent=text;
}
function clock(){
  paintCameras();
  el('clock').textContent=hub.waiting()?'Kalan '+(hub.remaining()/1000).toFixed(2).replace('.',',')+' sn':'';
}
const labels={lamp:'Durum ve parlaklık',temperature:'Sıcaklık',motion:'Hareket',light:'Işık',meter:'Güç ve enerji'};
let renderedDevices=[];
function renderInventory(){
  const list=el('devices'),entries=hub.inventory();
  if(entries.length&&entries.length===renderedDevices.length&&entries.every((e,i)=>renderedDevices[i]===e))return;
  renderedDevices=entries;
  for(const card of list.children){
    for(const button of card.querySelectorAll('button'))button.onclick=null;
    for(const input of card.querySelectorAll('input'))input.value='';
    card.removeAttribute('data-id');card.replaceChildren();
  }
  list.replaceChildren();
  el('deviceCount').textContent=entries.length?entries.length+' yapay cihaz':'Önce bir profil seç';
  for(const entry of entries){
    const card=document.createElement('div'),title=document.createElement('strong');
    card.dataset.id=entry.id;
    title.textContent=entry.id+' · '+entry.name;
    const meta=document.createElement('small');
    const v=entry.version;
    meta.textContent=entry.zone+' · '+(v==='unknown'?'Sürüm bilinmiyor':'Yazılım '+v+' · Protokol '+v[0]);
    const summary=document.createElement('span');
    const features=entry.kind==='camera'?[['frame','Tek kare'],['event','Hareket olayı']]:[['read',labels[entry.kind]]];
    summary.textContent=features.map(([key,label])=>label+(entry.supports(key)?' destekleniyor':' kapalı')).join(' · ');
    if(features.some(([key])=>!entry.supports(key)))summary.className='limited';
    const controls=document.createElement('div');
    controls.setAttribute('role','group');controls.setAttribute('aria-label',entry.id+' sürüm provası');
    for(const [value,label] of [['2.0','Güncel'],['1.0','Eski'],['3.0','Uyumsuz'],['unknown','Bilinmiyor']]){
      const button=document.createElement('button');
      button.textContent=label;button.dataset.version=value;
      button.setAttribute('aria-pressed',String(value===v));
      button.disabled=value===v;
      bind(button,()=>hub.simulateVersion(entry,value));
      controls.append(button);
    }
    const serial=document.createElement('strong'),swap=document.createElement('button');
    serial.className='serial';serial.textContent=entry.serial;
    swap.className='swap';swap.textContent='Aynı adlı cihazla değiştir';
    bind(swap,()=>hub.replaceDevice(entry));
    card.append(title,meta,serial,summary,controls,swap);
    if(!entry.verified){
      const input=document.createElement('input'),confirm=document.createElement('button');
      const note=document.createElement('small');
      note.setAttribute('role','status');note.textContent='Yeni cihaz · İzinler kilitli';
      input.setAttribute('aria-label',entry.id+' yeni seri numarası');
      input.placeholder='Yukarıdaki SIM kodunu gir';input.autocomplete='off';
      input.spellcheck=false;input.maxLength=24;
      confirm.className='verify';confirm.textContent='Kimliği doğrula';
      bind(confirm,()=>{
        if(!hub.verifyDevice(entry,input.value)){
          input.value='';note.textContent='Seri numarası eşleşmedi. İzinler kilitli.';
        }
      });
      card.append(note,input,confirm);
    }else{
      serial.textContent+=' · Doğrulandı';
    }
    list.append(card);
  }
}
function render(){
  renderInventory();
  clock();
  if(current&&!hub.waiting()){held=current;current=null;}
  // Erase both projections synchronously, even when the peer's notice is held.
  for(const {get} of sides){
    for(const row of get('rows').children){
      row.querySelector('button').onclick=null;
      row.removeAttribute('data-device');row.replaceChildren();
    }
    get('rows').replaceChildren();
  }
  const connected=hub.mobile.online();
  el('delay').disabled=el('silent').disabled=!connected||hub.waiting();
  el('answer').disabled=!current||!hub.waiting();
  el('late').disabled=!held;
  el('status').textContent=hub.timedOut()?'Mobil · Zaman aşımı':hub.waiting()?'Mobil · Yanıt bekleniyor':connected?'Mobil · Bağlı':'Mobil · Çevrimdışı';
  el('link').textContent=connected?'Mobil bağlantıyı kes':'Yeniden bağlan';
  bind(el('link'),()=>hub.linkMobile(!connected));
  for(const {client,get} of sides){
    const waiting=client===hub.mobile&&hub.waiting();
    const profile=client.profile(),notice=client.notice(),rows=client.view();
    get('grants').hidden=!rows.length;
    get('grants').textContent=rows.length?'Okuma izni · '+rows.filter(r=>r.enabled).length+' / '+rows.length:'';
    get('profile').textContent=!client.online()?'Çevrimdışı':profile==='home'?'Ev profili':profile==='work'?'İş profili':'Profil seçilmedi';
    for(const name of ['home','work']){
      get(name).disabled=waiting||!client.online()||profile===name||!!notice;
      get(name).setAttribute('aria-pressed',String(profile===name));
      bind(get(name),()=>client.select(name));
    }
    get('notice').hidden=!notice;
    get('deliver').textContent=notice&&!profile?'Bildirimi teslim et ve profili doğrula':'Bildirimi teslim et';
    get('notice').querySelector('p').textContent=notice&&!profile?
      'Güncel profil bekleniyor. Eski izinler kapalı.':'Bildirim bekliyor. Etkilenen veriler gizlendi.';
    get('deliver').disabled=waiting;
    bind(get('deliver'),()=>client.acknowledge(notice));
    get('refresh').disabled=waiting||!rows.some(r=>r.enabled);
    bind(get('refresh'),()=>{for(const row of rows)if(row.enabled)client.refresh(row.target);});
    for(const row of rows){
      const {target,enabled}=row,article=document.createElement('article');
      article.dataset.device=target.id;
      const box=document.createElement('div'),out=document.createElement('output');
      const zone=document.createElement('small');
      zone.textContent=target.zone+' · '+target.serial;
      box.append(target.id+' · '+target.name,document.createElement('br'),zone,out);
      out.setAttribute('aria-live','off');paint(out,row);
      const button=document.createElement('button');
      button.className=enabled?'cancel':'grant';
      button.textContent=!row.supported?'Kapalı':enabled?'İzni iptal et':'İzin ver';
      button.disabled=!row.supported||(!enabled&&(waiting||!!notice));
      bind(button,()=>{
        if(!enabled)return client.grant(target,true);
        if(!client.revoke(target))return;
        // Only replace a pending simulated reply. Never reset the clock or
        // answer on the user's behalf, including during permanent silence.
        if(current&&hub.waiting()){
          held=current;
          current=hub.challenge();
          el('result').textContent='Cihaz izni iki tarafta kaldırıldı. Kalan süre içinde yeni yanıtı teslim et.';
        }
      });
      article.append(box,button);get('rows').append(article);
    }
  }
  el('count').textContent='Komut · '+hub.diagnostics().sends;
}
bind(el('delay'),()=>{
  current=hub.challenge();
  el('result').textContent='Geçerli yanıt bekleniyor.';
});
bind(el('answer'),()=>{
  const ok=hub.reply(current);
  held=current;current=null;
  el('result').textContent=ok?'Yanıt zamanında geldi. Oturum korundu.':'Yanıt reddedildi. İzinler değişmedi.';
});
bind(el('silent'),()=>{
  const dropped=hub.silence();
  held=held||dropped;
  el('result').textContent='Merkezden yeni yanıt gelmiyor.';
});
bind(el('late'),()=>{
  el('result').textContent=hub.reply(held)?'Yanıt kabul edildi.':'Eski yanıt reddedildi. İzinler değişmedi.';
});
function stop(){current=held=null;el('result').textContent='';hub.restart();render();}
el('restart').onclick=stop;
addEventListener('pagehide',stop);
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape')stop();
  if(e.repeat&&(e.key==='Enter'||e.key===' '))e.preventDefault();
});
render();
setInterval(()=>{
  const online=hub.mobile.online();
  sync();
  clock();
  if(online&&!hub.mobile.online()){
    el('result').textContent='Süre doldu. Mobil değerler ve izinler temizlendi.';
    render();return;
  }
  for(const {client,get} of sides){
    const rows=client.view();
    get('rows').querySelectorAll('output').forEach((out,i)=>paint(out,rows[i]));
  }
},100);
})();
