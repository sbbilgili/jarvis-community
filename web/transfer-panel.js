'use strict';
globalThis.JarvisTransferPanel=(x,t)=>{
 const $=id=>document.getElementById(id);
 let vault=null,plan=null,seq=0,timer,scope='',busy=false;
 const fields=['task','note','rem','at','pass'];
 const status=(code,msg)=>{$('result').dataset.code=code;$('result').textContent=msg};
 function lock(value){
  busy=value;
  for(const id of [...fields,'review','recall','forget','commit','records','add','migrate','secret','archive','exportFile','importFile','undo'])$(id).disabled=value;
  if(!value&&vault&&scope===x.view().profile)render();
 }
 function cancel(){
  if(!vault)return;
  const was=busy||plan;seq++;vault.cancel();plan=null;clearTimeout(timer);lock(false);
  $('confirmation').hidden=true;$('summary').textContent='';
  if(was)status('cancel',t('İşlem durduruldu. Durumu kontrol etmek için kaydı aç.','Stopped. Open the record to check its state.'));
 }
 function reset(){
  cancel();vault?.close();vault=null;
  $('secret').value=$('archive').value='';$('portable').open=false;fields.forEach(k=>$(k).value='');$('alarm').textContent='';status('closed','');
  $('editor').hidden=true;$('records').replaceChildren();
  scope=x.view().profile;
  const labels={ctitle:['C03 · Görev hafızası','C03 · Task memory'],access:['Yerel hafızaya izin ver','Allow local memory'],
   undo:['Son geri yüklemeyi geri al · Önizle','Preview undo of last restore'],
   undoHelp:['Yalnız son birleştirme geri alınabilir. Liste parolanı gir. Sonradan eklenen ve düzenlenen kayıtlar korunur. Kaydedilmemiş taslaklar temizlenir.','Only the latest merge can be undone. Enter your list password. Later additions and edits stay. Unsaved drafts are cleared.'],
   backupLabel:['Şifreli yedek ve geri yükleme','Encrypted backup and restore'],
   backupHelp:['Üstte liste parolanı gir. Boş hedefte bu parola yeni listenin parolası olur. Aşağıda ayrı bir yedek parolası kullan. İndirme yalnız kayıtlı listeyi içerir. Geri yükleme taslağı temizler.','Enter the list password above. For an empty destination this sets the new list password. Use a separate backup password below. Only saved items are exported. Restore clears the draft.'],
   secretLabel:['Yedek parolası · 12–128 karakter','Backup password · 12–128 characters'],
   fileLabel:['Yerel .jcb dosyası','Local .jcb file'],exportFile:['Şifreli yedeği indir','Download encrypted backup'],importFile:['Birleştirmeyi önizle','Preview merge'],
   scope:['Şifreli liste profilinle ayrılır. Yeni kayıt için + düğmesini kullan. Uyarılar açık ve görünür panelde çalışır. Yalnız örnek veri kullan.','Encrypted list per profile. Use + for a new item. Alerts require a visible, unlocked panel. Use sample data only.'],
   listLabel:['Kayıtlar','Records'],add:['+ Yeni kayıt','+ New item'],migrate:['Geçişi önizle','Review migration'],
   passLabel:['Deneme parolası · en az 12 karakter','Practice passphrase · 12 characters minimum'],recall:['Kaydı aç','Open record'],
   taskLabel:['Görev','Task'],noteLabel:['Not','Note'],remLabel:['Hatırlatıcı','Reminder'],atLabel:['Yerel tarih ve saat','Local date and time'],review:['Kaydı önizle','Review save'],forget:['Silmeyi önizle','Review deletion'],discard:['İptal','Cancel']};
  for(const [k,pair] of Object.entries(labels))$(k).textContent=t(...pair);
 }
 function render(){
  const {items,index,old}=vault.state(),list=$('records');
  list.replaceChildren();
  items.forEach((r,i)=>list.add(new Option((i+1)+' · '+(r.task||r.reminder||r.note).slice(0,50),String(i))));
  if(index<0)list.add(new Option(t('Yeni taslak','New draft'),'-1'));
  list.value=String(index);
  $('listLabel').textContent=t('Kayıtlar','Records')+' ('+items.length+')';
  $('migrate').hidden=!old;
  for(const id of ['task','note','rem','at','review','add','records'])$(id).disabled=old;
  $('forget').disabled=old||index<0;
  $('undoBox').hidden=!vault.state().canUndo;
  $('exportFile').disabled=old||!items.length;
  $('importFile').disabled=old||(!items.length&&vault.exists());
 }
 function choose(i){
  if(!vault||busy)return;cancel();
  try{
   const d=vault.select(i);render();$('pass').value='';
   fill(d||{task:'',note:'',reminder:'',at:null});
   status('selected',d?t('Kayıt seçildi.','Item selected.'):t('Yeni taslak.','New draft.'));
  }catch{status('locked',t('Önce listeyi aç.','Open the list first.'))}
 }
 $('records').onchange=e=>{if(e.isTrusted)choose(Number(e.target.value))};
 $('add').onclick=e=>{if(e.isTrusted)choose(-1)};
 $('migrate').onclick=e=>{if(e.isTrusted)preview('migrate')};
 function open(){
  if(vault)return true;
  try{
   if(!navigator.locks?.request||!crypto.subtle)throw Error();
   const instance=JarvisCollection.create({profile:scope,local:localStorage,locks:navigator.locks,crypto,
    fresh:()=>vault===instance&&scope===x.view().profile});
   vault=instance;render();
   const exists=vault.exists();$('editor').hidden=false;
   $('access').textContent=t('İzni kaldır ve kilitle','Revoke and lock');
   status('open',exists?t('Önce kayıtlı veriyi aç.','Open the existing record first.'):t('Henüz kayıt yok.','No saved record.'));
   return true;
  }catch{reset();status('unsupported',t('Yerel depolama veya kilit kullanılamıyor.','Local storage or locks unavailable.'));return false}
 }
 $('access').onclick=e=>{if(e.isTrusted)vault?reset():open()};
 fields.forEach(k=>$(k).oninput=()=>{if(plan)cancel()});
 function data(){
  return {task:$('task').value,note:$('note').value,reminder:$('rem').value,at:$('at').value?new Date($('at').value).getTime():null};
 }
 function fill(d){
  $('task').value=d.task;$('note').value=d.note;$('rem').value=d.reminder;
  $('at').value=d.at?new Date(d.at-new Date(d.at).getTimezoneOffset()*60000).toISOString().slice(0,19):'';
 }
 for(const id of ['secret','archive'])$(id).oninput=()=>{if(plan||busy)cancel()};
 function describe(r){
  return [r.task,r.note,r.reminder,r.at?new Date(r.at).toLocaleString(t('tr-TR','en-GB')):''].filter(Boolean).join(' · ');
 }
 async function portable(download){
  if(!vault||busy)return;
  cancel();
  const current=vault,id=++seq,pass=$('pass').value,secret=$('secret').value,file=$('archive').files[0];
  if(pass.trim().length<12||secret.trim().length<12){status('password',t('İki parolayı da gir.','Enter both passwords.'));return}
  const active=()=>id===seq&&vault===current&&!document.hidden;
  lock(true);status('busy',t('Doğrulanıyor…','Verifying…'));
  try{
   if(download){
    const text=await current.backup(pass,secret);
    if(!active())return;
    const link=document.createElement('a'),url=URL.createObjectURL(new Blob([text],{type:'application/octet-stream'}));
    link.href=url;link.download='Jarvis-C03-'+scope+'.jcb';link.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
    $('pass').value='';status('exported',t('Şifreli dosya hazırlandı.','Encrypted file prepared.'));return;
   }
   if(!file||file.size>128004||!file.size)throw Error('format');
   const text=await file.text();if(!active())return;
   const result=await current.restore(text,secret);if(!active())return;
   plan=result;
   const labels={add:t('Ekle','Add'),conflict:t('İkisini koru','Keep both'),duplicate:t('Yinelenen','Duplicate')};
   const counts=Object.keys(labels).map(k=>labels[k]+' '+plan.changes.filter(c=>c.type===k).length);
   const lines=plan.changes.map((c,i)=>[
    (i+1)+'. '+labels[c.type],c.type==='conflict'?t('Yerel · ','Local · ')+describe(c.local):'',
    t('Yedek · ','Backup · ')+describe(c.data),
    c.data.at?(c.fired?t('Gösterildi','Delivered'):t('Bekliyor','Pending')):''
   ].filter(Boolean).join('\n'));
   $('summary').textContent=[$('profile').selectedOptions[0].textContent,counts.join('   '),...(plan.changed&&current.state().canUndo?[t('Bu işlem önceki geri alma noktasının yerini alır.','This replaces the previous undo point.')]:[]),...lines].join('\n\n');
   $('commit').textContent=plan.changed?t('Onayla ve birleştir','Confirm merge'):t('Değişiklik yok · Kapat','No changes · Close');
   $('confirmation').hidden=false;timer=setTimeout(cancel,60000);
   status('review',t('Yerel kayıtlar korunur. Onay 60 saniye geçerli.','Local items retained. Approve within 60 seconds.'));
  }catch(e){
   if(active())status('error',e.message==='full'?t('Liste kapasitesi aşıldı. Hiçbir kayıt yazılmadı.','Capacity exceeded. Nothing written.'):t('Dosyayı, parolaları ve profili kontrol et. Liste değişmedi.','Check file, passwords and profile. List unchanged.'));
  }finally{if(id===seq){$('secret').value='';lock(false)}}
 }
 $('exportFile').onclick=e=>{if(e.isTrusted)portable(true)};
 $('importFile').onclick=e=>{if(e.isTrusted)portable(false)};
 $('undo').onclick=e=>{
  if(!e.isTrusted||!vault||busy||document.hidden)return;
  cancel();
  if($('pass').value.trim().length<12){status('password',t('Liste parolanı gir.','Enter your list password.'));return}
  try{
   plan=vault.undo();
   const labels={remove:t('Kaldır','Remove'),keep:t('Koru','Keep'),pending:t('Uyarıyı yeniden beklemeye al','Reset alert to pending')};
   const totals=Object.entries(labels).map(([k,label])=>label+' '+plan.changes.filter(c=>c.type===k).length);
   const lines=plan.changes.map((c,i)=>[(i+1)+'. '+labels[c.type],describe(c.data),
    c.data.at&&c.type!=='remove'?(c.fired?t('Gösterildi','Delivered'):t('Bekliyor','Pending')):''].filter(Boolean).join('\n'));
   $('summary').textContent=[t('Geri alma','Undo')+' · '+$('profile').selectedOptions[0].textContent,
    totals.join('   '),...lines,t('Bu işlem geri alma noktasını kapatır.','This consumes the undo point.')].join('\n\n');
   $('commit').textContent=t('Onayla ve geri al','Confirm undo');
   $('confirmation').hidden=false;timer=setTimeout(cancel,60000);
   status('review',t('Listeyi kontrol et. Onay 60 saniye geçerli.','Check the list. Approve within 60 seconds.'));
  }catch{status('error',t('Listeyi yeniden aç.','Reopen the list.'))}
 };
 function preview(kind){
  if(!vault||busy)return;cancel();
  if((kind!=='forget'||vault.state().items.length>1)&&$('pass').value.trim().length<12){status('password',t('En az 12 karakterlik deneme parolası gir.','Enter at least 12 characters.'));return}
  try{
   plan=vault.preview(kind,data());const r=plan.data;
   const verb=kind==='migrate'?t('rc.269 kaydını şifreli listeye taşı','Move rc.269 record into encrypted list'):kind==='forget'?t('Kalıcı silme','Delete permanently'):plan.replace?t('Mevcut kaydı değiştir','Replace record'):t('Yeni kayıt','New record');
   $('summary').textContent=[verb+' · '+$('profile').selectedOptions[0].textContent+' · C03',
    $('taskLabel').textContent+' — '+(r.task||'—'),$('noteLabel').textContent+' — '+(r.note||'—'),
    $('remLabel').textContent+' — '+(r.reminder||'—'),$('atLabel').textContent+' — '+(r.at?new Date(r.at).toLocaleString():'—')].join('\n');
   $('commit').textContent=kind==='migrate'?t('Onayla ve taşı','Confirm migration'):kind==='forget'?t('Onayla ve sil','Confirm deletion'):t('Onayla ve kaydet','Confirm save');
   $('confirmation').hidden=false;status('review',t('Onay 60 saniye geçerli.','Approval expires in 60 seconds.'));
   timer=setTimeout(cancel,60000);
  }catch(e){status('invalid',e.message==='full'?t('Liste kapasitesi doldu. Mevcut kayıtlar korundu.','List full. Existing items retained.'):e.message==='time'?t('Hatırlatıcı metnini ve ileri bir tarih gir.','Enter a reminder and a future time.'):t('Kaydı aç veya alanları kontrol et.','Open the record or check the fields.'))}
 }
 async function run(read){
  if(!vault||busy||(!read&&!plan))return;
  const id=++seq,p=plan,pass=$('pass').value;
  plan=null;clearTimeout(timer);$('confirmation').hidden=true;$('summary').textContent='';lock(true);
  status('busy',t('İşlem sürüyor…','Working…'));
  try{
   const value=await (read?vault.recall(pass):vault.confirm(p,true,pass));
   if(id!==seq)return;
   $('pass').value='';
   if(value){
    fill(value);render();
    if(vault.state().old)status('legacy',t('rc.269 · Salt okunur. Aynı parolayı gir ve geçişi önizle.','rc.269 · Read only. Re-enter the same password to review migration.'));
    else if(p?.kind==='undo'){$('secret').value=$('archive').value='';status('undone',t('Geri alma tamamlandı.','Restore undone.'))}
    else if(p?.kind==='restore'){$('archive').value='';status('restored',p.changed?t('Liste birleştirildi.','List merged.'):t('Liste değişmedi.','List unchanged.'))}
    else if(p?.kind==='forget')status('forgotten',t('Seçili kayıt silindi.','Selected item removed.'));
    else status(read?'recalled':'saved',read?t('Kayıt açıldı.','Record opened.'):t('Kaydedildi ve geri okundu.','Saved and verified.'));
   }else{reset();if(p?.kind==='undo')status('undone',t('Geri alındı. Liste boş.','Restore undone. List empty.'));else status('forgotten',t('Kayıt silindi.','Record deleted.'))}
  }catch{
   if(id===seq){$('secret').value=$('archive').value='';$('portable').open=false;fields.forEach(k=>$(k).value='');$('alarm').textContent='';status('error',read?t('Kayıt açılamadı. Profili ve parolayı kontrol et.','Cannot open. Check profile and passphrase.'):t('Sonuç doğrulanamadı. Yeniden yazmadan önce kaydı aç.','Unverified. Open before trying again.'));}
  }finally{if(id===seq)lock(false)}
 }
 $('recall').onclick=e=>{if(e.isTrusted&&!busy){cancel();run(true)}};
 $('review').onclick=e=>{if(e.isTrusted)preview('save')};
 $('forget').onclick=e=>{if(e.isTrusted)preview('forget')};
 $('commit').onclick=e=>{if(e.isTrusted&&!document.hidden)run(false)};
 $('discard').onclick=cancel;
 window.addEventListener('storage',e=>{if(vault&&(e.key===null||e.key===vault.key)){reset();status('changed',t('Başka sekmede değişti. Kaydı yeniden aç.','Changed in another tab. Reopen.'))}});
 setInterval(async()=>{
  if(!vault||busy||document.hidden)return;
  const current=vault;
  try{const msg=await current.due();if(msg&&vault===current)$('alarm').textContent+=($('alarm').textContent?'\n':'')+t('Hatırlatıcı · ','Reminder · ')+msg}
  catch{if(vault===current)status('error',t('Uyarı durumu okunamadı.','Cannot check alert.'))}
 },500);
 function buttons(row){
  const wrap=document.createElement('div'),src=document.createElement('select');
  wrap.className='copyrow';src.setAttribute('aria-label',t('Aktarılacak metin','Source text'));
  src.add(new Option(t('Mesajım','My message'),'question'));src.add(new Option(t('Yanıt','Reply'),'answer'));wrap.append(src);
  for(const [k,id] of [['task','task'],['note','note'],['reminder','rem']]){
   const b=document.createElement('button');b.dataset.copy=k;b.textContent='+ '+$(id+'Label').textContent;
   b.onclick=e=>{
    if(!e.isTrusted||busy||!wrap.isConnected)return;
    if(!vault){status('denied',t('Önce yerel hafızaya izin ver.','Allow local memory first.'));$('access').focus();return}
    if(vault.state().old)return;cancel();const value=JarvisTransfer.fromTurn(row,src.value,k,data())[k];
    if(value.length>$(id).maxLength){status('length',t('Metin çok uzun. Daha kısa bir metin seç.','Text too long. Choose a shorter passage.'));return}
    $(id).value=value;$(id).focus();status('draft',t('Taslak hazır. Henüz kaydedilmedi.','Draft ready. Not yet saved.'));
   };wrap.append(b);
  }
  return wrap;
 }
 return {reset,buttons,cancel};
};
