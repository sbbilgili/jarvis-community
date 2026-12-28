(()=>{
  'use strict';
  const device=document.body.dataset.device;
  const lab=device==='field'?createField():device==='watch'?createWatch():createPocket();
  const el=id=>document.getElementById(id);
  let key=null,ticket=null,armed=null,timer,last=Math.floor(performance.now());
  let cycle=null,unlockInput=null;
  let rows=[],result='';
  function sync(){
    const now=Math.floor(performance.now());
    lab.advance(now-last);last=now;
  }
  function paint(note){
    clearTimeout(timer);
    const s=lab.state(),summary=lab.screen.summary;
    if(!s.paired)key=null;
    if(!s.pending)ticket=armed=null;
    if(device==='field'){
      const list=el('source'),next=lab.source();
      el('fixture').hidden=!next.length;
      if(next.length!==rows.length||next.some((r,i)=>rows[i]!==r)){
        const index=list.selectedIndex;
        rows=next;
        list.replaceChildren(...rows.map(r=>new Option(r.label+' · '+r.id,r.id)));
        if(result&&index>=0)list.selectedIndex=index;
      }
      el('changeResult').textContent=result;
    }
    el('profile').value=s.profile;
    el('status').textContent=!s.online?'Çevrimdışı':s.paired?'Eşleşti':'Eşleşmedi';
    el('setup').hidden=!s.online||!!s.code||s.paired;
    el('pairing').hidden=!s.code;
    if(!s.code)el('input').value='';
    if(!s.sleeping)cycle=null;
    if(!s.locked||s.sleeping)unlockInput=null;
    el('tasks').hidden=!s.paired||s.locked;
    el('privacy').hidden=!s.paired;
    el('lock').hidden=s.sleeping;
    el('lock').textContent=s.locked?'Kilidi aç':'Ekranı kilitle';
    el('sleep').textContent=s.sleeping?'Uyandır':'Uykuya al';
    const choice=el('choice');
    if(!s.pending){
      choice.replaceChildren(new Option('Görev seç',''));
      for(const row of lab.list(key))choice.add(new Option(row.label,row.id));
    }
    el('show').disabled=!ticket;
    el('cancel').disabled=!s.code&&!s.paired;
    el('link').textContent=s.online?'Bağlantıyı kes':'Yeniden bağla';
    el('caption').textContent=s.sleeping?'Uykuda':s.locked?'Kilitli':s.code?'Eşleştirme kodu':summary?'Görev özeti':'Ekran boş';
    el('value').textContent=s.code||summary||'';
    el('message').textContent=note||(!s.online?'Bağlantı kesildi.':s.code?'Kod 30 saniye geçerli.':
      s.sleeping?'Uyandırınca ekran kilitli kalır.':s.locked?'Kilidi açın, yeniden görev seçin ve izin verin.':
      s.pending?'Seçiminizi 15 saniye içinde onaylayın.':summary?'İzin kullanıldı. Özet 5 saniye sonra silinir.':
      s.paired?'Her gösterim için yeni seçim ve izin gerekir.':'Başlamak için bir kod oluşturun.');
    if(s.remaining)timer=setTimeout(()=>{sync();paint();},s.remaining);
  }
  function on(id,fn,type='click'){
    el(id).addEventListener(type,e=>{
      if(!e.isTrusted||document.hidden||e.target.disabled||e.target.closest('[hidden]'))return;
      sync();paint(fn());
    });
  }
  on('begin',()=>{lab.begin();});
  on('pair',()=>{key=lab.pair(el('input').value,true);if(!key)return 'Kod geçersiz veya süresi doldu. Yeni kod oluşturun.';});
  on('choice',()=>{armed=null;ticket=lab.choose(key,el('choice').value);},'change');
  for(const type of ['pointerdown','keydown'])el('show').addEventListener(type,e=>{
    if(e.isTrusted&&!e.repeat&&(type==='pointerdown'?e.button===0:['Enter',' '].includes(e.key)))armed=ticket;
  });
  on('show',()=>{if(armed&&armed===ticket)lab.show(key,ticket,true);armed=null;});
  for(const type of ['pointerdown','keydown'])el('lock').addEventListener(type,e=>{
    if(e.isTrusted&&!document.hidden&&!e.repeat&&(type==='pointerdown'?e.button===0:['Enter',' '].includes(e.key)))
      unlockInput=lab.beginUnlock(key);
  });
  on('lock',()=>{
    if(lab.state().locked)lab.unlock(key,unlockInput,true);
    else lab.lock(key);
    unlockInput=null;
  });
  on('sleep',()=>{
    if(lab.state().sleeping)lab.wake(key,cycle);
    else cycle=lab.sleep(key);
  });
  if(device==='field')for(const action of ['edit','replace']){
    on(action,()=>{
      const index=el('source').selectedIndex,row=rows[index];
      if(!lab.update(row,action))return;
      result=action==='edit'?'Görev güncellendi. Kimlik korundu.':'Aynı adla yeni görev oluşturuldu. Önceki kimlik geçersiz.';
    });
  }
  on('link',()=>{result='';lab.link(!lab.state().online);});
  on('profile',()=>{result='';lab.change(el('profile').value);},'change');
  function stop(){result='';lab.revoke();paint('Eşleşme ve gösterim izni silindi.');}
  on('cancel',()=>{lab.revoke();return 'Eşleşme ve gösterim izni silindi.';});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')stop();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
  document.addEventListener('freeze',stop);
  addEventListener('pagehide',stop);
  paint();
})();
