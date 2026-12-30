(()=>{
 'use strict';
 const F=JarvisBackupFlow,$=id=>document.getElementById(id);
 const make=(tag,text,cls='')=>{const e=document.createElement(tag);e.textContent=text;e.className=cls;return e};
 const panel=JarvisRecoveryPanel.mount($,make),session=F.session(),life=new AbortController();
 let x,raw,plan,busy=false,serial=0,channel;
 try{channel=new BroadcastChannel(F.database)}catch{}
 const keys=()=>Array.from($('rows').querySelectorAll('input:checked'),e=>e.value);
 const time=t=>new Date(t.reminder.at).toISOString().slice(11,16);
 const line=t=>t.note.text+' · '+t.reminder.title+' · '+time(t)+' UTC';
 function notice(msg,error=false){$('notice').textContent=msg;$('notice').dataset.error=String(error)}
 function cancel(){
   session.cancel();plan=null;$('approval').hidden=true;$('agree').checked=false;
   $('apply').disabled=true;$('detail').replaceChildren();
 }
 function clear(){
   $('mode').value='normal';$('modeInfo').textContent='Seçilen görevler tek işlemde kaydedilir.';
   cancel();raw=null;$('rows').replaceChildren();$('selection').hidden=true;
   $('count').textContent='';notice('');
 }
 function wipe(){
   clear();panel.wipe();x=null;$('profile').value='';$('backup').replaceChildren();
 }
 function controls(){
   $('reload').disabled=busy;$('profile').disabled=$('create').disabled=busy||!x;
   $('simulate').disabled=busy||!x||x.current.revision!==1||!x.catalog.length;
   $('backup').disabled=$('compare').disabled=busy||!x?.catalog.length;
   $('preview').disabled=busy||!keys().length;
   $('apply').disabled=busy||!plan||!$('agree').checked;
   $('cancel').disabled=$('mode').disabled=busy;
   for(const e of $('rows').querySelectorAll('input'))e.disabled=busy;
 }
 function display(s,message,chosen){
   wipe();x=F.validate(s);$('profile').value=x.head.slot;
   panel.showProfile(x.current);
   for(const [i,m] of x.catalog.entries())$('backup').add(new Option('Yedek '+(i+1)+' · Kayıt '+m.revision,m.id));
   if(!x.catalog.length)$('backup').add(new Option('Henüz yedek yok',''));
   else $('backup').value=chosen||x.catalog.at(-1).id;
   $('status').textContent=message||'Etkin profil '+x.head.slot+' · '+x.catalog.length+' yedek';
   controls();
 }
 async function refresh(force=false){
   if(busy||life.signal.aborted)return;
   const id=++serial;
   try{
     const s=await F.access();
     if(id===serial&&(force||JSON.stringify(s)!==JSON.stringify(x)))display(s,x?'Kayıt yenilendi. Önceki seçim temizlendi.':'');
   }catch{if(id===serial){wipe();controls();$('status').textContent='Kayıt okunamadı. İşlemler durduruldu.'}}
 }
 async function run(fn){
   if(busy||life.signal.aborted)return;
   busy=true;serial++;controls();
   try{await fn()}
   catch(error){
     const before=x;
     clear();
     try{display(await F.access())}catch{wipe()}
     const unchanged=x&&JSON.stringify(x)===JSON.stringify(before);
     const failure=error.name==='QuotaExceededError'?'Depolama alanı yetersiz.':
       error.name==='AbortError'?'Yazma kesildi.':'İşlem engellendi. Yedek bozuk, başka profile ait veya seçim güncel değil.';
     notice(failure+' Yeniden doğrulayın.',true);
     $('status').textContent=failure+(unchanged?' Önceki kayıt korundu.':x?' Güncel kayıt okundu.':' Kayıt doğrulanamadı.')+' Otomatik tekrar yapılmadı.';
   }finally{busy=false;controls();void refresh()}
 }
 async function write(op,arg,msg){
   const expected=x,chosen=op==='restore'?arg.id:undefined;
   if(op==='switch')wipe();
   await F.access(op,expected,arg,life.signal);
   channel?.postMessage('changed');
   const current=await F.access();
   if(!life.signal.aborted)display(current,current.head.epoch===expected.head.epoch?msg:'Profil değişti. Önceki seçim temizlendi.',chosen);
 }
 $('profile').onchange=()=>run(()=>write('switch',{slot:$('profile').value}));
 $('reload').onclick=()=>{clear();void refresh(true)};
 $('create').onclick=()=>run(async()=>{
   clear();
   const backup=await F.create(x);
   await F.compare({...x,catalog:[...x.catalog,backup.meta]},backup.meta.id,backup.raw);
   await write('create',backup,'Yedek oluşturuldu ve doğrulandı. Önceki yedekler korundu.');
 });
 $('simulate').onclick=()=>run(async()=>{
   clear();
   const id=$('backup').value;
   const bytes=await F.access('open',x,{id});
   await F.compare(x,id,bytes);
   await write('simulate',{id,raw:bytes},'Bir görev güncellendi, iki görev silindi. İlk yedekle karşılaştırabilirsiniz.');
 });
 $('backup').onchange=()=>{clear();controls()};
 function select(){
   cancel();$('count').textContent=keys().length+' görev seçildi.';controls();
 }
 $('compare').onclick=()=>run(async()=>{
   clear();
   const id=$('backup').value;
   const bytes=await F.access('open',x,{id});
   const rows=await F.compare(x,id,bytes);
   if(life.signal.aborted)return;
   raw=bytes;
   const n=rows.filter(r=>r.kind==='deleted').length;
   notice('Profil ve bütünlük doğrulandı. '+n+' eksik görev var.');
   for(const {task,now,kind} of rows){
     const box=make('article','');box.dataset.kind=kind;
     box.append(make('small',{deleted:'Silinmiş · Seçilebilir',edited:'Değişmiş · Güncel kayıt korunur',same:'Aynı · Atlanır'}[kind]));
     const title=make('label',task.title);
     if(kind==='deleted'){
       const input=make('input','');input.type='checkbox';input.value=task.id;input.onchange=select;title.prepend(input);
     }
     box.append(title,make('p','Yedek · '+line(task)));
     if(kind==='edited')box.append(make('p','Güncel · '+line(now)));
     $('rows').append(box);
   }
   $('selection').hidden=n===0;select();
 });
 $('mode').onchange=()=>{
   cancel();controls();
   $('modeInfo').textContent={normal:'Seçilen görevler tek işlemde kaydedilir.',interrupt:'Deneme, yazma isteğinden sonra kaydı kesinleşmeden durdurur.',quota:'Yapay alan sınırı son göreve yetmez. Gerçek disk doldurulmaz.'}[$('mode').value];
 };
 $('preview').onclick=()=>run(async()=>{
   cancel();
   plan=await session.preview(x,$('backup').value,raw,keys(),$('mode').value);
   for(const t of plan.tasks)$('detail').append(make('b',t.title),make('p',line(t)));
   $('approval').hidden=false;
 });
 $('agree').onchange=controls;
 $('cancel').onclick=()=>{clear();controls();notice('İptal edildi. Kayıt değişmedi.')};
 $('apply').onclick=()=>{
   if(!plan||!$('agree').checked||busy)return;
   const arg={id:$('backup').value,session,keys:keys(),ticket:plan.ticket,approved:true,mode:$('mode').value};
   plan=null;$('agree').checked=false;
   run(()=>write('restore',arg,arg.keys.length+' görev notları ve hatırlatıcılarıyla geri yüklendi.'));
 };
 if(channel)channel.onmessage=()=>refresh();
 addEventListener('focus',()=>refresh());
 addEventListener('pagehide',()=>{serial++;life.abort();wipe()});
 addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
 setInterval(()=>{if(!document.hidden)refresh()},2000);
 controls();refresh(true);
})();
