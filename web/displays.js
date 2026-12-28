(()=>{
  'use strict';
  const hub=createDisplays('home'),el=id=>document.getElementById(id),target=el('target'),task=el('task');
  let timer,last=Math.floor(performance.now()),grant=null,armed=null;
  let delayed=[],noticeResult=null;
  const cards=new Map(),forgetInputs=[];
  const clients=['desktop','mobile'];
  let targetClient=null,held={},previous=null,transferNote=null;
  function flush(){
    held={};previous=null;
    el('result').textContent='';
  }
  function sync(){
    const now=Math.floor(performance.now());
    hub.advance(now-last);last=now;
  }
  function reset(){
    for(const forget of forgetInputs)forget();
    targetClient=grant=armed=null;target.value=task.value='';hub.clear();flush();
  }
  function on(node,fn,event='click'){
    node.addEventListener(event,e=>{
      if(!e.isTrusted||document.hidden||node.disabled||node.closest('[hidden]'))return;
      sync();fn();paint();
    });
  }
  for(const [id,name,serial] of [['desk','Desk','SIM-D01'],['pocket','Pocket','SIM-P01'],['watch','Watch','SIM-W01'],['field','Field','SIM-F01']]){
    const card=el('card').content.firstElementChild.cloneNode(true);
    card.id=id;el('cards').append(card);
    const part=k=>card.querySelector('.'+k);
    cards.set(id,part);
    part('name').textContent=name;part('serial').textContent=serial;
    part('input').setAttribute('aria-label',name+' eşleştirme kodu');
    on(part('begin'),()=>hub.begin(id));
    on(part('pair'),()=>hub.pair(id,part('input').value,true));
    for(const action of ['lock','sleep','disconnect'])on(part(action),()=>{
      hub.interrupt(id,action);
      if(target.value===id)reset();
    });
    on(part('resume'),()=>hub.resume(id,true));
  }
  function paint(){
    clearTimeout(timer);
    const s=hub.status(),times=[s.remaining];
    el('profile').value=hub.profile();
    el('cards').classList.toggle('split',hub.profile()!=='shared');
    for(const [id,part] of cards){
      const d=hub.state(id);
      el(id).hidden=!d;
      if(!d){
        part('status').textContent='Diğer profil';
        for(const k of ['code','summary'])part(k).textContent='';
        part('input').value='';
        for(const k of ['form','begin','resume','lock','sleep','disconnect'])part(k).hidden=true;
        target.querySelector('[value="'+id+'"]').disabled=true;
        continue;
      }
      times.push(d.codeTime);
      part('status').textContent=!d.online?'Çevrimdışı':!d.paired?'Eşleşmedi':d.sleeping?'Uykuda':d.locked?'Kilitli':'Eşleşti';
      const summary=hub.summary(id)||'';
      // Repainting controls must not reinsert a still-visible summary.
      if(part('summary').textContent!==summary)part('summary').textContent=summary;
      part('code').textContent=d.code||'';
      part('form').hidden=!d.code;
      if(!d.code)part('input').value='';
      part('begin').hidden=!d.online||d.paired||!!d.code;
      part('resume').hidden=d.online&&(!d.paired||!d.locked);
      part('resume').textContent=!d.online?'Yeniden bağla':d.sleeping?'Uyandır':'Kilidi aç';
      part('disconnect').hidden=!d.online;
      part('lock').hidden=part('sleep').hidden=!hub.active(id);
      target.querySelector('[value="'+id+'"]').disabled=!hub.active(id);
    }
    if((grant&&!s.pending)||(!s.target&&task.value)||(target.value&&!hub.active(target.value)))reset();
    const loss=hub.recovery(),mobile=hub.clients.mobile.view();
    el('reverse').disabled=!mobile||delayed.length!==2;
    el('noticeResult').textContent=noticeResult||(delayed.length?
      (mobile?'İki eski bildirim bekliyor. Önce profil, sonra bağlantı bildirimini deneyin.':
      'Bağlantı ve profil bildirimleri bekletildi. Masaüstünde profili değiştirip mobili bağlayın.'):
      'Ters sıra denemesi için mobili çevrimdışı yapın.');
    el('mobileLink').textContent=mobile?'Mobili çevrimdışı yap':'Mobili yeniden bağla';
    el('mobileStatus').textContent=mobile?({home:'Kişisel',work:'İş',shared:'Ortak'})[mobile.profile]+' · Bağlı':'Çevrimdışı';
    el('mobileView').textContent=!mobile?'Mobil oturum kapalı. Masaüstünde profil değiştirebilirsiniz.':
      mobile.takeover?'Devir isteği bekliyor.':
      mobile.pending?'Onay bekliyor · '+cards.get(mobile.target)('name').textContent+' · '+hub.tasks().find(([id])=>id===mobile.task)[1]:
      mobile.target?'İzin kullanıldı.':'Yeni hedef ve görev seçin.';
    el('mobileShow').disabled=!mobile?.pending||!!held.mobile;

    el('boot').textContent='Merkez · Açılış '+hub.boot();
    target.disabled=!!loss||![...cards.keys()].some(hub.active);
    task.disabled=!!loss||!target.value;
    el('takeOver').hidden=!loss;
    el('takeOver').textContent=loss?.next==='mobile'?'Mobilde devral':'Masaüstünde devral';
    for(const id of ['loseDesktop','loseMobile']){
      el(id).hidden=!!loss;
      el(id).disabled=!mobile?.pending||!!held.desktop||!!held.mobile;
    }
    el('lossInfo').textContent=loss?
      'Yanıt alınamadı. Sonuç belirsiz. Devralma ekranı temizler, gösterimi tekrarlamaz.':
      transferNote||'Hedef ve görev seçin. Aşağıdaki düğmeler tek gösterime izin verir ve yanıt kaybını simüle eder.';
    el('show').disabled=!s.pending;
    el('cancel').disabled=!target.value;
    el('note').textContent=s.pending?'Seçiminizi 15 saniye içinde onaylayın.':s.target?
      'Özet yalnız seçilen ekranda. İzin kullanıldı.':'Yeni gösterim için hedef ve görev seçip açıkça onaylayın.';
    for(const name of clients){
      el(name).disabled=!mobile?.pending||[...cards.keys()].filter(hub.active).length<2||held[name]?.grant===grant;
      el(name+'State').textContent=held[name]?
        held[name].label+(held[name].grant===grant?' · Güncel':' · Eski'):'Onay yok';
    }
    el('race').disabled=!held.desktop||!held.mobile;
    el('replay').disabled=!previous;
    el('count').textContent='Toplam gösterim · '+hub.displayCount();
    const deadlines=times.filter(t=>t>0);
    if(deadlines.length)timer=setTimeout(()=>{sync();paint();},Math.min(...deadlines));
  }
  function refreshTasks(){
    task.replaceChildren(new Option('Görev seç',''));
    for(const [id,label] of hub.tasks())task.add(new Option(label,id));
  }
  on(el('profile'),()=>{
    if(!hub.switchProfile(el('profile').value))return;
    transferNote=null;
    reset();refreshTasks();
  },'change');
  on(target,()=>{targetClient=hub.mobileOnline()?hub.clients.mobile:hub.clients.desktop;transferNote=null;hub.clear();grant=armed=null;task.value='';},'change');
  on(task,()=>{armed=null;grant=hub.select(target.value,task.value,targetClient);},'change');
  for(const type of ['keydown','pointerdown'])el('show').addEventListener(type,e=>{
    if(e.isTrusted&&!e.repeat&&(type==='keydown'?['Enter',' '].includes(e.key):e.button===0))armed=grant;
  });
  on(el('show'),()=>{
    if(armed&&grant===armed&&task.value===hub.status().task){
      hub.approve(target.value,grant,true);grant=null;flush();
    }
    armed=null;
  });
  for(const name of clients){
    let intent=null;
    forgetInputs.push(()=>{intent=null;});
    for(const type of ['pointerdown','keydown'])el(name).addEventListener(type,e=>{
      if(e.isTrusted&&!e.repeat&&(type==='keydown'?['Enter',' '].includes(e.key):e.button===0))intent=grant;
    });
    on(el(name),()=>{
      const approved=!!grant&&intent===grant&&task.value===hub.status().task;
      intent=null;
      const packet=hub.clients[name].prepare(target.value,grant,approved);
      if(!packet)return;
      held[name]={packet,grant,label:target.selectedOptions[0].text};
      el('result').textContent='';
    });
  }
  function deliver(batch){
    const order=el('order').value==='mobile'?['mobile','desktop']:clients;
    const accepted=order.filter(name=>hub.clients[name].receive(batch[name].packet));
    if(accepted.length)grant=armed=null;
    el('result').textContent=accepted.length?
      (accepted[0]==='desktop'?'Masaüstü':'Mobil')+' onayı geçerli. Tek gösterim yapıldı.':
      'Eski veya yinelenen onaylar reddedildi. Yeni gösterim yok.';
  }
  on(el('race'),()=>{
    if(!held.desktop||!held.mobile)return;
    previous=held;held={};deliver(previous);
  });
  on(el('replay'),()=>{if(previous)deliver(previous);});
  function explicit(id,current,apply){
    const button=el(id);
    let intent=null;
    forgetInputs.push(()=>{intent=null;});
    for(const type of ['pointerdown','keydown'])button.addEventListener(type,e=>{
      if(e.isTrusted&&!e.repeat&&!button.disabled&&!document.hidden&&
        (type==='keydown'?['Enter',' '].includes(e.key):e.button===0))intent=current();
    });
    on(button,()=>{
      const request=intent;intent=null;
      if(request&&request===current())apply(request);
    });
  }
  for(const name of clients){
    explicit(name==='desktop'?'loseDesktop':'loseMobile',()=>grant,g=>{
      if(task.value!==hub.status().task)return;
      const client=hub.clients[name],packet=client.prepare(target.value,g,true);
      if(!packet)return;
      client.loseReply(packet);
      if(hub.recovery()){grant=armed=null;flush();}
    });
  }
  on(el('mobileLink'),()=>{
    const up=!hub.mobileOnline();
    if(!hub.mobileLink(up))return;
    transferNote=null;
    noticeResult=null;
    if(!up){
      reset();
      delayed=[hub.notice('link'),hub.notice('profile')];
    }else if(delayed.length===2)deliverReverse();
  });
  function deliverReverse(){
    const results=delayed.slice().reverse().map(n=>hub.deliverNotice(n));
    noticeResult=results.length===2&&results.every(ok=>!ok)?
      'Önce eski profil, sonra kopma bildirimi reddedildi. Güncel oturum korundu.':
      'Bildirim denemesi tamamlanamadı.';
  }
  on(el('reverse'),deliverReverse);
  explicit('mobileShow',()=>grant,g=>{
    const client=hub.clients.mobile;
    if(task.value!==client.view()?.task)return;
    const packet=client.prepare(target.value,g,true);
    if(client.receive(packet)){grant=armed=null;flush();}
  });
  explicit('takeOver',()=>hub.recovery(),handle=>{
    if(hub.clients[handle.next].takeOver(handle,true)){
      reset();
      transferNote='Devir tamamlandı. Yeni hedef ve görev seçip tekrar açık izin verin.';
    }
  });
  explicit('restartCenter',()=>hub.boot(),()=>{
    // Only undelivered synthetic link/profile observations stay in transit.
    if(hub.mobileOnline())delayed=[];
    noticeResult=delayed.length?'İki eski bildirim yolda. Yeniden bağlanınca ters sırada sınanacak.':null;
    hub.restartCenter();
    reset();
    transferNote='Merkez yeniden başladı. Eşleşmeler, eski izinler ve devir istekleri silindi. Yeni kodla eşleştirin, hedef ve görev seçip yeniden onaylayın.';
  });
  on(el('cancel'),reset);
  function stop(){delayed=[];noticeResult=transferNote=null;hub.stop();reset();paint();}
  on(el('stop'),stop);
  addEventListener('pagehide',stop);
  document.addEventListener('freeze',stop);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')stop();});
  refreshTasks();reset();paint();
})();
