(() => {
'use strict';
const C=globalThis.JarvisCommands,H=globalThis.JarvisTaskHistory;
const $=id=>document.getElementById(id);
const session=globalThis.JarvisProfiles.open({
  getItem:key=>sessionStorage.getItem(key),setItem:(key,value)=>sessionStorage.setItem(key,value)
},{
  keys:()=>Array.from({length:localStorage.length},(_,i)=>localStorage.key(i)).filter(k=>k!==null),getItem:key=>localStorage.getItem(key),setItem:(key,value)=>localStorage.setItem(key,value),
  removeItem:key=>localStorage.removeItem(key)
});
const db=session.storage;
const packs=globalThis.JarvisPackStore.open(db);
let disposeHub=null,disposePack=null,disposeContext=null;
const words={
  tools:['Belge ve araştırma','Documents and research'],
  taskContext:['Görev hafızası','Task memory'],
  spaces:['Çalışma alanları','Workspaces'],spaceNow:['Etkin çalışma alanı','Active workspace'],
  defaultSpace:['Ana alan','Default workspace'],
  otherSpace:['Yedek bu çalışma alanına ait değil. Doğru alanı aç. Eksik bir alanı Çalışma alanları bölümünden geri yükleyebilirsin.',
    'This backup belongs to another workspace. Select the matching one or recover a missing workspace under Workspaces.'],
  modules:['Modül izinleri','Module permissions'],
  limited:['Sınırlı modüller','Limited modules'],
  offModule:['Bu işlem kapalı. Modül izinlerini kontrol et.','This action is off. Check Module permissions.'],
  historyDamage:['Görev geçmişi okunamadı. İş panelinden geçmişi kontrol et.','Cannot read task history. Check the Work board.'],
  historyClear:['Görev geçmişi de silinir ve kapanır.','This also erases and turns off task history.'],
  historyKeep:['Silinen görev yerel geçmişte tutulur.','The deleted task stays in local history.'],
  dropSteps:['Bu görevin alt görev geçmişi kalıcı olarak silinir.','This task’s subtask history will be erased permanently.'],
  workBoard:['İş paneli','Work board'],doing:['Devam ediyor','In progress'],
  boardLocal:['İş paneli için BASLAT.cmd ile yerel sunucuyu başlat.','Use BASLAT.cmd to start the local server for the work board.'],
  leavePacks:['Paneli açarsan geçici komut paketleri kapanacak. Devam edilsin mi?','Opening the board will close temporary command packs. Continue?'],
  profiles:['Profiller','Profiles'],personal:['Kişisel','Personal'],work:['İş','Work'],
  viewer:['Salt okunur','Read only'],editor:['Düzenleme','Edit'],
  localProfile:['Bu sekmede','This tab'],profileProblem:['Profil seçimini kontrol et.','Check your profile selection.'],
  readonly:['Salt okunur modda değişiklik yapılamaz. Profillerden düzenlemeye geçebilirsin.',
    'Read-only mode prevents changes. Switch to editing in Profiles.'],
  viewerHint:['Örn. Görev özeti','Try “Task summary”'],
  viewerNotice:['Değişiklikler kapalı','Changes disabled'],
  finishText:['Önce komut kutusundaki metni gönder veya temizle.','Send or clear the current input first.'],
  otherProfile:['Yedek farklı bir profile ait. Hedef profilini kontrol et.','Backup belongs to another profile. Check the destination.'],
  skipInput:['Komut kutusuna geç','Skip to command'],
  skipTasks:['Görevlere geç','Skip to tasks'],
  skipReminders:['Hatırlatıcılara geç','Skip to reminders'],
  commandLabel:['Komut','Command'],
  keyboard:['Enter komutu gönderir. Önizlemede Tab ile Onayla’ya geç, Esc ile iptal et.','Enter sends the command. In preview, Tab to Confirm or press Esc to cancel.'],
  devicePanel:['Cihaz denemeleri ↗','Device trials ↗'],
  pilot:['Deneme modu ↗','Try demo ↗'],
  packs:['Eklentiler','Extensions'],packLabel:['Eklenti','Extension'],
  packSaved:['Eklenti kaydedildi','Extension saved'],packRemoved:['Eklenti kaydı silindi','Saved pack removed'],
  packReset:['Eklenti kayıtları sıfırlandı','Saved packs reset'],packRestored:['Önceki sürüme dönüldü','Previous version restored'],
  packPaused:['Paket kapalı','Pack disabled'],
  packChanged:['Eklenti kaydı değişti. Kaydedilen paketler için F5 ile yenile.','Saved packs changed. Reload to use them.'],
  packAlert:['Kayıtları kontrol et','Review saved packs'],
  packUpdated:['Eklenti güncellendi','Extension updated'],
  packOn:['Eklenti etkin','Extension enabled'],packOff:['Eklenti kapatıldı','Extension disabled'],
  tryCommand:['Şunu dene','Try this command'],
  backups:['Yedekle ve geri yükle','Backup and restore'],
  currentList:['Bu cihazda','On this device'],download:['JSON yedeğini indir','Download JSON backup'],
  plainFile:['Görevler, notlar, alt görevler ve hatırlatıcılar şifresiz kaydedilir. Yedeği özel bir klasörde tut.','Tasks, notes, checklists and reminders are unencrypted. Store the backup in a private folder.'],
  linked:['Önce İş panelinde bu görevin alt görevlerini, notunu ve ilgili bağlantıları kaldır.','Remove this task’s checklist, note and related links on the Work board first.'],
  partial:['Bağımsız görevleri önizle','Preview independent tasks'],
  savePartial:['Görevleri ekle','Add tasks'],
  collision:['Yedekteki görev ayrıntıları mevcut listeyle çakışıyor. Liste değişmedi. Tüm yedeği açmak için boş bir tarayıcı profili kullan.','Task details conflict with this list. Nothing changed. Use an empty browser profile for a full restore.'],
  checklistCount:['kontrol listesi','checklists'],
  noteCount:['görev notu','task notes'],
  keepExisting:['Yalnızca eksik kayıtlar eklenir. Aynı adlı görevlerde mevcut durum korunur. Dosyayı seçtikten sonra önizlemeyi kontrol et.','Only missing items will be added. Existing tasks keep their current status. Review the preview after choosing a file.'],
  chooseFile:['Yedek dosyası seç','Choose backup file'],merge:['Kayıtları ekle','Add items'],
  reading:['Yedek kontrol ediliyor…','Checking file…'],toAdd:['Eklenecek','To add'],skipped:['Atlanan','Skipped'],
  tooLarge:['Sınır 2 MiB ve toplam 5.000 kayıttır. Liste değişmedi.','Limit of 2 MiB and 5,000 total items. List unchanged.'],
  badBackup:['Geçerli bir Jarvis Community yedeği okunamadı. Liste değişmedi.','Could not read a valid Jarvis Community backup. List unchanged.'],
  noAdditions:['Eklenecek yeni kayıt yok. Liste değişmedi.','No new items. List unchanged.'],
  merged:['Kayıtlar eklendi ve doğrulandı','Items added and verified'],
  downloadStarted:['İndirme başlatıldı. Dosyayı tarayıcının indirmeler bölümünde kontrol et.','Download requested. Check your browser downloads.'],
  downloadFailed:['Yedek hazırlanamadı. Tarayıcıyı ve kayıtları kontrol et.','Could not prepare a backup. Check your browser and storage.'],
  overdue:['Süresi geçmiş','Overdue'],alarmItem:['Hatırlatıcı','Reminder'],openItem:['Açık görev','Open task'],completeItem:['Tamamlandı','Completed task'],
  micUncertain:['Mikrofonun durumu doğrulanamadı. Durdurma isteği başarısız oldu. Tarayıcının mikrofon göstergesini kontrol et. Yazıyla devam edebilirsin.',
    'Microphone status could not be verified. The stop request failed. Check your browser’s microphone indicator. You can keep typing.'],
  ready:['Komut bekliyor','Ready'], listening:['Dinliyorum','Listening'], pending:['Onay bekliyor','Review change'],
  title:['Nasıl yardımcı olayım?','How can I help?'],
  intro:['Mikrofona dokun veya aşağıya bir komut yaz.','Tap the microphone or type a command below.'],
  type:['Örn. Görev ekle sunum hazırla','Try “Add task prepare slides”'],
  mic:['Sesli komut ver','Voice input'], sound:['Sesli yanıtlar','Spoken replies'], send:['Komutu çalıştır','Run command'],
  help:['Komutlar ve gizlilik','Commands and privacy'], close:['Kapat','Close'], commands:['Komutlar','Commands'],
  confirm:['Onayla','Confirm'], cancel:['İptal','Cancel'], next:['Önizle','Preview'],
  tasks:['Görevlerim','My tasks'], reminders:['Hatırlatıcılar','Reminders'], add:['Görev ekle','Add task'],
  newReminder:['Hatırlatıcı ekle','Add reminder'], noTasks:['Henüz görevin yok.','No tasks yet.'],
  noRem:['Planlanmış hatırlatıcı yok.','No scheduled reminders.'],
  remNote:['Sekmeyi açık tut. Dönüşte uyarılar sessiz gösterilir.','Keep this tab open. Catch-up alerts are silent.'],
  privacy:['Görevler bu tarayıcıda saklanır.','Tasks stay in this browser.'],
  volatile:['Kalıcı kayıt kapalı. Bu sekmeyi kapatırsan değişiklikler kaybolur.','No persistent storage. Changes will be lost when this tab closes.'],
  invalid:['Kayıt okunamadı. Var olan verilere dokunulmadı.','Could not read saved data. Existing data was left untouched.'],
  storage:['Kayıt doğrulanamadı. Sayfayı yenile ve listeyi kontrol et.','Save could not be verified. Refresh to check the list.'],
  time:['Saat kaç?','What time is it?'], list:['Görevlerimi göster','List my tasks'],
  addExample:['Sunum taslağını hazırla','Prepare the presentation'], remExample:['Mola ver','Take a break'],
  formTitle:['Görev adı','Task name'], min:['dakika','minutes'], sec:['saniye','seconds'], hour:['saat','hours'], after:['Ne kadar sonra?','After'],
  text:['Hatırlatma metni','Reminder text'], rename:['Görevi yeniden adlandır','Rename task'],
  done:['Görevi tamamla','Complete task'],reopen:['Görevi yeniden aç','Reopen task'], remove:['Görevi sil','Delete task'],
  clear:['Tüm görev ve hatırlatıcıları sil','Delete all tasks and reminders'],clearNote:['Seçili alanın görevleri, alt görevleri, notları ve hatırlatıcıları silinecek. Geri alınamaz.','This permanently clears tasks, checklists, notes and reminders in the selected area.'],
  postpone:['10 sn ertele','Snooze 10 s'], remind:['Hatırlatıcı kur','Set reminder'], dismiss:['Hatırlatıcıyı kaldır','Dismiss reminder'], empty:['Liste boş','List is empty'],
  saved:['Kaydedildi ve doğrulandı','Saved and verified'],tempSaved:['Bu oturumda uygulandı','Applied in this session'],
  cancelled:['İşlem iptal edildi','Change cancelled'], unchanged:['Liste değişmedi.','List unchanged.'],
  review:['Onayla veya iptal et.','Confirm or cancel.'], blocked:['Önce mevcut işlemi onayla veya iptal et.','Confirm or cancel the current change first.'],
  nothing:['Onay bekleyen bir işlem yok.','There is no pending change.'],error:['Kontrol edelim','Please check'],
  stale:['Liste değişti. Güncel listeyi kontrol edip tekrar dene.','List changed. Review the latest list and retry.'],
  duplicate:['Bu görev adı zaten var.','This task name already exists.'],same:['Görev zaten bu durumda.','This change is already in place.'],
  missing:['Bu numarada bir kayıt bulunamadı.','No item with this number.'],input:['Daha kısa bir komut dene.','Try a shorter command.'],
  badTitle:['Başlık 1–100 karakter olmalı.','Use a title of 1–100 characters.'],duration:['1 saniye ile 7 gün arası bir süre seç.','Choose a delay from 1 second to 7 days.'],
  unknown:['Komutu tanıyamadım. Örnekler için Komutlar’a dokun.','Unrecognized command. Select Commands for examples.'],
  check:['Mikrofon testi','Microphone test'],
  inputLevel:['Ses girişini yerel olarak ölç ↗','Check input level locally ↗'],
  starting:['Mikrofon açılıyor…','Starting microphone…'],
  consent:['Sesli komut isteğe bağlıdır. Tarayıcın sesi tanıma hizmetine gönderebilir. Özel bilgi söyleme. Jarvis ses dosyası kaydetmez.','Voice is optional. Your browser may send audio to its recognition provider. Avoid private details. Jarvis records no audio files.'],
  listen:['Mikrofonu başlat','Start microphone'],stop:['Dinlemeyi durdur','Stop listening'],talk:['Şimdi konuşabilirsin.','Speak now.'],
  mute:['Sesli yanıt kapalı','Spoken replies off'],speak:['Sesli yanıt açık','Spoken replies on'],
  noVoice:['Bu dil için yerel ses bulunamadı. Metin ekranda kalır. Sesli yanıtlar düğmesini tekrar deneyebilirsin.','No local voice found for this language. Text stays on screen. Try Spoken replies again.'],
  voiceReady:['Yerel ses hazır. Açmak için Sesli yanıtlar düğmesine bas.','Local voice ready. Select Spoken replies to turn it on.'],
  keyboardHint:['Klavyeyle devam edebilirsin.','Continue with the keyboard.'],
  voiceError:['Sesli okuma durdu. Metin ekranda kaldı. Yeniden açmak için Sesli yanıtlar düğmesine bas.','Readout stopped. Text is still on screen. Select Spoken replies to turn it back on.'],
  remaining:['kaldı','left'],ask:['Yapay zekâya sor','Ask AI'],
  aiIntro:['OpenAI bağlantısı kapalı. Yerel örneği ücretsiz deneyebilirsin.','OpenAI is off. Try the free local example.'],
  helpIntro:['Örneğe tıklayarak komut kutusuna taşı. Değişiklikleri “Onaylıyorum” veya “İptal et” diyerek de yönetebilirsin.','Select a sample to fill the input. You can also say “Confirm” or “Cancel” when reviewing changes.'],
  helpEnd:['Görevler bu tarayıcı profilinde saklanır. Ortak bir bilgisayarda özel bilgi yazma. Mikrofon ve yapay zekâ isteğe bağlıdır. Sekme uyurken hatırlatmalar gecikebilir.','Tasks use this browser profile. Avoid private information on shared devices. Voice and AI are optional. Sleeping tabs can delay reminders.']
};
const localKey='jarvis.community.v1.tasks';
const isServer=location.origin==='http://127.0.0.1:48321';
let lang='tr',persistent=true,invalid=false,draft=null,consent=false,active=null,ai=false,chatWindow=null;
let data=C.initial(),tabOnly=C.initial();
const tr=()=>lang==='tr';
const t=k=>words[k]?.[tr()?0:1]||k;
const locale=()=>tr()?'tr-TR':'en-US';
const stamp=(ms=Date.now())=>new Date(ms).toLocaleTimeString(locale(),{hour:'2-digit',minute:'2-digit'});
const calendar=()=>new Date().toLocaleDateString(locale(),{weekday:'long',day:'numeric',month:'long',year:'numeric'});
const node=(tag,cls='',value='')=>{const el=document.createElement(tag);el.className=cls;el.textContent=value;return el};
function icon(name) {
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  const use=document.createElementNS(svg.namespaceURI,'use');
  use.setAttribute('href','#i-'+name);svg.setAttribute('aria-hidden','true');svg.append(use);return svg;
}
function label(el,s){el.title=s;el.setAttribute('aria-label',s)}
function button(s,fn,cls='',symbol='') {
  const el=node('button',cls,symbol?'':s);el.type='button';el.onclick=fn;
  if(symbol){el.append(icon(symbol));label(el,s)}
  return el;
}
function read() {
  if(!persistent) return tabOnly;
  const raw=db.getItem(localKey);
  if(raw===null)return C.initial();
  const state=JSON.parse(raw);
  if(!C.valid(state))throw Error('invalid');
  return state;
}
try { db.getItem(localKey); lang=db.getItem('jarvis.community.lang')==='en'?'en':'tr'; }
catch {persistent=false}
try {data=read()} catch {invalid=true}
function soundButton(on){
  $('sound').setAttribute('aria-pressed',String(on));
  $('sound').replaceChildren(icon(on?'on':'off'));
}
const readout=globalThis.JarvisPanelReadout({
  engine:window.speechSynthesis,Utterance:window.SpeechSynthesisUtterance,
  select:engine=>globalThis.JarvisChatVoice.localVoice(engine,lang),
  notify(on,key){
    soundButton(on);
    const note=$('soundStatus');
    note.dataset.warning=String(key==='noVoice'||key==='voiceError');
    note.textContent=key?t(key):'';
    if(key==='voiceError'){
      note.textContent+=' '+t('keyboardHint');
      focusKeyboard();
    }
  }
});
function say(text){
  if(!active&&!document.hidden)readout.say(text);
}
function status(){ $('mode').textContent=t(active?'listening':draft?'pending':'ready') }
function inactiveReview(){}
function message(heading,info='',readOut=true) {
  if(!readOut)readout.stop();
  $('headline').textContent=heading;$('info').textContent=info;$('info').scrollTop=0;
  const infoNode=$('info');
  infoNode.tabIndex=infoNode.scrollHeight>infoNode.clientHeight?0:-1;
  if(!draft)$('confirm').onclick=$('cancel').onclick=inactiveReview;
  $('draft').hidden=!draft;$('suggestions').hidden=!!draft;status();
  if(readOut)say(heading+'. '+info);
}
function home(){message(t('title'),t('intro'),false)}
function error(code){message(t('error'),t(code==='title'?'badTitle':code))}
function packStatus(){
  const el=$('extensions');
  const count=packs.current.packs().length;
  el.setAttribute('data-enabled',String(count>0));
  el.setAttribute('data-attention',String(!!packs.problem));
  label(el,t('packs')+' · '+(packs.problem?t('packAlert'):count+' / '+packs.current.maxPacks));
}
function deny(operation){
  if(session.can(operation))return false;
  message(t('profiles'),t(!session.can('read')?'profileProblem':session.can('edit')?'offModule':'readonly'),false);
  return true;
}
function drawProfile(){
  $('tools').disabled=!session.can('edit')||invalid;
  $('taskContext').disabled=!session.can('chat')||!persistent||invalid;
  const view=!session.can('edit');
  $('workBoard').hidden=session.id!=='work'||!session.can('read')||!persistent||invalid;
  $('workBoard').textContent=t('workBoard');
  $('spaceBar').hidden=session.id!=='work'||!session.can('read')||!persistent;
  $('spaceName').textContent=session.space?.name||t('defaultSpace');
  $('profileName').textContent=t(session.id||'profiles');
  $('profileMode').textContent=session.mode?t(session.mode):'!';
  $('profiles').setAttribute('data-view',String(view));
  label($('profiles'),[t('profiles'),$('profileName').textContent,$('profileMode').textContent].join(' · '));
  const limited=session.modules.ids.some(id=>!session.can(id));
  $('modules').disabled=!session.can('read');
  $('modules').setAttribute('data-limited',String(!view&&limited));
  $('profileNote').textContent=t(session.problem?'profileProblem':view?'viewerNotice':limited?'limited':'localProfile');
  for(const id of ['addTask','taskQuick','addReminder','reminderQuick','confirm','backups'])$(id).disabled=view;
  $('extensions').disabled=!session.can('extensions');
  if(!session.can('chat'))$('ask').disabled=true;
  if(view){
    // In read-only mode every row control is disabled. Keep the lists keyboard-scrollable.
    for(const [id,title] of [['tasks','taskTitle'],['reminders','reminderTitle']]){
      $(id).tabIndex=0;
      $(id).setAttribute('role','region');
      $(id).setAttribute('aria-labelledby',title);
    }
  }
}
function drawText(){
  document.documentElement.lang=lang;
  renderMicWarning();
  document.querySelectorAll('[data-t]').forEach(el=>el.textContent=t(el.dataset.t));
  if(historyUncertain)warnHistory();
  ['tr','en'].forEach(k=>$(k).setAttribute('aria-pressed',String(k===lang)));
  for(const [id,key] of Object.entries({help:'help',sound:'sound',microphone:'mic',close:'close',send:'send',addTask:'add',addReminder:'newReminder',text:'commandLabel'})) label($(id),t(key));
  packStatus();drawProfile();
  $('text').placeholder=t(session.can('edit')?'type':'viewerHint');$('privacy').textContent=t(invalid?'invalid':persistent?'privacy':'volatile');
  soundButton(readout.enabled);
}
function changeLanguage(next) {
  if (lang===next) return;
  if(active)endVoice();
  readout.reset();lang=next;
  try{if(session.can('edit'))db.setItem('jarvis.community.lang',lang)}catch{}
  drawText();render();
  if(draft)showDraft();else if(invalid)error('invalid');else home();
}
function countText(){
  const completed=data.tasks.filter(task=>task.done).length;
  return tr()?completed+' / '+data.tasks.length+' tamamlandı':completed+' of '+data.tasks.length+' complete';
}
function render(now=Date.now()){
  rowGuide.clear();
  const editable=session.can('edit');
  const completed=data.tasks.filter(task=>task.done).length;
  const pct=data.tasks.length?Math.round(100*completed/data.tasks.length):0;
  $('progressText').textContent=countText();$('progress').value=pct;
  label($('progress'),t('tasks'));$('percentage').textContent=pct+'%';
  const focusedRow=focusedItem('task-');
  $('tasks').replaceChildren();
  if(!data.tasks.length) {
    $('tasks').append(node('p','empty',t('noTasks')));
    if(editable)$('tasks').append(button((tr()?'Örnek · ':'Try · ')+t('addExample'),
      ()=>begin({kind:'add',title:t('addExample')}),'small'));
  }
  for (const task of data.tasks) {
    const row=node('div','row'+(task.done?' done':''));
    const name=action=>t(action)+' #'+task.id+' · '+task.title;
    const action=task.done?'reopen':'done';
    const toggle=button('',()=>begin({kind:action,id:task.id}),'tick');
    toggle.id='task-'+task.id+'-toggle';
    label(toggle,name(action));
    if(task.done)toggle.append(icon('check'));
    const title=node('div','name',task.title);title.prepend(node('small','','#'+task.id));
    const rename=button(name('rename'),()=>edit('rename',task),'icon','edit');
    rename.id='task-'+task.id+'-rename';
    rename.setAttribute('aria-haspopup','dialog');
    const remove=button(name('remove'),()=>begin({kind:'remove',id:task.id}),'icon','close');
    remove.id='task-'+task.id+'-remove';
    if(!editable)toggle.disabled=rename.disabled=remove.disabled=true;
    rowGuide.bind(row,'task',task,title);
    row.append(toggle,title,rename,remove);
    $('tasks').append(row);
  }
  if(focusedRow)($(focusedRow)||$('addTask')).focus();
  renderAlarms(now);
}
function focusedItem(prefix){
  const id=document.activeElement?.id;
  return id?.startsWith(prefix)?id:null;
}
function duration(n){return n%3600===0?n/3600+' '+t('hour'):n%60===0?n/60+' '+t('min'):n+' '+t('sec')}
// Rescheduling preserves IDs. Suppress repeats only for the delivered instant.
// A file opened from another extracted folder does not have a reliable shared origin.
const hosted=/^http:\/\/127\.0\.0\.1(?::[0-9]+)?$/.test(location.origin);

let pendingChanges=0;
let historyUncertain=false,historyBlocked=false,recoveringDismiss=false;
const alarmScope=()=>session.id+'.'+(session.space?.id||'main');
function durableDismiss(){
  return sharedHistory()&&typeof IDBKeyRange!=='undefined'&&!!globalThis.crypto?.subtle;
}
function warnHistory(){
  historyUncertain=true;
  const note=document.querySelector('[data-t="remNote"]');
  if(note&&historyBlocked){
    const count=data.reminders.filter(r=>r.at<=Date.now()).length;
    const text=tr()?'Gösterim belirsiz. Uyarı kaydı yazılamıyor. Süresi gelenler listede ('+count+').':
      'Delivery uncertain. Cannot save alert history. Due reminders are listed ('+count+').';
    if(note.textContent!==text)note.textContent=text;
    return;
  }
  if(note)note.textContent=tr()?'Uyarı geçmişi doğrulanamadı. Gösterim belirsiz. Süresi gelenleri listeden kontrol et.':
    'Alert history could not be verified. Delivery is uncertain. Check due reminders in the list.';
}
function sharedHistory(){
  try{return hosted&&persistent&&session.can('edit')&&!!globalThis.indexedDB}catch{return false}
}
const alarms=globalThis.JarvisReminderAlerts(hosted&&persistent?{
  storage:db,
  editable(items){
    if(invalid||!session.can('edit')||items!==data.reminders)return false;
    try{return JSON.stringify(read())===JSON.stringify(data)}catch{return false}
  },
  get openedAt(){return openedAt},
  get tabKey(){return sharedHistory()?null:'jarvis.reminders.tab.'+session.id+'.'+(session.space?.id||'main')},
  warn:warnHistory
}:null);
const alarmList=globalThis.JarvisReminderList($);
function currentFilterView(){
  if(invalid||active||$('dialog').open||!session.can('read')||alarmList.changed(Date.now()))return false;
  // Storage events can arrive after the typed request. Never refresh or write here.
  try{return JSON.stringify(read())===JSON.stringify(data)}catch{return false}
}
const rowGuide=globalThis.JarvisShowOnly.mount({
  getData:()=>data,current:()=>!draft&&currentFilterView(),lang:()=>lang,hint:$('rowGuide'),
  lists:{task:$('tasks'),reminder:$('reminders')},stopOther:()=>alarmList.clearGuide()
});
// Wait for the click target to be fixed before removing a hint that may change layout.
document.addEventListener('click',rowGuide.clear,true);
document.addEventListener('keydown',e=>{if(e.key==='Tab')rowGuide.clear()},true);
function canApplyFilter(){return !draft&&currentFilterView()}
let pendingAlarm=false;
function renderAlarms(now){
  const editable=session.can('edit');
  alarms.prune(data.reminders);
  const focusedRow=focusedItem('reminder-');
  alarmList.render(data.reminders,now,lang,r=>{
    const row=node('div','row'),item=node('div','name',r.title),stamp=node('small');
    stamp.dataset.ref='#'+r.id;
    item.prepend(stamp);
    rowGuide.bind(row,'reminder',r,item);
    const dismiss=button(t('dismiss')+' #'+r.id+' · '+r.title,()=>begin({kind:'dismiss',id:r.id}),'icon','close');
    dismiss.id='reminder-'+r.id+'-dismiss';
    dismiss.disabled=!editable;
    const snooze=button(t('postpone'),()=>begin({kind:'postpone',id:r.id}),'link');
    snooze.id='reminder-'+r.id+'-postpone';
    snooze.disabled=!editable;
    row.append(icon('bell'),item,snooze,dismiss);
    return {row,stamp};
  });
  pendingAlarm=data.reminders.some(r=>alarms.pending(r,now));
  if(!data.reminders.length){
    $('reminders').append(node('p','empty',t('noRem')));
    if(editable)$('reminders').append(button(tr()?'10 sn sonra mola ver':'Take a break in 10 s',
      ()=>begin({kind:'remind',title:t('remExample'),seconds:10}),'small'));
  }
  if(focusedRow)alarmList.focus(focusedRow);
}
// Timers and storage events can both arrive late. Check the saved workspace
// before delivering a batch. Never consume an alert during a review or input.
let lastTick=Date.now(),retryReturn=false;
// pagehide can precede the visibility change. A restored page gets a
// fresh identity so an old lock callback cannot deliver on its behalf.
let alarmPage={checking:false};
function checkAlarms(returning=false,allowRefresh=true){
  const page=alarmPage;
  if(!page||page.checking||recoveringDismiss)return;
  const now=Date.now(),previousTick=lastTick;
  returning=returning||retryReturn||now<lastTick||now-lastTick>5000;
  lastTick=now;
  if(!returning&&(invalid||(!pendingAlarm&&!alarmList.changed(now))))return;
  if(document.hidden||draft||active||$('dialog').open){retryReturn=returning;return}
  retryReturn=false;
  if(!session.can('read'))return;
  let latest;
  try{latest=read()}catch{
    invalid=true;drawText();message(t('error'),t('invalid'),false);return;
  }
  if(invalid||JSON.stringify(latest)!==JSON.stringify(data)){
    data=latest;invalid=false;drawText();render(now);home();
  }else alarmList.update(now);
  if((returning||sharedHistory())&&persistent){
    let locks;
    try{locks=globalThis.navigator?.locks}catch{/* Try the local transaction gate. */}
    if(locks?.request||(hosted&&session.can('edit'))){
      const items=data.reminders.filter(r=>alarms.pending(r,now));
      // A single surviving store may already have covered every due row.
      // Reconcile the other one on return even without a new announcement.
      const repair=returning&&historyUncertain&&sharedHistory();
      if(!items.length&&!historyBlocked&&!repair){pendingAlarm=false;return}
      const snapshot=data;
      let changed=false;
      const valid=()=>{
        if(page!==alarmPage||!session.current()||document.hidden||draft||active||$('dialog').open||invalid||
          !session.can('read')||Date.now()<now)return false;
        try{
          changed=data!==snapshot||JSON.stringify(read())!==JSON.stringify(snapshot);
          return !changed;
        }catch{return false}
      };
      page.checking=true;
      $("reminders").setAttribute("aria-busy","true");
      retryReturn=true;
      const deliver=()=>{
        retryReturn=false;
        if(historyBlocked){
          historyBlocked=false;
          warnHistory();
        }
        announceAlarms(now,
        !returning&&!historyUncertain&&document.hasFocus?.()===true?previousTick:now)};
      const scope=alarmScope();
      const fallback=()=>alarms.serialWake(scope,snapshot.reminders,valid,deliver,now)
        .catch(()=>{
          if(!valid())return;
          if(!sharedHistory()){warnHistory();alarms.restore(snapshot.reminders);deliver();return}
          if(alarms.reserveLocal(snapshot.reminders,now)){
            warnHistory();
            if(valid())deliver();
          }else{
            historyBlocked=true;
            warnHistory();
            pendingAlarm=true;
          }
        });
      const run=locks?.request
        ?alarms.catchUp(locks,scope,items,valid,sharedHistory()?fallback:deliver)
        :fallback();
      run.catch(()=>{if(valid())return fallback()})
        .finally(()=>{
          page.checking=false;
          if(page===alarmPage)$("reminders").setAttribute("aria-busy","false");
          // Another tab can change the batch and close before its storage
          // event arrives. Re-read once, after releasing the selection lock.
          if(page===alarmPage&&changed&&allowRefresh)checkAlarms(true,false);
        });
      return;
    }
  }
  announceAlarms(now,!returning&&document.hasFocus?.()===true?previousTick:now);
}
function announceAlarms(now,speakAfter=now){
  pendingAlarm=false;
  const batch=alarms.take(data.reminders,now,lang,readout.enabled?speakAfter:now);
  if(!batch)return;
  message(batch.heading,batch.info,false);
  alarms.persist(data.reminders);
  if(batch.readout)say(batch.readout);
}
setInterval(()=>checkAlarms(),1000);
function showDraft(notice='',speak=true){
  const d=draft;
  const note=d.action==='clear'?t('clearNote'):d.action==='rename'?'#'+d.id+'  '+d.before+' → '+d.title:
    d.action==='postpone'?'#'+d.id+' '+d.title+' → '+new Date(d.at).toLocaleString(tr()?'tr-TR':'en-US'):
    d.action==='remind'?d.title+' · '+duration(d.seconds):(d.id?'#'+d.id+'  ':'')+d.title;
  const tracked=session.id==='work'&&Object.hasOwn(data,'workHistory');
  const extra=(tracked&&(d.action==='clear'||d.action==='remove')?' '+t(d.action==='clear'?'historyClear':'historyKeep'):'')+
    (d.action==='remove'&&Array.isArray(data.workStepHistory)&&data.workStepHistory.some(e=>e?.id===d.id)?' '+t('dropSteps'):'');
  message(t(d.action),(notice ? notice+'\n' : '')+note+extra+'\n'+t('review'),speak);
}
function block(){
  if(invalid){error('invalid');return true}
  if(!draft)return false;
  showDraft();$('info').textContent+='\n'+t('blocked');$('answer').scrollIntoView({block:'nearest'});return true;
}
// Keep a stable control ID. Rendering can replace the original element.
let reviewOrigin='';
function returnFromReview(){
  const id=reviewOrigin;
  reviewOrigin='';
  if($('dialog').open)return;
  if(id.startsWith('reminder-'))return alarmList.focus(id);
  ($(id)||$(id.startsWith('task-')?'addTask':'text')).focus();
}
function begin(cmd){
  alarmList.clearGuide();
  if(active)endVoice();
  if(block())return;
  if(deny('edit'))return;
  const target=cmd.kind==='postpone'&&data.reminders.find(r=>r.id===cmd.id);
  const d=target?{kind:'draft',action:'postpone',id:target.id,title:target.title,
    revision:data.revision,at:Math.max(Date.now(),target.at)+10000}:C.preview(data,cmd);
  if(d.kind==='error')return error(d.code);
  const origin=document.activeElement?.id;
  reviewOrigin=focusedItem('task-')||focusedItem('reminder-')||
    (['addTask','taskQuick','addReminder','reminderQuick','help','examples'].includes(origin)?origin:'text');
  bindReview(d);
  showDraft();
  $('cancel').focus();
  $('answer').scrollIntoView({block:'nearest'});
}
function bindReview(d){
  // Bind both actions to this preview, even if the next draft looks identical.
  draft=d;
  const review=action=>()=>{
    if(draft!==d)return;
    if(active)endVoice();
    if(draft===d)action();
  };
  $('confirm').onclick=review(confirm);
  $('cancel').onclick=review(cancel);
}
function renewReview(){
  if(!draft)return;
  // Invalidate both captured controls and queued lock grants while retaining
  // the exact preview and revision. Never reparse against a newer list.
  const next={...draft};
  retireReview();
  bindReview(next);
}
// All queued approvals for one review share a cancellation signal.
// Clear the preview first so a late grant or rejection cannot affect its successor.
let reviewLock=null;
function retireReview(){
  draft=null;
  const lock=reviewLock;
  reviewLock=null;
  lock?.abort();
}
function cancel(){
  alarmList.clearGuide();
  if(!draft) return error('nothing');
  retireReview();message(t('cancelled'),t('unchanged'));
  returnFromReview();
}
function writeVerified(state){
  if(!session.can('edit'))throw Error('readonly');
  if(state.workNotes||state.workChecklists)globalThis.JarvisBackup.encode(state,Date.now(),session.id,session.space);
  const json=JSON.stringify(state);
  if(persistent)db.setItem(localKey,json);else tabOnly=state;
  const check=read();
  if(JSON.stringify(check)!==json)throw Error('storage');
  return check;
}
function confirm(){
  alarmList.clearGuide();
  const expected=draft;
  if(!expected)return commitTask();
  // A slow lock failure belongs to the preview that requested it.
  const failed=()=>{if(expected===draft)showDraft(t('storage'))};
  try{
    const reminder=persistent&&['dismiss','postpone'].includes(expected.action);
    const personalReminder=(reminder||(hosted&&persistent&&expected.action==='remind'))&&session.id==='personal'&&globalThis.navigator?.locks?.request;
    if(reminder&&hosted&&!globalThis.navigator?.locks?.request){
      if(!globalThis.indexedDB)return failed();
      const currentPage=alarmPage;
      alarms.serialReview(alarmScope(),()=>{
        if(expected===draft&&currentPage&&alarmPage===currentPage&&session.current())commitTask();
      }).catch(failed);
      return;
    }
    if(session.id==='work'||personalReminder)reviewLock??=new AbortController();
    const page=alarmPage;
    const apply=()=>{if(expected===draft&&page&&page===alarmPage)return commitTask()};
    // Serialize competing reminder reviews before re-reading the workspace.
    const request=personalReminder
      ?navigator.locks.request(db.keyFor(localKey),{signal:reviewLock.signal},apply)
      :session.withTaskLock(apply,reviewLock?.signal);
    request?.catch(failed);
  }catch{failed()}
}
let creating=false,saveEpoch=0;
if($('verifyCreation'))$('verifyCreation').onclick=async()=>{
  if(creating||$('verifyCreation').hidden||!durableDismiss())return;
  const scope=alarmScope(),page=alarmPage;
  saveStatus('pending');
  const epoch=saveEpoch;
  const active=()=>epoch===saveEpoch&&page&&page===alarmPage&&session.current()&&scope===alarmScope()&&session.can('edit');
  try{
    const snapshot=read();
    const result=await alarms.verifyCreation(scope,snapshot,
      ()=>active()&&JSON.stringify(read())===JSON.stringify(snapshot));
    if(active())saveStatus(JSON.stringify(read())===JSON.stringify(snapshot)?result:'uncertain');
  }catch{if(active())saveStatus('uncertain')}
};
function saveStatus(status){
  saveEpoch++;
  const button=$('verifyCreation');
  button.hidden=status!=='uncertain';
  button.textContent=tr()?'Kaydı doğrula':'Verify save';
  const node=$('saveCheck');
  node.dataset.result=status||'';
  node.hidden=!status;
  node.textContent=!status?'':status==='verified'
    ?(tr()?'Mevcut kayıt doğrulandı.':'Existing reminder verified.')
    :status==='missing'?(tr()?'Kayıt bulunamadı. Yeni önizleme ve açık onay gerekiyor.':'Reminder missing. A new preview and explicit approval are required.')
    :status==='pending'
    ?(tr()?'Kayıt doğrulanıyor…':'Verifying save…')
    :(tr()?'Kalıcı kayıt belirsiz. Yeniden denemeden önce listeyi kontrol et.':'Save uncertain. Check the list before retrying.');
}
async function createReminder(before,after,title){
  if(creating)return;
  creating=true;
  const scope=alarmScope(),page=alarmPage;
  const active=()=>page&&page===alarmPage&&session.current()&&session.can('edit')&&scope===alarmScope();
  const check=expected=>{
    if(!active()||JSON.stringify(read())!==JSON.stringify(expected))throw Error('changed');
  };
  try{
    saveStatus('pending');
    message($('saveCheck').textContent,'',false);
    if(!durableDismiss())throw Error('storage');
    await alarms.createVerified(scope,before,after,check,()=>{data=writeVerified(after)});
    check(after);
    render();saveStatus(null);message(t('saved'),title);
  }catch{
    if(active()){
      saveStatus('uncertain');
      if(!draft)message($('saveCheck').textContent,'',false);
      try{data=read();render()}catch{warnHistory()}
    }
  }finally{creating=false}
}
function commitTask(){
  if(deny('edit'))return;
  if(!draft)return error('nothing');
  const d=draft;retireReview();
  try {
    const current=read();
    // A replaced list can reuse the revision before its storage event arrives.
    if(JSON.stringify(data)!==JSON.stringify(current)){
      data=current;render();return error('stale');
    }
    const moved=d.action==='postpone'&&d.revision===current.revision&&d.at>Date.now()
      &&alarms.postpone(current,d.id,d.at);
    if(d.action==='postpone'&&!moved)return error('stale');
    const out=moved?{kind:'saved',state:moved}:session.id==='work'?H.command(current,d):C.apply(current,d);
    if(out.kind!=='saved') {data=current;render();return error(out.code)}
    if(hosted&&persistent&&d.action==='remind')return createReminder(current,out.state,d.title);
    data=writeVerified(out.state);render();message(t(persistent?'saved':'tempSaved'),d.title||t('empty'));
    if((d.action==='dismiss'||moved)&&durableDismiss()){
      pendingChanges++;
      const page=alarmPage;
      $('reminders').setAttribute('data-dismiss-pending','true');
      alarms.recordDismiss(alarmScope(),current,data,d.id)
        .catch(()=>{if(page===alarmPage)warnHistory()})
        .finally(()=>{if(!--pendingChanges)$('reminders').setAttribute('data-dismiss-pending','false')});
    }
    if(d.action==='add')$('tasks').scrollTop=$('tasks').scrollHeight;
  } catch(e) {error(e.message==='large'?'tooLarge':e.message==='history'?'historyDamage':'storage')}
  finally {returnFromReview()}
}
let backupWindow=null;
function checkPacks(){
  if(!packs.invalidate())return;
  if(disposePack)close();
  packStatus();
  if(!draft&&!invalid&&!$('dialog').open)message(t('packs'),t('packChanged'),false);
}
window.addEventListener('pageshow',event=>{
  if(event?.persisted && (session.id==='work'||!session.modules.current())){location.reload();return}
  if(!session.problem&&!session.current()){location.reload();return}
  const restored=!alarmPage;
  if(restored)alarmPage={checking:false};
  checkPacks();
  if(restored||event?.persisted)checkAlarms(true);
});
window.addEventListener('focus',()=>checkAlarms(true));
window.addEventListener('storage',ev=>{
  rowGuide.clear();
  if(ev.key===db.keyFor(globalThis.JarvisPackStore.key)||ev.key===null)checkPacks();
  if(!persistent || (ev.key!==db.keyFor(localKey) && ev.key!==null))return;
  const listening=!!active;
  if(listening)endVoice();
  const onReview=['cancel','confirm'].includes(document.activeElement?.id);
  const pending=!!draft;retireReview();
  try {
    const latest=read();
    // A late event must not clear a summary already shown on return.
    if(!listening&&!pending&&!invalid&&!$('dialog').open&&JSON.stringify(latest)===JSON.stringify(data))return;
    if(!creating&&$('saveCheck')?.dataset?.result)saveStatus('uncertain');
    data=latest;invalid=false;drawText();render();if(pending)error('stale');else home();
  }
  catch {invalid=true;drawText();error('invalid')}
  if(pending && onReview)returnFromReview();
  else reviewOrigin='';
  backupWindow?.changed();
});
function replyCounts(){
  const done=data.tasks.filter(task=>task.done).length;
  const now=Date.now(),due=data.reminders.filter(r=>r.at<=now).length;
  return {lang,done,open:data.tasks.length-done,due,scheduled:data.reminders.length-due};
}
function run(value){
  rowGuide.clear();
  alarmList.clearGuide();
  if(deny('read'))return;
  const command=C.parse(value);
  if(command.kind==='confirm')return confirm();
  if(command.kind==='cancel')return cancel();
  if(block())return;
  switch(command.kind) {
    case 'error': {
      if(command.code!=='unknown')return error(command.code);
      const id=packs.current.matchId(value);
      if(id){
        const [heading,detail]=packs.current(value,replyCounts());
        if(window.JarvisReply.matchId(value))return message(heading,detail);
        return message(heading,detail+'\n'+t('packLabel')+' · '+id);
      }
      return error(command.code);
    }
    case 'time':return message(stamp(),calendar());
    case 'date':return message(calendar(),stamp());
    case 'list':return message(t('tasks'),data.tasks.map(x=>(x.done?'✓ ':'')+'#'+x.id+'  '+x.title).join('\n')||t('noTasks'));
    case 'help':return help();
    default:return begin(command);
  }
}
function dialog(title) {
  rowGuide.clear();
  readout.stop();
  alarmList.clearGuide();
  if(active) endVoice();
  $('dlgTitle').textContent=title;$('body').replaceChildren();
  $('dialog').showModal();return $('body');
}
function leaveDialog(){
  pendingMic=null;
  disposeHub?.();disposeHub=null;
  $('dialog').classList.remove('hub-open');
  disposeContext?.();disposeContext=null;
  chatWindow?.dispose();chatWindow=null;
  leaveCheck();
  backupWindow?.dispose();backupWindow=null;
  disposePack?.();disposePack=null;
}
function close(){leaveDialog();$('dialog').close()}
function backups(){
  if(deny('backup'))return;
  if(active)endVoice();
  if(block())return;
  const B=globalThis.JarvisBackup;
  const body=dialog(t('backups')),panel=node('section','backup-panel');
  const stats=node('div','backup-stats');
  const download=button(t('download'),saveCopy,'primary backup-download');
  const file=node('input','backup-file');
  file.type='file';file.accept='.json,application/json';file.hidden=true;
  const choose=button(t('chooseFile'),()=>{reset();file.click()},'secondary backup-choose');
  const notice=node('p','backup-notice');notice.setAttribute('role','status');
  const preview=node('section','backup-preview');
  const actions=node('div','actions backup-actions');
  const approve=button(t('merge'),merge,'primary backup-merge');
  const cancel=button(t('cancel'),close,'secondary');
  actions.append(cancel,approve);
  panel.append(stats,node('p','hint',t('plainFile')));
  if(session.id==='work')panel.append(node('p','hint',tr()?
    'Çalışma takvimi ayrı yedeklenir. İş paneli → İş yükü → Çalışma takvimi bölümünü kullan.':
    'Back up the work calendar separately under Work board → Workload → Work calendar.'));
  panel.append(download,node('hr'),node('p','',t('keepExisting')),file,choose,notice,preview,actions);
  body.append(panel);
  let plan=null,sequence=0;
  function reset(note=''){
    sequence++;plan=null;preview.replaceChildren();
    approve.disabled=true;approve.textContent=t('merge');actions.hidden=true;notice.textContent=note;
  }
  function counts(tasks,reminders){
    return tr()?tasks+' görev · '+reminders+' hatırlatıcı':
      tasks+' task'+(tasks===1?'':'s')+' · '+reminders+' reminder'+(reminders===1?'':'s');
  }
  function refreshStats(){
    stats.textContent=t(session.id)+(session.space?' · '+session.space.name:'')+' · '+counts(data.tasks.length,data.reminders.length)+
      (data.workNotes?' · '+data.workNotes.length+' '+t('noteCount'):'')+
      (data.workChecklists?' · '+data.workChecklists.length+' '+t('checklistCount')+' · v6':data.workNotes?' · v5':'');
  }
  function visible(){return $('dialog').open && body.contains(panel)}
  // Closing, changing the chosen file, or editing in another tab cancels a pending read.
  backupWindow={
    changed(){refreshStats();reset(t('stale'))},
    dispose(){reset();body.replaceChildren()}
  };
  refreshStats();reset();
  function saveCopy(){
    if(!visible())return;
    reset();
    try {
      const now=Date.now(),raw=B.encode(read(),now,session.id,session.space);
      const url=URL.createObjectURL(new Blob([raw],{type:'application/json'}));
      const link=node('a');
      link.href=url;link.download='Jarvis-Community-Yedek-'+session.id+(session.space?'-'+session.space.id.slice(0,8):'')+'-'+new Date(now).toISOString().replace(/[:.]/g,'-')+'.json';
      link.hidden=true;panel.append(link);
      try{link.click()}finally{link.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)}
      notice.textContent=t('downloadStarted');
    } catch(e){reset(t(e.message==='large'?'tooLarge':'downloadFailed'))}
  }
  file.onchange=async()=>{
    if(!visible())return;
    const source=file.files?.[0];file.value='';
    reset();if(!source)return;
    const seq=sequence;
    notice.textContent=t('reading');
    try {
      const before=read();
      const raw=await B.readFile(source);
      if(!visible()||sequence!==seq)return;
      if(JSON.stringify(before)!==JSON.stringify(read()))return reset(t('stale'));
      const report=B.compare(before,raw,session.id,session.space);
      function show(independent){
        if(!visible()||seq!==sequence)return;
        function update(selection){
          if(!visible()||seq!==sequence)return;
          plan=null;approve.disabled=true;
          try{
            const next=independent?report.reviewIndependent():report.reviewSelected(selection);
            const {tasks,reminders,skipped,notes,checklists}=next.counts;
            if(!tasks&&!reminders&&!report.optionalCount){
              notice.textContent=t('noAdditions')+' '+t('skipped')+' '+skipped;
              return;
            }
            notice.textContent=t('toAdd')+' · '+counts(tasks,reminders)+
              (notes?' · '+notes+' '+t('noteCount'):'')+
              (checklists?' · '+checklists+' '+t('checklistCount'):'')+' · '+t('skipped')+' '+skipped;
            if(tasks||reminders){plan=next;approve.disabled=false}
          }catch(e){
            if(e.message==='large'&&report.optionalCount)notice.textContent=t('tooLarge');
            else return reset(t(e.message==='large'?'tooLarge':'badBackup'));
          }
          actions.hidden=false;
        }
        approve.textContent=t(independent?'savePartial':'merge');
        preview.replaceChildren(globalThis.JarvisBackupDiff(report,lang,independent,update));
        if(!persistent)preview.append(node('p','hint',t('volatile')));
        update([]);
        if(!actions.hidden)cancel.focus();
      }
      if(!report.counts.conflict){show(false);return}
      notice.textContent=t('collision');
      preview.append(globalThis.JarvisBackupDiff(report,lang));
      if(!report.counts.add)return;
      const partial=button(t('partial')+' · '+report.counts.add,()=>{
        if(!visible()||seq!==sequence||!preview.contains(partial))return;
        try{
          if(JSON.stringify(before)!==JSON.stringify(read()))return reset(t('stale'));
          show(true);
        }catch(e){reset(t(e.message==='large'?'tooLarge':'badBackup'))}
      },'backup-inspect');
      preview.append(partial);
    } catch(e){
      if(visible() && sequence===seq)reset(t(e.message==='collision'?'collision':e.message==='workspace'?'otherSpace':e.message==='profile'?'otherProfile':e.message==='large'?'tooLarge':'badBackup'));
    }
  };
  function merge(){
    const expected=plan;
    const request=session.withTaskLock(()=>{if(expected===plan)commitImport()});
    request?.catch(()=>reset(t('storage')));
  }
  function commitImport(){
    if(!plan || approve.disabled || !visible())return;
    approve.disabled=true;
    const pending=plan;plan=null;
    let saved;
    try {
      const latest=read(),next=pending.apply(latest);
      if(latest===next)return reset(t('noAdditions'));
      saved=writeVerified(next);
    } catch(e){reset(t(e.message==='stale'?'stale':'storage'));return}
    // Mark already overdue imports as visible without speaking their contents.
    const now=Date.now();
    for(const r of saved.reminders.slice(saved.reminders.length-pending.counts.reminders)){
      if(r.at<=now)alarms.remember(r);
    }
    data=saved;render();alarms.persist(data.reminders);close();
    message(t(persistent?'merged':'tempSaved'),counts(pending.counts.tasks,pending.counts.reminders),false);
    $('answer').scrollIntoView({block:'nearest'});
  }
}
$('backups').onclick=backups;

function openExtensions(){
  if(deny('extensions'))return;
  if(active)endVoice();
  if(block())return;
  const body=dialog(t('packs'));
  const visible=()=>disposePack===dispose && $('dialog').open;
  const dispose=window.JarvisExtensionPanel({
    body,lang,node,button,store:packs,getCounts:replyCounts,visible,
    activate(plan,{id,kind}){
      if(!visible()||draft||invalid||!session.can('extensions'))return;
      plan.commit();
      close();packStatus();
      const item=packs.items.find(x=>x.id===id);
      const title={disable:'packOff',resume:'packOn',pin:'packSaved',forget:'packRemoved',
        rollback:'packRestored',replace:'packUpdated',reset:'packReset',add:item?.saved?'packSaved':'packOn'}[kind];
      const summary=item?.enabled?t('tryCommand')+' · '+item.pack.entries(lang)[0].phrases[0]:
        item?id+' · '+t('packPaused'):id;
      const count=t('packs')+' · '+packs.current.packs().length+' / '+packs.current.maxPacks;
      message(t(title),summary?summary+'\n'+count:count,false);
      $('answer').scrollIntoView({block:'nearest'});
    }
  });
  disposePack=dispose;
}
$('extensions').onclick=openExtensions;
function help() {
  const body=dialog(t('help'));
  const id=data.tasks[0]?.id||1;
  body.append(node('p','',t('helpIntro')));
  const examples=tr()?['Görev ekle sunum hazırla','Görevlerimi göster','Görev '+id+' adını Yeni sunum olarak değiştir',
    id+'. görevi tamamla','10 saniye sonra mola ver','Kaç görevim kaldı?','Görev özeti','Bugün günlerden ne?']:
    ['Add task prepare slides','List my tasks','Rename task '+id+' to New slides','Complete task '+id,'Remind me in 10 seconds to stretch','How many tasks are left?','Task summary','What day is it?'];
  if(data.tasks.length)examples.push((tr()?'Yalnızca göster görev #':'Show only task #')+data.tasks[0].id);
  if(data.reminders.length)examples.push((tr()?'Yalnızca göster hatırlatıcı #':'Show only reminder #')+data.reminders[0].id);
  if(data.reminders.length)examples.push(tr()?'Yaklaşan hatırlatıcıların düğmesini göster':'Show the upcoming reminders button',
    tr()?'Filtreleri tanıt':'Tour filters');
  for(const s of examples){
    const b=button(s,()=>{close();$('text').value=s;$('text').focus()},'sample');b.append(icon('send'));body.append(b);
  }
  for(const item of packs.current.entries(lang)){
    const phrase=item.phrases[0];
    const b=button(phrase,()=>{close();$('text').value=phrase;$('text').focus()},'sample pack-example');
    b.append(icon('send'));body.append(b);
  }
  if(!draft&&session.can('extensions'))body.append(button(t('packs'),()=>{close();openExtensions()},'link'));
  body.append(node('p','hint',t('helpEnd')));
  if(session.can('edit')&&(data.tasks.length || data.reminders.length))body.append(button(t('clear'),()=>{close();begin({kind:'clear'})},'danger'));
}
function field(form,name,control){
  const l=node('label','',name);l.append(control);form.append(l);
}
function submit(form,s,fn) {
  const a=node('div','actions'),go=node('button','primary',s);
  go.type='submit';a.append(button(t('cancel'),close,'secondary'),go);form.append(a);
  form.onsubmit=e=>{e.preventDefault();fn()};
}
function edit(kind,task){
  if(deny('edit'))return;
  if(block())return;
  const body=dialog(t(kind)),form=node('form'),input=node('input');
  input.required=true;input.maxLength=100;input.autocomplete='off';input.value=task?.title||'';
  input.placeholder=t(kind==='remind'?'remExample':'addExample');
  field(form,t(kind==='remind'?'text':'formTitle'),input);
  const n=node('input'),units=node('select');
  if(kind==='remind') {
    n.type='number';n.min=1;n.max=10080;n.value=5;n.required=true;
    field(form,t('after'),n);
    for(const [v,k] of [[1,'sec'],[60,'min'],[3600,'hour']])units.add(new Option(t(k),v));
    units.value='60';units.onchange=()=>{n.max=604800/Number(units.value)};field(form,tr()?'Birim':'Unit',units);
  }
  submit(form,t('next'),()=>{close();begin({kind,id:task?.id,title:input.value.trim(),seconds:Number(n.value)*Number(units.value)})});
  body.append(form);input.focus();
}
async function askOpenAI(payload,signal){
  if(!session.can('chat'))throw Error('disabled');
  const intent=payload.history?'follow-up':'single-question';
  const timer=new AbortController();
  // Some transports ignore abort, even while response.json() is pending.
  let stop;
  const cancelled=new Promise((_,reject)=>{
    stop=()=>{reject(Error('cancelled'));timer.abort()};
  });
  signal.addEventListener('abort',stop,{once:true});
  const limit=40000;
  const deadline=performance.now()+limit;
  const timeout=setTimeout(stop,limit);
  // A background tab may run the timer after the network callback.
  function checkDeadline(){
    if(timer.signal.aborted)throw Error('cancelled');
    if(performance.now()>=deadline){
      timer.abort();
      throw Error('timeout');
    }
  }
  async function request(){
    const response=await fetch('/api/ask',{method:'POST',signal:timer.signal,
      headers:{'Content-Type':'application/json','X-Jarvis-Intent':intent},
      body:JSON.stringify(payload)});
    checkDeadline();
    if(!response.ok)throw Object.assign(Error('request'),{status:response.status});
    const body=await response.json();
    checkDeadline();
    return body.answer;
  }
  try{
    return await Promise.race([request(),cancelled]);
  }finally{
    clearTimeout(timeout);
    signal.removeEventListener('abort',stop);
  }
}
function ask(){
  if(deny('chat'))return;
  if(block()||$('dialog').open)return;
  const body=dialog(t('ask'));
  if(!ai)body.append(node('p','',t('aiIntro')));
  chatWindow=globalThis.JarvisChatPanel.mount(body,{
    canChat:()=>session.can('chat'),
    language:lang,respond:ai?askOpenAI:null,voice:globalThis.JarvisChatVoice,autoRead:readout.enabled,
    memory:{mount:(root,options)=>globalThis.JarvisMemoryPanel.mount(root,{...options,storage:db})}
  });
  chatWindow.input.focus();
}
let pendingMic=null,disconnected=false;
const speech=globalThis.JarvisSpeech;
function renderMicWarning(){
  // This page-wide warning must survive task updates and language changes.
  const note=$('panelMicWarning');
  note.hidden=!speech.stopUncertain;
  note.textContent=speech.stopUncertain?t('micUncertain'):'';
}
speech.onStopFailure(renderMicWarning);
let check=null;
function resetMic(){
  active=null;
  $('microphone').classList.remove('listening');
  label($('microphone'),t('mic'));
  status();
}
function endVoice(){
  if(!active)return;
  active.stop();resetMic();
  if(draft)showDraft();else home();
}
function focusKeyboard(){
  if(document.hidden||$('dialog').open||!alarmPage)return;
  const el=document.activeElement;
  if(!el||el===document.body||['microphone','sound','clock','list'].includes(el.id))$('text').focus();
}
function micProblem(code){
  if(code==='network'){
    consent=false;
    renewReview();
    const hint=speech.explain(code,lang)+' '+t('keyboardHint');
    if(draft)showDraft(hint,false);
    else message(t('error'),hint,false);
    focusKeyboard();
    return;
  }
  const reason=speech.explain(code,lang);
  if(draft)showDraft(reason);
  else message(t('error'),reason,false);
}
// A tab can lose its profile before the outgoing document is unloaded.
function voiceProfileCurrent(){
  if(alarmPage&&session.current()&&session.can('read'))return true;
  consent=false;
  if(pendingMic)close();
  if(active){const turn=active;resetMic();turn.stop()}
  retireReview();
  readout.stop();
  $('text').value='';
  home();
  return false;
}
function capture(onStart,onResult,onError){
  readout.stop();
  const turn=speech.session(locale(),()=>{if(active===turn)onStart()},
    choices=>{
      if(active!==turn)return;
      resetMic();
      const result=C.resolveSpeech(choices, packs.current.matchId);
      if(result.kind==='error')return onError(result.code);
      onResult(result.text);
    },
    code=>{
      if(active!==turn||!voiceProfileCurrent())return;
      resetMic();onError(code);
    },{isCurrent:()=>active===turn&&voiceProfileCurrent()});
  active=turn;
  turn.start();
}
function listen(){
  if(!voiceProfileCurrent())return;
  alarmList.clearGuide();
  if($('dialog').open)return;
  if(active)return endVoice();
  if(disconnected)return micProblem('network');
  if(!speech.supported)return micProblem('unsupported');
  if(!consent){
    const body=dialog(t('mic')),row=node('div','actions');
    const request=pendingMic={};
    const current=()=>pendingMic===request&&$('dialog').open;
    row.append(button(t('cancel'),()=>{if(current())close()},'secondary'),button(t('listen'),()=>{
      if(!current()||!voiceProfileCurrent()||disconnected||document.hidden)return;
      close();consent=true;listen();
    },'primary'));
    body.append(node('p','',t('consent')),row);return;
  }
  $('microphone').classList.add('listening');label($('microphone'),t('stop'));
  $('mode').textContent=t('starting');
  if(!draft){$('headline').textContent=t('starting');$('info').textContent=''}
  capture(()=>{
    status();if(!draft)message(t('listening'),t('talk'),false);
  },value=>{if(!$('dialog').open)run(value)},micProblem);
}

// The rehearsal owns its microphone session and cannot dispatch panel actions.
function voiceCheck(){
  if(active)endVoice();
  if(block())return;
  const body=dialog(t('check'));
  check=globalThis.JarvisVoiceCheck.mount(body,lang);
  const level=node('a','check-level',t('inputLevel'));
  level.href='level.html#'+lang;
  level.target='_blank';
  level.rel='noopener noreferrer';
  level.onclick=()=>check?.stop();
  body.append(level);
  if(speech.supported)check.go.focus();
}
function leaveCheck(){
  check?.dispose();
  check=null;
}
function stopListening(){
  readout.stop();
  if(active)endVoice();
  check?.stop();
  chatWindow?.stopAudio();
}
function openProfiles(modules=false){
  if($('dialog').open)return;
  if(active)endVoice();
  if(draft){block();return}
  if($('text').value.trim()){message(t(modules?'modules':'profiles'),t('finishText'),false);$('text').focus();return}
  const body=dialog(t(modules?'modules':'profiles'));
  const temporary=!persistent&&(data.tasks.length>0||data.reminders.length>0);
  const trialCount=packs.items.filter(x=>!x.saved).length;
  const visible=panel=>$('dialog').open&&body.contains(panel);
  if(modules){
    globalThis.JarvisModulePanel({host:body,session,lang,visible,close,temporary,trials:trialCount,
      saved:()=>{close();location.reload()}});
    return;
  }
  globalThis.JarvisProfilePanel({body,session,lang,node,button,close,temporary,trialCount,visible});
}
$('spaces').onclick=()=>{
  if(session.id!=='work'||!persistent||!session.can('read')||$('dialog').open)return;
  if(active)endVoice();
  if(draft){block();return}
  if($('text').value.trim()){message(t('spaces'),t('finishText'),false);$('text').focus();return}
  const host=dialog(t('spaces'));
  globalThis.JarvisSpacePanel({host,session,lang,close,trials:packs.items.filter(x=>!x.saved).length,
    visible:panel=>$('dialog').open&&host.contains(panel),saved:()=>{close();location.reload()}});
};
$('tools').onclick=()=>{
  if(location.protocol==='file:')return message(t('tools'),tr()?'BASLAT.cmd ile aç veya Belge-Arastirma.html önizlemesini kullan.':'Use BASLAT.cmd or the portable Belge-Arastirma.html preview.',false);
  if(!session.can('edit')||block()||$('dialog').open)return;
  const host=dialog(t('tools'));
  $('dialog').classList.add('hub-open');
  disposeHub=globalThis.JarvisToolHub({host,lang,profile:t(session.id)+(session.space?' · '+session.space.name:''),
    close,allowed:()=>session.can('edit')&&$('dialog').open,
    change(){close();openProfiles()},
    memory:$('taskContext').disabled?null:()=>{close();$('taskContext').onclick()}});
};
$('taskContext').onclick=()=>{
  if(deny('chat')||!persistent||block()||$('dialog').open)return;
  disposeContext=globalThis.JarvisTaskContextPanel({host:dialog(t('taskContext')),session,read,lang,close});
};
$('profiles').onclick=()=>openProfiles();
$('modules').onclick=()=>{if(session.can('read'))openProfiles(true)};
$('workBoard').onclick=()=>{
  if(session.id!=='work'||!session.can('read')||!persistent||$('dialog').open)return;
  if(active)endVoice();
  if(block())return;
  if($('text').value.trim()){message(t('workBoard'),t('finishText'),false);$('text').focus();return}
  if(location.protocol==='file:')return message(t('workBoard'),t('boardLocal'),false);
  if(packs.items.some(x=>!x.saved)&&!window.confirm(t('leavePacks')))return;
  location.assign('work.html');
};
$('voiceCheck').onclick=voiceCheck;
$('dialog').oncancel=leaveDialog;
$('dialog').onclose=()=>{if(!$('dialog').open)leaveDialog()};
$('text').oninput=()=>{
  rowGuide.clear();
  if(active)endVoice();
  readout.interrupt();
};
// Connectivity is never permission. Retire even an idle grant or open question.
window.addEventListener('online',()=>{disconnected=false});
window.addEventListener('offline',()=>{
  disconnected=true;
  consent=false;
  if(pendingMic){close();micProblem('network');return}
  if(active){
    active.stop();
    resetMic();
    micProblem('network');
  }else{renewReview();readout.interrupt()}
});
window.addEventListener('pagehide',()=>{
  rowGuide.clear();
  alarmPage=null;
  consent=false;
  if(pendingMic)close();
  alarmList.clearGuide();stopListening();if(chatWindow)close();
});
$('command').onsubmit=e=>{
  e.preventDefault();
  if(active)endVoice();
  const s=$('text').value.trim();
  if(!s)return;
  $('text').value='';
  if(rowGuide.show(s))return;
  const key=C.commandKey(s);
  if(alarmList.tourCommand(key,currentFilterView))return;
  if(alarmList.applyGuide(key,canApplyFilter))return;
  if(session.can('read')&&alarmList.guide(key,currentFilterView))return;
  run(s);
};
$('tr').onclick=()=>changeLanguage('tr');$('en').onclick=()=>changeLanguage('en');
$('addTask').onclick=$('taskQuick').onclick=()=>edit('add');
$('addReminder').onclick=$('reminderQuick').onclick=()=>edit('remind');
$('clock').onclick=()=>{if(active)endVoice();run('time')};
$('list').onclick=()=>{if(active)endVoice();run('list tasks')};
$('examples').onclick=$('help').onclick=help;$('close').onclick=close;
$('ask').onclick=ask;$('microphone').onclick=listen;
$('sound').onclick=()=>{
  if(document.hidden||$('dialog').open)return;
  if(active)endVoice();
  readout.toggle(t('speak'));
};
document.addEventListener('visibilitychange',()=>{
  rowGuide.clear();
  if(document.hidden){alarmList.clearGuide();stopListening()}
  else checkAlarms(true);
});
document.addEventListener('keydown',e=>{
  if(e.key!=='Escape')alarmList.pauseTour();
  if(e.defaultPrevented || e.isComposing || $('dialog').open)return;
  if(e.repeat && e.key==='Enter' && draft){e.preventDefault();return}
  if(e.key!=='Escape' || e.repeat)return;
  if(rowGuide.clear()||alarmList.clearGuide()){e.preventDefault();return}
  if(active)endVoice();else if(draft)cancel();
});
if(isServer&&session.can('chat')){
  $('ask').disabled=true;
  fetch('/api/status',{signal:AbortSignal.timeout(5000)})
    .then(r=>r.json()).then(s=>{ai=s.ai===true}).catch(()=>{})
    .finally(()=>{$('ask').disabled=!session.can('chat')});
}
const openedAt=Date.now();
function openPanel(){
  drawText();home();render(openedAt);
  if(session.problem)message(t('profiles'),t('profileProblem'),false);
  else if(invalid)error('invalid');
  else if(sharedHistory()&&pendingAlarm)checkAlarms(true);
  else {
    alarms.restore(data.reminders);
    announceAlarms(openedAt);
  }
}
if(!invalid&&!session.problem&&durableDismiss()){
  recoveringDismiss=true;
  const original=data,page=alarmPage;
  $('reminders').setAttribute('aria-busy','true');
  let verifiedDecision;
  alarms.recoverDismiss(alarmScope(),original,(state,id)=>{
    const d=C.preview(state,{kind:'dismiss',id});
    return (session.id==='work'?H.command(state,d):C.apply(state,d)).state;
  },entry=>{verifiedDecision=entry}).then(next=>{
    if(page!==alarmPage||!session.current()||!session.can('edit'))return;
    if(!next){data=read();return}
    const scope=alarmScope();
    let matched=false;
    // Two pages can verify the same old snapshot. Re-read under the
    // same IndexedDB transaction gate as competing reminder approvals.
    return alarms.serialReview(scope,retire=>{
      if(page!==alarmPage||!session.current()||!session.can('edit')||alarmScope()!==scope)return;
      const latest=read();
      data=JSON.stringify(latest)===JSON.stringify(original)?writeVerified(next):latest;
      matched=JSON.stringify(data)===JSON.stringify(next);
      if(!matched&&latest.revision>original.revision)retire(verifiedDecision);
    }).then(()=>{
      if(matched&&page===alarmPage&&session.current()&&session.can('edit'))
        return alarms.finishDecision(scope,next);
    });
  }).catch(()=>{warnHistory()}).then(async()=>{
    if(page!==alarmPage||!session.current())return;
    const uncertain=await alarms.uncertainCreation(alarmScope(),data).catch(()=>true);
    if(uncertain&&!creating&&page===alarmPage&&session.current())saveStatus('uncertain');
  }).finally(()=>{
    recoveringDismiss=false;
    $('reminders').setAttribute('aria-busy','false');
    if(page===alarmPage&&session.current())openPanel();
  });
}else openPanel();

// Generative waveform. The shape indicates listening state, not microphone amplitude.
const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d');
const motion=matchMedia('(prefers-reduced-motion: reduce)');
let last=-100;
function draw(ms) {
  if(!document.hidden && ms-last>=48){
    last=ms;
    const w=canvas.clientWidth,h=canvas.clientHeight,px=Math.min(2,devicePixelRatio||1);
    if(canvas.width!==Math.round(w*px)||canvas.height!==Math.round(h*px)){canvas.width=Math.round(w*px);canvas.height=Math.round(h*px)}
    const time=motion.matches?0:ms/2600;
    ctx.setTransform(px,0,0,px,w*px/2,h*px/2);ctx.clearRect(-w/2,-h/2,w,h);
    const scale=Math.min(h*.47,w*.37);
    const grad=ctx.createLinearGradient(-scale*.85,-scale*.55,scale*.72,scale*.62);
    grad.addColorStop(0,'#52ffd1');grad.addColorStop(.43,'#4adff7');grad.addColorStop(.73,'#538bff');grad.addColorStop(1,'#b09aff');
    ctx.strokeStyle=grad;ctx.fillStyle=grad;
    for(let k=0;k<44;k++){
      ctx.beginPath(); const a=k/43;ctx.globalAlpha=.16+.44*a;ctx.lineWidth=.65;
      for(let i=0;i<=240;i++){
        const theta=i*Math.PI/120;
        const drift=(.055*Math.sin(theta*4+time+a*4)+.074*Math.sin(theta*3-time*1.5-a*2)+.047*Math.cos(theta*7+a*3+time*2));
        const rad=scale*(.53+.30*a+drift*(active?1.42:1));
        const x=rad*Math.cos(theta)*1.08,y=rad*Math.sin(theta);
        if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);
      }
      ctx.closePath();ctx.stroke();
    }
    for(let i=0;i<350;i++){
      const angle=i*2.399+time*.08,r=scale*(.87+.18*Math.sin(37*i));
      ctx.globalAlpha=.25+.23*Math.cos(i+time);ctx.beginPath();
      ctx.arc(1.09*r*Math.cos(angle),r*Math.sin(angle),.55+(i%6)/8,0,2*Math.PI);ctx.fill();
    }
  }
  if(!motion.matches)requestAnimationFrame(draw);
}
draw(0);motion.addEventListener?.('change',()=>draw(performance.now()));window.addEventListener('resize',()=>{if(motion.matches)draw(performance.now())});
})();
