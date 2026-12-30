(()=>{
 'use strict';
 const T=JarvisTransfer,$=id=>document.getElementById(id),session=T.session();
 const make=(tag,value,cls='')=>{const e=document.createElement(tag);e.textContent=value;e.className=cls;return e};
 const panel=JarvisRecoveryPanel.mount($,make),life=new AbortController();
 let slot='A',seen,plan,busy=false,seq=0,channel;
 try{channel=new BroadcastChannel('jarvis-transfer-222')}catch{}
 const quotaKey=k=>T.names(k).vault+'-simulated-full';
 const full=k=>localStorage.getItem(quotaKey(k))==='1';
 const pending=s=>!!s?.live?.receipt&&!s.used&&!s.latest;
 const editable=s=>(s?.imported&&s.used&&s.live&&!s.live.resolution)||pending(s)||(s?.live?.receipt===null&&!s.exists);
 function loadTask(){
   $('confirmRemove').checked=false;$('removeTask').disabled=true;
   const t=seen.live.state.tasks.find(t=>t.id===$('target').value);
   $('taskName').value=t.title;$('completed').checked=t.done;$('memo').value=t.note.text;
   $('alarmName').value=t.reminder.title;$('when').value=new Date(t.reminder.at).toISOString().slice(0,16);
   $('editStatus').textContent='';
 }
 $('target').onchange=loadTask;
 $('change').onsubmit=async e=>{
   e.preventDefault();
   if(busy||!editable(seen))return;
   const action=e.submitter===$('addTask')?'add':e.submitter===$('removeTask')?'remove':'edit';
   const deleteApproved=$('confirmRemove').checked;
   const id=$('target').value,k=slot;
   const value={title:$('taskName').value.trim(),done:$('completed').checked,text:$('memo').value.trim(),
     label:$('alarmName').value.trim(),at:Date.parse($('when').value+'Z')};
   busy=true;seq++;controls();
   try{
     await T.access(k,'edit',{id,value,action,deleteApproved,expected:JSON.stringify(seen.live),approved:true,signal:life.signal});
     channel?.postMessage(k);
     const next=await T.access(k);
     if(life.signal.aborted)return;
     render(next);
     if(editable(next)){
       $('target').value=action==='add'?next.live.state.tasks.at(-1).id:action==='remove'?next.live.state.tasks[0].id:id;loadTask();
       $('editStatus').textContent='Değişiklikler ana kayda kaydedildi.';
     }
   }catch{
     $('editStatus').textContent='Kaydedilmedi. Alanları ve güncel kaydı kontrol edin.';
   }finally{busy=false;controls()}
 };
 function revoke(){
   $('restoreCut').checked=$('pauseAck').checked=false;session.cancel();plan=null;
   $('lossAgree').checked=$('agree').checked=false;
   $('approval').hidden=true;$('detail').replaceChildren();
 }
 const updateSession=T.session();
 let update;
 function clearUpdate(){
   updateSession.cancel();update=null;
   $('permitDelete').checked=false;$('deleteWarning').hidden=true;
   $('updateBox').hidden=true;$('permitCopy').checked=$('breakCopy').checked=false;
   $('changes').replaceChildren();$('versionInfo').textContent='';
 }
 $('portableAgree').onchange=controls;
 function clearExport(){
   $('portableAgree').checked=false;
   $('mergedAgree').checked=false;$('result').hidden=true;
   $('outgoing').value=$('code').value='';
 }
 $('mergedCut').onchange=()=>{clearExport();controls()};
 $('mergedAgree').onchange=controls;
 function clearBridge(){
   clearExport();$('receiveCut').value='none';$('portableSummary').textContent='';$('mergedCut').value='none';$('mergedSummary').textContent='';
   clearUpdate();
   for(const id of ['receiver','destination','incoming','proof','outgoing','code'])$(id).value='';
   $('result').hidden=true;$('bridgeStatus').textContent='';
 }
 async function bridge(op){
   if(busy||!seen||$(op).disabled)return;
   const k=slot,id=++seq;
   busy=true;controls();
   $('result').hidden=true;$('outgoing').value=$('code').value='';
   if(op==='compareCopy'){clearUpdate();revoke()}
   const exporting=op==='exportMerged',cut=$('mergedCut').value;
   const portable=op==='exportLatest',receiving=op==='receive',receiveCut=$('receiveCut').value;
   const consent=portable?$('portableAgree').checked:$('mergedAgree').checked;
   $('portableAgree').checked=false;
   $('mergedAgree').checked=false;
   try{
     const result=await T.access(k,op,{backupId:seen.portable,approved:(exporting||portable)?consent:op!=='replaceCopy'||$('permitCopy').checked,base:seen.base,
       session:updateSession,ticket:update?.ticket,deleteApproved:$('permitDelete').checked,
       beforeReply:receiving&&receiveCut==='after'?()=>new Promise(resolve=>{
         $('bridgeStatus').textContent='Alıcı yedeği kaydedildi. Yanıt bekliyor. Tarayıcıyı şimdi kapatın.';
         setTimeout(resolve,30000);
       }):exporting&&cut==='after'?()=>new Promise(resolve=>{
         $('bridgeStatus').textContent='Birleşik yedek kaydedildi. Yanıt bekliyor. Tarayıcıyı şimdi kapatın.';
         setTimeout(resolve,30000);
       }):undefined,
       onStaged:receiving&&receiveCut==='during'?()=>{$('bridgeStatus').textContent='Alıcı yedeği yazılıyor. Tarayıcıyı şimdi kapatın.'}:exporting&&cut==='during'?()=>{$('bridgeStatus').textContent='Birleşik yedek yazılıyor. Tarayıcıyı şimdi kapatın.'}:op==='replaceCopy'&&$('breakCopy').checked?()=>{
         $('bridgeStatus').textContent='Yazma sürüyor. Tarayıcıyı şimdi kapatın. 30 saniye sonra deneme iptal edilir.';
       }:undefined,
       expected:JSON.stringify(seen.live),target:$('destination').value.trim(),
       text:$('incoming').value.trim(),code:$('proof').value.trim(),signal:life.signal});
     if(id!==seq)return;
     if(op==='compareCopy'){
       update=result;
       $('versionInfo').textContent='Sürüm '+result.old.revision+' → '+result.state.revision;
       const line=t=>[t.title,t.done?'Tamamlandı':'Açık',t.note.text,t.reminder.title,new Date(t.reminder.at).toISOString()].join(' · ');
       const {added,removed,edited}=result.diff;
       const label=t=>" · "+t.id.slice(0,8);
       const box=$('changes');
       box.append(make('p',added.length+' yeni · '+removed.length+' silinen · '+edited.length+' düzenlenen'));
       for(const t of added)box.append(make('b','Yeni görev'+label(t)),make('p',line(t)));
       for(const t of removed)box.append(make('b','Silinecek görev'+label(t)),make('p',line(t)));
       for(const {before,after} of edited)box.append(make('b','Düzenlenen görev'+label(after)),make('p',line(before)),make('p','→ '+line(after)));
       $('deleteWarning').hidden=!removed.length;
       $('updateBox').hidden=false;$('bridgeStatus').textContent='Mevcut yedek değiştirilmedi. Onay bekleniyor.';
     }else if(op==='send'||exporting||portable){
       if(exporting){seen.hasMerged=true;showExport(seen)}
       $('outgoing').value=result.text;$('code').value=result.code;
       $('result').hidden=false;$('bridgeStatus').textContent='Paketi ve kodu alıcıya ayrı ayrı girin.';
     }else{
       const next=await T.access(k);
       if(id!==seq)return;
       render(next);channel?.postMessage(k);
       if(op==='replaceCopy')$('bridgeStatus').textContent='Yeni yedek doğrulandı. Sürüm '+next.revision;
     }
   }catch{
     if(id===seq){
       clearUpdate();$('bridgeStatus').textContent='Aktarım reddedildi. Profili, sürümü, paketi ve kontrol kodunu doğrulayın.';
     }
   }finally{busy=false;controls()}
 }
 for(const op of ['pair','send','exportLatest','exportMerged','receive','compareCopy','replaceCopy'])$(op).onclick=()=>void bridge(op);
 $('destination').oninput=()=>{clearExport();$('bridgeStatus').textContent='';controls()};
 for(const field of ['incoming','proof'])$(field).oninput=()=>{clearUpdate();controls()};
 $('permitDelete').onchange=$('confirmRemove').onchange=$('permitCopy').onchange=controls;
 $('breakCopy').onchange=()=>{$('permitCopy').checked=false;controls()};
 $('cancelCopy').onclick=()=>{clearUpdate();controls();$('bridgeStatus').textContent='İptal edildi. Yedek korundu.'};
 let conflictTicket;
 const describe=t=>[t.title,'Kimlik '+t.id,t.done?'Tamamlandı':'Açık',t.note.text,t.reminder.title,new Date(t.reminder.at).toISOString()].join(' · ');
 let rows=[];
 function dismiss(){
   T.discard(conflictTicket);conflictTicket=null;
   rows=[];$('decisionRows').replaceChildren();
   $('options').hidden=true;$('decisionCut').value='none';
   $('decisionStatus').textContent=$('countApproved').textContent='';
 }
 function showRows(items){
   rows=items.map(({kind,local,original,deletion,incoming,changed},i)=>{
     const card=$('rowTemplate').content.firstElementChild.cloneNode(true);
     const suffix=i?'-'+i:'';
     const [keep,archive,confirm]=card.querySelectorAll('input');
     keep.name=archive.name='choice'+suffix;
     const task=local??incoming;
     const [sourceTitle,localTitle]=card.querySelectorAll('article h3');
     const type=deletion?(changed?'Silme çakışması':'Silme'):local?'Düzenleme':'Yeni görev';
     card.querySelector('h3').textContent=(i+1)+' / '+items.length+' · '+type+' · '+task.title;
     card.querySelector('#deletedSide').textContent=deletion?
       'Silme sürümü '+deletion.revision+' · Önceki kayıt · '+describe(original):describe(incoming);
     card.querySelector('#localSide').textContent=local?describe(local):'Alıcıda bu kimlikte görev yok.';
     localTitle.textContent='Alıcı · Mevcut kayıt';
     if(!deletion){
       sourceTitle.textContent='Kaynak · '+type;
       keep.value=local?'source':'add';
       archive.value=local?'local':'skip';
       keep.nextSibling.textContent=local?' Kaynağın başlığını ve durumunu kullan.':' Görevi, notu ve hatırlatıcıyı ekle.';
       archive.nextSibling.textContent=local?' Alıcının başlığını ve durumunu koru.':' Bu görevi ekleme.';
       if(original)card.querySelector('fieldset').before(make('p','Ortak sürüm · '+describe(original)));
     }
     let note,reminder,summary;
     if(kind==='edit'){
       card.querySelector('legend').textContent='Başlık ve durum';
       const group=make('fieldset','');
       group.append(make('legend','Not ve hatırlatıcı'));
       const pick=(key,title,format)=>{
         const label=make('label',title),select=document.createElement('select');
         select.id=key;
         select.add(new Option('Seçin',''));
         select.add(new Option('Kaynak · '+format(incoming),'source'));
         select.add(new Option('Alıcı · '+format(local),'local'));
         select.onchange=()=>{confirm.checked=false;controls()};
         label.append(select);group.append(label);
         return select;
       };
       note=pick('noteFrom','Not',t=>t.note.text);
       reminder=pick('reminderFrom','Hatırlatıcı ve zamanı',t=>t.reminder.title+' · '+new Date(t.reminder.at).toISOString());
       summary=make('p','');summary.setAttribute('role','status');
       group.append(summary);
       card.querySelector('fieldset').after(group);
     }
     for(const el of card.querySelectorAll('[id]'))el.id+=suffix;
     keep.onchange=archive.onchange=()=>{confirm.checked=false;controls()};
     confirm.onchange=controls;
     $('decisionRows').append(card);
     return {id:task.id,keep,archive,confirm,note,reminder,summary,local,incoming};
   });
   $('options').hidden=false;
 }
 function refreshDecision(s){
   const r=s.live?.resolution;
   $('dispute').hidden=!(s.imported&&s.used&&s.live);
   $('decisionInput').hidden=!!r;
   if(r)for(const item of r.entries??[r]){
     const line=document.createElement('span');
     line.style.display='block';
     const labels={add:'Yeni görev eklendi',source:'Kaynak uygulandı',local:'Alıcı korundu'};
     if(item.choice==='skip')line.textContent='Eklenmedi · '+item.id;
     else if(item.noteFrom){
       const origin=x=>x==='source'?'Kaynak':'Alıcı';
       line.textContent='Başlık ve durum → '+origin(item.choice)+' · Not → '+origin(item.noteFrom)+
         ' · Hatırlatıcı → '+origin(item.reminderFrom)+' · '+describe(item.task)+
         ' · Önceki alıcı kaydı · '+describe(item.previous);
     }
     else if(Object.hasOwn(labels,item.choice))line.textContent=labels[item.choice]+' · '+describe(item.task)+
       (item.previous?' · Önceki alıcı kaydı arşivlendi · '+describe(item.previous):'');
     else line.textContent=(item.choice==='keep'?'Düzenleme korundu. Silme ve geri getirme kaydedildi. ':'Arşivlendi. Hatırlatıcı etkin değil. ')+
       'Silme sürümü '+item.deletion.revision+' · '+describe(item.task);
     $('decisionStatus').append(line);
   }
 }
 for(const id of ['remotePacket','remoteCode'])$(id).oninput=()=>{dismiss();controls()};
 $('decisionCut').onchange=()=>{for(const row of rows)row.confirm.checked=false;controls()};
 $('discardChoice').onclick=()=>{dismiss();controls()};
 for(const op of ['reviewConflict','resolveConflict'])$(op).onclick=async()=>{
   if(busy||$(op).disabled)return;
   if(op==='reviewConflict')dismiss();
   const k=slot,serial=++seq,cut=$('decisionCut').value;
   const arg={text:$('remotePacket').value.trim(),code:$('remoteCode').value.trim(),ticket:conflictTicket,includePlain:true,
     decisions:rows.map(({id,keep,archive,confirm,note,reminder})=>({id,
       ...(note?{noteFrom:note.value,reminderFrom:reminder.value}:{}),choice:keep.checked?keep.value:archive.checked?archive.value:null,
       approved:confirm.checked})),signal:life.signal};
   if(cut==='during')arg.onStaged=()=>{$('decisionStatus').textContent='Karar yazılıyor. Tarayıcıyı şimdi kapatın.'};
   if(cut==='after')arg.beforeReply=()=>new Promise(resolve=>{
     $('decisionStatus').textContent='Karar kaydedildi. Yanıt bekliyor. Tarayıcıyı şimdi kapatın.';
     setTimeout(resolve,30000);
   });
   busy=true;controls();
   try{
     const result=await T.access(k,op,arg);
     if(serial!==seq)return;
     if(op==='reviewConflict'){
       conflictTicket=result.ticket;
       showRows(result.items);
     }else{
       channel?.postMessage(k);const next=await T.access(k);if(serial===seq)render(next);
     }
   }catch{
     if(serial===seq){dismiss();$('decisionStatus').textContent='Karar uygulanamadı. Güncel kayıt ile kaynak paketini yeniden karşılaştırın.'}
   }finally{busy=false;controls()}
 };
 function showExport(s){
   const state=s.live.state;
   $('mergedSummary').textContent=state.tasks.length+' görev ve bağlı kayıtları · '+state.history.length+' geçmiş kaydı · Sürüm '+state.revision;
   $('exportMerged').textContent=s.hasMerged?'Aynı hedefin kayıtlı paketini aç':'Birleşen kayıtları yedekle';
 }
 function controls(){
   const off=busy||!seen;
   for(const el of $('decisionInput').querySelectorAll('button,input,textarea,select'))el.disabled=off;
   let approved=0;
   for(const {keep,archive,confirm,note,reminder,summary,local,incoming} of rows){
     const picked=(keep.checked||archive.checked)&&(!note||(note.value&&reminder.value));
     if(summary){
       const versions={local,source:incoming};
       summary.textContent=picked?'Kaydedilecek görev · '+describe({...(keep.checked?incoming:local),
         note:versions[note.value].note,reminder:versions[reminder.value].reminder}):
         'Başlık ve durum, not ve hatırlatıcı için ayrı seçim yapın.';
     }
     confirm.disabled=off||!picked;
     if(picked&&confirm.checked)approved++;
   }
   $('countApproved').textContent=rows.length?approved+' / '+rows.length+' karar onaylandı. Tüm görevler onaylanınca birlikte kaydedilir.':'';
   $('resolveConflict').disabled=off||!conflictTicket||!rows.length||approved!==rows.length;
   const replaceable=seen?.imported&&!seen.renewed&&!seen.live&&!seen.used;
   $('receiverBox').hidden=!seen||!!seen.live||(seen.exists&&!replaceable);
   $('receive').hidden=$('pair').hidden=!!replaceable;
   $('compareCopy').hidden=!replaceable;
   $('compareCopy').disabled=off||!replaceable;
   $('structure').hidden=off||seen.live?.receipt!==null||seen.exists;
   $('addTask').disabled=$('structure').hidden;
   $('removeTask').disabled=$('structure').hidden||!$('confirmRemove').checked||seen.live.state.tasks.length<=1;
   $('permitDelete').disabled=busy;
   $('permitCopy').disabled=$('breakCopy').disabled=$('cancelCopy').disabled=busy;
   $('replaceCopy').disabled=off||!replaceable||!update||!$('permitCopy').checked||(!$('deleteWarning').hidden&&!$('permitDelete').checked);
   const merged=!!seen?.live?.resolution;
   const portable=!!seen?.portable;
   $('portableBox').hidden=!portable;
   $('portableAgree').disabled=off||!portable||!$('destination').value.trim();
   $('exportLatest').disabled=$('portableAgree').disabled||!$('portableAgree').checked;
   $('receiveCut').disabled=off||replaceable;
   $('senderBox').hidden=!seen?.live||(!portable&&!merged&&(!!seen.imported||pending(seen)));
   $('mergedBox').hidden=!merged;$('send').hidden=merged||portable;
   $('mergedCut').disabled=$('mergedAgree').disabled=off||!merged;
   $('exportMerged').disabled=off||!merged||!$('mergedAgree').checked||!$('destination').value.trim();
   $('restoreCut').disabled=$('pauseAck').disabled=off;
   $('pair').disabled=off||$('receiverBox').hidden||!!seen.receiver;
   $('receive').disabled=off||$('receiverBox').hidden||!seen.receiver||seen.exists;
   $('send').disabled=off||portable||merged||$('senderBox').hidden;
   for(const field of ['incoming','proof','destination'])$(field).disabled=off;
   $('saveEdit').disabled=$('target').disabled=off||!editable(seen);
   for(const input of $('change').querySelectorAll('input'))input.disabled=off||!editable(seen);
   $('full').disabled=off||(!!seen.used&&!seen.live?.editHash)||pending(seen);
   $('full').checked=full(slot);
   $('retry').hidden=!pending(seen);
   $('retry').disabled=off;
   $('profile').disabled=$('reload').disabled=busy;
   $('seed').disabled=off||!!seen.live||seen.exists;
   $('transfer').disabled=off||!seen.live||seen.exists;
   $('cut').disabled=busy;
   $('renewAgree').disabled=off||$('renewBox').hidden;
   $('renew').disabled=$('renewAgree').disabled||!$('renewAgree').checked;
   $('lossAgree').disabled=off||!seen.live||(!seen.latest&&!!seen.live.receipt)||!seen.exists||seen.used;
   $('loss').disabled=$('lossAgree').disabled||!$('lossAgree').checked;
   $('preview').disabled=off||!!seen.live||!seen.exists||seen.used;
   $('apply').disabled=$('preview').disabled||!plan||!$('agree').checked;
   $('cancel').disabled=busy;
 }
 function reset(){
   dismiss();$('dispute').hidden=true;$('remotePacket').value=$('remoteCode').value='';
   clearBridge();
   $('cut').value='none';$('cutInfo').textContent='';
   $('renewBox').hidden=true;$('renewAgree').checked=false;$('renewInfo').textContent='';$('renewList').replaceChildren();
   $('editor').hidden=true;$('target').replaceChildren();$('change').reset();$('editStatus').textContent='';
   revoke();panel.wipe();seen=null;$('primary').textContent=$('vault').textContent='—';controls();
 }
 function render(s,msg){
   reset();seen=s;refreshDecision(s);if(s.live?.resolution)showExport(s);
   if(s.portable)$('portableSummary').textContent='Sürüm '+s.live.state.revision+' · '+s.live.state.tasks.length+' görev · '+s.live.state.history.length+' geçmiş kaydı';
   $('receiver').value=s.receiver||'';
   if(s.imported)$('bridgeStatus').textContent=s.renewed?'Yalnız son doğrulanmış yedek geri yüklenebilir.':s.live?'Ayrı profilde kurtarıldı.':'Yedek alıcıda saklandı. Geri yükleme için aşağıda önizleyin ve onaylayın.';
   if(editable(s)){
     for(const [i,t] of s.live.state.tasks.entries())$('target').add(new Option((i+1)+' · '+t.title,t.id));
     $('editor').hidden=false;loadTask();
   }
   if(s.used&&s.live?.editHash&&!s.live.resolution){
     const state=s.live.state;
     $('renewInfo').textContent='Profil '+s.live.slot+' · Sürüm '+state.revision+' · '+state.tasks.length+' görev ve bağlı kayıtları · '+state.history.length+' geçmiş kaydı';
     for(const t of state.tasks)$('renewList').append(make('li',[t.title,t.done?'Tamamlandı':'Açık',t.note.text,t.reminder.title,new Date(t.reminder.at).toISOString()].join(' · ')));
     $('renewBox').hidden=false;
   }
   if(s.live)panel.showProfile(s.live.state);
   $('primary').textContent=s.live?s.live.state.tasks.length+' görev':'Boş';
   $('vault').textContent=s.latest?'Güncel yedek':pending(s)?'Onarım bekliyor':s.used?'Kullanıldı':s.exists?'Yedek var':'Boş';
   $('status').textContent=s.live?.resolution?'Kararlar birlikte kaydedildi ve doğrulandı.':s.imported&&s.live?.editHash?'Düzenlemeler kaydedildi. Güncel yedeği onaylayın veya kaynak değişikliklerini karşılaştırın.':s.latest?'Güncel yedek doğrulandı. Ana depo kaybını şimdi deneyebilirsiniz.':pending(s)?'Yedek deposunda yer yok. Ana kayıt doğrulandı. Görevleriniz erişilebilir. Alan açılınca yalnız tamamlanma kaydını onarın.':msg||(s.live?.editHash?'Onarım tamamlandı. Güncel düzenlemeler ana kayıtta korundu. Eski yedek değişmedi.':s.live?.receipt?'Ana kayıt ve yedek doğrulandı. Kurtarma tamamlandı.':s.live?
     (s.exists?'Yedek mevcut. Ana depo korunuyor.':'Örnekler hazır. Yedeği aktarabilirsiniz.'):
     s.used?'Bu yedek daha önce kullanıldı.':s.exists?'Ana depo bulunamadı. Onay bekleniyor.':'Önce örnek görevleri oluşturun.');
   controls();
 }
 async function refresh(force=false){
   if(busy||life.signal.aborted)return;
   const id=++seq;
   try{
     const k=slot;
     const op=pending(seen)&&!force?'read':'reconcile';
     const next=await T.access(k,op,{signal:life.signal,full:()=>full(k)});
     if(id===seq&&(force||JSON.stringify(seen)!==JSON.stringify(next)))render(next);
   }catch{if(id===seq){reset();$('status').textContent='Depolar doğrulanamadı. İşlem durdu.'}}
 }
 async function run(op){
   if(busy||life.signal.aborted)return;
   busy=true;const id=++seq;
   const arg={full:()=>full(slot),signal:life.signal,session,ticket:plan?.ticket,approved:op==='transfer'||(op==='loss'?$('lossAgree').checked:$('agree').checked)};
   arg.latest=seen?.latest;
   if(op==='preview')clearUpdate();
   if(op==='renew'){
     arg.approved=$('renewAgree').checked;
     arg.expected=JSON.stringify(seen.live);
     if($('cut').value==='during')arg.onStaged=()=>{
       $('cutInfo').textContent='Yazma sürüyor. Tarayıcıyı şimdi kapatın. 30 saniye içinde kapanmazsa deneme iptal edilir.';
     };
     if($('cut').value==='after')arg.beforeReply=()=>new Promise((resolve,reject)=>{
       $('cutInfo').textContent='Yedek yazıldı. Yanıt bekliyor. Tarayıcıyı şimdi kapatın.';
       const timer=setTimeout(resolve,30000);
       life.signal.addEventListener('abort',()=>{clearTimeout(timer);reject(Error('closed'))},{once:true});
     });
     $('renewAgree').checked=false;
   }
   if(op==='restore'&&$('restoreCut').checked)arg.onStaged=()=>{
     $('status').textContent='Geri yükleme yazılıyor. Tarayıcıyı şimdi kapatın.';
   };
   if(op==='restore'&&$('pauseAck').checked){
     arg.pauseBeforeAck=()=>new Promise((_,reject)=>{
       revoke();
       $('status').textContent='Ana kayıt tamamlandı. Yedek bildirimi bekliyor. Tarayıcıyı şimdi kapatın ve aynı profilde yeniden açın.';
       life.signal.addEventListener('abort',()=>reject(Error('closed')),{once:true});
     });
   }
   controls();
   try{
     const result=await T.access(slot,op,arg);
     if(seq!==id)return;
     if(op==='preview'){
       plan=result;
       $('detail').replaceChildren();
       $('detail').append(make('p','Geçmiş · '+result.state.history.length+' kayıt'));
       for(const e of result.state.history)$('detail').append(make('p',(e.action==='delete'?'Silme':'Geri getirme')+' · '+e.revision+' · '+e.ids[0]));
       for(const t of result.state.tasks){
         $('detail').append(make('b',t.title+' · '+t.id),make('p',t.note.text+' · '+t.reminder.title+' · '+new Date(t.reminder.at).toISOString()));
       }
       $('approval').hidden=false;$('agree').checked=false;
       $('status').textContent='Profil ve yedek doğrulandı. Geri yükleme için açık onay gerekiyor.';
     }else{
       channel?.postMessage(slot);
       const next=await T.access(slot);if(seq===id)render(next);
     }
   }catch{
     if(id===seq){
       reset();
       try{const next=await T.access(slot);if(id===seq)render(next,op==='renew'?'Yedek güncellenmedi. Alanı ve geçerli sürümü kontrol edin.':'İşlem durdu. Yedek, profil veya onay geçersiz ya da işlem tamamlanmış.')}catch{$('status').textContent='Depolar okunamadı. Otomatik tekrar yapılmadı.'}
     }
   }finally{busy=false;controls()}
 }
 for(const op of ['seed','transfer','renew','loss','preview','apply']){
   $(op).onclick=()=>{if(!$(op).disabled)void run(op==='apply'?'restore':op)};
 }
 for(const [x,y] of [['restoreCut','pauseAck'],['pauseAck','restoreCut']]){
   $(x).onchange=()=>{if($(x).checked)$(y).checked=false;$('agree').checked=false;controls()};
 }
 $('cut').onchange=()=>{$('renewAgree').checked=false;controls()};
 $('renewAgree').onchange=$('lossAgree').onchange=$('agree').onchange=controls;
 $('cancel').onclick=()=>{revoke();controls();$('status').textContent='İptal edildi. Yedek korundu.'};
 $('profile').onchange=()=>{slot=$('profile').value;reset();void refresh(true)};
 $('reload').onclick=()=>void refresh(true);
 $('full').onchange=()=>{
   localStorage.setItem(quotaKey(slot),$('full').checked?'1':'0');
 };
 $('retry').onclick=async()=>{
   if(busy||!pending(seen))return;
   const k=slot;
   localStorage.removeItem(quotaKey(k));
   await refresh(true);
   if(k===slot&&seen?.used)channel?.postMessage(k);
 };
 addEventListener('storage',e=>{
   if(e.key===quotaKey(slot))$('full').checked=full(slot);
 });
 if(channel)channel.onmessage=e=>{if(e.data===slot)void refresh()};
 addEventListener('pagehide',()=>{seq++;life.abort();reset()});
 addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
 addEventListener('focus',()=>refresh());
 setInterval(()=>{if(!document.hidden)void refresh()},2000);
 $('profile').value=slot;reset();void refresh(true);
})();
