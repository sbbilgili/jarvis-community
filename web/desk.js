(()=>{
'use strict';
const $=id=>document.getElementById(id),lab=JarvisDesk.create();
const reasons={identity:'Hedef kimlik eşleşmedi.',version:'Yazılım ve protokol uyumsuz.',features:'Yetenek listesi onaylı profille eşleşmedi.'};
const names={status:'Durum',display:'Ekran'},titles={desktop:'Masaüstü',mobile:'Mobil'};
const peers=Object.keys(titles).map(id=>({id,client:lab[id],ticket:null,key:null,delayed:null,late:null,challenge:null}));
let active=peers[0],last=Math.floor(performance.now());
$('sample').value='current';
function phase(s){
  return s.uncertain?'Sonuç belirsiz':s.paired?'Eşleşti':s.owner?'Meşgul':s.held?'Onay bekletildi':s.code?'Onay bekliyor':'Kapalı';
}
function countdown(s){return 'Kalan süre · '+Math.ceil(s.remaining/1000)+' sn';}
let currentView=null,taskTicket=null,taskTimer=null;
const labels={plan:'Günlük plan',report:'Haftalık rapor',plants:'Bitki bakımı'};
function syncList(menu,enabled,source){
  const list=enabled?lab.fixtureList():[];
  if(menu.options.length===list.length+1&&list.every(({id},i)=>menu.options[i+1].value===id))return;
  menu.replaceChildren();
  menu.add(new Option('Görev seç',''));
  for(const {slot,id} of list)menu.add(new Option(labels[slot]+(source?' · '+id:''),id));
}
let idleTimer=null,input=null,cycle=null,expiryTimer=null;
function showIdle(s){
  const label=s.idleRemaining?Math.ceil(s.idleRemaining/1000)+' sn':s.idle?'Etkin':'Kapalı';
  if($('idleTime').textContent!==label)$('idleTime').textContent=label;
}
function paintTask(){
  const s=active.client.state(),view=active.client.taskView(active.key);
  const control=s.paired&&s.features.includes('display');
  const allowed=control&&!s.locked;
  $('privacy').hidden=!control&&!s.locked;
  $('privacyState').textContent=s.locked?'Gizlilik kilidi etkin':'Gizlilik kilidi devre dışı';
  $('lockDesk').disabled=!allowed;
  $('idleToggle').disabled=!allowed;
  $('idleToggle').textContent=s.idle?'Devre dışı bırak':'Etkinleştir';
  $('idleToggle').setAttribute('aria-pressed',String(s.idle));
  $('renew').disabled=!allowed||!s.idle;
  showIdle(s);
  clearTimeout(idleTimer);
  if(s.idleRemaining)idleTimer=setTimeout(tick,s.idleRemaining);
  if(!s.sleeping)cycle=null;
  $('sleepDesk').disabled=!control||s.sleeping;
  $('wakeDesk').disabled=!control||!s.sleeping;
  $('unlockDesk').disabled=!control||!s.locked||s.sleeping;
  if(s.sleeping)$('privacyState').textContent='Uykuda · Gizlilik kilidi etkin';
  const summary=view?.summary??null;
  syncList($('chooseTask'),allowed,false);
  syncList($('sourceId'),!s.online,true);
  $('offlineSource').hidden=s.online;
  $('replaceOffline').disabled=s.online||!$('sourceId').value;
  if(s.online)$('sourceResult').textContent='';
  $('tasks').hidden=!allowed;
  $('chooseTask').disabled=!allowed;
  $('chooseTask').value=view?.id??'';
  $('taskShow').disabled=!view||!!summary;
  currentView=view;
  $('editTask').disabled=$('deleteTask').disabled=$('taskErase').disabled=!view;
  if(!view||summary)taskTicket=null;
  $('summary').textContent=summary??'';
  $('summary').hidden=!summary;
  $('screen').classList.toggle('hasTask',!!summary);
  $('taskState').textContent=!view?'Görev seçilmedi':summary?'Özet açık':'Onay bekliyor · '+view.id;
  $('taskTime').textContent=view?Math.ceil(view.remaining/1000)+' sn':'';
  clearTimeout(taskTimer);
  if(view)taskTimer=setTimeout(()=>{tick();paintTask();},view.remaining);
}
function paint(message){
  const s=active.client.state(),blocked=s.check!=='ok';
  for(const peer of peers){
    const v=peer.client.state();
    if(!v.remaining&&!v.uncertain)peer.ticket=null;
    if(!v.uncertain||!v.remaining)peer.challenge=null;
    if(!v.paired)peer.key=null;
    $(peer.id).setAttribute('aria-pressed',String(peer===active));
    $(peer.id+'State').textContent=phase(v);
  }
  paintTask();
  // A challenge may start between two 100 ms refreshes after wake.
  clearTimeout(expiryTimer);
  const expiry=s.remaining||s.readingRemaining;
  if(expiry)expiryTimer=setTimeout(tick,expiry);
  $('input').value='';
  $('owner').textContent=s.owner?'Desk sahibi · '+titles[s.owner]:'Sahip yok';
  $('both').disabled=blocked||!s.online||!!s.owner||peers.some(p=>p.ticket);
  document.body.classList.toggle('off',!s.online||blocked);
  $('connection').textContent=s.online?'Bağlı':'Çevrimdışı';
  $('targetId').textContent=s.serial;
  $('deskTarget').value=s.serial;
  $('code').textContent=s.code||(s.online?lab.profile($('sample').value).serial:'—');
  $('hint').textContent=s.remaining?countdown(s):!s.online?'Bağlantı yok':blocked?'Erişim kilitli':s.owner?titles[s.owner]+' eşleşti':'Yapay kimlik';
  if(s.locked&&!s.remaining)$('hint').textContent=s.sleeping?'Uykuda':'Gizlilik kilidi etkin';
  $('boot').textContent='Açılış · '+s.boot;
  $('link').textContent=s.online?'Bağlantıyı kes':'Yeniden bağla';
  $('check').textContent=blocked?'Reddedildi':s.protocol===1?'Sınırlı':'Uyumlu';
  $('check').classList.toggle('bad',blocked);
  $('version').textContent=s.firmware+' / '+s.protocol;
  $('features').textContent=s.features.map(f=>names[f]).join(' · ')||'Yok';
  $('phase').textContent=phase(s);
  $('message').textContent=message||reasons[s.check]||(!s.online?'Oturum temizlendi. Elle yeniden bağlan.':
    s.uncertain?(s.code?'Yeni kodla mevcut eşleşmeyi doğrula.':'Yanıt alınamadı. Okuma kapalı. Yeniden doğrula veya eşleşmeyi iptal et.'):
    s.paired?'Yalnızca bu istemci izinli.':s.owner?'Bu istemcinin okuma izni yok.':
    s.held?'Onay henüz teslim edilmedi. İlk süre işlemeye devam ediyor.':
    s.code?'Seçili istemcinin kodunu 30 saniye içinde gir. Yanlış giriş yalnız bu isteği iptal eder.':
    'Seçili istemci için yeni bir kod oluşturabilirsin.');
  $('begin').disabled=blocked||!s.online||!!s.remaining||!!s.owner;
  $('begin').hidden=!!s.remaining||!!s.owner;
  $('form').hidden=!s.code;
  $('confirm').disabled=!s.code;
  $('confirm').textContent=s.uncertain?'Mevcut eşleşmeyi doğrula':'Kodu doğrula ve eşleştir';
  $('hold').hidden=$('lose').hidden=s.uncertain;
  $('hold').disabled=$('lose').disabled=!s.code||s.uncertain;
  $('recover').hidden=!s.uncertain||!!s.code;
  $('late').hidden=!active.late;
  $('phase').classList.toggle('uncertain',s.uncertain);
  $('deliver').hidden=!active.delayed;
  $('cancel').hidden=!s.paired&&!s.remaining&&!s.uncertain;
  $('cancel').textContent=s.paired?'Eşleştirmeyi kaldır':'İptal et';
  $('reads').hidden=!s.paired||s.locked;
  for(const f of Object.keys(names))$(f).disabled=s.locked||!s.paired||!s.features.includes(f);
  $('reading').textContent=s.reading==='status'?'Yapay cihaz hazır · Mikrofon kapalı':s.reading==='display'?'Yapay ekran · 320 × 240':'';
}
function tick(){
  const now=Math.floor(performance.now()),before=active.client.state();
  lab.advance(now-last);last=now;
  const after=active.client.state();
  if(!before.locked&&after.locked){
    input=null;
    paint('Hareketsizlik nedeniyle kilitlendi. Seçim ve izin silindi.');
    return;
  }
  showIdle(after);
  const view=active.client.taskView(active.key);
  if(view){
    const time=Math.ceil(view.remaining/1000)+' sn';
    if($('taskTime').textContent!==time)$('taskTime').textContent=time;
  }else if(taskTicket||!$('summary').hidden)paintTask();
  if(before.remaining&&!after.remaining)paint('Kodun süresi doldu. Yeni kod oluştur.');
  else if(before.reading!==after.reading)paint();
  else if(after.remaining)$('hint').textContent=countdown(after);
  for(const peer of peers)if(peer!==active&&peer.ticket&&!peer.client.state().uncertain&&!peer.client.state().remaining){
    peer.ticket=null;$(peer.id+'State').textContent=phase(peer.client.state());
    $('both').disabled=!!after.remaining||!!after.owner||!after.online||after.check!=='ok';
  }
}
// Capture before activation. A delayed click alone cannot mint an unlock.
for(const type of ['pointerdown','keydown'])document.addEventListener(type,e=>{
  if(!e.isTrusted||document.hidden||e.repeat)return;
  input=null;
  const target=e.target.closest('#privacy button,#tasks button,#chooseTask,#reads button');
  if(!target||target.disabled||target.closest('[hidden]'))return;
  const keyboard=type==='keydown';
  if(keyboard&&!['Enter',' ','ArrowUp','ArrowDown','Home','End'].includes(e.key))return;
  if(!keyboard&&(!e.isPrimary||e.button!==0))return;
  tick();
  if(target.disabled||target.closest('[hidden]'))return;
  const token=active.client.beginInput(active.key,keyboard?'keyboard':'pointer');
  if(!token)return;
  if(['unlockDesk','idleToggle'].includes(target.id))input={target,token};
  else if(active.client.renew(active.key,token))paintTask();
},true);
function bind(id,action,event='click'){
  $(id).addEventListener(event,e=>{
    if(!e.isTrusted||document.hidden)return;
    tick();
    if($(id).disabled||$(id).closest('[hidden]'))return;
    const token=input?.target===$(id)?input.token:null;
    input=null;
    const message=action(token);
    paint(message);
    if((id==='begin'||id==='both'||id==='recover')&&active.ticket)$('input').focus();
  });
}
for(const peer of peers)bind(peer.id,()=>{
  if(peer!==active)active.client.eraseTask(active.key);
  active=peer;
});
function scrub(){
  input=currentView=taskTicket=null;
  clearTimeout(idleTimer);clearTimeout(taskTimer);
  $('summary').hidden=true;
  $('summary').textContent='';
  $('screen').classList.remove('hasTask');
}
bind('sleepDesk',()=>{
  cycle=active.client.sleep(active.key);
  if(cycle){scrub();return 'Uykuya alındı. Seçim ve izin silindi.';}
});
bind('wakeDesk',()=>{
  if(active.client.wake(active.key,cycle)){
    scrub();
    return 'Desk uyandı. Kilidi açıp yeniden seçim ve onay ver.';
  }
});
bind('lockDesk',()=>{
  if(active.client.lockDesk(active.key))return 'Kilit etkin. Seçim, izin ve özet temizlendi.';
});
bind('idleToggle',token=>{
  active.client.setIdle(active.key,!active.client.state().idle,token);
});
bind('renew',()=>{});
bind('unlockDesk',token=>{
  if(active.client.unlockDesk(active.key,true,token))return 'Kilit açıldı. Görevi yeniden seçip izin ver.';
});
bind('chooseTask',()=>{
  taskTicket=active.client.selectTask(active.key,$('chooseTask').value);
},'change');
for(const action of ['edit','delete'])bind(action+'Task',()=>{
  if(!active.client.changeFixture(active.key,currentView,action))return;
  return action==='delete'?'Yapay görev silindi. Başka bir görev seçip izin ver.':
    'Görev değişti. Güncel özeti görmek için yeniden seçip izin ver.';
});
bind('taskShow',()=>{active.client.showTask(active.key,taskTicket,true);});
bind('taskErase',()=>{active.client.eraseTask(active.key);});
bind('deskTarget',()=>{
  if(!lab.switchDesk($('deskTarget').value))return;
  scrub();
  cycle=null;
  for(const peer of peers)peer.key=peer.ticket=peer.challenge=peer.delayed=peer.late=null;
  $('sourceResult').textContent='';
  $('sample').value='current';
  return 'Cihaz değişti. Kimliği kontrol edip yeni kodla eşleş. Kilidi açtıktan sonra görevi yeniden seçip izin ver.';
},'change');
bind('sample',()=>{lab.configure(lab.profile($('sample').value));},'change');
bind('sourceId',()=>{$('sourceResult').textContent='';},'change');
bind('replaceOffline',()=>{
  const old=$('sourceId').value,next=lab.replaceOffline(old);
  if(!next)return;
  $('sourceResult').textContent=old+' → '+next+' · Yeni seçim ve izin gerekiyor.';
});
bind('link',()=>{lab.link(!lab.state().online);});
bind('restart',()=>{lab.restart();});
bind('both',()=>{for(const peer of peers)peer.ticket=peer.client.begin();});
bind('begin',()=>{active.ticket=active.client.begin();});
bind('lose',()=>{
  const approval=active.client.prepare(active.ticket,$('input').value,true);
  if(!approval)return 'Kod eşleşmedi. İstek iptal edildi.';
  active.late=active.client.loseResponse(approval);
});
bind('late',()=>{
  const received=active.client.receive(active.late);
  active.late=null;
  if(!received)return 'Geç yanıt reddedildi. Erişim değişmedi.';
  active.key=received;
});
bind('recover',()=>{active.challenge=active.client.recover(active.ticket);});
bind('confirm',()=>{
  if(active.challenge){
    active.key=active.client.verify(active.challenge,$('input').value,true);
    if(!active.key)return 'Doğrulama başarısız. Okuma kapalı. Yeni kod iste.';
    return;
  }
  active.key=active.client.confirm(active.ticket,$('input').value,true);
  if(!active.key)return 'Kod eşleşmedi. İstek iptal edildi.';
});
bind('hold',()=>{
  active.delayed=active.client.prepare(active.ticket,$('input').value,true);
  if(!active.delayed)return 'Kod eşleşmedi. İstek iptal edildi.';
});
bind('deliver',()=>{
  const key=active.client.deliver(active.delayed);
  active.delayed=null;
  if(!key)return 'Geç onay reddedildi. İzinler değişmedi.';
  active.key=key;
});
bind('cancel',()=>{active.client.cancel(active.key||active.ticket);});
for(const f of Object.keys(names))bind(f,()=>{active.client.inspect(active.key,f,true);});
function freezeDisplay(){
  lab.freezeDisplay();
  scrub();
  paint();
}
document.addEventListener('freeze',freezeDisplay);
document.addEventListener('resume',freezeDisplay);
function stop(){scrub();lab.clear();for(const peer of peers)peer.delayed=peer.late=null;paint();}
addEventListener('pagehide',stop);
$('dualMode').addEventListener('click',e=>{if(e.isTrusted&&!document.hidden&&$('dual').hidden)stop();});
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape')stop();
  if(e.repeat&&(e.key==='Enter'||e.key===' '))e.preventDefault();
});
paint();setInterval(tick,100);
})();

// Dual-device rehearsal uses the same Desk state machine for both cards.
(()=>{
'use strict';
const $=id=>document.getElementById(id),hub=JarvisDesk.createDual('home');
$('userProfile').value='home';
const profileNames={home:'Kişisel',work:'İş',shared:'Ortak'};
let last=Math.floor(performance.now()),timer=null;
function advance(){
  const now=Math.floor(performance.now());
  hub.advance(now-last);last=now;
}
let delayed=null,late=null;
let preview=null,armedSwap=null,armedButton=null,unanswered=null,readKeys=null,notice='';
const cards=hub.endpoints.map(device=>{
  const el=$('deviceCard').content.firstElementChild.cloneNode(true);
  const serial=device.state().serial;
  el.id=serial;
  el.setAttribute('aria-label','Jarvis Desk '+serial);
  $('dualGrid').append(el);
  const part=name=>el.querySelector('[data-part="'+name+'"]');
  part('serial').textContent=serial;
  let key=null,request=null,ticket=null,cycle=null,view=null,armed=null;
  function render(){
    const s=device.state();
    if(!s.paired)key=null;
    if(!s.code){request=null;part('input').value='';}
    if(!s.sleeping)cycle=null;
    view=device.taskView(key);
    const summary=view?.summary??'';
    if(!view||summary)ticket=armed=null;
    const ready=s.active&&s.paired&&!s.locked;
    part('serial').textContent=(s.unverified?'Doğrulanmadı':profileNames[s.profile])+' · '+serial;
    const options=part('choose'),list=device.taskList(key);
    if(options.length!==list.length+1||list.some((item,i)=>options.options[i+1].value!==item.id)){
      options.replaceChildren(new Option('Görev seç',''));
      for(const item of list)options.add(new Option(item.label,item.id));
    }
    if(!s.active||!s.paired)unlockInput=null;
    part('connection').textContent=!s.online?'Çevrimdışı':s.paired?'Bağlı · Eşleşti':'Bağlı · Eşleşmedi';
    part('state').textContent=s.unverified?'Görevler kapalı':!s.active&&s.paired?'Profil etkin değil':s.sleeping?'Uykuda':s.locked&&s.paired?'Kilitli':s.code?'Kod bekleniyor':
      summary?'Özet açık':view?'Onay bekliyor':s.paired?'Görev seçilmedi':'';
    part('code').textContent=s.code||'';
    part('code').hidden=!s.code;
    part('summary').textContent=summary;
    part('summary').hidden=!summary;
    el.classList.toggle('showing',!!summary);
    part('form').hidden=!s.code;
    part('begin').hidden=!!s.code||s.paired||!s.online;
    part('tasks').hidden=!ready;
    part('choose').value=view?.id??'';
    part('show').disabled=!ticket;
    part('erase').disabled=!view;
    part('link').textContent=s.online?'Bağlantıyı kes':'Yeniden bağla';
    part('cancel').hidden=!s.paired&&!s.code;
    part('cancel').textContent=s.paired?'Eşleşmeyi kaldır':'Vazgeç';
    part('power').hidden=!s.active||!s.paired;
    part('power').textContent=s.sleeping?'Uyandır':s.locked?'Kilidi aç':'Uykuya al';
    return view?.remaining||s.remaining;
  }
  function on(name,fn,event='click'){
    const node=part(name);
    node.addEventListener(event,e=>{
      if(!e.isTrusted||document.hidden||node.disabled||node.closest('[hidden]'))return;
      advance();
      fn();
      paint();
    });
  }
  on('begin',()=>{request=device.begin();});
  on('confirm',()=>{key=device.confirm(request,part('input').value,true);});
  on('cancel',()=>device.cancel(key||request));
  on('link',()=>device.link(!device.state().online));
  let unlockInput=null;
  for(const type of ['pointerdown','keydown'])part('power').addEventListener(type,e=>{
    if(!e.isTrusted||e.repeat||document.hidden)return;
    if(type==='keydown'?!['Enter',' '].includes(e.key):e.button!==0)return;
    advance();
    const s=device.state();
    unlockInput=s.locked&&!s.sleeping?device.beginInput(key,type==='keydown'?'keyboard':'pointer'):null;
  });
  on('power',()=>{
    const s=device.state();
    if(s.sleeping)device.wake(key,cycle);
    else if(s.locked)device.unlockDesk(key,true,unlockInput);
    else cycle=device.sleep(key);
    unlockInput=null;
  });
  on('choose',()=>{
    armed=null;
    ticket=device.selectTask(key,part('choose').value);
  },'change');
  on('erase',()=>device.eraseTask(key,view));
  for(const type of ['pointerdown','keydown'])part('show').addEventListener(type,e=>{
    if(!e.isTrusted||e.repeat||document.hidden)return;
    if(type==='keydown'?!['Enter',' '].includes(e.key):e.button!==0)return;
    armed=ticket;
  });
  on('show',()=>{
    if(armed&&armed===ticket)device.showTask(key,armed,true);
    armed=null;
  });
  return {render,key:()=>key};
});
function paint(){
  clearTimeout(timer);
  const deadlines=cards.map(card=>card.render()).filter(ms=>ms>0);
  const states=hub.endpoints.map(d=>d.state());
  const remaining=hub.swapRemaining();
  if(preview&&!remaining){
    preview=armedSwap=null;
    notice='İşlem kesildi veya süresi doldu. Eşleşmeler değişmedi.';
  }
  const shared=states[0].profile==='shared';
  $('swapPanel').hidden=shared;
  const unknown=states.some(s=>s.unverified);
  $('userProfile').disabled=unknown;
  $('singleMode').disabled=unknown;
  $('profileHint').hidden=unknown;
  if(unknown){
    for(const name of ['home','work'])$('userProfile').querySelector('option[value="'+name+'"]').textContent=profileNames[name];
  }
  if(!shared&&!unknown)for(const s of states){
    $('userProfile').querySelector('option[value="'+s.profile+'"]').textContent=profileNames[s.profile]+' · '+s.serial;
  }
  const ready=states.every(s=>s.paired&&s.online&&!s.sleeping);
  $('swapStart').disabled=unknown||!!preview||!ready;
  $('recovery').hidden=!unknown;
  if(!unknown)$('reportCase').selectedIndex=0;
  const problem=hub.lastProblem();
  const reasons={timeout:'doğrulama süresi doldu',missing:'sonuç eksik',stale:'işlem eski',different:'profil farklı',foreign:'cihaz kimliği farklı'};
  $('reportWarning').hidden=!problem;
  $('reportWarning').textContent=problem?
    'Son kontrol · '+problem.serial+' · '+reasons[problem.reason]+'. Görevler kilitli. Güncel yanıtlarla iki cihazı yeniden doğrulayın.':'';
  $('appliedCount').textContent=unknown?'Simülasyonda uygulanan değişiklik sayısı · '+hub.appliedCount():'';

  $('centreStatus').textContent=unknown?'Merkez · Açılış '+states[0].centreBoot+' · Yeni eşleşme '+states.filter(s=>s.paired).length+'/2':'';
  const wait=hub.checkRemaining();
  if(wait)deadlines.push(wait);
  if(delayed&&!wait&&problem?.reason==='timeout')late=delayed;
  if(!unknown||!ready||!wait)delayed=null;
  if(!unknown)late=null;
  $('lateReply').hidden=!late;
  $('waitFor').disabled=!!delayed;
  $('holdCheck').disabled=!ready||!!delayed;
  $('delayInfo').textContent=delayed?
    (delayed.length===1?'Bir yanıt geldi. Diğeri bekleniyor. 15 saniye dolunca iki oturum da kapanır.':
    'İki yanıt bekliyor. 15 saniye içinde yeni kontrol başlatabilirsiniz.') :'';
  $('verifySwap').hidden=!unknown;
  $('verifySwap').disabled=!unknown||!ready;
  if(!unknown||!ready)readKeys=null;
  $('swapPreview').hidden=!preview;
  $('swapInfo').textContent=unknown?
    (ready?'Sonuç belirsiz. İşlemi tekrarlamadan iki eşleşmeyi kontrol edin.':
    'Yanıt alınamadı. Görevler kapalı. İki cihazı yeni kodlarla eşleştirip sonucu kontrol edin.'):
    preview?'15 saniye içinde onaylayın. Görev erişimi durduruldu.':
    notice||(ready?'İki cihazın profilini birlikte değiştirebilirsiniz.':'İki cihaz da eşleşmiş, bağlı ve uyanık olmalı.');
  for(const [i,id] of ['swapA','swapB'].entries()){
    const item=preview?.[i];
    $(id).textContent=item?item.serial+' · '+profileNames[item.from]+' → '+profileNames[item.to]:'';
  }
  if(remaining)deadlines.push(remaining);
  if(deadlines.length)timer=setTimeout(()=>{advance();paint();},Math.min(...deadlines));
}
$('reportCase').addEventListener('change',e=>{
  if(!e.isTrusted||document.hidden||$('dual').hidden||!unanswered)return;
  advance();
  armedButton=armedSwap=readKeys=null;
  hub.simulateReport(...e.target.value.split('/'));
  paint();
});
$('restartCenter').addEventListener('click',e=>{
  if(!e.isTrusted||document.hidden||$('dual').hidden||!unanswered)return;
  advance();
  preview=armedButton=armedSwap=readKeys=null;
  late=delayed=null;
  unanswered=hub.restartCenter();
  notice='';
  paint();
});
$('swapStart').addEventListener('click',e=>{
  if(!e.isTrusted||document.hidden||$('dual').hidden||preview)return;
  advance();
  preview=hub.previewSwap(...cards.map(c=>c.key()));
  notice='';armedSwap=null;
  paint();
});
for(const id of ['swapConfirm','loseSwap','verifySwap','holdCheck'])for(const type of ['pointerdown','keydown'])$(id).addEventListener(type,e=>{
  if(!e.isTrusted||e.repeat||document.hidden)return;
  if(type==='keydown'?!['Enter',' '].includes(e.key):e.button!==0)return;
  readKeys=(id==='verifySwap'||id==='holdCheck')?cards.map(c=>c.key()):null;
  armedButton=id;
  armedSwap=(id==='verifySwap'||id==='holdCheck')?unanswered:preview;
});
$('holdCheck').addEventListener('click',e=>{
  if(!e.isTrusted||document.hidden||$('dual').hidden||delayed||!unanswered||armedButton!=='holdCheck'||armedSwap!==unanswered)return;
  advance();
  const tokens=readKeys&&hub.startCheck(unanswered,...readKeys,true);
  if(tokens){
    late=null;
    const target=$('waitFor').value;
    delayed=tokens;
    if(target==='0'||target==='1'){
      const i=Number(target);
      hub.receiveCheck(tokens[1-i]);
      delayed=[tokens[i]];
    }
  }
  armedButton=armedSwap=readKeys=null;
  paint();
});
$('lateReply').addEventListener('click',e=>{
  if(!e.isTrusted||document.hidden||$('dual').hidden||!late||!unanswered)return;
  advance();
  for(const token of late)hub.receiveCheck(token);
  late=null;
  paint();
  $('delayInfo').textContent='Geç yanıt dikkate alınmadı. Görevler kilitli.';
});
$('verifySwap').addEventListener('click',e=>{
  if(!e.isTrusted||document.hidden||$('dual').hidden||!unanswered||armedButton!=='verifySwap'||armedSwap!==unanswered)return;
  advance();
  armedButton=armedSwap=null;
  const keys=readKeys;
  readKeys=null;
  const prior=delayed;
  delayed=null;
  if(keys&&hub.verifySwap(unanswered,...keys,true)){
    unanswered=null;
    notice=(prior?.length===1?'Önceki yanıt yok sayıldı. ':prior?'Güncel kontrol tamamlandı. İki eski yanıt yok sayıldı. ':'')+'İki eşleşme doğrulandı. Kilidi açıp görevi yeniden seçin ve izin verin.';
  }
  if(prior)for(const token of prior)hub.receiveCheck(token);
  paint();
});
for(const id of ['swapAbort','swapConfirm','loseSwap'])$(id).addEventListener('click',e=>{
  if(!e.isTrusted||document.hidden||!preview||$('dual').hidden)return;
  advance();
  const yes=id!=='swapAbort';
  if(yes&&(armedSwap!==preview||armedButton!==id))return;
  let changed=false;
  if(id==='loseSwap'){
    hub.loseSwapResponse(preview,true);
    if(hub.endpoints[0].state().unverified)unanswered=preview;
  }else changed=hub.finishSwap(preview,yes);
  preview=armedSwap=armedButton=null;
  notice=changed?'Eşleşmeler değişti. İki cihaz için yeni kod oluşturun.':'Eşleşmeler değişmedi. Görev erişimi kilitli.';
  paint();
});
$('userProfile').addEventListener('change',e=>{
  if(!e.isTrusted||document.hidden||$('dual').hidden)return;
  advance();
  if(!hub.switchProfile(e.target.value))return;
  notice='';
  $('profileHint').textContent=e.target.value==='shared'?
    'Ortak deneme için iki cihazı yeniden eşleştir. Yalnız izin verilen ekranda özet görünür.':
    'Yalnız etkin profilin görevleri açılır. Eşleşmiş cihazda kilidi açıp yeniden seçim ve onay ver.';
  paint();
});
function reset(){
  armedSwap=armedButton=preview=readKeys=late=delayed=null;
  hub.clear();
  notice='';
  paint();
}
$('endSessions').addEventListener('click',e=>{
  if(!e.isTrusted||document.hidden||$('dual').hidden)return;
  advance();
  reset();
  notice='İki oturum kapandı. Görevler ve izinler temizlendi. Uygulanan değişiklik sayısı · '+hub.appliedCount();
  paint();
});
for(const mode of ['single','dual'])$(mode+'Mode').addEventListener('click',e=>{
  if(!e.isTrusted||document.hidden||!$(mode).hidden)return;
  reset();
  for(const name of ['single','dual']){
    $(name).hidden=name!==mode;
    $(name+'Mode').setAttribute('aria-pressed',String(name===mode));
  }
});
addEventListener('pagehide',reset);
document.addEventListener('freeze',reset);
document.addEventListener('visibilitychange',()=>{if(document.hidden)reset();});
document.addEventListener('keydown',e=>{if(e.key==='Escape')reset();});
paint();
})();
