(()=>{
 'use strict';
 const R=ProfileRecovery,$=id=>document.getElementById(id);
 const make=(tag,value,cls='')=>{const e=document.createElement(tag);e.textContent=value;e.className=cls;return e};
 const panel=JarvisRecoveryPanel.mount($,make),session=R.session();
 let snapshot,plan,busy=false,serial=0,channel,queued=false;
 try{channel=new BroadcastChannel(R.database)}catch{}
 const lifetime=new AbortController();
 const controls=['profile','backup','preview','reload'];
 function cancel(){
   session.cancel();plan=null;
   $('agree').checked=false;$('apply').disabled=true;
   $('detail').replaceChildren();$('approval').hidden=true;
 }
 function wipe(){
   cancel();panel.wipe();snapshot=null;
   $('backup').value='';$('profile').value='';
 }
 function display(s,message){
   const current=R.validate(s);
   wipe();snapshot=s;
   $('profile').value=s.head.slot;
   panel.showProfile(current);
   const restored=current.history.at(-1)?.action==='restore';
   $('status').textContent=message||(restored?'Kurtarılmış kayıt doğrulandı. İşlem tekrarlanmadı.':'Profil doğrulandı. Yedeği seçip içeriğini kontrol edin.');
 }
 async function run(action){
   if(busy||lifetime.signal.aborted)return;
   busy=true;
   const id=++serial;
   for(const key of controls)$(key).disabled=true;
   try{await action(id)}catch{
     if(id===serial){
       wipe();
       $('status').textContent='Kayıt veya yetki değişti. İşlem durdu. Güncel profili yeniden okuyun.';
       try{const s=await R.access();if(id===serial)display(s,'Eski seçim veya geçersiz yedek reddedildi. Yeniden seçim gerekiyor.')}catch{}
     }
   }finally{
     busy=false;
     for(const key of controls)$(key).disabled=key!=='reload'&&!snapshot;
     if(queued){queued=false;void refresh()}
   }
 }
 async function refresh(force=false){
   if(lifetime.signal.aborted)return;
   if(busy){queued=true;return}
   const id=++serial;
   try{
     const s=await R.access();
     if(id===serial&&(force||JSON.stringify(s)!==JSON.stringify(snapshot)))
       display(s,snapshot?'Profil veya kayıt değişti. Önceki onay temizlendi.':'');
   }catch{if(id===serial){wipe();$('status').textContent='Kayıt okunamadı. İşlem kapalı.'}}
 }
 $('profile').onchange=()=>{
   const slot=$('profile').value,previous=snapshot;
   wipe();$('status').textContent='Profil değiştiriliyor…';
   run(async id=>{
     await R.access('switch',previous,slot);
     channel?.postMessage('refresh');
     const s=await R.access();if(id===serial)display(s);
   });
 };
 $('backup').onchange=()=>{cancel();$('status').textContent='Önizlemede yalnız bu profile ait görevler açılır.'};
 $('preview').onclick=()=>{
   cancel();
   const slot=$('backup').value;
   if(!slot||slot!==snapshot?.head.slot){
     $('status').textContent=slot?'Yanlış yedek engellendi. İçerik açılmadı.':'Önce bir yedek seçin.';return;
   }
   run(async id=>{
     const b=await R.access('preview',snapshot,slot);
     if(id!==serial)return;
     plan=session.preview(snapshot,b);
     if(!plan){$('status').textContent='Kurtarılacak eksik görev yok. Kayıt tekrarlanmadı.';return}
     const t=plan.task;
     $('detail').append(make('h3',t.title),make('p',t.note.text),make('b',t.reminder.title+' · '+new Date(t.reminder.at).toISOString().slice(11,16)+' UTC'));
     $('approval').hidden=false;
     $('status').textContent='Bir silinmiş görev bulundu. Güncel düzenlemeler korunacak.';
   });
 };
 $('agree').onchange=()=>{$('apply').disabled=!plan||!$('agree').checked};
 $('cancel').onclick=()=>{cancel();$('status').textContent='İptal edildi. Kayıtlar korunuyor.'};
 $('apply').onclick=()=>{
   if(!plan||!$('agree').checked||busy)return;
   const decision={session,ticket:plan.ticket,approved:true,signal:lifetime.signal},slot=$('backup').value;
   plan=null;$('apply').disabled=true;$('agree').checked=false;$('approval').hidden=true;
   run(async id=>{
     await R.access('restore',snapshot,slot,decision);
     if(id!==serial||lifetime.signal.aborted)return;
     channel?.postMessage('refresh');
     const s=await R.access();
     if(id===serial)display(s,s.head.slot===slot?'Görev, not ve hatırlatıcı geri yüklendi.':'Profil değişti.');
   });
 };
 $('reload').onclick=()=>{cancel();void refresh(true)};
 if(channel)channel.onmessage=()=>refresh();
 addEventListener('focus',()=>refresh());
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
 addEventListener('pagehide',()=>{serial++;lifetime.abort();wipe()});
 addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
 setInterval(()=>{if(!busy&&!document.hidden)refresh()},1500);
 run(async id=>{const s=await R.access();if(id===serial)display(s)});
})();
