/* Offline event tests with minimal simulated elements. No real browser or audio. */
const {test}=require('node:test');
const a=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const read=file=>fs.readFileSync(path.join(__dirname,'../web',file),'utf8');
const storageKey='jarvis.community.v1.tasks';
const html=read('index.html');
class Element {
  constructor() {this.children=[];this.hidden=false;this.open=false;this.classList={add(){},remove(){}};this.value='';this.textContent='';this.dataset={};}
  append(...nodes){this.children.push(...nodes)}
  contains(el){return this.children.includes(el)}
  remove(){}
  click(){this.onclick?.()}
  add(item){this.append(item)}
  replaceChildren(...nodes){this.children=nodes}
  prepend(...nodes){this.children.unshift(...nodes)}
  showModal(){this.open=true}
  close(){this.open=false}
  setAttribute(k,v){this[k]=v}
  getAttribute(k){return this[k]??null}
  closest(){return this.hidden?this:null}
  checkVisibility(){return !this.hidden}
  getBoundingClientRect(){return {top:25}}
  getContext(){return {}}
  scrollIntoView(){}
  focus(){this.onfocus?.()}
}
function screen(storage=new Map(),voice=false,tab=new Map(),mockFetch=null,clock=Date,spoken=null,engine=null,locks=null,clockTimers={}){
  const elements=Object.fromEntries([...html.matchAll(/\bid="([^"]+)"/g)].map(m=>[m[1],new Element()]));
  const events={},timers=[],mics=[];
  const downloads=[];
  const context={
    Date:clock,performance,atob,btoa,crypto:require('node:crypto').webcrypto,AbortController,AbortSignal,fetch:mockFetch,TextDecoder,TextEncoder,Blob,URL:{createObjectURL:blob=>{downloads.push(blob);return 'blob:local'},revokeObjectURL(){}},
    location:{origin:mockFetch?'http://127.0.0.1:48321':'null',reload(){events.reloaded=true}},innerHeight:900,
    sessionStorage:{getItem:k=>tab.get(k)??null,setItem:(k,v)=>tab.set(k,v)},
    localStorage:{get length(){return storage.size},key:i=>[...storage.keys()][i]??null,getItem:key=>storage.get(key)??null,setItem:(key,val)=>storage.set(key,val),removeItem:key=>storage.delete(key)},
    document:{hidden:true,documentElement:{},getElementById:id=>elements[id],
      querySelector:()=>new Element(),querySelectorAll:q=>q.startsWith('#')&&elements[q.slice(1)]?[elements[q.slice(1)]]:[],createElement:()=>new Element(),
      addEventListener(){},createElementNS:()=>new Element()},
    Option:class extends Element{},matchMedia:()=>({matches:true}),addEventListener:(k,fn)=>{events[k]=fn},
    setInterval:fn=>timers.push(fn),setTimeout:fn=>timers.push(fn),clearTimeout(){},...clockTimers,window:null
  };
  for(const [id,el] of Object.entries(elements)){
    el.id=id;
    el.onfocus=()=>{context.document.activeElement=el};
  }
  elements.reminders.isConnected=true;
  const bar=elements.alarmFilters;
  for(const button of [elements.alarmAll,elements.alarmDue,elements.alarmUpcoming]){
    button.isConnected=true;button.setAttribute('aria-controls','reminders');bar.append(button);
  }
  bar.querySelectorAll=q=>bar.children.filter(el=>q==='[data-guide]'&&el.dataset.guide);
  context.document.addEventListener=(name,fn)=>{events[name]=fn};
  if(voice)context.SpeechRecognition=class {start(){mics.push(this)}abort(){}};
  if(spoken){
    context.SpeechSynthesisUtterance=class {constructor(text){this.text=text}};
    context.speechSynthesis={getVoices:()=>['tr-TR','en-US'].map(lang=>({lang,localService:true})),
      cancel(){},speak(u){spoken.push(u.text)}};
  }
  if(engine){
    context.speechSynthesis=engine;
    context.SpeechSynthesisUtterance=class {constructor(text){this.text=text}};
  }
  if(locks){
    context.navigator={locks};
    context.removeEventListener=(key,fn)=>{if(events[key]===fn)delete events[key]};
  }
  context.window=context;
  vm.createContext(context);
  for(const [,file] of html.matchAll(/<script src="(.+?)"><\/script>/g))
    vm.runInContext(read(file),context,{filename:file});
  context.document.hidden=false;
  const type=str=>{elements.text.value=str;elements.command.onsubmit({preventDefault(){}})};
  const click=id=>elements[id].onclick();
  const state=()=>JSON.parse(storage.get(storageKey)||'null');
  return {el:elements,click,type,state,storage,events,timers,mics,downloads,document:context.document,focused:()=>context.document.activeElement?.id};
}
test('Written add, draft protection, cancellation, confirmation and reload',()=>{
  const ui=screen();ui.type('Görev ekle test');
  a.equal(ui.state(),null);
  ui.type('Görev ekle ikinci görev');a.ok(ui.el.info.textContent.includes('Önce'));
  ui.type('İptal et');a.equal(ui.state(),null);
  ui.type('Görev ekle sunum hazırla');ui.click('confirm');
  a.equal(ui.state().tasks.length,1);a.equal(ui.el.draft.hidden,true);
  const restored=screen(ui.storage);a.equal(restored.el.tasks.children[0].children[1].textContent,'sunum hazırla');
  restored.type('Görev 1 adını Sunum olarak değiştir');restored.type('Onaylıyorum');
  a.equal(restored.state().tasks[0].title,'Sunum');
  a.equal(restored.el.headline.textContent,'Kaydedildi ve doğrulandı');
  restored.type('Onayla');a.equal(restored.state().revision,2);
});
test('Bilingual task counts and navigation',()=>{
  const ui=screen();ui.click('en');ui.type('Add task Prepare');ui.click('confirm');
  ui.type('How many tasks are left?');a.equal(ui.el.headline.textContent,'1 open task');
  ui.type('Complete task 1');ui.type('Confirm');
  ui.click('tr');ui.type('Jarvis, kaç görevim kaldı?');a.equal(ui.el.headline.textContent,'0 açık görev');
  ui.click('examples');a.ok(ui.el.dialog.open);
  ui.el.body.children[1].onclick();a.equal(ui.el.text.value,'Görev ekle sunum hazırla');
  ui.click('ask');a.ok(ui.el.body.children[0].textContent.includes('kapalı'));
});
test('Microphone fallback preserves a draft',()=>{
  const ui=screen();ui.type('Görev ekle Test');ui.click('microphone');
  a.ok(ui.el.info.textContent.includes('ses tanıma'));a.equal(ui.state(),null);
  ui.click('cancel');a.equal(ui.el.draft.hidden,true);
});
test('Consent, rejection recovery and repeated simulated speech',()=>{
  const ui=screen(new Map(),true);ui.click('microphone');
  a.equal(ui.mics.length,0);ui.el.body.children.at(-1).children.at(-1).onclick();
  ui.mics[0].onerror();a.ok(ui.el.info.textContent.includes('Ses alınamadı'));
  for(const text of ['Jarvis, görev ekle Görüşme','Onaylıyorum','Görevlerimi göster']){
    ui.click('microphone');const mic=ui.mics.at(-1);
    mic.onresult({results:[[{transcript:text}]]});mic.onend();
  }
  a.equal(ui.mics.length,4);a.equal(ui.state().tasks.length,1);
  a.ok(ui.el.info.textContent.includes('Görüşme'));
});
test('Another tab invalidates a pending operation',()=>{
  const ui=screen();ui.type('add task one');
  const other=screen(ui.storage);other.type('add task two');other.click('confirm');
  ui.events.storage({key:storageKey});ui.type('Confirm');
  a.equal(ui.el.draft.hidden,true);a.equal(ui.state().tasks[0].title,'two');
});
test('Broken storage is preserved',()=>{
  const ui=screen(new Map([[storageKey,'{broken']]));
  ui.type('add task one');ui.type('confirm');a.equal(ui.storage.get(storageKey),'{broken');
});
test('Quota failure never reports a successful save',()=>{
  const storage=new Map();storage.set=()=>{throw Error('quota')};
  const ui=screen(storage);ui.type('add task one');ui.type('confirm');
  a.equal(ui.state(),null);a.ok(ui.el.info.textContent.includes('doğrulanamadı'));
});
test('A reminder becomes due once and can be dismissed',()=>{
  const ui=screen();ui.type('10 saniye sonra mola ver');ui.click('confirm');
  const updated=ui.state();updated.reminders[0].at=1;
  ui.storage.set(storageKey,JSON.stringify(updated));
  const again=screen(ui.storage);a.equal(again.el.headline.textContent,'Hatırlatma zamanı');
  again.click('clock');again.timers[0]();a.notEqual(again.el.headline.textContent,'Hatırlatma zamanı');
  again.el.reminders.children[0].children.at(-1).onclick();again.click('confirm');
  a.equal(again.state().reminders.length,0);
});
test('The form previews changes before saving',()=>{
  const ui=screen();ui.click('addTask');const form=ui.el.body.children[0];
  form.children[0].children[0].value='New';form.onsubmit({preventDefault(){}});
  a.equal(ui.state(),null);ui.click('confirm');a.equal(ui.state().tasks[0].title,'New');
  ui.click('addReminder');a.equal(ui.el.dialog.open,true);
});

test('A stalled microphone resets. Late words cannot confirm the draft.',()=>{
  const ui=screen(new Map(),true);ui.type('Add task Test');
  ui.click('microphone');ui.el.body.children.at(-1).children.at(-1).onclick();
  ui.timers.at(-1)();
  ui.mics[0].onresult({results:[[{transcript:'confirm'}]]});
  a.equal(ui.state(),null);a.equal(ui.el.draft.hidden,false);
  ui.click('cancel');a.equal(ui.el.draft.hidden,true);
});

const hear=(mic,text)=>mic.onresult({results:[[{transcript:text}]]});
function openCheck(ui) {
  ui.click('voiceCheck');
  const find=cls=>ui.el.body.children.find(el=>el.className.split(' ').includes(cls));
  return {go:find('check-go'),note:find('check-note'),result:find('check-result')};
}
test('Guided TR check opens without permission and completes three fresh sessions',()=>{
  const ui=screen(new Map(),true);
  ui.type('Görev ekle Özel');ui.click('confirm');
  const before=JSON.stringify([...ui.storage]);
  const check=openCheck(ui);
  a.equal(ui.mics.length,0);
  for (const [i,text] of ['Saat kaç?', 'Görevlerimi göster.', 'Kaç görevim kaldı?'].entries()){
    check.go.onclick();
    a.equal(ui.mics.length,i+1);
    const mic=ui.mics.at(-1);
    a.equal(mic.lang,'tr-TR');
    mic.onstart();hear(mic,text);mic.onend();
    a.match(check.result.textContent,new RegExp((i+1)+'/3'));
  }
  a.equal(check.go.disabled,true);
  a.equal(JSON.stringify([...ui.storage]),before);
  a.equal(ui.el.dialog.open,true);
  ui.click('close');a.equal(ui.el.dialog.open,false);
});
test('Guided EN test rejects the wrong intent and never executes it',()=>{
  const ui=screen(new Map(),true);ui.click('en');
  const check=openCheck(ui);
  for (const text of ['Add task private sample','Confirm','List my tasks']){
    check.go.onclick();const mic=ui.mics.at(-1);a.equal(mic.lang,'en-US');hear(mic,text);
    a.match(check.result.textContent,/0\/3.*mismatch/);
    a.ok(!check.note.textContent.includes('private sample'));
    a.equal(ui.el.draft.hidden,true);a.equal(ui.state(),null);
  }
  for(const text of ['What time is it?', 'List my tasks', 'How many tasks are left?']){
    check.go.onclick();hear(ui.mics.at(-1),text);
  }
  a.match(check.result.textContent,/3\/3/);
});
test('A failed second step retries in place. Old events cannot skip a step.',()=>{
  const ui=screen(new Map(),true),check=openCheck(ui);
  check.go.onclick();hear(ui.mics[0],'Saat kaç?');
  check.go.onclick();ui.mics[1].onerror({error:'network'});
  a.match(check.result.textContent,/1\/3.*network/);
  check.go.onclick();ui.mics[1].onend();hear(ui.mics[1],'Görevlerimi göster');
  a.match(check.result.textContent,/1\/3/);
  hear(ui.mics[2],'Görevlerimi göster');
  a.match(check.result.textContent,/2\/3/);
});
test('A timed out check can restart and closing invalidates late results',()=>{
  const ui=screen(new Map(),true),check=openCheck(ui);
  check.go.onclick();const first=ui.mics[0];ui.timers.at(-1)();
  a.match(check.result.textContent,/0\/3.*timeout/);
  check.go.onclick();hear(first,'Saat kaç?');a.match(check.result.textContent,/0\/3/);
  ui.click('close');hear(ui.mics[1],'Görev ekle test');
  a.equal(ui.el.draft.hidden,true);a.equal(ui.el.mode.textContent,'Komut bekliyor');
  ui.type('Görev ekle A');ui.type('Onayla');a.equal(ui.state().tasks.length,1);
});
test('Unsupported recognition has no start action and text entry stays available',()=>{
  const ui=screen(),check=openCheck(ui);
  a.match(check.result.textContent,/unsupported/);a.equal(check.go.disabled,true);
  ui.click('close');ui.type('Görev ekle A');ui.click('confirm');
  a.equal(ui.state().tasks.length,1);
});
test('A pending edit cannot enter the voice test or be discarded by it',()=>{
  const ui=screen(new Map(),true);ui.type('Görev ekle örnek');ui.click('voiceCheck');
  a.equal(ui.el.dialog.open,false);a.equal(ui.el.draft.hidden,false);
  ui.click('confirm');a.equal(ui.state().tasks[0].title,'örnek');
});
test('Permission refusal and silence get distinct messages in the main panel',()=>{
  const ui=screen(new Map(),true);ui.click('microphone');
  ui.el.body.children.at(-1).children.at(-1).onclick();
  ui.mics[0].onerror({error:'not-allowed'});a.match(ui.el.info.textContent,/izin/i);
  const err=ui.el.info.textContent;
  ui.click('microphone');ui.mics[1].onerror({error:'no-speech'});
  a.notEqual(ui.el.info.textContent,err);
  ui.type('Görev ekle A');ui.click('confirm');a.equal(ui.state().tasks.length,1);
});
test('Stop during a rehearsal ignores late results and retries only on the next press',()=>{
  const ui=screen(new Map(),true),check=openCheck(ui);
  check.go.onclick();check.go.onclick();
  a.match(check.result.textContent,/0\/3.*stopped/);a.equal(ui.mics.length,1);
  hear(ui.mics[0],'Saat kaç?');a.match(check.result.textContent,/0\/3/);
  check.go.onclick();hear(ui.mics[1],'Saat kaç?');a.match(check.result.textContent,/1\/3/);
});
test('Interim and empty speech cannot advance the test',()=>{
  const ui=screen(new Map(),true),check=openCheck(ui);
  check.go.onclick();
  const interim=[{transcript:'Saat kaç?'}];interim.isFinal=false;
  ui.mics[0].onresult({results:[interim]});
  a.match(check.result.textContent,/0\/3/);
  hear(ui.mics[0],'   ');a.match(check.result.textContent,/no-speech/);
  check.go.onclick();
  ui.mics[1].onresult({resultIndex:1,results:[interim,[{transcript:'Saat kaç?'}]]});
  a.match(check.result.textContent,/1\/3/);
});
test('Escape from a test closes the mic. Regular input still needs separate consent.',()=>{
  const ui=screen(new Map(),true),check=openCheck(ui);
  check.go.onclick();
  ui.el.dialog.oncancel();ui.el.dialog.close();ui.el.dialog.onclose();
  ui.click('microphone');a.equal(ui.mics.length,1);
  a.ok(ui.el.body.children[0].textContent.includes('Tarayıcın'));
  ui.el.body.children.at(-1).children.at(-1).onclick();
  a.equal(ui.mics.length,2);hear(ui.mics[0],'Onayla');
  hear(ui.mics[1],'Görev ekle örnek');a.equal(ui.el.draft.hidden,false);a.equal(ui.state(),null);
});
test('Only known errors are displayed, without browser-provided details',()=>{
  const ui=screen(new Map(),true),check=openCheck(ui);
  for(const code of ['not-allowed','service-not-allowed','audio-capture','language-not-supported','no-speech','network','unlisted text']){
    check.go.onclick();const mic=ui.mics.at(-1);
    mic.onerror({error:code,message:'private details'});mic.onend();
    a.equal(check.result.textContent,'tr-TR · 0/3 · '+(code==='unlisted text'?'unknown':code));
    a.doesNotMatch(check.note.textContent,/private details|unlisted text/);
  }
});
test('A new text input supersedes any still-listening command',()=>{
  const ui=screen(new Map(),true);
  ui.click('microphone');ui.el.body.children.at(-1).children.at(-1).onclick();
  ui.type('Görev ekle ilk');hear(ui.mics[0],'Onayla');
  a.equal(ui.state(),null);a.equal(ui.el.draft.hidden,false);
  ui.click('cancel');ui.click('microphone');ui.click('list');
  hear(ui.mics[1],'Görev ekle geç gelen');
  a.equal(ui.el.draft.hidden,true);a.equal(ui.el.headline.textContent,'Görevlerim');
});
test('A voice draft survives permission refusal and can still be confirmed in writing',()=>{
  const ui=screen(new Map(),true);
  ui.type('Görev ekle Taslak');
  ui.click('microphone');ui.el.body.children.at(-1).children.at(-1).onclick();
  ui.mics[0].onerror({error:'not-allowed'});
  a.match(ui.el.info.textContent,/Taslak/);a.match(ui.el.info.textContent,/izni/);
  a.equal(ui.state(),null);ui.type('Onayla');
  a.equal(ui.state().tasks[0].title,'Taslak');
});

function backupPanel(ui) {
  ui.click('backups');
  const root=ui.el.body.children[0];
  const pick=cls=>root.children.find(x=>x.className.split(' ').includes(cls));
  const file=pick('backup-file'),actions=pick('backup-actions');
  const select=source=>{
    file.files=[source];
    return file.onchange();
  };
  return {select,download:pick('backup-download'),cancel:actions.children[0],go:actions.children[1],
    notice:pick('backup-notice'),preview:pick('backup-preview'),actions};
}
function makeBackup(){
  const other=screen();
  other.type('Görev ekle Prova');other.click('confirm');
  other.type('Görev 1 tamamla');other.click('confirm');
  other.type('5 dakika sonra Su iç');other.click('confirm');
  backupPanel(other).download.onclick();
  return other.downloads[0];
}
test('Export, preview, cancel, apply and reload preserve completion and reminder time',async()=>{
  const blob=makeBackup(),source=JSON.parse(await blob.text());
  a.equal(source.tasks[0].done,true);a.equal(source.reminders.length,1);
  const ui=screen(),first=backupPanel(ui);
  await first.select(blob);
  a.equal(ui.state(),null);a.equal(first.go.disabled,false);
  a.match(first.notice.textContent,/1 görev · 1 hatırlatıcı/);
  first.cancel.onclick();first.go.onclick();
  a.equal(ui.state(),null);a.equal(ui.el.dialog.open,false);
  const second=backupPanel(ui);await second.select(blob);
  second.go.onclick();second.go.onclick();
  const after=screen(ui.storage);
  a.equal(after.state().tasks[0].done,true);a.equal(after.state().revision,1);
  a.equal(after.state().reminders[0].at,source.reminders[0].at);
  const third=backupPanel(after);await third.select(blob);
  a.equal(third.go.disabled,true);a.match(third.notice.textContent,/Atlanan 2/);
  a.equal(after.state().revision,1);
});
test('Opening backups is blocked while a draft awaits explicit approval',()=>{
  const ui=screen();ui.type('Görev ekle Toplantı');ui.click('backups');
  a.equal(ui.el.dialog.open,false);a.equal(ui.state(),null);
  ui.click('confirm');a.equal(ui.state().tasks[0].title,'Toplantı');
});
test('Files with unsupported formats invalidate previous previews',async()=>{
  const ui=screen(),panel=backupPanel(ui);
  await panel.select(makeBackup());a.equal(panel.go.disabled,false);
  await panel.select(new Blob(['{}']));panel.go.onclick();
  a.equal(panel.go.disabled,true);a.equal(panel.preview.children.length,0);
  a.match(panel.notice.textContent,/Geçerli/);a.equal(ui.state(),null);
});
test('A later file selection wins if the first file finishes reading last',async()=>{
  const ui=screen(),panel=backupPanel(ui);
  let resolve;
  const slow=panel.select({size:9,arrayBuffer:()=>new Promise(r=>{resolve=r})});
  await panel.select(new Blob(['bad json']));
  resolve(await makeBackup().arrayBuffer());await slow;
  a.equal(panel.go.disabled,true);a.equal(panel.preview.children.length,0);
  a.match(panel.notice.textContent,/Geçerli/);a.equal(ui.state(),null);
});
test('A closed dialog ignores a pending read even if another dialog is opened',async()=>{
  const ui=screen(),panel=backupPanel(ui);
  const wait=panel.select(makeBackup());
  ui.click('close');ui.click('help');await wait;
  a.equal(panel.go.disabled,true);a.equal(ui.state(),null);
  a.equal(ui.el.dlgTitle.textContent,'Komutlar ve gizlilik');
});
test('Concurrent tab changes reject pending imports with and without storage events',async()=>{
  for(const fire of [true,false]){
    const ui=screen(),panel=backupPanel(ui);await panel.select(makeBackup());
    const other=screen(ui.storage);
    other.type('Görev ekle Diğer');other.click('confirm');
    if(fire)ui.events.storage({key:storageKey});
    panel.go.onclick();a.equal(panel.go.disabled,true);
    a.match(panel.notice.textContent,/Liste değişti/);
    a.equal(ui.state().tasks.length,1);a.equal(ui.state().tasks[0].title,'Diğer');
  }
});
test('A quota error leaves the original list in place without reporting success',async()=>{
  const ui=screen();ui.type('Görev ekle İlk');ui.click('confirm');
  const old=ui.storage.get(storageKey),panel=backupPanel(ui);
  await panel.select(makeBackup());
  ui.storage.set=()=>{throw Error('quota')};
  panel.go.onclick();a.equal(ui.storage.get(storageKey),old);
  a.match(panel.notice.textContent,/doğrulanamadı/);a.equal(panel.go.disabled,true);
});
test('English restore keeps the existing task status and adds only a missing reminder',async()=>{
  const ui=screen();ui.click('en');ui.type('Add task Prova');ui.click('confirm');
  const panel=backupPanel(ui);await panel.select(makeBackup());
  a.match(panel.notice.textContent,/0 tasks · 1 reminder/);
  panel.go.onclick();a.equal(ui.state().tasks[0].done,false);a.equal(ui.state().reminders.length,1);
  a.equal(ui.el.headline.textContent,'Items added and verified');
});
test('Overdue imports appear without speaking their contents on the next timer tick',async()=>{
  const raw=JSON.parse(await makeBackup().text());raw.reminders[0].at=1;
  const ui=screen(),panel=backupPanel(ui);
  await panel.select(new Blob([JSON.stringify(raw)]));panel.go.onclick();ui.timers[0]();
  a.equal(ui.state().reminders[0].at,1);a.match(ui.el.reminders.children[0].className,/due/);
  a.equal(ui.el.headline.textContent,'Kayıtlar eklendi ve doğrulandı');
});

const workload=fs.readFileSync(path.join(__dirname,'../examples/workload.json'),'utf8');
function extensions(ui){
  ui.click('extensions');
  const panel=ui.el.body.children[0];
  const pick=cls=>panel.children.find(x=>x.className.split(' ').includes(cls));
  const file=pick('pack-file');
  return {
    load(value=workload){
      file.files=[typeof value==='string'?new Blob([value]):value];
      return file.onchange();
    },
    enable:pick('pack-apply'),disable:pick('pack-disable'),note:pick('pack-note'),
    preview:pick('pack-preview')
  };
}
test('Preview and cancellation have no effect. Activation is tab-only and never edits tasks',async()=>{
  const ui=screen();ui.type('Görev ekle Rapor');ui.click('confirm');
  const saved=JSON.stringify([...ui.storage]);
  const first=extensions(ui);await first.load();
  a.equal(first.enable.disabled,false);a.ok(first.preview.children.length);
  ui.click('close');first.enable.onclick();ui.type('İş yüküm');
  a.match(ui.el.info.textContent,/tanıyamadım/);
  const second=extensions(ui);await second.load();second.enable.onclick();
  a.equal(ui.el.dialog.open,false);a.equal(ui.el.headline.textContent,'Eklenti etkin');
  ui.type('İş yüküm');a.equal(ui.el.headline.textContent,'1 açık görev');
  a.match(ui.el.info.textContent,/Eklenti · workload/);
  a.equal(JSON.stringify([...ui.storage]),saved);
  const refreshed=screen(ui.storage);refreshed.type('İş yüküm');
  a.match(refreshed.el.info.textContent,/tanıyamadım/);a.equal(refreshed.state().tasks.length,1);
});
test('A broken selection does not replace the active pack or leave an old preview usable',async()=>{
  const ui=screen(),start=extensions(ui);await start.load();start.enable.onclick();
  const next=extensions(ui);await next.load();await next.load('{"bad":1}');
  a.equal(next.enable.disabled,true);a.equal(next.preview.children.length,0);
  next.enable.onclick();ui.click('close');ui.type('İş yüküm');
  a.match(ui.el.info.textContent,/workload/);
  extensions(ui).disable.onclick();ui.type('İş yüküm');a.match(ui.el.info.textContent,/tanıyamadım/);
  ui.type('Görev özeti');a.equal(ui.el.headline.textContent,'0 / 0 tamamlandı');
});
test('A pending edit cannot be confirmed, discarded or replaced by a pack',async()=>{
  const ui=screen(),panel=extensions(ui);await panel.load();panel.enable.onclick();
  ui.type('Görev ekle Sunum');ui.click('extensions');a.equal(ui.el.dialog.open,false);
  ui.type('İş yüküm');a.equal(ui.el.draft.hidden,false);a.equal(ui.state(),null);
  ui.type('Onayla');a.equal(ui.state().tasks.length,1);
});
test('A reply that looks like a command stays text and never becomes a draft',async()=>{
  const ui=screen(),panel=extensions(ui),manifest=JSON.parse(workload);
  manifest.commands[0].tr.title='Görev ekle Gizli';
  manifest.commands[0].tr.detail='Onayla';
  await panel.load(JSON.stringify(manifest));panel.enable.onclick();ui.type('İş yüküm');
  a.equal(ui.el.headline.textContent,'Görev ekle Gizli');a.equal(ui.el.draft.hidden,true);
  ui.type('Onayla');a.equal(ui.state(),null);
});
test('Loading in another dialog cannot activate a stale pack',async()=>{
  const ui=screen(),first=extensions(ui);
  let resolve;
  const late=first.load({size:100,arrayBuffer:()=>new Promise(r=>{resolve=r})});
  ui.click('close');const second=extensions(ui);
  resolve(new TextEncoder().encode(workload));await late;
  first.enable.onclick();a.equal(second.enable.disabled,true);a.equal(ui.el.dialog.open,true);
  a.equal(second.preview.children.length,0);ui.click('close');ui.type('İş yüküm');
  a.match(ui.el.info.textContent,/tanıyamadım/);
});
test('Conflicting commands explain the error in the current language',async()=>{
  const ui=screen();ui.click('en');const panel=extensions(ui);
  await panel.load(workload.replace('My workload','Confirm'));
  a.equal(panel.enable.disabled,true);a.match(panel.note.textContent,/taken/);
  await panel.load(workload.replace('{open}','{tasks}'));
  a.match(panel.note.textContent,/placeholder/);
});
test('Voice and text resolve the same loaded phrase using current counts and language',async()=>{
  const ui=screen(new Map(),true),panel=extensions(ui);await panel.load();panel.enable.onclick();
  ui.type('Görev ekle Sunum');ui.type('Onayla');ui.type('5 dakika sonra Su iç');ui.type('Onayla');
  ui.click('en');ui.click('microphone');ui.el.body.children.at(-1).children.at(-1).onclick();
  hear(ui.mics[0],'My workload');
  a.equal(ui.el.headline.textContent,'Open tasks · 1');
  a.match(ui.el.info.textContent,/Upcoming reminders · 1/);
  ui.type('Complete task 1');ui.type('Confirm');ui.type('My workload');
  a.equal(ui.el.headline.textContent,'Open tasks · 0');
  ui.type('Task summary');a.equal(ui.el.headline.textContent,'1 of 1 complete');
  ui.click('examples');ui.el.body.children.find(el=>el.className.includes('pack-example')).onclick();
  a.equal(ui.el.text.value,'My workload');
});
test('Local input link keeps the language, stops recognition and never runs late commands',()=>{
  const ui=screen(new Map(),true);ui.click('en');
  const check=openCheck(ui);
  const link=ui.el.body.children.find(el=>el.className==='check-level');
  a.equal(link.href,'level.html#en');a.equal(link.rel,'noopener noreferrer');
  check.go.onclick();link.onclick();hear(ui.mics[0],'What time is it?');
  a.match(check.result.textContent,/0\/3.*stopped/);
  a.equal(ui.state(),null);
});

function startInput(ui) {
  ui.click('microphone');
  if (ui.el.dialog.open) ui.el.body.children.at(-1).children.at(-1).onclick();
  return ui.mics.at(-1);
}
const candidates = (mic,...choices) => mic.onresult({results:[choices.map(transcript=>({transcript}))]});
test('Conflicting voice approvals leave a removal pending and never write',()=>{
  const ui=screen(new Map(),true);
  ui.type('Görev ekle Deneme');ui.click('confirm');
  const saved=ui.storage.get(storageKey);
  ui.type('Görev 1 sil');
  candidates(startInput(ui),'Onayla','İptal et');
  a.equal(ui.storage.get(storageKey),saved);
  a.equal(ui.el.draft.hidden,false);
  a.match(ui.el.info.textContent,/Deneme/);
  a.match(ui.el.info.textContent,/belirsiz/i);
  ui.click('cancel');
  a.equal(ui.storage.get(storageKey),saved);
});
test('Typing immediately stops a pending voice approval before form submit',()=>{
  const ui=screen(new Map(),true);
  ui.type('Add task Tea');
  const mic=startInput(ui);
  ui.el.text.value='cancel';
  ui.el.text.oninput?.();
  hear(mic,'Confirm');
  a.equal(ui.state(),null);
  a.equal(ui.el.text.value,'cancel');
  a.equal(ui.el.draft.hidden,false);
  ui.type('cancel');
  a.equal(ui.state(),null);
});
test('A multi-part event cannot approve the first fragment on its own',()=>{
  const ui=screen(new Map(),true);
  ui.type('Add task Tea');
  const mic=startInput(ui);
  mic.onresult({resultIndex:0,results:[[{transcript:'Confirm'}],[{transcript:'do not continue'}]]});
  a.equal(ui.state(),null);
  a.equal(ui.el.draft.hidden,false);
});
test('Guided voice check does not advance on disagreement and accepts matching aliases on retry',()=>{
  const ui=screen(new Map(),true);
  const check=openCheck(ui);
  check.go.onclick();
  a.equal(ui.mics[0].maxAlternatives,3);
  candidates(ui.mics[0],'Saat kaç?','Görevlerimi göster');
  a.match(check.result.textContent,/0\/3 · ambiguous/);
  check.go.onclick();candidates(ui.mics[1],'Saat kaç?','Şu an saat kaç?');
  a.match(check.result.textContent,/1\/3/);
  a.equal(ui.state(),null);
});
test('Page departure or a cross-tab change cancels outstanding speech',()=>{
  for(const event of ['pagehide','storage']){
    const ui=screen(new Map(),true),mic=startInput(ui);
    ui.events[event]({key:storageKey});
    hear(mic,'Add task late');
    a.equal(ui.el.draft.hidden,true);
    a.equal(ui.state(),null);
  }
});
test('Compatible alternatives produce a single draft and require a separate confirmation',()=>{
  const ui=screen(new Map(),true);
  ui.type('Add task Example');ui.click('confirm');
  candidates(startInput(ui),'Görev biri tamamla','Complete task 1');
  a.equal(ui.el.draft.hidden,false);a.equal(ui.state().tasks[0].done,false);
  const approval=startInput(ui);
  candidates(approval,'Onayla','I confirm');hear(approval,'Delete task one');
  a.equal(ui.state().tasks[0].done,true);
  a.equal(ui.state().revision,2);
  a.equal(ui.el.draft.hidden,true);
});

test('Review starts on cancel. Keyboard approval or cancellation restores the command input',()=>{
  const ui=screen();
  ui.el.text.focus();ui.type('Görev ekle Kahve');
  a.equal(ui.focused(),'cancel');
  a.equal(ui.state(),null);
  ui.events.keydown({key:'Escape'});
  a.equal(ui.focused(),'text');a.equal(ui.state(),null);
  ui.type('Görev ekle Kahve');
  ui.el.confirm.focus();ui.click('confirm');
  a.equal(ui.state().tasks.length,1);a.equal(ui.focused(),'text');
});
test('Requesting deletion never puts focus on the destructive option',()=>{
  const ui=screen();
  ui.type('Add task Tea');ui.click('confirm');
  const before=ui.storage.get(storageKey);
  ui.type('Delete task 1');
  a.equal(ui.focused(),'cancel');
  ui.events.keydown({key:'Escape',isComposing:true});
  a.equal(ui.el.draft.hidden,false);
  ui.events.keydown({key:'Escape',repeat:true});
  a.equal(ui.el.draft.hidden,false);
  ui.events.keydown({key:'Escape'});
  a.equal(ui.storage.get(storageKey),before);
  a.equal(ui.el.draft.hidden,true);
});
test('Keyboard recovery after a conflicting write avoids a hidden review button',()=>{
  const ui=screen();
  ui.type('Add task First');ui.el.confirm.focus();
  const other=screen(ui.storage);other.type('Add task Other');other.click('confirm');
  ui.events.storage({key:storageKey});
  a.equal(ui.el.draft.hidden,true);a.equal(ui.focused(),'text');
  a.equal(ui.state().tasks[0].title,'Other');
});
test('Row actions identify both the item number and its actual title in TR and EN',()=>{
  const ui=screen();ui.type('Görev ekle İşyeri <A>');ui.click('confirm');
  for(const lang of ['tr','en']){
    ui.click(lang);
    const row=ui.el.tasks.children[0];
    for(const i of [0,2,3]){
      a.match(row.children[i]['aria-label'],/#1/);
      a.match(row.children[i]['aria-label'],/İşyeri <A>/);
    }
  }
});

function diagnostic(ui){
  const check=openCheck(ui);
  const find=(el,cls)=>el.className?.split(' ').includes(cls)?el:
    el.children?.map(c=>find(c,cls)).find(Boolean);
  const part=cls=>find(ui.el.body,'check-'+cls);
  return {...check,preview:part('preview'),download:part('download'),restart:part('restart'),report:part('report')};
}
test('A recovered voice step retains its count and last error, without task or transcript text',async()=>{
  const ui=screen(new Map(),true);
  ui.type('Görev ekle Gizli Dosya');ui.click('confirm');
  const before=JSON.stringify([...ui.storage]), c=diagnostic(ui);
  c.go.onclick();hear(ui.mics.at(-1),'Saat kaç?');
  c.go.onclick();ui.mics.at(-1).onerror({error:'network',message:'Private details'});
  c.go.onclick();hear(ui.mics.at(-1),'Görevlerimi göster');
  c.go.onclick();hear(ui.mics.at(-1),'Görev ekle Kişisel');
  c.go.onclick();hear(ui.mics.at(-1),'Kaç görevim kaldı?');
  a.equal(c.result.textContent,'tr-TR · 3/3');
  const report=['Jarvis Community '+require('../package.json').version+' | recognition',
    'Language = tr-TR','Passed = 3/3','Status = complete',
    '1 time | passed | attempts=1 | last_error=-',
    '2 list | passed | attempts=2 | last_error=network',
    '3 count | passed | attempts=2 | last_error=mismatch'].join('\n');
  a.equal(c.preview.value,report);
  a.equal(ui.downloads.length,0);
  c.download.onclick();
  a.equal(await ui.downloads[0].text(),report);
  a.equal(JSON.stringify([...ui.storage]),before);
});
test('Voice report is unavailable while listening and sanitizes provider and preview text',async()=>{
  const ui=screen(new Map(),true), c=diagnostic(ui);
  a.ok(c.report.hidden);
  c.go.onclick();
  c.download.onclick();a.equal(ui.downloads.length,0);
  ui.mics[0].onerror({error:'private failure',message:'secret'});
  a.equal(c.report.hidden,false);
  a.match(c.preview.value,/1 time \| retry \| attempts=1 \| last_error=unknown/);
  a.match(c.preview.value,/3 count \| pending \| attempts=0/);
  c.preview.value='private changed preview';c.download.onclick();
  const output=await ui.downloads[0].text();
  a.doesNotMatch(output,/private|secret/);
  a.match(output,/Status = unknown/);
  c.go.onclick();a.ok(c.report.hidden);c.download.onclick();a.equal(ui.downloads.length,1);
});
test('Voice restart clears diagnostics without opening the mic or accepting an old result',()=>{
  const ui=screen(new Map(),true), c=diagnostic(ui);
  c.go.onclick();hear(ui.mics[0],'Saat kaç?');
  c.go.onclick();c.go.onclick();
  a.match(c.preview.value,/2 list \| retry \| attempts=1 \| last_error=stopped/);
  c.restart.onclick();
  hear(ui.mics[1],'Görevlerimi göster');
  a.equal(c.result.textContent,'tr-TR · 0/3');a.equal(c.preview.value,'');a.ok(c.report.hidden);
  a.equal(ui.mics.length,2);
  c.go.onclick();hear(ui.mics[2],'Saat kaç?');
  a.match(c.preview.value,/1 time \| passed \| attempts=1/);
  a.doesNotMatch(c.preview.value,/stopped/);
});
test('Unsupported speech can be reported without pretending to have attempted any phrase',()=>{
  const ui=screen();ui.click('en');const c=diagnostic(ui);
  a.match(c.preview.value,/Language = en-US\nPassed = 0\/3\nStatus = unsupported/);
  a.equal(c.preview.value.match(/attempts=0/g).length,3);
  a.equal(ui.mics.length,0);
});
test('Leaving the panel voice check invalidates a pending session and its export',()=>{
  const ui=screen(new Map(),true), c=diagnostic(ui);
  c.go.onclick();ui.events.pagehide();
  a.match(c.preview.value,/last_error=stopped/);
  ui.click('close');c.download.onclick();c.go.onclick();hear(ui.mics[0],'Saat kaç?');
  a.equal(ui.downloads.length,0);a.equal(ui.mics.length,1);
  const next=diagnostic(ui);a.equal(next.preview.value,'');a.ok(next.report.hidden);
});
test('A late third phrase after closing the dialog cannot finish the next run',()=>{
  const ui=screen(new Map(),true), c=diagnostic(ui);
  for(const text of ['Saat kaç?','Görevlerimi göster']){
    c.go.onclick();hear(ui.mics.at(-1),text);
  }
  c.go.onclick();const third=ui.mics.at(-1);ui.click('close');
  const next=diagnostic(ui);
  next.go.onclick();hear(third,'Kaç görevim kaldı?');
  a.equal(next.result.textContent,'tr-TR · 0/3');
  hear(ui.mics.at(-1),'Saat kaç?');
  a.equal(next.result.textContent,'tr-TR · 1/3');
  a.match(next.preview.value,/3 count \| pending \| attempts=0/);
});
test('Blocked or malformed speech results do not advance the step or expose raw input',()=>{
  const ui=screen(new Map(),true), c=diagnostic(ui);
  c.go.onclick();candidates(ui.mics.at(-1),'Saat kaç?','Görev ekle özel');
  a.match(c.preview.value,/0\/3\nStatus = ambiguous/);
  c.go.onclick();ui.mics.at(-1).onerror({error:['network'],message:'private'});
  a.match(c.preview.value,/attempts=2 \| last_error=unknown/);
  a.doesNotMatch(c.preview.value,/network|private|özel/);
});
test('Hidden tabs stop a voice test and a new attempt requires a visible page and fresh press',()=>{
  const ui=screen(new Map(),true), c=diagnostic(ui);
  c.go.onclick();ui.document.hidden=true;ui.events.visibilitychange();
  c.go.onclick();hear(ui.mics[0],'Saat kaç?');
  a.equal(ui.mics.length,1);a.match(c.preview.value,/0\/3\nStatus = stopped/);
  ui.document.hidden=false;ui.events.visibilitychange();a.equal(ui.mics.length,1);
  c.go.onclick();hear(ui.mics[1],'Saat kaç?');
  a.match(c.preview.value,/attempts=2 \| last_error=stopped/);
});
test('No-key chat remembers an example without changing tasks, settings or a pending command',async()=>{
  const ui=screen();
  ui.type('Görev ekle Prova');ui.click('confirm');
  const before=[...ui.storage.entries()];
  ui.click('ask');
  const panel=ui.el.body.children.at(-1);
  const [, ,log,form,actions]=panel.children;
  const input=form.children[1].children.find(el=>el.className==='chat-input');
  input.value='Görev 1 sil';
  await form.onsubmit({preventDefault(){}});
  a.equal(actions.children.length,4);
  await actions.children[1].onclick();
  a.ok(log.children[3].children[1].textContent.startsWith('Görev 1 sil\nÖnceki'));
  a.deepEqual([...ui.storage.entries()],before);a.equal(ui.el.draft.hidden,true);
  ui.events.pagehide();
  a.equal(log.children.length,0);
  a.equal(ui.el.dialog.open,false);
});
function chatElements(ui){
  const body=ui.el.body.children.at(-1);
  function find(root,cls){
    if(root.className?.split(' ').includes(cls))return root;
    for(const child of root.children){
      const hit=find(child,cls);
      if(hit)return hit;
    }
  }
  const el=key=>find(body,'chat-'+key);
  return {el,mem:key=>find(body,'mem-'+key),submit:()=>el('form').onsubmit({preventDefault(){}})};
}
test('Three Turkish spoken turns require review, preserve the presentation topic and keep tasks untouched',async()=>{
  const ui=screen(new Map(),true);
  ui.type('Görev ekle Özel');ui.click('confirm');
  const before=[...ui.storage.entries()];
  ui.click('ask');
  const {el,submit}=chatElements(ui);
  for(const [index,text] of ['Güneş enerjisi.','Örnek ver!','Bunu özetle.'].entries()){
    el('mic').click();
    if(!index)el('allow').click();
    a.equal(el('send').disabled,true);
    await submit();
    a.equal(el('log').children.length,index*2);
    hear(ui.mics[index],text);
    a.equal(el('input').value,text);a.equal(el('log').children.length,index*2);
    a.equal(el('send').disabled,false);
    await submit();
    a.equal(el('log').children.length,(index+1)*2);
    a.ok(el('log').children.at(-1).children[1].textContent.startsWith('Güneş enerjisi.'));
  }
  a.match(el('log').children.at(-1).children[1].textContent,/iki çatıyı/);
  el('mic').click();hear(ui.mics.at(-1),'Görev 1 sil');await submit();
  a.equal(el('input').value,'Görev 1 sil');a.match(el('status').textContent,/özetle/);
  a.equal(el('log').children.length,6);
  a.deepEqual([...ui.storage.entries()],before);a.ok(ui.el.draft.hidden);
});
test('English dictation accepts corrections and distinguishes an unrelated phrase from a section',async()=>{
  const ui=screen(new Map(),true);ui.click('en');ui.click('ask');
  const {el,submit}=chatElements(ui);
  el('mic').click();el('allow').click();
  hear(ui.mics[0],'sola energy');
  el('input').value='Solar energy';el('input').oninput();await submit();
  for(const text of ['Opening.','Show an example!','Closing','Summarise']){
    el('mic').click();hear(ui.mics.at(-1),text);await submit();
    a.equal(el('input').value,'');a.equal(ui.mics.at(-1).lang,'en-US');
  }
  a.equal(el('log').children.length,6);
  a.match(el('log').children.at(-1).children[1].textContent,/rooftops/);
  el('input').value='Do not summarize';await submit();a.match(el('status').textContent,/Try/);
  a.equal(el('input').value,'Do not summarize');
});
test('Chat has its own microphone consent, ignores hidden-tab results and releases the dialog on exit',()=>{
  const ui=screen(new Map(),true);
  ui.click('ask');
  const {el}=chatElements(ui);
  el('mic').click();el('allow').click();a.equal(ui.mics.length,1);
  ui.document.hidden=true;ui.events.visibilitychange();hear(ui.mics[0],'Onayla');
  a.equal(el('input').value,'');
  ui.document.hidden=false;el('mic').click();a.equal(ui.mics.length,2);
  ui.click('close');hear(ui.mics[1],'Görev ekle test');
  a.equal(el('input').value,'');a.equal(ui.state(),null);
  ui.click('microphone');a.equal(ui.mics.length,2);
  a.ok(ui.el.dialog.open);
});
const reviewPack=fs.readFileSync(path.join(__dirname,'../examples/day-review.json'),'utf8');
function packControl(ui,cls){
  return ui.el.body.children[0].children.find(e=>e.className.split(' ').includes(cls));
}
async function enablePack(ui,raw){
  const panel=extensions(ui);await panel.load(raw);
  a.ok(!panel.enable.disabled);panel.enable.onclick();
}
test('The panel keeps working commands across two activations and one removal',async()=>{
  const ui=screen();ui.type('Görev ekle Sunum');ui.click('confirm');
  const before=ui.storage.get(storageKey);
  await enablePack(ui,workload);await enablePack(ui,reviewPack);
  a.match(ui.el.info.textContent,/Gün sonu/);
  ui.type('İş yüküm');a.equal(ui.el.headline.textContent,'1 açık görev');
  ui.type('Gün sonu');a.equal(ui.el.headline.textContent,'0 / 1 tamamlandı');
  ui.click('en');ui.type('Daily review');a.equal(ui.el.headline.textContent,'0 / 1 complete');
  const panel=extensions(ui);panel.disable.onclick();
  ui.type('Daily review');a.equal(ui.el.headline.textContent,'0 / 1 complete');
  ui.type('My workload');a.doesNotMatch(ui.el.info.textContent,/workload/);
  a.deepEqual([...ui.storage],[[storageKey,before],['jarvis.community.lang','en']]);
});
test('Replacing a package requires renewed consent and preserves every unrelated pack',async()=>{
  const ui=screen();await enablePack(ui,workload);await enablePack(ui,reviewPack);
  const panel=extensions(ui);
  const replacement=workload.replace('"İş yüküm"','"Yeni ölçüm"');
  await panel.load(replacement);a.ok(panel.enable.disabled);
  const check=packControl(ui,'pack-approval').children[0];
  panel.enable.onclick();a.ok(ui.el.dialog.open);
  check.checked=true;check.onchange();a.ok(!panel.enable.disabled);
  await panel.load(replacement);a.ok(!check.checked&&panel.enable.disabled);
  check.checked=true;check.onchange();panel.enable.onclick();
  ui.type('Yeni ölçüm');a.match(ui.el.info.textContent,/workload/);
  ui.type('İş yüküm');a.match(ui.el.info.textContent,/tanıyamadım/);
  ui.type('Gün sonu');a.match(ui.el.info.textContent,/day-review/);
});
test('A replacement conflicting with a different pack cannot be approved',async()=>{
  const ui=screen();await enablePack(ui,workload);await enablePack(ui,reviewPack);
  const panel=extensions(ui);await panel.load(workload.replace('My workload','Gün Sonu!'));
  a.ok(panel.enable.disabled);a.match(panel.note.textContent,/kullanımda/);
  a.ok(packControl(ui,'pack-approval').hidden);
  ui.click('close');ui.type('İş yüküm');a.match(ui.el.info.textContent,/workload/);
  ui.type('Gün sonu');a.match(ui.el.info.textContent,/day-review/);
});
test('A late file read cannot activate a file after a different selection in the same panel',async()=>{
  const ui=screen(),panel=extensions(ui);
  let ready;
  const slow=panel.load({size:100,arrayBuffer:()=>new Promise(r=>{ready=r})});
  await panel.load(reviewPack);
  ready(new TextEncoder().encode(workload));await slow;
  panel.enable.onclick();
  ui.type('Gün sonu');a.match(ui.el.info.textContent,/day-review/);
  ui.type('İş yüküm');a.match(ui.el.info.textContent,/tanıyamadım/);
});

const savedKey=require('../web/pack-store.js').key;
const reviewV2=fs.readFileSync(path.join(__dirname,'../examples/day-review-v2.json'),'utf8');
function approvePack(ui){
  const check=packControl(ui,'pack-approval').children[0];
  check.checked=true;check.onchange();packControl(ui,'pack-apply').onclick();
}
async function savePack(ui,raw=reviewPack){
  const panel=extensions(ui);await panel.load(raw);
  const check=packControl(ui,'pack-remember').children[0];
  check.checked=true;check.onchange();panel.enable.onclick();
}
test('Saved templates restore in the panel and never include task or reminder contents',async()=>{
  const ui=screen();ui.type('Görev ekle Özel kayıt');ui.click('confirm');
  ui.type('5 dakika sonra Sözleşme');ui.click('confirm');
  const before=ui.storage.get(storageKey);
  await savePack(ui);await enablePack(ui,workload);
  const json=ui.storage.get(savedKey);a.doesNotMatch(json,/Özel|Sözleşme|workload/);
  const again=screen(ui.storage);a.equal(again.el.extensions['data-enabled'],'true');
  again.type('Gün sonu');a.equal(again.el.headline.textContent,'0 / 1 tamamlandı');
  again.type('İş yüküm');a.match(again.el.info.textContent,/tanıyamadım/);
  a.equal(again.storage.get(storageKey),before);
});
test('Saved replacement and rollback require distinct, fresh confirmations',async()=>{
  const ui=screen();await savePack(ui);
  const orig=ui.storage.get(savedKey);
  const update=extensions(ui);await update.load(reviewV2);
  a.ok(packControl(ui,'pack-remember').hidden);
  update.enable.onclick();a.equal(ui.storage.get(savedKey),orig);
  approvePack(ui);
  const after=screen(ui.storage);after.type('Akşam özeti');a.equal(after.el.headline.textContent,'İlerleme %0');
  const next=after.storage.get(savedKey),menu=extensions(after);
  packControl(after,'pack-rollback').onclick();
  a.ok(menu.enable.disabled);menu.enable.onclick();a.equal(after.storage.get(savedKey),next);
  after.click('close');menu.enable.onclick();a.equal(after.storage.get(savedKey),next);
  extensions(after);packControl(after,'pack-rollback').onclick();approvePack(after);
  const restored=screen(after.storage);
  restored.type('Gün sonu');a.equal(restored.el.headline.textContent,'0 / 0 tamamlandı');
  restored.type('Akşam özeti');a.match(restored.el.info.textContent,/tanıyamadım/);
});
test('Save an existing trial, pause, reload, resume and explicitly forget it in English',async()=>{
  const ui=screen();ui.click('en');await enablePack(ui,workload);
  extensions(ui);packControl(ui,'pack-pin').onclick();
  a.equal(ui.el.headline.textContent,'Extension saved');
  extensions(ui).disable.onclick();
  const again=screen(ui.storage);again.type('My workload');a.doesNotMatch(again.el.info.textContent,/workload/);
  extensions(again);packControl(again,'pack-resume').onclick();
  again.type('My workload');a.equal(again.el.headline.textContent,'Open tasks · 0');
  const menu=extensions(again);packControl(again,'pack-forget').onclick();menu.enable.onclick();
  a.ok(again.storage.has(savedKey));approvePack(again);
  a.deepEqual([...again.storage],[['jarvis.community.lang','en']]);
});
test('Saving is opt-in for every file, even after choosing a different file',async()=>{
  const ui=screen(),menu=extensions(ui);await menu.load();
  const choice=packControl(ui,'pack-remember').children[0];choice.checked=true;choice.onchange();
  await menu.load(reviewPack);a.ok(!choice.checked);a.equal(menu.enable.textContent,'Bu sekmede etkinleştir');
  menu.enable.onclick();a.equal(ui.storage.size,0);
});
test('Quota failure cannot activate a failed installation or remove an older revision',async()=>{
  const ui=screen();await savePack(ui);
  const old=ui.storage.get(savedKey);ui.storage.set=()=>{throw Error('quota')};
  const next=extensions(ui);await next.load(reviewV2);approvePack(ui);
  a.ok(ui.el.dialog.open);a.match(next.note.textContent,/doğrulanamadı/);
  ui.click('close');ui.type('Gün sonu');a.equal(ui.el.headline.textContent,'0 / 0 tamamlandı');
  a.equal(ui.storage.get(savedKey),old);
});
test('Reset only clears damaged packs after approval, no unrelated storage keys',async()=>{
  const ui=screen(new Map([[savedKey,'{broken'],['other','keep']]));
  ui.type('Görev ekle Rapor');ui.click('confirm');const before=ui.storage.get(storageKey);
  const menu=extensions(ui);a.ok(packControl(ui,'pack-problem'));
  packControl(ui,'pack-reset').onclick();menu.enable.onclick();
  a.equal(ui.storage.get(savedKey),'{broken');approvePack(ui);
  a.equal(ui.storage.has(savedKey),false);a.equal(ui.storage.get(storageKey),before);
  a.equal(ui.storage.get('other'),'keep');await savePack(ui);a.ok(ui.storage.has(savedKey));
});
test('Changed pack storage blocks stale confirmations while keeping temporary packs and task drafts',async()=>{
  const ui=screen();await savePack(ui);await enablePack(ui,workload);
  const other=screen(ui.storage),menu=extensions(ui);await menu.load(reviewV2);
  extensions(other).disable.onclick();const before=ui.storage.get(savedKey);
  ui.events.storage({key:savedKey});a.ok(!ui.el.dialog.open);menu.enable.onclick();
  a.equal(ui.storage.get(savedKey),before);
  ui.type('Gün sonu');a.match(ui.el.info.textContent,/tanıyamadım/);
  ui.type('İş yüküm');a.equal(ui.el.headline.textContent,'0 açık görev');
  const next=screen(ui.storage);next.type('Görev ekle Bugün');
  extensions(other);packControl(other,'pack-resume').onclick();
  next.events.storage({key:savedKey});a.equal(next.el.draft.hidden,false);
  next.click('confirm');a.equal(next.state().tasks[0].title,'Bugün');
});
test('An old approval cannot authorize a different action after a late file read',async()=>{
  const ui=screen();await savePack(ui);
  const before=ui.storage.get(savedKey);
  const menu=extensions(ui);let release;
  const pending=menu.load({size:120,arrayBuffer:()=>new Promise(r=>{release=r})});
  packControl(ui,'pack-forget').onclick();release(new TextEncoder().encode(reviewV2));await pending;
  a.equal(menu.enable.textContent,'Kaydı sil');a.ok(menu.enable.disabled);
  ui.click('close');a.equal(ui.storage.get(savedKey),before);
});

const profileKey=require('../web/profiles.js').key;
const workKey='jarvis.community.v1.work.tasks';
const profileTab=(value='work:editor')=>new Map([[profileKey,value]]);
function profileControl(ui,cls){
  function lookup(el){
    if(el.className?.split(' ').includes('profile-'+cls))return el;
    for(const child of el.children||[]){
      const nested=lookup(child);if(nested)return nested;
    }
  }
  return lookup(ui.el.body);
}
function selectProfile(ui,id,mode){
  ui.click('profiles');
  profileControl(ui,id).click();profileControl(ui,mode).click();
  return profileControl(ui,'apply');
}
test('Profile switch, cancel, reload and switching back preserve the original list',()=>{
  const tab=new Map(),personal=screen(new Map(),false,tab);
  personal.type('Görev ekle Özel');personal.click('confirm');
  const raw=personal.storage.get(storageKey);
  const discarded=selectProfile(personal,'work','editor');
  profileControl(personal,'cancel').click();discarded.click();a.equal(tab.size,0);
  selectProfile(personal,'work','editor').click();
  a.ok(personal.events.reloaded);a.equal(tab.get(profileKey),'work:editor');
  const work=screen(personal.storage,false,tab);a.equal(work.el.profileName.textContent,'İş');
  a.equal(work.el.tasks.children[0].textContent,'Henüz görevin yok.');
  work.type('Görev ekle Teklif');work.click('confirm');
  work.type('10 dakika sonra Teslim');work.click('confirm');
  const refresh=screen(personal.storage,false,tab);
  refresh.type('Görevlerimi göster');a.match(refresh.el.info.textContent,/Teklif/);
  a.doesNotMatch(refresh.el.info.textContent,/Özel/);
  selectProfile(refresh,'personal','editor').click();
  const orig=screen(personal.storage,false,tab);a.equal(orig.storage.get(storageKey),raw);
  a.equal(orig.state().reminders.length,0);a.equal(orig.state().tasks[0].title,'Özel');
});
test('Pending drafts, unsent text and dialogs prevent profile changes',()=>{
  const ui=screen();ui.type('Görev ekle Koru');ui.click('profiles');
  a.ok(!ui.el.dialog.open&&!ui.el.draft.hidden);
  ui.click('cancel');ui.el.text.value='Deneme';ui.click('profiles');
  a.equal(ui.el.text.value,'Deneme');a.ok(!ui.el.dialog.open);
  ui.el.text.value='';ui.click('addTask');ui.click('profiles');
  a.ok(!profileControl(ui,'apply'));a.equal(ui.el.dialog.open,true);
});
test('Viewer can list tasks and query saved packs, never write through forms or typed actions',async()=>{
  const db=new Map(),edit=screen(db,false,profileTab());
  edit.type('Görev ekle Sunum');edit.click('confirm');
  edit.type('3 dakika sonra Ara');edit.click('confirm');
  await savePack(edit,workload);
  const before=[...db];
  const ui=screen(db,false,profileTab('work:viewer'));
  for(const [id,title] of [['tasks','taskTitle'],['reminders','reminderTitle']]){
    a.equal(ui.el[id].tabIndex,0);a.equal(ui.el[id]['aria-labelledby'],title);
  }
  ui.type('İş yüküm');a.equal(ui.el.headline.textContent,'1 açık görev');
  ui.type('Görevlerimi göster');a.match(ui.el.info.textContent,/Sunum/);
  for(const text of ['Görev ekle Sahte','Görev 1 sil','Görev 1 tamamla','Görev 1 adını Plan olarak değiştir','5 dakika sonra Kahve','Onayla']){
    ui.type(text);a.ok(ui.el.draft.hidden);a.match(ui.el.info.textContent,/Salt okunur/);
  }
  for(const id of ['backups','extensions','ask','addTask','addReminder','taskQuick','reminderQuick']){
    a.ok(ui.el[id].disabled);ui.click(id);a.ok(!ui.el.dialog.open);
  }
  const list=ui.el.tasks.children[0].children;
  for(const el of [list[0],list[2],list[3],ui.el.reminders.children[0].children.at(-1)]){
    a.ok(el.disabled);el.click();a.ok(!ui.el.dialog.open&&ui.el.draft.hidden);
  }
  ui.click('help');a.ok(!ui.el.body.children.find(x=>x.className==='danger'));ui.click('close');
  ui.click('en');a.equal(ui.el.profileMode.textContent,'Read only');ui.type('Add task abc');
  a.match(ui.el.info.textContent,/Read-only/);a.deepEqual([...db],before);
});
test('Recognized speech can query read-only counts but cannot create or approve a draft',()=>{
  const ui=screen(new Map(),true,profileTab('personal:viewer'));
  ui.click('microphone');ui.el.body.children.at(-1).children.at(-1).click();
  hear(ui.mics[0],'Görev ekle Kişisel');a.match(ui.el.info.textContent,/Salt okunur/);
  ui.click('microphone');hear(ui.mics[1],'Onaylıyorum');
  a.ok(ui.el.draft.hidden);a.equal(ui.storage.size,0);
  ui.click('microphone');hear(ui.mics[2],'Kaç görevim kaldı?');a.equal(ui.el.headline.textContent,'0 açık görev');
});
test('Opening the picker cancels listening and ignores late voice input',()=>{
  const ui=screen(new Map(),true);ui.click('microphone');ui.el.body.children.at(-1).children.at(-1).click();
  ui.click('profiles');hear(ui.mics[0],'Görev ekle Geç gelen');
  a.ok(ui.el.dialog.open&&ui.el.draft.hidden);a.equal(ui.storage.size,0);
});
test('Backup preview rejects the wrong profile before showing any rows',async()=>{
  const work=screen(new Map(),false,profileTab());work.type('Görev ekle Kurumsal');work.click('confirm');
  const dialog=backupPanel(work);
  await dialog.select(makeBackup());a.match(dialog.notice.textContent,/farklı bir profile/);
  a.equal(dialog.preview.children.length,0);a.ok(dialog.go.disabled);
  dialog.download.click();const file=work.downloads[0];a.equal(JSON.parse(await file.text()).profile,'work');
  const personal=screen(work.storage),other=backupPanel(personal);await other.select(file);
  a.ok(other.go.disabled);a.equal(other.preview.children.length,0);
  const again=screen(new Map(),false,profileTab()),target=backupPanel(again);
  await target.select(file);target.go.click();
  a.equal(JSON.parse(again.storage.get(workKey)).tasks[0].title,'Kurumsal');a.equal(again.state(),null);
});
test('Data events from a different workspace leave draft and extension state untouched',async()=>{
  const db=new Map(),ui=screen(db,false,profileTab());
  await savePack(ui,reviewPack);ui.type('Görev ekle İş');
  const other=screen(db);other.type('Görev ekle Özel');other.click('confirm');await savePack(other,workload);
  ui.events.storage({key:storageKey});ui.events.storage({key:savedKey});
  a.ok(!ui.el.draft.hidden);ui.click('confirm');
  ui.type('Gün sonu');a.equal(ui.el.headline.textContent,'0 / 1 tamamlandı');
  ui.type('İş yüküm');a.match(ui.el.info.textContent,/tanıyamadım/);
  ui.type('Görev ekle İkinci');ui.events.storage({key:workKey});a.ok(ui.el.draft.hidden);
});
test('Malformed session data starts blank and may be recovered without touching either list',()=>{
  const db=new Map(),first=screen(db);first.type('Görev ekle Gizli');first.click('confirm');
  const keep=[...db],tab=profileTab('unexpected'),ui=screen(db,false,tab);
  ui.type('Görevlerimi göster');a.doesNotMatch(ui.el.info.textContent,/Gizli/);
  a.equal(ui.el.addTask.disabled,true);
  selectProfile(ui,'work','viewer').click();a.equal(tab.get(profileKey),'work:viewer');
  a.deepEqual([...db],keep);
});
test('A refused switch leaves the current tab and its records intact',()=>{
  const tab=new Map();tab.set=()=>{throw Error('denied')};
  const ui=screen(new Map(),false,tab);
  selectProfile(ui,'work','editor').click();
  a.ok(ui.el.dialog.open&&!ui.events.reloaded);a.match(profileControl(ui,'notice').textContent,/doğrulanamadı/);
  ui.click('close');ui.type('Görev ekle Hâlâ burada');ui.click('confirm');a.equal(ui.state().tasks.length,1);
});
test('A tab-only task needs a separate loss acknowledgement before reload',()=>{
  const db=new Map();db.get=()=>{throw Error('denied')};
  const ui=screen(db);ui.type('Görev ekle Taslak');ui.click('confirm');
  const apply=selectProfile(ui,'work','editor');a.ok(apply.disabled);
  apply.click();a.ok(!ui.events.reloaded);
  const agree=profileControl(ui,'accept');agree.checked=true;agree.onchange();
  a.ok(!apply.disabled);apply.click();a.ok(ui.events.reloaded);
});

test('Work command history starts only after opt-in and keeps cancelled previews, alarms and Personal out',()=>{
  const db=new Map(),empty=require('../web/commands.js').initial();
  const H=require('../web/task-history.js');
  db.set(workKey,JSON.stringify(H.configure(empty,true).apply(empty)));
  const work=screen(db,false,profileTab()),read=()=>JSON.parse(db.get(workKey));
  work.type('Görev ekle Çizim');work.click('cancel');a.deepEqual(read().workHistory,[]);
  work.type('Görev ekle Çizim');work.click('confirm');
  work.type('10 dakika sonra Toplantı');work.click('confirm');
  work.type('Görev 1 sil');a.match(work.el.info.textContent,/geçmişte tutulur/);
  work.click('cancel');a.equal(read().workHistory.length,1);
  work.type('Görev 1 sil');work.click('confirm');a.equal(read().workHistory.length,2);
  const before=db.get(workKey);
  const personal=screen(db);
  personal.type('Görev ekle Kişisel');personal.click('confirm');
  a.equal(db.get(workKey),before);a.ok(!Object.hasOwn(personal.state(),'workHistory'));
  const viewer=screen(db,false,profileTab('work:viewer'));
  viewer.type('Görev ekle Değişiklik');viewer.click('confirm');
  a.equal(db.get(workKey),before);
});

function moduleControl(ui,name){
  function find(el){
    if(el.id==='mod-'+name||el.className?.split(' ').includes('module-'+name))return el;
    for(const node of el.children||[]){const found=find(node);if(found)return found}
  }
  return find(ui.el.body);
}
function toggleModule(ui,id){
  const input=moduleControl(ui,id);
  a.ok(!input.disabled);
  input.checked=!input.checked;input.onchange();
}
test('Module review preserves drafts and text. Back, cancel, closed controls and stale approval never apply',()=>{
  const tab=profileTab(),ui=screen(new Map(),false,tab);
  ui.type('Add task Test');ui.click('modules');a.ok(!ui.el.dialog.open);a.ok(!ui.el.draft.hidden);
  ui.click('cancel');ui.el.text.value='Draft';ui.click('modules');
  a.equal(ui.el.text.value,'Draft');a.ok(!ui.el.dialog.open);
  ui.el.text.value='';ui.click('modules');
  a.ok(moduleControl(ui,'preview').disabled);toggleModule(ui,'chat');
  moduleControl(ui,'preview').click();
  const old=moduleControl(ui,'confirm');
  moduleControl(ui,'back').click();old.click();
  a.equal(tab.size,1);
  moduleControl(ui,'preview').click();moduleControl(ui,'cancel').click();old.click();
  a.equal(tab.size,1);
  ui.click('modules');toggleModule(ui,'alerts');
  moduleControl(ui,'preview').click();
  tab.set(profileKey,'work:viewer');moduleControl(ui,'confirm').click();
  a.equal(tab.size,1);a.ok(!ui.events.reloaded);
  a.match(moduleControl(ui,'notice').textContent,/doğrulanamadı/);
});
test('Editors can keep tasks and backup access while disabling chat and pack management. Saved replies stay readable',async()=>{
  const tab=profileTab(),db=new Map(),ui=screen(db,false,tab);
  ui.type('Görev ekle Toplantı');ui.click('confirm');
  await savePack(ui,workload);
  const before=[...db];
  ui.click('modules');toggleModule(ui,'chat');toggleModule(ui,'extensions');
  moduleControl(ui,'preview').click();a.equal(tab.size,1);
  moduleControl(ui,'confirm').click();a.ok(ui.events.reloaded);
  const fresh=screen(db,false,tab);
  for(const id of ['extensions','ask']){
    a.ok(fresh.el[id].disabled);
    fresh.click(id);a.ok(!fresh.el.dialog.open);a.match(fresh.el.info.textContent,/Modül/);
  }
  fresh.type('İş yüküm');a.equal(fresh.el.headline.textContent,'1 açık görev');
  fresh.click('backups');a.ok(fresh.el.dialog.open);fresh.click('close');
  a.deepEqual([...db],before);
  fresh.type('Add task Demo');fresh.click('confirm');
  a.equal(JSON.parse(db.get(workKey)).tasks.length,2);
});
test('Read-only module inspection cannot grant permissions. Broken settings can be deliberately recovered',()=>{
  const tab=profileTab('work:viewer');
  const view=screen(new Map(),false,tab);
  view.click('modules');
  for(const id of ['alerts','extensions','csv','chat']){
    const input=moduleControl(view,id);
    a.ok(input.disabled&&!input.checked);
  }
  a.ok(!moduleControl(view,'preview'));
  tab.set(profileKey,'personal:editor');
  tab.set('jarvis.community.v1.modules.personal','damaged');
  const ui=screen(new Map(),false,tab);
  ui.click('modules');a.ok(!moduleControl(ui,'csv'));
  a.match(moduleControl(ui,'notice').textContent,/okunamadı/);
  toggleModule(ui,'extensions');moduleControl(ui,'preview').click();moduleControl(ui,'confirm').click();
  const next=screen(new Map(),false,tab);
  a.ok(!next.el.extensions.disabled&&next.el.ask.disabled);
});
test('Unsaved tasks block a module reload when persistent storage is unavailable',()=>{
  class Blocked extends Map{get(){throw Error('denied')}}
  const tab=profileTab(),ui=screen(new Blocked(),false,tab);
  ui.type('Add task Keep');ui.click('confirm');ui.click('modules');
  a.ok(moduleControl(ui,'chat').disabled);
  a.ok(!moduleControl(ui,'preview'));a.match(moduleControl(ui,'notice').textContent,/JSON/);
  moduleControl(ui,'cancel').click();ui.type('List tasks');a.match(ui.el.info.textContent,/Keep/);
  a.ok(!ui.events.reloaded);a.equal(tab.size,1);
});
test('Disabled chat avoids even the status request. A changed permission blocks a pending send before fetch',async()=>{
  const calls=[],tab=profileTab(),disk=new Map();
  const mockFetch=async path=>{
    calls.push(path);
    return {ok:true,json:async()=>({ai:true,answer:'Sample'})};
  };
  const live=screen(disk,false,tab,mockFetch);
  await new Promise(resolve=>setImmediate(resolve));
  live.click('ask');
  const {el,submit}=chatElements(live);
  el('input').value='Example';await submit();
  a.deepEqual(calls,['/api/status','/api/ask']);
  tab.set('jarvis.community.v1.modules.work','{"version":1,"profile":"work","enabled":[]}');
  el('input').value='Other example';await submit();
  a.match(el('status').textContent,/Yanıt alınamadı/);
  const off=screen(disk,false,tab,mockFetch);
  off.click('ask');a.ok(!off.el.dialog.open);
  await new Promise(resolve=>setImmediate(resolve));
  a.deepEqual(calls,['/api/status','/api/ask']);
});

function workspacePanel(ui){
  ui.click('spaces');
  function find(root,id){
    if(root.id===id||root.className===id)return root;
    for(const child of root.children||[]){
      const found=find(child,id);if(found)return found;
    }
  }
  return id=>find(ui.el.body,id);
}
test('Create only after review, cancel safely and keep the original list and pending text intact',async()=>{
  const tab=profileTab(),db=new Map(),ui=screen(db,false,tab);
  ui.type('Görev ekle Örnek');ui.click('spaces');a.ok(!ui.el.dialog.open);
  ui.click('confirm');
  const before=db.get(workKey);
  ui.el.text.value='unfinished';ui.click('spaces');a.ok(!ui.el.dialog.open);
  ui.el.text.value='';
  const pick=workspacePanel(ui);
  pick('spaceTitle').value='Atölye';pick('spacePreview').click();
  const stale=pick('spaceConfirm');a.equal(db.size,1);
  pick('spaceBack').click();await stale.onclick();a.equal(db.size,1);
  pick('spacePreview').click();
  const cancel=pick('spaceConfirm');pick('spaceCancel').click();await cancel.onclick();
  a.ok(!ui.events.reloaded);a.equal(db.size,1);
  const retry=workspacePanel(ui);
  retry('spaceTitle').value='Atölye';retry('spacePreview').click();
  await retry('spaceConfirm').onclick();a.ok(ui.events.reloaded);a.equal(db.size,2);
  const loaded=screen(db,false,tab);a.equal(loaded.el.spaceName.textContent,'Atölye');
  a.ok(loaded.el.ask.disabled);a.ok(!loaded.el.backups.disabled);
  loaded.type('Görev ekle Sunum');loaded.click('confirm');a.equal(db.get(workKey),before);
  const menu=workspacePanel(loaded);
  menu('spacePick').value='';menu('spacePick').onchange();menu('spaceOpen').click();
  a.equal(tab.get(profileKey),'work:editor');
  const main=screen(db,false,tab);main.type('Görevlerimi göster');
  a.match(main.el.info.textContent,/Örnek/);a.doesNotMatch(main.el.info.textContent,/Sunum/);
});
test('Workspace backup UI rejects the wrong target and restores only into a new area after confirmation',async()=>{
  const sourceTab=profileTab(),sourceDisk=new Map();
  const pick=workspacePanel(screen(sourceDisk,false,sourceTab));
  pick('spaceTitle').value='Stüdyo';pick('spacePreview').click();await pick('spaceConfirm').onclick();
  const source=screen(sourceDisk,false,sourceTab);
  source.type('Add task Edit');source.click('confirm');
  backupPanel(source).download.click();
  const file=source.downloads[0],obj=JSON.parse(await file.text());
  a.equal(obj.version,4);a.equal(obj.space.name,'Stüdyo');
  const tab=profileTab(),db=new Map(),ui=screen(db,false,tab);
  ui.type('Add task Keep');ui.click('confirm');
  const before=db.get(workKey);
  const merge=backupPanel(ui);await merge.select(file);
  a.match(merge.notice.textContent,/çalışma alanına/);a.ok(merge.go.disabled);
  ui.click('close');
  const target=workspacePanel(ui);
  target('spaceFile').files=[file];await target('spaceFile').onchange();
  a.equal(db.size,1);a.ok(!ui.events.reloaded);
  await target('spaceConfirm').onclick();
  a.equal(db.get(workKey),before);a.equal(db.size,2);
  const recovered=screen(db,false,tab);
  recovered.type('List tasks');a.match(recovered.el.info.textContent,/Edit/);
  a.doesNotMatch(recovered.el.info.textContent,/Keep/);
  const existing=workspacePanel(recovered);
  existing('spaceFile').files=[file];await existing('spaceFile').onchange();
  a.match(existing('space-note').textContent,/zaten var/);
  a.ok(!existing('spaceConfirm'));a.equal(db.size,2);
});
test('Invalid and late recovery files cannot create workspaces. Viewer and personal tabs never show creation',async()=>{
  const db=new Map(),ui=screen(db,false,profileTab()),pick=workspacePanel(ui);
  const input=pick('spaceFile');
  input.files=[makeBackup()];await input.onchange();
  a.match(pick('space-note').textContent,/v4/);
  const B=require('../web/backup.js'),S=require('../web/spaces.js');
  const raw=B.encode(ui.state()||{revision:0,nextId:1,tasks:[],reminders:[]},1000,'work',S.create('Space'));
  let finish;
  input.files=[{size:raw.length,arrayBuffer:()=>new Promise(resolve=>{finish=resolve})}];
  const pending=input.onchange();
  pick('spaceCancel').click();
  finish(new TextEncoder().encode(raw).buffer);await pending;
  a.ok(!ui.events.reloaded);a.equal(db.size,0);
  const viewer=workspacePanel(screen(db,false,profileTab('work:viewer')));
  a.ok(viewer('spacePick'));a.ok(!viewer('spaceFile'));a.ok(!viewer('spacePreview'));
  const personal=screen(db);personal.click('spaces');
  a.ok(personal.el.spaceBar.hidden);a.ok(!personal.el.dialog.open);
});

function diffSample(){
  const B=require('../web/backup.js');
  const local={revision:3,nextId:5,tasks:[{id:3,title:'Taslak',done:false}],reminders:[]};
  const incoming={revision:1,nextId:8,tasks:[{id:1,title:'Taslak',done:false},{id:2,title:'Review',done:false},
      {id:5,title:'New',done:true}],reminders:[{id:6,title:'Alarm',at:1000}],
    workNotes:[{id:2,text:'Hidden note',priority:'high',requires:1}]};
  const db=new Map([[workKey,JSON.stringify(local)]]);
  return {local,incoming,db,ui:screen(db,false,profileTab()),file:new Blob([B.encode(incoming,0,'work')])};
}
const partialControl=panel=>panel.preview.children.find(n=>n.className==='backup-inspect');
test('Conflicts disable normal import and require separate review followed by approval',async()=>{
  const {local,ui,file,db}=diffSample(),panel=backupPanel(ui);
  await panel.select(file);
  a.ok(panel.go.disabled);panel.go.click();a.deepEqual(JSON.parse(db.get(workKey)),local);
  const button=partialControl(panel);a.ok(button);
  button.click();a.ok(!panel.go.disabled);a.match(panel.notice.textContent,/1 görev · 0 hatırlatıcı/);
  a.deepEqual(JSON.parse(db.get(workKey)),local);
  panel.go.click();panel.go.click();
  const out=JSON.parse(db.get(workKey));
  a.equal(out.revision,4);a.deepEqual(out.tasks,[...local.tasks,{id:5,title:'New',done:true}]);
  a.deepEqual(out.reminders,[]);a.ok(!out.workNotes);a.ok(!db.has(storageKey));
  const replay=backupPanel(ui);await replay.select(file);
  a.ok(!partialControl(replay));a.ok(replay.go.disabled);
});
test('Cancellation and file replacement invalidate the old partial approval',async()=>{
  const {local,ui,file,db}=diffSample(),p=backupPanel(ui);
  await p.select(file);const button=partialControl(p);button.click();p.cancel.click();
  button.click();p.go.click();a.deepEqual(JSON.parse(db.get(workKey)),local);
  const next=backupPanel(ui);await next.select(file);const old=partialControl(next);
  await next.select(new Blob(['{}']));old.click();next.go.click();
  a.ok(next.go.disabled);a.equal(next.preview.children.length,0);
  a.deepEqual(JSON.parse(db.get(workKey)),local);
});
test('A changed list invalidates both partial review and confirmation, even before a storage event',async()=>{
  for(const alreadyReviewed of [true,false]){
    const {local,ui,file,db}=diffSample(),p=backupPanel(ui);
    await p.select(file);const button=partialControl(p);
    if(alreadyReviewed)button.click();
    local.tasks[0].done=true;db.set(workKey,JSON.stringify(local));
    if(!alreadyReviewed)button.click();
    p.go.click();a.match(p.notice.textContent,/Liste değişti/);
    a.ok(p.go.disabled);a.deepEqual(JSON.parse(db.get(workKey)),local);
  }
});
test('Partial recovery cannot write if storage fails or the Work editor context changed',async()=>{
  for(const expired of [true,false]){
    const {local,file,db}=diffSample(),tab=profileTab(),ui=screen(db,false,tab);
    const p=backupPanel(ui);await p.select(file);partialControl(p).click();
    if(expired)tab.set(profileKey,'work:viewer');
    else db.set=()=>{throw Error('quota')};
    p.go.click();a.ok(p.go.disabled);a.deepEqual(JSON.parse(db.get(workKey)),local);
    a.ok(ui.el.dialog.open);
  }
});

test('A delivered reminder moved by another tab alerts again only at its new time',()=>{
  const state={revision:3,nextId:2,reminders:[{id:1,title:'Review',at:1}],tasks:[]};
  const store=new Map([[storageKey,JSON.stringify(state)]]);
  let now=1000;
  const ui=screen(store,false,new Map(),null,class extends Date{static now(){return now}});
  a.equal(ui.el.headline.textContent,'Hatırlatma zamanı');
  state.revision++;state.reminders[0].at=3000;
  store.set(storageKey,JSON.stringify(state));ui.events.storage({key:storageKey});
  const tick=ui.timers[0];ui.click('clock');now=2999;tick();
  a.notEqual(ui.el.headline.textContent,'Hatırlatma zamanı');
  now=3000;tick();a.equal(ui.el.headline.textContent,'Hatırlatma zamanı');
  a.match(ui.el.reminders.children[0].className,/due/);
  ui.click('clock');tick();a.notEqual(ui.el.headline.textContent,'Hatırlatma zamanı');
});

// Two simulated clients use the existing local store. No network or pairing is assumed.
test('A disconnected Work client must review again after a second client saves a task',()=>{
  const db=new Map(),desktop=screen(db,false,profileTab()),peer=screen(db,false,profileTab());
  peer.type('Görev ekle Saha');a.equal(db.has(workKey),false);
  desktop.type('Görev ekle Çizim');desktop.click('confirm');
  const current=db.get(workKey);
  // The peer missed the storage event. It cannot confirm its obsolete draft.
  peer.click('confirm');a.equal(db.get(workKey),current);
  peer.events.storage({key:workKey});a.ok(peer.el.draft.hidden);
  peer.type('Görev ekle Saha');a.equal(db.get(workKey),current);
  peer.click('confirm');
  for(let i=0;i<2;i++)desktop.events.storage({key:workKey});
  a.deepEqual(JSON.parse(db.get(workKey)).tasks.map(t=>t.title),['Çizim','Saha']);
  a.equal(desktop.el.tasks.children.length,2);
  a.equal(db.has(storageKey),false);
});
test('Replayed storage events use the latest reminder time and stay inside the Work profile',()=>{
  const state={revision:1,nextId:2,reminders:[{id:1,title:'Review',at:2000}],tasks:[]};
  const db=new Map([[workKey,JSON.stringify(state)]]);
  let now=1000;
  const clock=class extends Date{static now(){return now}};
  const work=screen(db,false,profileTab('work:viewer'),null,clock);
  const personal=screen(db,false,profileTab('personal:editor'),null,clock);
  const packet={key:workKey,newValue:db.get(workKey)};
  state.revision++;state.reminders[0].at=4000;
  db.set(workKey,JSON.stringify(state));
  for(const ui of [work,personal]){
    ui.events.storage(packet);ui.events.storage(packet);
    now=2000;ui.timers[0]();a.notEqual(ui.el.headline.textContent,'Hatırlatma zamanı');
    now=4000;ui.timers[0]();
    a.equal(ui.el.headline.textContent==='Hatırlatma zamanı',ui===work);
    ui.click('clock');ui.events.storage(packet);ui.timers[0]();
    a.notEqual(ui.el.headline.textContent,'Hatırlatma zamanı');
    now=1000;
  }
  a.equal(db.has(storageKey),false);
});

function reminderPanel(){
  const now=1900000000000;
  const local={revision:2,nextId:2,tasks:[],reminders:[{id:1,title:'Prova',at:now}]};
  const blob=new Blob([require('../web/backup').encode({...local,reminders:[{...local.reminders[0],at:now-3600000}]})]);
  const ui=screen(new Map([[storageKey,JSON.stringify(local)]])),p=backupPanel(ui);
  function get(node){
    if(node.className==='diff-check')return node;
    return node.children.map(get).find(Boolean);
  }
  function toggle(input=get(p.preview)){
    input.checked=!input.checked;input.onchange();
    return input;
  }
  return {ui,p,local,blob,toggle};
}
test('An optional-only import starts disabled and a reselected file forgets the pending choices',async()=>{
  const {ui,p,local,blob,toggle}=reminderPanel();
  await p.select(blob);a.ok(p.go.disabled);a.equal(p.actions.hidden,false);
  const first=toggle();a.equal(p.go.disabled,false);
  a.deepEqual(ui.state(),local);
  await p.select(blob);toggle(first);toggle(first);p.go.click();
  a.ok(p.go.disabled);a.deepEqual(ui.state(),local);
  toggle();toggle();p.go.click();a.deepEqual(ui.state(),local);
  toggle();p.go.click();p.go.click();
  a.equal(ui.state().reminders.length,2);a.equal(ui.state().revision,3);
  a.deepEqual(ui.state().reminders[0],local.reminders[0]);
});
test('Cancel, concurrent edits and quota errors never commit a selected reminder',async()=>{
  for(const mode of ['cancel','stale','quota']){
    const {ui,p,local,blob,toggle}=reminderPanel();
    await p.select(blob);toggle();
    if(mode==='cancel')p.cancel.click();
    if(mode==='quota')ui.storage.set=()=>{throw Error('quota')};
    if(mode==='stale'){
      local.reminders[0].at++;
      ui.storage.set(storageKey,JSON.stringify(local));
    }
    p.go.click();a.ok(p.go.disabled);a.deepEqual(ui.state(),local);
  }
});

// Simulated returns from a paused tab, with storage notifications delayed or missing.
function returningPanel(items,work=false){
  let now=1000;
  const tab=work?profileTab('work:viewer'):new Map();
  const key=work?workKey:storageKey,db=new Map();
  const save=(reminders,revision=2)=>db.set(key,JSON.stringify({revision,nextId:20,tasks:[],reminders}));
  save(items,1);
  const ui=screen(db,true,tab,null,class extends Date{static now(){return now}});
  return {ui,tab,db,save,tick:ui.timers[0],at:n=>{now=n}};
}
const firstAlarm={id:1,title:'Alpha',at:2000},secondAlarm={id:2,title:'Beta',at:2300};
test('Return groups overdue reminders once in time order and leaves later items alone',()=>{
  for(const lang of ['tr','en']){
    const {ui,db,at,tick}=returningPanel([secondAlarm,firstAlarm,{id:3,title:'Later',at:12001}]);
    ui.click(lang);
    const before=db.get(storageKey);
    ui.document.hidden=true;ui.events.visibilitychange();at(12000);tick();
    a.doesNotMatch(ui.el.info.textContent,/Alpha/);
    ui.document.hidden=false;ui.events.visibilitychange();
    a.equal(ui.el.headline.textContent,lang==='tr'?'2 hatırlatıcının zamanı geldi':'2 reminders due');
    a.equal(ui.el.info.textContent,'Alpha · Beta');
    a.equal(ui.el.reminders.children.filter(r=>r.className.includes('due')).length,2);
    ui.events.storage({key:storageKey});a.equal(ui.el.info.textContent,'Alpha · Beta');
    ui.click('clock');ui.events.focus();tick();a.doesNotMatch(ui.el.info.textContent,/Alpha/);
    at(12001);tick();a.equal(ui.el.info.textContent,'Later');a.equal(db.get(storageKey),before);
  }
});
test('Each wake path discovers missed additions, including in an initially empty panel',()=>{
  for(const path of ['focus','pageshow','visibilitychange','gap']){
    const {ui,save,at,tick}=returningPanel([]);
    save([firstAlarm]);at(12000);
    if(path==='gap')tick();else ui.events[path]({persisted:true});
    a.equal(ui.el.info.textContent,'Alpha');
    a.match(ui.el.reminders.children[0].className,/due/);
  }
});
test('An ordinary tick reads the latest list before announcing a removed or moved reminder',()=>{
  const {ui,at,tick,save}=returningPanel([firstAlarm,secondAlarm]);
  save([{...firstAlarm,at:3500}]);at(2400);tick();
  a.equal(ui.el.reminders.children.length,1);
  a.doesNotMatch(ui.el.info.textContent,/Alpha|Beta/);
  a.doesNotMatch(ui.el.reminders.children[0].className,/due/);
  at(3500);tick();a.equal(ui.el.info.textContent,'Alpha');
});
test('An alarm never displaces a confirmation, a dialog or active recognition',()=>{
  for(const mode of ['draft','dialog','input']){
    const {ui,at,tick,db}=returningPanel([firstAlarm]);
    if(mode==='draft')ui.type('Add task test');
    if(mode==='dialog')ui.click('help');
    if(mode==='input'){ui.click('microphone');ui.el.body.children.at(-1).children.at(-1).click();a.equal(ui.mics.length,1)}
    const text=ui.el.info.textContent,row=ui.el.reminders.children[0],raw=db.get(storageKey);
    at(2300);ui.events.focus();tick();tick();
    a.equal(ui.el.info.textContent,text);a.equal(ui.el.reminders.children[0],row);
    ui.click({draft:'cancel',dialog:'close',input:'microphone'}[mode]);
    tick();a.equal(ui.el.info.textContent,'Alpha');a.equal(db.get(storageKey),raw);
  }
});
test('Rechecking a Work viewer cannot write or fall back to Personal',()=>{
  const {ui,db,save,at,tab}=returningPanel([],true);
  db.set(storageKey,JSON.stringify({revision:1,nextId:4,tasks:[],reminders:[firstAlarm]}));
  save([secondAlarm]);at(3000);const before=[...db];ui.events.focus();
  a.equal(ui.el.info.textContent,'Beta');a.equal(ui.el.reminders.children[0].children.at(-1).disabled,true);
  a.deepEqual([...db],before);
  ui.click('clock');tab.set(profileKey,'personal:editor');ui.events.focus();
  a.doesNotMatch(ui.el.info.textContent,/Alpha|Beta/);a.deepEqual([...db],before);
});
test('Invalid saved data blocks old alerts without overwriting it, a later valid return recovers',()=>{
  const {ui,at,tick,db,save}=returningPanel([firstAlarm]);
  db.set(storageKey,'{broken');at(2000);tick();tick();
  a.match(ui.el.info.textContent,/okunamadı/);a.equal(db.get(storageKey),'{broken');
  save([secondAlarm]);at(2400);ui.events.focus();a.equal(ui.el.info.textContent,'Beta');
});
test('Idle ticks avoid saved task reads and keep the same DOM rows',()=>{
  const {ui,db,at,tick}=returningPanel([firstAlarm]);
  const row=ui.el.reminders.children[0],get=db.get.bind(db);let count=0;
  db.get=k=>{if(k===storageKey)count++;return get(k)};
  for(let i=0;i<500;i++){at(1000+i);tick()}
  a.equal(count,0);a.equal(ui.el.reminders.children[0],row);
  at(2000);tick();a.equal(count,1);
  for(let i=0;i<500;i++)tick();
  a.equal(count,1);
});
test('A clock correction updates row styling without replaying the delivered instant',()=>{
  const {ui,at,tick}=returningPanel([firstAlarm]);
  at(2000);tick();a.equal(ui.el.info.textContent,'Alpha');
  ui.click('clock');at(1500);tick();a.doesNotMatch(ui.el.reminders.children[0].className,/due/);
  at(2000);tick();a.doesNotMatch(ui.el.info.textContent,/Alpha/);
  a.match(ui.el.reminders.children[0].className,/due/);
});

// View filters must never limit delivery, backup contents or command targets.
const visibleAlarms=ui=>ui.el.reminders.children.filter(row=>!row.hidden).map(row=>row.children.at(-1).id);
test('Due and upcoming counts are local, bilingual and reversible',()=>{
  const {ui,db,at,tick}=returningPanel([secondAlarm,firstAlarm]);
  const before=db.get(storageKey);
  a.equal(ui.el.alarmFilters.hidden,false);a.equal(ui.el.alarmAll['aria-pressed'],'true');
  ui.click('alarmDue');
  a.deepEqual(visibleAlarms(ui),[]);a.equal(ui.el.alarmEmpty.hidden,false);
  a.equal(ui.el.alarmEmpty.textContent,'Zamanı gelen hatırlatıcı yok.');
  at(2000);tick();
  a.equal(ui.el.alarmEmpty.hidden,true);
  a.deepEqual(visibleAlarms(ui),['reminder-1-dismiss']);
  a.equal(ui.el.alarmDue.textContent,'Zamanı gelen (1)');
  ui.click('en');
  a.equal(ui.el.alarmDue['aria-pressed'],'true');a.equal(ui.el.alarmDue.textContent,'Due (1)');
  ui.click('alarmUpcoming');a.deepEqual(visibleAlarms(ui),['reminder-2-dismiss']);
  at(2300);tick();
  a.equal(ui.el.alarmEmpty.textContent,'No upcoming reminders.');
  ui.click('alarmAll');a.equal(ui.el.alarmAll.textContent,'All (2)');
  a.deepEqual(visibleAlarms(ui),['reminder-1-dismiss','reminder-2-dismiss']);
  a.equal(db.get(storageKey),before);
  const reloaded=screen(db);a.equal(reloaded.el.alarmAll['aria-pressed'],'true');
});
test('A filter never suppresses a hidden alert, duplicates a batch or changes its order',()=>{
  const {ui,db,at,tick}=returningPanel([{...secondAlarm,at:2000},firstAlarm]);
  const before=[...db];
  ui.click('alarmUpcoming');at(2000);tick();
  a.equal(ui.el.info.textContent,'Alpha · Beta');a.deepEqual(visibleAlarms(ui),[]);
  ui.click('clock');ui.click('alarmDue');tick();
  a.deepEqual(visibleAlarms(ui),['reminder-1-dismiss','reminder-2-dismiss']);
  a.doesNotMatch(ui.el.info.textContent,/Alpha/);a.deepEqual([...db],before);
});
test('One time transition in a long list preserves every row, control and scroll position',()=>{
  const reminders=Array.from({length:1000},(_,i)=>({id:i+1,at:2000+1000*i,title:'Sample '+i}));
  const raw=JSON.stringify({revision:1,nextId:1001,tasks:[],reminders});
  const db=new Map([[storageKey,raw]]);
  let now=1000;
  const ui=screen(db,false,new Map(),null,class extends Date{static now(){return now}});
  const list=ui.el.reminders,rows=[...list.children],buttons=rows.map(row=>row.children.at(-1));
  list.scrollTop=850;ui.document.activeElement=buttons[12];
  now=2000;ui.timers[0]();
  a.equal(rows.length,1000);a.equal(list.scrollTop,850);a.equal(ui.document.activeElement,buttons[12]);
  for(let i=0;i<rows.length;i++){
    a.equal(list.children[i],rows[i]);a.equal(rows[i].children.at(-1),buttons[i]);
    a.equal(rows[i].className,i===0?'row due':'row');
  }
  a.equal(ui.el.alarmUpcoming.textContent,'Yaklaşan (999)');a.equal(db.get(storageKey),raw);
});
test('An item leaving the active group returns keyboard focus to that filter',()=>{
  const {ui,at,tick}=returningPanel([firstAlarm]);
  ui.click('alarmUpcoming');ui.document.activeElement=ui.el.reminders.children[0].children.at(-1);
  at(2000);tick();a.equal(ui.focused(),'alarmUpcoming');a.equal(ui.el.alarmEmpty.hidden,false);
  at(1200);tick();a.equal(ui.el.alarmEmpty.hidden,true);
  a.equal(ui.el.alarmDue.textContent,'Zamanı gelen (0)');
  ui.click('clock');at(2000);tick();a.doesNotMatch(ui.el.info.textContent,/Alpha/);
  a.equal(ui.el.alarmEmpty.hidden,false);
});
test('Filtering during a removal draft still requires confirmation for the original ID',()=>{
  const {ui,at,tick,db}=returningPanel([firstAlarm,secondAlarm]);
  const before=db.get(storageKey);at(2000);tick();
  ui.click('alarmDue');ui.el.reminders.children[0].children.at(-1).click();
  ui.click('alarmUpcoming');a.equal(ui.el.draft.hidden,false);a.equal(db.get(storageKey),before);
  ui.click('cancel');a.equal(db.get(storageKey),before);
  ui.click('alarmDue');ui.el.reminders.children[0].children.at(-1).click();ui.click('alarmUpcoming');
  ui.click('confirm');a.deepEqual(ui.state().reminders,[secondAlarm]);
  a.equal(ui.el.alarmUpcoming['aria-pressed'],'true');
});
test('Upcoming group refreshes after a missed reschedule, then reports the new instant',()=>{
  const {ui,at,tick,save}=returningPanel([firstAlarm]);
  at(2000);tick();ui.click('alarmUpcoming');a.equal(ui.el.alarmEmpty.hidden,false);
  save([{...firstAlarm,at:5000}]);ui.events.focus();
  a.equal(ui.el.alarmEmpty.hidden,true);a.deepEqual(visibleAlarms(ui),['reminder-1-dismiss']);
  at(4999);tick();a.doesNotMatch(ui.el.info.textContent,/Alpha/);
  at(5000);tick();a.equal(ui.el.info.textContent,'Alpha');a.equal(ui.el.alarmEmpty.hidden,false);
});
test('Viewer filtering cannot enable dismissal or modify the current Work area',()=>{
  const {ui,db,at,tick}=returningPanel([firstAlarm,secondAlarm],true);
  const before=[...db];ui.click('alarmDue');at(2200);tick();
  for(const key of ['alarmUpcoming','alarmDue','alarmAll']){
    ui.click(key);
    for(const row of ui.el.reminders.children){
      const control=row.children.at(-1);a.equal(control.disabled,true);control.click();
      a.equal(ui.el.draft.hidden,true);
    }
  }
  a.deepEqual([...db],before);a.equal(ui.el.reminders.tabIndex,0);
});
test('A cleared list drops filters and starts in All on the next addition',()=>{
  const {ui,save}=returningPanel([firstAlarm]);
  ui.click('alarmDue');ui.el.alarmDue.focus();
  save([]);ui.events.storage({key:storageKey});
  a.ok(ui.el.alarmFilters.hidden);a.ok(ui.el.alarmEmpty.hidden);a.equal(ui.focused(),'reminderTitle');
  save([secondAlarm],3);ui.events.storage({key:storageKey});
  a.equal(ui.el.alarmFilters.hidden,false);a.equal(ui.el.alarmAll['aria-pressed'],'true');
  a.deepEqual(visibleAlarms(ui),['reminder-2-dismiss']);
});
test('A freshly loaded due record survives a later render before the next delivery tick',()=>{
  const {ui,save,tick,at}=returningPanel([]);
  at(2000);save([firstAlarm]);ui.events.storage({key:storageKey});
  ui.click('alarmUpcoming');ui.click('en');tick();
  a.equal(ui.el.info.textContent,'Alpha');a.equal(ui.el.headline.textContent,'Reminder due');
  a.deepEqual(visibleAlarms(ui),[]);ui.click('clock');tick();a.doesNotMatch(ui.el.info.textContent,/Alpha/);
});

const guideRequest='Yaklaşan hatırlatıcıların düğmesini göster';
const marked=ui=>['alarmAll','alarmDue','alarmUpcoming'].filter(id=>ui.el[id].dataset.guide==='true');
function dismissGuide(ui){
  let handled=false;
  ui.events.keydown({key:'Escape',preventDefault(){handled=true}});
  a.ok(handled);a.deepEqual(marked(ui),[]);a.equal(ui.el.alarmGuide.textContent,'');
}
test('Show points to Upcoming without changing All, the current alert, focus, rows or storage',()=>{
  for(const work of [false,true]){
    const {ui,db,at,tick}=returningPanel([firstAlarm,secondAlarm],work);
    at(2000);tick();ui.el.text.focus();
    const before=[...db],rows=[...ui.el.reminders.children];
    const check=()=>{
      a.equal(ui.focused(),'text');a.equal(ui.el.info.textContent,'Alpha');
      a.equal(ui.el.alarmAll['aria-pressed'],'true');a.equal(ui.el.alarmUpcoming['aria-pressed'],'false');
      a.deepEqual(visibleAlarms(ui),['reminder-1-dismiss','reminder-2-dismiss']);
      rows.forEach((row,i)=>a.equal(row,ui.el.reminders.children[i]));
      a.deepEqual([...db],before);a.equal(ui.mics.length,0);
    };
    ui.type(guideRequest);a.deepEqual(marked(ui),['alarmUpcoming']);
    a.match(ui.el.alarmGuide.textContent,/Yaklaşan.*henüz.*Esc/);check();
    dismissGuide(ui);ui.timers.at(-1)();tick();check();
    at(2300);tick();a.equal(ui.el.info.textContent,'Beta');
  }
});
test('Guidance accepts only named panel filters, independently of the UI language',()=>{
  const {ui}=returningPanel([firstAlarm]);
  for(const [request,id] of [
    ['Jarvis, TÜMÜ düğmesini göster!','alarmAll'],['Show the due reminders button','alarmDue'],
    ['Yaklaşan düğmesini göster','alarmUpcoming'],['show all button','alarmAll'],
    ['Zamani gelen dugmesini goster','alarmDue'],['Show the upcoming reminders button','alarmUpcoming']
  ]){
    ui.type(request);a.deepEqual(marked(ui),[id]);dismissGuide(ui);
  }
  ui.click('en');ui.type(guideRequest);
  a.match(ui.el.alarmGuide.textContent,/Upcoming.*later.*Esc/);
  dismissGuide(ui); // The exact apply request must still do nothing without a live target.
  for(const request of ['Şimdi uygula','Show the due and upcoming button','Yaklaşan düğmesini göster ve onayla',
    'Show #alarmAll button','Vazgeç, sadece Zamanı gelen düğmesini göster']){
    ui.type(request);a.deepEqual(marked(ui),[]);a.equal(ui.el.alarmAll['aria-pressed'],'true');
    a.equal(ui.el.draft.hidden,true);
  }
  ui.type('Görev ekle '+guideRequest);a.equal(ui.el.draft.hidden,false);a.deepEqual(marked(ui),[]);
});
test('A late expiry cannot hide a new guide or reactivate a closed one',()=>{
  const {ui}=returningPanel([firstAlarm]);
  ui.type(guideRequest);const old=ui.timers.at(-1);
  ui.type('Show the due button');const current=ui.timers.at(-1);
  old();a.deepEqual(marked(ui),['alarmDue']);
  current();a.deepEqual(marked(ui),[]);a.equal(ui.el.alarmGuide.textContent,'');
  ui.type(guideRequest);const after=ui.timers.at(-1);
  dismissGuide(ui);old();current();after();a.deepEqual(marked(ui),[]);
  a.equal(ui.el.alarmAll['aria-pressed'],'true');
});
test('Esc for a guide leaves an unconfirmed draft intact',()=>{
  const {ui,db}=returningPanel([firstAlarm]),before=[...db];
  ui.type('Görev ekle Prova');const note=ui.el.info.textContent;
  ui.el.text.focus();ui.type(guideRequest);dismissGuide(ui);
  a.equal(ui.el.draft.hidden,false);a.equal(ui.el.info.textContent,note);
  a.equal(ui.focused(),'text');a.deepEqual([...db],before);
  ui.events.keydown({key:'Escape'});a.equal(ui.el.draft.hidden,true);a.deepEqual([...db],before);
});
test('A guide shuts down on explicit clicks, navigation, tab hiding or replacement',()=>{
  for(const action of ['alarmAll','alarmUpcoming','en','help','pagehide','visibilitychange','storage']){
    const {ui,save}=returningPanel([firstAlarm]);
    ui.type(guideRequest);const old=ui.timers.at(-1);
    if(action==='storage'){save([]);ui.events.storage({key:storageKey})}
    else if(action==='visibilitychange'){ui.document.hidden=true;ui.events.visibilitychange()}
    else if(action==='pagehide')ui.events.pagehide();
    else ui.click(action);
    old();a.deepEqual(marked(ui),[]);a.equal(ui.el.alarmGuide.textContent,'');
    a.equal(ui.el.alarmUpcoming['aria-pressed'],String(action==='alarmUpcoming'));
  }
});
test('Unavailable targets have no fallback and never replace the panel answer',()=>{
  for(const state of ['empty','hidden','disabled','detached']){
    const {ui}=returningPanel(state==='empty'?[]:[firstAlarm]);
    const answer=ui.el.info.textContent;
    if(state==='detached')ui.el.alarmUpcoming.isConnected=false;
    else if(state!=='empty')ui.el.alarmUpcoming[state]=true;
    ui.type(guideRequest);a.deepEqual(marked(ui),[]);
    a.match(ui.el.alarmGuide.textContent,/görünmüyor/);a.equal(ui.el.info.textContent,answer);
    dismissGuide(ui);
  }
});

const applyRequest='Şimdi uygula';
const selectedFilter=ui=>['alarmAll','alarmDue','alarmUpcoming'].filter(id=>ui.el[id]['aria-pressed']==='true');
test('Apply now selects only the shown view once, without clicking, editing or consuming alerts',()=>{
  for(const viewer of [false,true])for(const en of [false,true]){
    const {ui,db,at,tick}=returningPanel([firstAlarm,secondAlarm],viewer);
    if(en)ui.click('en');
    at(2000);tick();ui.el.text.focus();
    const raw=[...db],rows=[...ui.el.reminders.children];
    const show=en?'Show the upcoming reminders button':guideRequest;
    const apply=en?'Apply now':applyRequest;
    for(const id of ['alarmAll','alarmDue','alarmUpcoming'])ui.el[id].onclick=()=>a.fail('Unexpected click');
    ui.type(show);a.deepEqual(selectedFilter(ui),['alarmAll']);
    ui.type(apply);a.deepEqual(selectedFilter(ui),['alarmUpcoming']);a.deepEqual(marked(ui),[]);
    a.equal(ui.el.alarmGuide.textContent,en?'Selected · Upcoming (1)':'Seçili · Yaklaşan (1)');
    a.deepEqual(visibleAlarms(ui),['reminder-2-dismiss']);a.equal(ui.focused(),'text');
    a.equal(ui.el.info.textContent,'Alpha');ui.el.reminders.scrollTop=7;
    ui.type(apply);a.equal(ui.el.reminders.scrollTop,7);
    a.match(ui.el.alarmGuide.textContent,en?/No change/:/değişmedi/);
    a.deepEqual(selectedFilter(ui),['alarmUpcoming']);a.equal(ui.el.info.textContent,'Alpha');
    rows.forEach((r,i)=>{a.equal(ui.el.reminders.children[i],r);a.equal(r.children.at(-1).disabled,viewer)});
    a.equal(ui.mics.length,0);at(2300);tick();a.equal(ui.el.info.textContent,'Beta');
    a.deepEqual(visibleAlarms(ui),[]);a.deepEqual([...db],raw);
  }
});
test('Explicit application supports each filter, empty results and an already selected filter',()=>{
  const {ui}=returningPanel([firstAlarm]);
  ui.type('Zamanı gelen düğmesini göster');ui.type('Uygula');
  a.deepEqual(selectedFilter(ui),['alarmDue']);a.deepEqual(visibleAlarms(ui),[]);
  a.equal(ui.el.alarmEmpty.hidden,false);a.equal(ui.el.alarmGuide.textContent,'Seçili · Zamanı gelen (0)');
  ui.type('Show all button');ui.type('Apply');
  a.deepEqual(selectedFilter(ui),['alarmAll']);a.equal(ui.el.alarmEmpty.hidden,true);
  ui.el.reminders.scrollTop=10;ui.type('Tümü düğmesini göster');ui.type('Jarvis, ŞİMDİ UYGULA!');
  a.equal(ui.el.reminders.scrollTop,10);a.equal(ui.el.alarmGuide.textContent,'Seçili · Tümü (1)');
});
test('A failed identity, label, visibility, uniqueness or control check consumes the reference',()=>{
  const changes=[
    (ui,b)=>{b.isConnected=false},(ui,b)=>{b.hidden=true},(ui,b)=>{b.disabled=true},
    (ui,b)=>{b.checkVisibility=()=>false},(ui,b)=>{b.checkVisibility=undefined},
    (ui,b)=>{b.id='unrelated'},(ui,b)=>{b.setAttribute('aria-disabled','true')},
    (ui,b)=>{b.textContent='Başka düğme'},(ui,b)=>{b['aria-controls']='tasks'},
    (ui,b)=>{delete b.dataset.guide},ui=>{ui.el.alarmDue.dataset.guide='true'},
    ui=>{ui.el.alarmFilters.children.reverse()},ui=>{ui.el.alarmFilters.hidden=true},
    ui=>{ui.document.querySelectorAll=()=>[{},{}]},ui=>{ui.el.reminders.hidden=true},
    ui=>{ui.el.reminders.children.reverse()},ui=>{ui.el.alarmUpcoming=new Element()}
  ];
  for(const change of changes){
    const {ui,db}=returningPanel([firstAlarm,secondAlarm]);const before=[...db];
    ui.type(guideRequest);const original=ui.el.alarmUpcoming;
    change(ui,original);ui.type(applyRequest);
    a.match(ui.el.alarmGuide.textContent,/değişmedi/,String(change));a.deepEqual(selectedFilter(ui),['alarmAll']);
    a.equal(original.dataset.guide,undefined);a.deepEqual([...db],before);
    ui.el.alarmUpcoming=original;ui.type(applyRequest);a.deepEqual(selectedFilter(ui),['alarmAll']);
  }
});
test('A changed profile, pending review, invalid storage or missed cross-tab edit blocks Apply',()=>{
  for(const failure of ['profile','draft','invalid','missed','hidden','dialog','time','count']){
    const {ui,tab,db,save,at,tick}=returningPanel([firstAlarm,secondAlarm]);
    if(failure==='draft')ui.type('Görev ekle Deneme');
    ui.type(guideRequest);
    if(failure==='profile')tab.set(profileKey,'work:editor');
    if(failure==='missed')save([]);
    if(failure==='invalid')db.set(storageKey,'bad');
    if(failure==='hidden')ui.document.hidden=true;
    if(failure==='dialog')ui.el.dialog.open=true;
    if(failure==='time'||failure==='count')at(2000);
    if(failure==='count')tick();
    const raw=[...db],info=ui.el.info.textContent;
    ui.type(applyRequest);a.deepEqual(selectedFilter(ui),['alarmAll'],failure);
    a.deepEqual(marked(ui),[]);a.equal(ui.el.info.textContent,info);
    a.equal(ui.el.draft.hidden,failure!=='draft');a.deepEqual([...db],raw);
    if(failure==='profile')tab.delete(profileKey);
    ui.document.hidden=false;ui.el.dialog.open=false;
    ui.type(applyRequest);a.deepEqual(selectedFilter(ui),['alarmAll']);
  }
});
test('Deadline is checked on submission even with a stalled timer or a backward clock',()=>{
  for(const age of [-1,11999,12000,40000]){
    const {ui,at}=returningPanel([{...firstAlarm,at:80000}]);
    ui.type(guideRequest);const late=ui.timers.at(-1);
    at(1000+age);ui.type(applyRequest);late();
    a.deepEqual(selectedFilter(ui),[age===11999?'alarmUpcoming':'alarmAll']);
    a.deepEqual(marked(ui),[]);
  }
});
test('Dismissal, tab change, redraw, manual selection and other commands disarm Apply',()=>{
  for(const action of ['escape','pagehide','hidden','storage','manual','other','language','expire','compound']){
    const {ui,save}=returningPanel([firstAlarm,secondAlarm]);
    ui.type(guideRequest);const late=ui.timers.at(-1);
    if(action==='escape')dismissGuide(ui);
    if(action==='pagehide')ui.events.pagehide();
    if(action==='hidden'){ui.document.hidden=true;ui.events.visibilitychange();ui.document.hidden=false}
    if(action==='storage'){save([firstAlarm]);ui.events.storage({key:storageKey})}
    if(action==='manual')ui.click('alarmDue');
    if(action==='other')ui.type('List tasks');
    if(action==='language')ui.click('en');
    if(action==='expire')late();
    if(action==='compound')ui.type('Şimdi uygula ve onayla');
    ui.type(applyRequest);late();a.deepEqual(marked(ui),[]);
    a.deepEqual(selectedFilter(ui),[action==='manual'?'alarmDue':'alarmAll'],action);
  }
});
test('An inconsistent result restores the previous filter and scroll without reporting success',()=>{
  const {ui,db,at,tick}=returningPanel([firstAlarm,secondAlarm]);at(2000);tick();
  const before=[...db],button=ui.el.alarmUpcoming;
  ui.type(guideRequest);ui.el.reminders.scrollTop=49;
  button.setAttribute=(key,value)=>{if(value!=='true')button[key]=value};
  ui.type(applyRequest);a.deepEqual(selectedFilter(ui),['alarmAll']);
  a.equal(ui.el.reminders.scrollTop,49);a.equal(visibleAlarms(ui).length,2);
  a.match(ui.el.alarmGuide.textContent,/değişmedi/);a.deepEqual([...db],before);
});

const correction='Vazgeç, sadece Zamanı gelen düğmesini göster';
const correctionEn='Cancel, just show the due reminders button';
test('Correcting a live guide only marks Due and preserves All, focus, storage and alert delivery',()=>{
  for(const viewer of [true,false])for(const en of [true,false]){
    const {ui,at,db,tick}=returningPanel([firstAlarm,secondAlarm],viewer);
    if(en)ui.click('en');
    at(2000);tick();ui.el.text.focus();ui.el.reminders.scrollTop=12;
    const before=[...db],rows=[...ui.el.reminders.children];
    for(const id of ['alarmAll','alarmDue','alarmUpcoming'])ui.el[id].onclick=()=>a.fail('No clicks');
    ui.type(en?'Show the upcoming button':guideRequest);const old=ui.timers.at(-1);
    ui.type(en?correctionEn:correction);
    const check=()=>{
      a.deepEqual(marked(ui),['alarmDue']);a.deepEqual(selectedFilter(ui),['alarmAll']);
      a.match(ui.el.alarmGuide.textContent,en?/Due.*Guide only/:/Zamanı gelen.*Yalnızca gösteriliyor/);
      a.doesNotMatch(ui.el.alarmGuide.textContent,/Apply now|Şimdi uygula/);
      a.equal(ui.el.info.textContent,'Alpha');a.equal(ui.focused(),'text');
      a.deepEqual(visibleAlarms(ui),['reminder-1-dismiss','reminder-2-dismiss']);
      rows.forEach((row,i)=>a.equal(row,ui.el.reminders.children[i]));
      a.equal(ui.el.reminders.scrollTop,12);a.deepEqual([...db],before);a.equal(ui.mics.length,0);
    };
    check();old();ui.type(en?'Apply now':applyRequest);old();check();
    dismissGuide(ui);at(2300);tick();a.equal(ui.el.info.textContent,'Beta');
    a.deepEqual(selectedFilter(ui),['alarmAll']);a.deepEqual([...db],before);
  }
});
test('Repeated corrections do not extend the same hint or give it permission to select',()=>{
  const {ui}=returningPanel([firstAlarm,secondAlarm]);
  ui.type(guideRequest);ui.type(correction);const due=ui.timers.at(-1);
  ui.type('JARVIS, VAZGEÇ SADECE ZAMANI GELEN DÜĞMESİNİ GÖSTER!');
  a.equal(ui.timers.at(-1),due);
  ui.type('Never mind, only show the all button');due();a.deepEqual(marked(ui),['alarmAll']);
  ui.type('Vazgeç, yalnızca Yaklaşan düğmesini göster');a.deepEqual(marked(ui),['alarmUpcoming']);
  ui.type('Apply');a.deepEqual(selectedFilter(ui),['alarmAll']);
  ui.type('Show the upcoming button');ui.type('Apply now');
  a.deepEqual(selectedFilter(ui),['alarmUpcoming']);a.deepEqual(marked(ui),[]);
});
test('A reused timer ID cannot let old callbacks remove a correction or a fresh guide',()=>{
  const {ui}=returningPanel([firstAlarm]);
  ui.timers.push=fn=>{Array.prototype.push.call(ui.timers,fn);return 7};
  ui.type(guideRequest);const first=ui.timers.at(-1);
  ui.type(correction);const second=ui.timers.at(-1);
  first();a.deepEqual(marked(ui),['alarmDue']);
  ui.type(guideRequest);const last=ui.timers.at(-1);
  second();first();a.deepEqual(marked(ui),['alarmUpcoming']);
  last();a.deepEqual(marked(ui),[]);a.deepEqual(selectedFilter(ui),['alarmAll']);
});
test('An invalid or ambiguous correction disarms the previous filter without guessing',()=>{
  for(const bad of ['Vazgeç, sadece','Vazgeç, sadece Tümü ve Yaklaşan düğmesini göster',
    'Vazgeç, sadece Zamanı gelen düğmesini göster ve onayla','Cancel, just apply now',
    'Cancel, only show the #alarmDue button','Cancel, just show the due button and apply']){
    const {ui,db,at,tick}=returningPanel([firstAlarm,secondAlarm]);
    const before=[...db];at(2000);tick();ui.type(guideRequest);
    const old=ui.timers.at(-1);ui.type(bad);old();a.deepEqual(marked(ui),[]);
    a.match(ui.el.alarmGuide.textContent,/Seçim yapılmadı/);ui.type(applyRequest);
    a.deepEqual(selectedFilter(ui),['alarmAll']);a.equal(ui.el.info.textContent,'Alpha');
    a.deepEqual([...db],before);a.equal(ui.el.draft.hidden,true);
  }
});
test('No correction after expiry, lost scope, missing controls, tab hide or a missed write',()=>{
  for(const mode of ['none','dismissed','timer','clock','hidden','replaced','duplicate','disabled','old',
    'tab','stale','profile','wrong-label','detached','obscured']){
    const {ui,db,save,tab,at}=returningPanel([{...firstAlarm,at:30000}]);
    if(mode!=='none')ui.type(guideRequest);
    if(mode==='dismissed')dismissGuide(ui);
    if(mode==='timer')ui.timers.at(-1)();
    if(mode==='clock')at(13000);
    if(mode==='hidden')ui.el.alarmDue.hidden=true;
    if(mode==='replaced')ui.el.alarmDue=new Element();
    if(mode==='duplicate')ui.document.querySelectorAll=()=>[{},{}];
    if(mode==='disabled')ui.el.alarmDue.disabled=true;
    if(mode==='old')ui.el.alarmUpcoming.isConnected=false;
    if(mode==='tab'){ui.document.hidden=true;ui.events.visibilitychange();ui.document.hidden=false}
    if(mode==='stale')save([]);
    if(mode==='profile')tab.set(profileKey,'work:viewer');
    if(mode==='wrong-label')ui.el.alarmDue.textContent='Other';
    if(mode==='detached')ui.el.alarmDue.isConnected=false;
    if(mode==='obscured')ui.el.alarmDue.checkVisibility=()=>false;
    const before=[...db];ui.type(correction);a.deepEqual(marked(ui),[],mode);
    if(mode==='profile')tab.delete(profileKey);
    ui.type(applyRequest);a.deepEqual(selectedFilter(ui),['alarmAll'],mode);a.deepEqual([...db],before);
  }
});
test('A guide correction never cancels or confirms a separate pending task',()=>{
  const {ui,db}=returningPanel([firstAlarm]);const before=[...db];
  ui.type('Görev ekle Örnek');const info=ui.el.info.textContent;
  ui.el.text.focus();ui.type(guideRequest);ui.type(correction);
  a.deepEqual(marked(ui),['alarmDue']);a.equal(ui.el.draft.hidden,false);
  ui.type(applyRequest);a.deepEqual(marked(ui),['alarmDue']);
  dismissGuide(ui);a.equal(ui.el.info.textContent,info);a.deepEqual([...db],before);
  ui.type('Vazgeç');a.equal(ui.el.draft.hidden,true);a.deepEqual([...db],before);
});
test('A manual click still works after a correction, late messages cannot change the chosen filter',()=>{
  const {ui,db}=returningPanel([firstAlarm]);const before=[...db];
  ui.type(guideRequest);const old=ui.timers.at(-1);
  ui.type(correction);const current=ui.timers.at(-1);
  ui.click('alarmUpcoming');old();current();ui.type(applyRequest);
  a.deepEqual(marked(ui),[]);a.deepEqual(selectedFilter(ui),['alarmUpcoming']);
  a.deepEqual([...db],before);
});

const startTour='Filtreleri tanıt',resumeTour='Devam et';
function tourPanel(work=false,en=false){
  const panel=returningPanel([firstAlarm,{...secondAlarm,at:90000}],work);
  const {ui,at,tick}=panel;
  if(en)ui.click('en');
  at(2000);tick();ui.el.text.focus();
  ui.type(en?'Tour filters':startTour);
  a.deepEqual(marked(ui),['alarmAll']);
  return panel;
}
test('A local filter tour only points at three controls and cannot apply them',()=>{
  for(const work of [true,false])for(const en of [true,false]){
    const {ui,db,at}=tourPanel(work,en),before=[...db],rows=[...ui.el.reminders.children];
    const late=[];
    for(const [i,id] of ['alarmAll','alarmDue','alarmUpcoming'].entries()){
      ui.el[id].onclick=()=>a.fail('No generated click');
      a.deepEqual(marked(ui),[id]);a.ok(ui.el.alarmGuide.textContent.includes((i+1)+'/3'));
      const next=ui.timers.at(-1);late.push(next);
      ui.type(en?'Apply now':'Şimdi uygula');
      a.deepEqual(selectedFilter(ui),['alarmAll']);a.equal(ui.timers.at(-1),next);
      at(8000+6000*i);next();next();
    }
    a.deepEqual(marked(ui),[]);a.match(ui.el.alarmGuide.textContent,en?/complete.*3\/3/i:/bitti.*3\/3/i);
    ui.type(en?'Continue':resumeTour);late.forEach(fn=>fn());a.deepEqual(marked(ui),[]);
    a.equal(ui.focused(),'text');a.equal(ui.el.info.textContent,'Alpha');
    a.deepEqual([...db],before);a.equal(ui.mics.length,0);
    rows.forEach((row,i)=>{a.equal(row,ui.el.reminders.children[i]);a.equal(row.hidden,false)});
  }
});
test('Takeover pauses until an explicit Continue, with no automatic resume or duplicate step',()=>{
  for(const kind of ['pointerdown','pointermove','keydown','input','wheel','blur']){
    const {ui,at,tick}=tourPanel(),first=ui.timers.at(-1);
    ui.events[kind]({key:'Tab'});const paused=ui.timers.at(-1);
    a.match(ui.el.alarmGuide.textContent,/Duraklatıldı.*1\/3/);
    ui.events[kind]({key:'a'});ui.type(startTour);
    a.equal(ui.timers.at(-1),paused);
    at(26000);first();tick();a.deepEqual(marked(ui),['alarmAll']);
    ui.type(resumeTour);const resumed=ui.timers.at(-1);
    a.notEqual(resumed,paused);a.doesNotMatch(ui.el.alarmGuide.textContent,/Duraklatıldı/);
    ui.type(resumeTour);a.equal(ui.timers.at(-1),resumed);
    paused();first();a.deepEqual(marked(ui),['alarmAll']);
    at(32000);resumed();a.deepEqual(marked(ui),['alarmDue']);
    ui.events.keydown({key:'x'});ui.type('Durdur');
    a.match(ui.el.alarmGuide.textContent,/Durduruldu.*2\/3/);
    ui.type(resumeTour);resumed();a.deepEqual(marked(ui),[]);
  }
});
test('Stop and Escape discard the entire tour even when a timer ID gets reused',()=>{
  for(const stop of ['Stop','Durdur','Escape','pagehide','visibilitychange']){
    const {ui}=tourPanel(),old=[ui.timers.at(-1)];
    ui.timers.push=fn=>{Array.prototype.push.call(ui.timers,fn);return 7};
    ui.events.pointerdown();old.push(ui.timers.at(-1));ui.type('Continue');old.push(ui.timers.at(-1));
    if(stop==='Escape')dismissGuide(ui);
    else if(stop==='visibilitychange'){ui.document.hidden=true;ui.events.visibilitychange();ui.document.hidden=false}
    else if(stop==='pagehide')ui.events.pagehide();
    else ui.type(stop);
    a.deepEqual(marked(ui),[]);ui.type(resumeTour);old.forEach(fn=>fn());a.deepEqual(marked(ui),[]);
    ui.type(startTour);const current=ui.timers.at(-1);
    old.forEach(fn=>fn());a.deepEqual(marked(ui),['alarmAll']);
    current();a.deepEqual(marked(ui),['alarmDue']);
    a.deepEqual(selectedFilter(ui),['alarmAll']);a.equal(ui.mics.length,0);
  }
});
test('Resume and delayed steps recheck the clock, permissions, data and real control identities',()=>{
  for(const paused of [false,true])for(const change of [
    ({at})=>at(1999),({at})=>at(62000),({tab})=>tab.set('jarvis.community.v1.context','other'),
    ({ui})=>ui.el.alarmAll.isConnected=false,({ui})=>ui.el.alarmDue.disabled=true,
    ({ui})=>ui.el.alarmUpcoming.hidden=true,({ui})=>ui.el.alarmDue.textContent='Other',
    ({ui})=>ui.el.alarmFilters.children.reverse(),({ui})=>ui.document.hidden=true,
    ({ui})=>ui.el.alarmAll['aria-pressed']='false',({ui})=>ui.el.reminders.children[0].hidden=true,
    ({ui})=>ui.document.querySelectorAll=()=>[ui.el.alarmDue,ui.el.alarmDue],
    ({save})=>save([firstAlarm]),({db})=>db.set(storageKey,'{')
  ]){
    const p=tourPanel(),{ui,db}=p,next=ui.timers.at(-1);
    if(paused)ui.events.pointermove();
    change(p);const before=[...db];
    if(paused)ui.type(resumeTour);else next();
    a.deepEqual(marked(ui),[],String(change));a.deepEqual([...db],before);
    next();ui.type('Continue');a.deepEqual(marked(ui),[]);
  }
});
test('Pausing repeatedly cannot extend the 60 second limit or relaunch a timed out tour',()=>{
  const {ui,at}=tourPanel(),first=ui.timers.at(-1);
  ui.events.keydown({key:'Tab'});at(61900);ui.type(resumeTour);
  ui.events.pointerdown();const expiry=ui.timers.at(-1);
  at(62000);expiry();ui.type(resumeTour);first();a.deepEqual(marked(ui),[]);
  a.match(ui.el.alarmGuide.textContent,/Süre doldu/);
});
test('Explicit selection, fresh guide and correction supersede all pending tour steps',()=>{
  for(const action of ['manual','normal','correction']){
    const {ui,db}=tourPanel(),before=[...db],late=ui.timers.at(-1);
    ui.events.pointerdown();
    if(action==='manual')ui.click('alarmUpcoming');
    if(action==='normal')ui.type(guideRequest);
    if(action==='correction')ui.type(correction);
    late();ui.type(resumeTour);late();
    a.deepEqual(marked(ui),action==='manual'?[]:[action==='normal'?'alarmUpcoming':'alarmDue']);
    ui.type('Apply now');a.deepEqual(selectedFilter(ui),[action==='correction'?'alarmAll':'alarmUpcoming']);
    a.deepEqual([...db],before);
  }
});
test('The tour never consumes a task approval or suppresses a newly due reminder',()=>{
  const {ui,at,tick,db}=returningPanel([firstAlarm,secondAlarm]);
  const before=[...db];ui.type('Görev ekle Prova');const info=ui.el.info.textContent;
  ui.type(startTour);a.deepEqual(marked(ui),['alarmAll']);ui.events.pointermove();
  ui.type('Durdur');ui.type('Devam et');a.equal(ui.el.draft.hidden,false);a.equal(ui.el.info.textContent,info);
  ui.click('cancel');ui.type(startTour);const late=ui.timers.at(-1);
  at(2000);tick();late();a.deepEqual(marked(ui),[]);a.equal(ui.el.info.textContent,'Alpha');
  a.deepEqual([...db],before);a.equal(ui.mics.length,0);
});
test('Stop also revokes a pending single-filter selection and never approves a task',()=>{
  const {ui,db}=returningPanel([firstAlarm]);
  const before=[...db];
  ui.type(guideRequest);ui.type('Durdur');ui.type(applyRequest);
  a.deepEqual(selectedFilter(ui),['alarmAll']);a.deepEqual([...db],before);
});
test('No tour starts against a missing, empty or ambiguously marked panel',()=>{
  for(const broken of ['empty','mark','hidden']){
    const {ui}=returningPanel(broken==='empty'?[]:[firstAlarm]);
    if(broken==='mark')ui.el.alarmDue.dataset.guide='true';
    if(broken==='hidden')ui.el.alarmFilters.hidden=true;
    ui.type(startTour);ui.type(resumeTour);a.deepEqual(marked(ui),[]);
    a.match(ui.el.alarmGuide.textContent,/0\/3/);
    ui.timers.at(-1)();a.deepEqual(marked(ui),[]);
  }
});

function alertFixture(lang='tr',work=false){
  let now=1000;
  const key=work?workKey:storageKey,db=new Map([['jarvis.community.lang',lang]]);
  const save=(reminders,revision=2)=>db.set(key,JSON.stringify({revision,nextId:10,tasks:[],reminders}));
  const old={id:1,title:'Old',at:1800},fresh={id:2,title:'New',at:2800};
  save([fresh],1);
  function open(){
    const spoken=[],tab=work?profileTab('work:viewer'):new Map();
    const ui=screen(db,false,tab,null,class extends Date{static now(){return now}},spoken);
    ui.document.hasFocus=()=>true;
    ui.click('sound');spoken.length=0;
    return {...ui,tick:ui.timers[0],spoken};
  }
  return {open,save,key,old,fresh,db,at:value=>{now=value}};
}
test('Before or after a storage event, a fresh title survives a mixed batch exactly once',()=>{
  for(const work of [false,true])for(const lang of ['tr','en'])for(const early of [false,true]){
    const {open,at,save,old,fresh,key,db}=alertFixture(lang,work),p=open();
    at(2000);p.tick();save([fresh,old]);const before=[...db];
    if(early)p.events.storage({key});
    at(3000);p.tick();p.events.storage({key});p.tick();p.events.focus();
    a.equal(p.el.info.textContent,'Old · New');a.equal(p.el.reminders.children.length,2);
    a.deepEqual(p.spoken,[lang==='en'?'Reminder due. New':'Hatırlatma zamanı. New']);
    a.deepEqual([...db],before);a.equal(p.mics.length,0);
  }
});
test('A mixed batch remains silent on return, suspension, in another tab and with sound off',()=>{
  for(const mode of ['focus','pageshow','hidden','suspend','unfocused','muted']){
    const {open,at,save,old,fresh}=alertFixture(),p=open();
    if(mode==='muted'){p.click('sound');p.spoken.length=0}
    if(mode==='unfocused')p.document.hasFocus=()=>false;
    at(2000);p.tick();save([old,fresh]);at(mode==='suspend'?7001:3000);
    if(mode==='focus')p.events.focus();
    if(mode==='pageshow')p.events.pageshow({persisted:true});
    if(mode==='hidden'){
      p.document.hidden=true;p.tick();p.document.hidden=false;p.events.visibilitychange();
    }
    p.tick();p.events.focus();p.tick();
    a.equal(p.el.info.textContent,'Old · New',mode);a.deepEqual(p.spoken,[],mode);
  }
});
test('Resuming after a pending review only reads reminders due after the last tick',()=>{
  const {open,save,old,fresh,at,db}=alertFixture('en');
  save([old,fresh]);const p=open(),before=[...db];
  p.type('Add task Draft');at(2000);p.tick();a.equal(p.el.draft.hidden,false);
  p.click('cancel');p.spoken.length=0;at(3000);p.tick();p.tick();
  a.equal(p.el.info.textContent,'Old · New');a.deepEqual(p.spoken,['Reminder due. New']);
  a.deepEqual([...db],before);
});
test('A late second panel silently catches up after deletion and reads only a rescheduled instant',()=>{
  for(const lang of ['tr','en']){
    const {open,at,save,old,fresh,db,key}=alertFixture(lang),aTab=open(),bTab=open();
    bTab.document.hidden=true;bTab.events.visibilitychange();
    at(2000);aTab.tick();save([old,fresh]);at(3000);aTab.tick();bTab.tick();
    const moved={...fresh,at:8000,title:'Moved'};
    save([moved],3);const before=[...db];
    at(6500);aTab.document.hasFocus=()=>false;aTab.events.storage({key});
    bTab.document.hidden=false;bTab.events.visibilitychange();bTab.events.focus();bTab.tick();
    a.deepEqual(bTab.spoken,[]);a.equal(bTab.el.reminders.children.length,1);
    a.doesNotMatch(bTab.el.info.textContent,/Old|New/);
    at(8100);bTab.tick();aTab.tick();bTab.events.storage({key});bTab.tick();
    const prefix=lang==='en'?'Reminder due. ':'Hatırlatma zamanı. ';
    a.deepEqual(aTab.spoken,[prefix+'New']);a.deepEqual(bTab.spoken,[prefix+'Moved']);
    a.equal(bTab.el.info.textContent,'Moved');a.deepEqual([...db],before);
  }
});

function soundPanel(lang='tr',work=false,initial={}){
  const lines=[],local={lang:lang+'-XX',localService:true},listeners=new Set();
  let now=1000;
  const db=new Map([['jarvis.community.lang',lang]]);
  const engine={
    voices:[local],getVoices(){return this.voices},
    addEventListener(name,f){a.equal(name,'voiceschanged');listeners.add(f)},
    removeEventListener(name,f){a.equal(name,'voiceschanged');listeners.delete(f)},
    cancel(){lines.at(-1)?.onerror?.()},speak(line){lines.push(line)},...initial
  };
  const ui=screen(db,true,work?profileTab('work:viewer'):new Map(),null,
    class extends Date{static now(){return now}},null,engine);
  ui.document.hasFocus=()=>true;
  return {...ui,engine,local,lines,db,change:()=>[...listeners].forEach(f=>f()),
    read:()=>[ui.el.headline.textContent,ui.el.info.textContent],
    enabled:()=>ui.el.sound.getAttribute('aria-pressed')==='true',
    note:()=>ui.el.soundStatus.textContent,advance:t=>{now=t;ui.timers[0]()}};
}
test('Panel sound preserves the last reply when voices load late and waits for a second click',()=>{
  for(const lang of ['tr','en'])for(const work of [false,true]){
    const p=soundPanel(lang,work,{voices:[]});
    p.click('clock');
    const before=p.read(),stored=[...p.db];
    p.click('sound');a.deepEqual(p.read(),before);a.equal(p.enabled(),false);
    a.match(p.note(),lang==='tr'?/yerel ses/i:/local voice/i);
    p.engine.voices=[p.local];p.change();p.change();
    a.equal(p.lines.length,0);a.equal(p.enabled(),false);a.deepEqual(p.read(),before);
    a.match(p.note(),lang==='tr'?/hazır/i:/ready/i);
    p.click('sound');a.equal(p.enabled(),true);a.equal(p.lines.length,1);
    a.equal(p.lines[0].text,lang==='tr'?'Sesli yanıt açık':'Spoken replies on');
    p.click('sound');p.change();a.equal(p.enabled(),false);a.deepEqual(p.read(),before);
    a.deepEqual([...p.db],stored);a.equal(p.mics.length,0);
  }
});
test('Panel sound accepts only local voices in the exact language, including after a language switch',()=>{
  const p=soundPanel();
  p.engine.voices=[{lang:'tr-TR',localService:false},{lang:'tr-TR',localService:'true'},
    {lang:'trick',localService:true},{lang:'en-US',localService:true},null];
  p.click('sound');a.equal(p.lines.length,0);
  p.click('en');p.change();a.equal(p.note(),'');a.equal(p.enabled(),false);
  p.click('sound');a.equal(p.lines[0].lang,'en-US');a.equal(p.lines.length,1);
  p.click('tr');p.lines[0].onerror?.();a.equal(p.enabled(),false);a.equal(p.note(),'');
});
test('Panel sound cannot break startup, typed editing or storage when voice enumeration throws',()=>{
  const p=soundPanel('tr',false,{getVoices(){throw Error('private diagnostic')}});
  p.click('sound');a.equal(p.enabled(),false);a.doesNotMatch(p.note(),/private/);
  p.type('Görev ekle Örnek');p.click('confirm');
  a.equal(p.state().tasks.length,1);a.equal(p.state().tasks[0].title,'Örnek');
  a.equal(p.lines.length,0);
});
test('Panel sound leaves a pending review unchanged and never approves it',()=>{
  const p=soundPanel();
  p.type('Görev ekle Örnek');const before=p.read();
  p.click('sound');a.deepEqual(p.read(),before);a.equal(p.el.draft.hidden,false);
  a.equal(p.lines[0].text,'Sesli yanıt açık');
  p.lines[0].onerror({error:'unavailable'});p.change();
  a.deepEqual(p.read(),before);a.equal(p.state(),null);a.equal(p.enabled(),false);
  p.click('cancel');a.equal(p.state(),null);
});
test('Panel sound failure during confirmation does not report a failed write or create a second task',()=>{
  const p=soundPanel();p.click('sound');p.type('Görev ekle Örnek');
  p.engine.speak=()=>{throw Error('private diagnostic')};
  p.click('confirm');a.equal(p.state().tasks.length,1);
  a.equal(p.el.info.textContent,'Örnek');a.equal(p.enabled(),false);
  a.match(p.note(),/okuma/i);a.doesNotMatch(p.note(),/private/);
  a.equal(p.el.draft.hidden,true);a.equal(p.mics.length,0);
});
test('Panel sound startup timeout and late signals can only affect their own utterance',()=>{
  const p=soundPanel();p.click('sound');
  const first=p.lines[0],expire=p.timers.at(-1);expire();
  a.equal(p.enabled(),false);a.match(p.note(),/okuma/i);
  p.click('sound');const second=p.lines[1],late=p.timers.at(-1);
  second.onstart();late();first.onstart();first.onerror();first.onend();expire();
  a.ok(p.enabled());a.equal(p.lines.length,2);
  second.onend();second.onerror();a.ok(p.enabled());
  p.click('clock');p.lines.at(-1).onerror();a.equal(p.enabled(),false);
});
test('Panel sound never replays an alarm when a missing voice returns',()=>{
  const p=soundPanel();p.click('sound');
  const saved=JSON.stringify({revision:1,nextId:3,tasks:[],reminders:[
    {id:1,title:'Earlier',at:1800},{id:2,title:'Later',at:2800}]});
  p.db.set(storageKey,saved);p.events.storage({key:storageKey});
  p.engine.voices=[];p.advance(2000);
  a.equal(p.el.info.textContent,'Earlier');a.equal(p.enabled(),false);
  p.engine.voices=[p.local];p.change();p.advance(2100);
  a.equal(p.lines.length,1);p.click('sound');p.advance(3000);p.advance(3100);
  a.equal(p.el.info.textContent,'Later');
  a.deepEqual(p.lines.map(u=>u.text),['Sesli yanıt açık','Sesli yanıt açık','Hatırlatma zamanı. Later']);
  a.equal(p.db.get(storageKey),saved);
});
test('Panel sound discards old timers and errors after a new request, a dialog, hiding or page exit',()=>{
  for(const reason of ['next','profiles','hide','exit','mute']){
    const p=soundPanel();p.click('sound');
    const old=p.lines[0],timeout=p.timers.at(-1);
    if(reason==='next')p.click('list');
    if(reason==='profiles')p.click('profiles');
    if(reason==='hide'){p.document.hidden=true;p.events.visibilitychange()}
    if(reason==='exit')p.events.pagehide();
    if(reason==='mute')p.click('sound');
    const status=p.note(),before=p.read();
    old.onerror();old.onstart();old.onend();timeout();p.change();
    a.equal(p.note(),status);a.deepEqual(p.read(),before);
    a.equal(p.enabled(),reason!=='mute');a.equal(p.lines.length,reason==='next'?2:1);
  }
});
test('Panel sound stays usable without change events and without a working speech engine',()=>{
  const p=soundPanel('en',false,{voices:[],addEventListener:undefined});
  p.click('sound');a.equal(p.enabled(),false);p.engine.voices=[p.local];
  p.click('sound');a.equal(p.enabled(),true);
  const ui=screen();ui.click('clock');const before=ui.el.info.textContent;
  ui.click('sound');a.equal(ui.el.info.textContent,before);a.match(ui.el.soundStatus.textContent,/yerel ses/i);
});
test('Panel sound handles a disappearing voice, broken discovery and cancellation errors without replay',()=>{
  const p=soundPanel();p.click('sound');const stale=p.lines[0];
  p.engine.voices=[];p.change();a.equal(p.enabled(),false);
  p.engine.voices=[p.local];p.change();stale.onerror();a.match(p.note(),/hazır/);
  a.equal(p.lines.length,1);a.equal(p.enabled(),false);
  const q=soundPanel('en',false,{addEventListener(){throw Error('events')},cancel(){throw Error('cancel')}});
  q.click('sound');q.click('clock');a.equal(q.enabled(),false);
  a.equal(q.lines.length,1);a.match(q.note(),/stopped/);
  q.click('sound');q.lines.at(-1).onend();q.click('list');a.equal(q.lines.length,3);
});

test('W01 a delayed approval from a cancelled preview cannot save its replacement',()=>{
  const ui=screen();
  ui.type('Görev ekle İlk');
  const old=ui.el.confirm.onclick;
  ui.click('cancel');ui.type('Görev ekle İkinci');old();
  a.equal(ui.state(),null);a.equal(ui.el.draft.hidden,false);
  const approve=ui.el.confirm.onclick;
  approve();approve();
  a.equal(ui.state().revision,1);a.deepEqual(ui.state().tasks.map(t=>t.title),['İkinci']);
});

test('W01 an old cancellation cannot dismiss another preview even with identical text',()=>{
  const ui=screen();
  ui.type('add task Alpha');const old=ui.el.cancel.onclick;
  ui.type('Cancel');ui.type('add task Alpha');old();
  a.equal(ui.el.draft.hidden,false);a.equal(ui.state(),null);
  ui.type('Confirm');a.equal(ui.state().revision,1);
});

test('W01 clear rejects a different personal list with the same revision before storage notification',()=>{
  const ui=screen(),replacement=screen();
  for(const [view,title] of [[ui,'Alpha'],[replacement,'Beta']]){
    view.type('add task '+title);view.click('confirm');
  }
  ui.click('help');ui.el.body.children.at(-1).click();
  a.equal(ui.el.draft.hidden,false);
  const latest=replacement.storage.get(storageKey);
  ui.storage.set(storageKey,latest);
  ui.click('confirm');
  a.equal(ui.storage.get(storageKey),latest);
  a.match(ui.el.info.textContent,/Liste değişti/);
  ui.click('help');ui.el.body.children.at(-1).click();ui.click('confirm');
  a.equal(ui.state().tasks.length,0);a.equal(ui.state().revision,2);
});

test('W01 typed approval rejects changed reminder content at equal revision',()=>{
  const ui=screen();ui.type('5 dakika sonra Mola');ui.click('confirm');
  ui.type('Görev ekle Örnek');
  const next=ui.state();next.reminders[0].at+=1000;
  ui.storage.set(storageKey,JSON.stringify(next));ui.type('Onayla');
  a.deepEqual(ui.state(),next);a.equal(ui.el.draft.hidden,true);
});

test('W01 a stale storage-event callback cannot approve the next review',()=>{
  const ui=screen(),other=screen(ui.storage);
  ui.type('add task First');const late=ui.el.confirm.onclick;
  other.type('add task Other');other.click('confirm');
  ui.events.storage({key:storageKey});ui.type('add task Next');late();
  a.deepEqual(ui.state().tasks.map(t=>t.title),['Other']);
  ui.click('confirm');a.equal(ui.state().revision,2);
});

function queuedWorkPanel(){
  const queue=[],db=new Map(),tab=profileTab();
  // Intentionally allow late grants after cancellation to test the final guard.
  const locks={request:(name,options,fn)=>new Promise((resolve,reject)=>{
    const run=fn||options;
    queue.push({run:()=>resolve(run()),reject,signal:options.signal});

  })};
  const ui=screen(db,false,tab,null,Date,null,null,locks);
  return {ui,db,tab,queue};
}

test('W01 a rejected lock from a cancelled edit leaves the new review visible',async()=>{
  const {ui,db,queue}=queuedWorkPanel();
  ui.type('add task Alpha');ui.click('confirm');ui.click('cancel');
  ui.type('add task Beta');
  const before=ui.el.info.textContent;a.match(before,/Beta/);
  queue[0].reject(Error('busy'));await new Promise(resolve=>setImmediate(resolve));
  a.equal(ui.el.info.textContent,before);a.equal(db.has(workKey),false);
  ui.click('confirm');queue[1].run();
  a.equal(JSON.parse(db.get(workKey)).tasks[0].title,'Beta');
});

test('W01 overlapping approvals write once and profile changes block a queued write',async()=>{
  const {ui,db,tab,queue}=queuedWorkPanel();
  ui.type('add task Alpha');ui.click('confirm');ui.type('Confirm');
  a.equal(db.has(workKey),false);queue[0].run();queue[1].run();
  const first=db.get(workKey);a.equal(JSON.parse(first).revision,1);
  ui.type('add task Beta');ui.click('confirm');
  tab.set(profileKey,'work:viewer');queue[2].run();
  await new Promise(resolve=>setImmediate(resolve));
  a.equal(db.get(workKey),first);a.equal(db.has(storageKey),false);
});

test('W01 a failed work lock keeps the target readable for an explicit retry',async()=>{
  const {ui,db,queue}=queuedWorkPanel();
  ui.type('Görev ekle Kontrol');ui.click('confirm');
  queue[0].reject(Error('private detail'));await new Promise(resolve=>setImmediate(resolve));
  a.match(ui.el.info.textContent,/Kayıt doğrulanamadı/);a.match(ui.el.info.textContent,/Kontrol/);
  a.doesNotMatch(ui.el.info.textContent,/private detail/);a.equal(db.has(workKey),false);
  ui.click('confirm');queue[1].run();
  a.equal(JSON.parse(db.get(workKey)).revision,1);
});

test('W01 late successful lock after cancel cannot save a replacement until its own approval',async()=>{
  const {ui,db,queue}=queuedWorkPanel();
  ui.type('add task Alpha');ui.click('confirm');ui.click('cancel');
  ui.type('add task Beta');const preview=ui.el.info.textContent;
  queue[0].run();await new Promise(resolve=>setImmediate(resolve));
  a.equal(db.has(workKey),false);a.equal(ui.el.info.textContent,preview);
  a.ok(!ui.el.draft.hidden);ui.click('confirm');queue[1].run();
  const result=JSON.parse(db.get(workKey));
  a.equal(result.revision,1);a.deepEqual(result.tasks.map(t=>t.title),['Beta']);
});

for(const reason of ['button','typed','escape','storage']){
  test('W01 withdraw pending work lock on '+reason,async()=>{
    const queue=[],db=new Map();
    const locks={request:(name,options,fn)=>new Promise((resolve,reject)=>{
      const entry={run:()=>resolve((fn||options)())};queue.push(entry);
      options.signal?.addEventListener('abort',()=>{
        queue.splice(queue.indexOf(entry),1);reject(Error('aborted'));
      },{once:true});
    })};
    const ui=screen(db,false,profileTab(),null,Date,null,null,locks);
    ui.type('Görev ekle Test');ui.click('confirm');
    a.equal(queue.length,1);a.ok(ui.events.beforeunload);
    if(reason==='button')ui.click('cancel');
    if(reason==='typed')ui.type('İptal');
    if(reason==='escape')ui.events.keydown({key:'Escape'});
    if(reason==='storage')ui.events.storage({key:workKey});
    const message=ui.el.info.textContent;
    await new Promise(resolve=>setImmediate(resolve));
    a.equal(queue.length,0);a.ok(!ui.events.beforeunload);
    a.equal(ui.el.info.textContent,message);a.equal(db.has(workKey),false);
  });
}

test('W01 withdrawing two queued approvals leaves a later same-title request independent',()=>{
  const {ui,db,queue}=queuedWorkPanel();
  ui.type('add task Sample');ui.click('confirm');ui.type('Confirm');ui.click('cancel');
  ui.type('add task Sample');ui.click('confirm');
  a.ok(queue[0].signal?.aborted&&queue[1].signal?.aborted);
  a.equal(queue[2].signal.aborted,false);
  queue[1].run();queue[0].run();a.equal(db.has(workKey),false);
  queue[2].run();a.equal(JSON.parse(db.get(workKey)).revision,1);
});

test('W01 native lock cancellation releases the navigation guard before another owner exits',
  {skip:!require('node:worker_threads').locks,timeout:5000},async()=>{
    const locks=require('node:worker_threads').locks,db=new Map();
    const ui=screen(db,false,profileTab(),null,Date,null,null,locks);
    let release,ready;
    const started=new Promise(resolve=>{ready=resolve});
    const owner=locks.request(workKey,()=>new Promise(resolve=>{release=resolve;ready()}));
    await started;
    try{
      ui.type('add task Old');ui.click('confirm');
      a.ok(ui.events.beforeunload);
      a.ok((await locks.query()).pending.some(lock=>lock.name===workKey));
      ui.click('cancel');ui.type('add task New');
      await new Promise(resolve=>setImmediate(resolve));
      // Node can still list a rejected request until the owner releases.
      a.ok(!ui.events.beforeunload);a.equal(db.has(workKey),false);
      a.match(ui.el.info.textContent,/New/);
    }finally{release();await owner}
    await locks.request(workKey,()=>{});
    a.ok(!(await locks.query()).pending.some(lock=>lock.name===workKey));
    a.equal(db.has(workKey),false);
    ui.click('confirm');await locks.request(workKey,()=>{});
    const saved=JSON.parse(db.get(workKey));
    a.equal(saved.revision,1);a.deepEqual(saved.tasks.map(t=>t.title),['New']);
});

// Separate panel contexts share only the synthetic storage and origin lock manager.
function wakeTabs(){
  let now=1000;
  const db=new Map(),held=new Set(),queue=[];
  const locks={request(name,options,cb){
    if(typeof options==='function'){cb=options;options={}}
    return new Promise((resolve,reject)=>queue.push(()=>{
      if(held.has(name)){
        if(options.ifAvailable)resolve(cb(null));
        else queue.push(()=>locks.request(name,options,cb).then(resolve,reject));
        return;
      }
      held.add(name);
      Promise.resolve(cb({name})).finally(()=>held.delete(name)).then(resolve,reject);
    }));
  }};
  const save=(items,key=storageKey)=>db.set(key,JSON.stringify({revision:1,nextId:20,tasks:[],reminders:items}));
  const open=(tab=new Map(),manager=locks)=>screen(db,false,tab,null,class extends Date{
    static now(){return now}
  },null,null,manager);
  async function flush(){
    for(let i=0;i<20;i++){
      for(const step of queue.splice(0))step();
      await new Promise(r=>setImmediate(r));
      if(!queue.length)return;
    }
    a.fail('lock queue did not drain');
  }
  return {save,open,db,held,locks,flush,at:t=>{now=t}};
}
test('Wake tabs show one silent summary per occurrence and preserve both lists and later alarms',async()=>{
  const s=wakeTabs();s.save([firstAlarm,secondAlarm]);const tabs=[s.open(),s.open()];
  const raw=[...s.db];s.at(12000);
  for(const tab of tabs){tab.events.focus();tab.events.visibilitychange();tab.timers[0]()}
  await s.flush();
  const count=label=>tabs.filter(t=>t.el.info.textContent===label).length;
  a.equal(count('Alpha · Beta'),1);
  for(const tab of tabs){
    a.equal(tab.el.reminders.children.filter(row=>row.className.includes('due')).length,2);
    tab.click('clock');tab.events.focus();
  }
  await s.flush();a.equal(count('Alpha · Beta'),0);a.deepEqual([...s.db],raw);
  a.ok([...s.held].every(n=>!n.includes('Alpha')&&!n.includes('Beta')));
  s.save([{...firstAlarm,at:16000}]);s.at(18000);
  for(const tab of [...tabs].reverse())tab.events.pageshow({persisted:true});
  await s.flush();a.equal(count('Alpha'),1);
  s.save([]);for(const tab of tabs)tab.events.focus();
  await s.flush();a.equal(s.held.size,0);
});
// pagehide may precede visibilitychange. Keep document.hidden false and
// let the outgoing page's callbacks run, including a fast BFCache restore.
for(const phase of ['queued','claimed','restored']){
  test('Wake handoff retires a departing page while '+phase,async()=>{
    const s=wakeTabs();s.save([firstAlarm,{...secondAlarm,at:18000}]);
    const raw=[...s.db];
    const outgoing=s.open(new Map(),{request(name,options,cb){
      if(!cb||phase!=='claimed')return s.locks.request(name,options,cb);
      return s.locks.request(name,options,lock=>{
        outgoing.events.pagehide();
        return cb(lock);
      });
    }});
    const survivor=s.open();s.at(12000);
    outgoing.events.focus();survivor.events.focus();
    if(phase!=='claimed')outgoing.events.pagehide();
    if(phase==='restored')outgoing.events.pageshow({persisted:true});
    await s.flush();
    a.equal(survivor.el.info.textContent,'Alpha');
    a.notEqual(outgoing.el.info.textContent,'Alpha');
    survivor.click('clock');
    for(const panel of [outgoing,survivor]){panel.events.focus();panel.timers[0]()}
    await s.flush();
    for(const panel of [outgoing,survivor])a.notEqual(panel.el.info.textContent,'Alpha');
    s.at(18000);survivor.events.focus();outgoing.events.focus();await s.flush();
    a.equal(survivor.el.info.textContent,'Beta');
    a.notEqual(outgoing.el.info.textContent,'Beta');a.deepEqual([...s.db],raw);
  });
}
test('Wake handoff lets a restored page reselect current reminders without a timer',async()=>{
  const s=wakeTabs();s.save([firstAlarm]);const panel=s.open();
  s.at(12000);panel.events.focus();panel.events.pagehide();
  s.save([secondAlarm]);panel.events.pageshow({persisted:true});await s.flush();
  a.equal(panel.el.info.textContent,'Beta');
});
test('Wake handoff ignores late focus and ticks until pageshow without Web Locks',()=>{
  const s=wakeTabs();s.save([firstAlarm]);const panel=s.open(new Map(),null);
  panel.events.pagehide();s.at(12000);panel.events.focus();panel.timers[0]();
  a.notEqual(panel.el.info.textContent,'Alpha');
  panel.events.pageshow({persisted:true});a.equal(panel.el.info.textContent,'Alpha');
});

test('Wake tabs keep Personal and Work independent across editor and viewer modes',async()=>{
  const s=wakeTabs();s.save([firstAlarm]);s.save([firstAlarm],workKey);
  const personal=s.open(),work=[s.open(profileTab()),s.open(profileTab('work:viewer'))];
  const before=[...s.db];s.at(8500);
  for(const tab of [personal,...work])tab.timers[0]();
  await s.flush();a.equal(personal.el.info.textContent,'Alpha');
  a.equal(work.filter(t=>t.el.info.textContent==='Alpha').length,1);
  a.deepEqual([...s.db],before);
});
test('Wake tabs recheck cancellation, profile and pending review after a delayed lock',async()=>{
  for(const change of ['removed','switched','review','hidden']){
    const s=wakeTabs();s.save([firstAlarm]);const tab=new Map(),p=s.open(tab);
    s.at(8000);p.events.focus();
    if(change==='removed')s.save([]);
    if(change==='switched')tab.set(profileKey,'work:editor');
    if(change==='review')p.type('Görev ekle Test');
    if(change==='hidden')p.document.hidden=true;
    await s.flush();a.notEqual(p.el.info.textContent,'Alpha');a.equal(s.held.size,0);
    if(change==='review')a.equal(p.el.draft.hidden,false);
  }
});
test('Wake tabs fall back to panel delivery when browser coordination is denied',async()=>{
  const s=wakeTabs();s.save([firstAlarm]);const p=s.open(new Map(),{request:()=>Promise.reject(Error('denied'))});
  s.at(8000);p.events.focus();await s.flush();a.equal(p.el.info.textContent,'Alpha');
  p.click('clock');p.events.focus();await s.flush();a.notEqual(p.el.info.textContent,'Alpha');
});

// The other page closes while this one is queued. No storage event or timer
// tick follows its release, so the current wake must finish the handoff.
function queuedWake(){
  const s=wakeTabs(),group='jarvis.reminders.personal.main';
  s.save([firstAlarm,secondAlarm]);s.held.add(group);
  const panel=s.open();s.at(12000);panel.events.focus();
  return {...s,panel,release:()=>s.held.delete(group)};
}
test('Wake handoff keeps the live reminder after a queued cancellation without another tick',async()=>{
  const s=queuedWake();s.save([secondAlarm]);const raw=[...s.db];
  s.release();await s.flush();
  a.equal(s.panel.el.info.textContent,'Beta');
  a.equal(s.panel.el.reminders.children.length,1);a.deepEqual([...s.db],raw);
  s.panel.click('clock');s.panel.events.focus();await s.flush();
  a.notEqual(s.panel.el.info.textContent,'Beta');
});
test('Wake handoff clears stale rows when all reminders were cancelled before close',async()=>{
  const s=queuedWake();s.save([]);s.release();await s.flush();
  a.doesNotMatch(s.panel.el.info.textContent,/Alpha|Beta/);
  a.equal(s.panel.el.reminders.children.filter(row=>row.className?.includes('due')).length,0);
  a.equal(s.held.size,0);
});
test('Wake handoff leaves a postponed reminder eligible at the new time',async()=>{
  const s=queuedWake();s.save([{...firstAlarm,at:18000}]);
  s.release();await s.flush();
  a.equal(s.panel.el.reminders.children.length,1);
  a.doesNotMatch(s.panel.el.info.textContent,/Alpha|Beta/);
  s.at(18000);s.panel.timers[0]();await s.flush();
  a.equal(s.panel.el.info.textContent,'Alpha');
});
test('Wake handoff keeps an active confirmation intact until the user cancels it',async()=>{
  const s=queuedWake();s.save([secondAlarm]);s.panel.type('Görev ekle Test');
  const preview=s.panel.el.info.textContent;
  s.release();await s.flush();
  a.equal(s.panel.el.info.textContent,preview);a.equal(s.panel.el.draft.hidden,false);
  s.panel.click('cancel');s.panel.timers[0]();await s.flush();
  a.equal(s.panel.el.info.textContent,'Beta');
});
test('Wake handoff retries only once under continuing changes, then recovers on a normal tick',async()=>{
  const s=wakeTabs();s.save([firstAlarm]);let requests=0;
  const locks={request(name,options,fn){
    if(fn)return Promise.resolve(fn(null));
    requests++;
    if(requests<=3)s.save([{...firstAlarm,title:'Update '+requests}]);
    return Promise.resolve(options({name}));
  }};
  const panel=s.open(new Map(),locks);s.at(8000);panel.events.focus();await s.flush();
  a.equal(requests,2);a.doesNotMatch(panel.el.info.textContent,/Alpha|Update/);
  // Normal timer delivery after the list settles and locks are available.
  locks.request=(name,options,fn)=>fn?fn({name}):Promise.resolve(options({name}));
  panel.timers[0]();await s.flush();a.equal(panel.el.info.textContent,'Update 2');
});

// Hold the response body after the request has passed the real app permission check.
async function pendingChat(language='tr',readout=null){
  const tab=profileTab(),disk=new Map(),spoken=[],requests=[];
  let release;
  const mock=async(path,options)=>{
    if(path==='/api/status')return {ok:true,json:async()=>({ai:true})};
    requests.push(JSON.parse(options.body));
    return {ok:true,json:()=>new Promise(resolve=>{release=answer=>resolve({answer})})};
  };
  const ui=screen(disk,true,tab,mock,Date,spoken,readout);
  await new Promise(r=>setImmediate(r));
  ui.click(language);ui.click('ask');
  const {el,submit}=chatElements(ui);
  el('auto').checked=true;
  async function start(text){
    el('input').value=text;
    const sent=submit();
    await new Promise(r=>setImmediate(r));
    return async answer=>{release(answer);await sent};
  }
  return {tab,disk,spoken,requests,ui,el,submit,start,resolve:text=>release(text)};
}
for(const change of ['profile','module','unreadable']){
  test('Pending chat rejects a reply after losing access via '+change,async()=>{
    const x=await pendingChat(change==='profile'?'en':'tr');
    const before=[...x.disk]; // language selection can already be stored
    const finish=await x.start('Question');
    a.equal(x.requests.length,1);
    if(change==='profile')x.tab.set(profileKey,'personal:editor');
    if(change==='module')x.tab.set('jarvis.community.v1.modules.work','{"version":1,"profile":"work","enabled":[]}');
    if(change==='unreadable')x.tab.get=()=>{throw Error('unavailable')};
    await finish('Restricted answer');
    a.equal(x.el('log').children.length,0);a.ok(x.el('play').hidden);
    a.equal(x.spoken.length+x.ui.mics.length,0);
    a.equal(x.el('input').value,'');a.ok(x.el('form').hidden);
    a.deepEqual([...x.disk],before);a.equal(x.requests.length,1);
  });
}
test('Pending chat cannot forward rejected context after permission returns',async()=>{
  const x=await pendingChat();
  await (await x.start('First'))('Earlier reply');
  x.el('toggle').checked=true;
  const finish=await x.start('Second');
  a.equal(x.requests[1].history[0].answer,'Earlier reply');
  x.tab.set(profileKey,'work:viewer');await finish('Denied');
  x.tab.set(profileKey,'work:editor');
  x.el('toggle').checked=true;x.el('input').value='Old panel';const stale=x.submit();
  await new Promise(r=>setImmediate(r));
  a.equal(x.requests.length,2);await stale;
  x.ui.click('close');x.ui.click('ask');
  const fresh=chatElements(x.ui);fresh.el('input').value='Fresh';
  const sent=fresh.submit();await new Promise(r=>setImmediate(r));
  a.equal(x.requests.length,3);a.equal(x.requests[2].history,undefined);
  x.resolve('Accepted');await sent;
  a.equal(fresh.el('log').children.at(-1).children[1].textContent,'Accepted');
  x.ui.click('close');
});
test('Pending chat rechecks permission on focus before speaking',async()=>{
  const x=await pendingChat('en');
  x.el('log').onfocus=()=>x.tab.set(profileKey,'work:viewer');
  await (await x.start('Question'))('Private answer');
  a.equal(x.spoken.length,0);a.ok(x.el('play').hidden);
  a.equal(x.el('log').children.length,0);
});
async function timedChat(stage){
  let elapsed=0;
  const requests=[],spoken=[],timers=new Set();
  const mock=async(path,options)=>{
    if(path==='/api/status')return {ok:true,json:async()=>({ai:true})};
    const req={signal:options.signal,payload:JSON.parse(options.body)};
    requests.push(req);
    const body=new Promise((resolve,reject)=>Object.assign(req,{resolve,reject}));
    const response={ok:true,json(){req.read=true;return body}};
    if(stage==='headers')await new Promise(resolve=>{req.headers=resolve});
    return response;
  };
  const ui=screen(new Map(),true,profileTab(),mock,Date,spoken,null,null,{
    performance:{now:()=>98765+elapsed},
    setTimeout(fn,ms){if(ms===40000)timers.add(fn);return fn},
    clearTimeout(fn){timers.delete(fn)}
  });
  const tick=()=>new Promise(r=>setImmediate(r));
  await tick();ui.click('ask');
  const {el,submit}=chatElements(ui);
  el('auto').checked=true;
  async function send(text){
    el('input').value=text;
    const sent=submit();await tick();
    const req=requests.at(-1);
    req.finish=answer=>{req.headers?.();req.resolve({answer});return sent};
    return req;
  }
  async function expire(){
    a.equal(timers.size,1);
    [...timers][0]();await tick();
    a.ok(requests.at(-1).signal.aborted);
  }
  return {ui,spoken,el,send,expire,timers,requests,tick,advance:ms=>{elapsed+=ms}};
}
for(const stage of ['headers','body']){
  test('Chat deadline discards late '+stage+' even when abort is ignored',async()=>{
    const x=await timedChat(stage),req=await x.send('Expired');
    await x.expire();await req.finish('Too late');await x.tick();
    a.equal(x.el('log').children.length,0);
    a.equal(x.el('input').value,'Expired');
    a.equal(x.spoken.length+x.ui.mics.length,0);
    a.equal(x.requests.length,1);a.equal(x.timers.size,0);
    if(stage==='headers')a.ok(!req.read);
  });
}
test('Chat deadline releases a stalled body and isolates the next question',async()=>{
  const x=await timedChat('body');
  await (await x.send('One')).finish('First');
  x.el('toggle').checked=true;
  const old=await x.send('Expired');
  await x.expire();
  a.equal(x.el('input').disabled,false);
  a.equal(x.el('toggle').checked,false);
  a.equal(x.requests.length,2);
  x.el('toggle').checked=true;
  const current=await x.send('Next');
  a.deepEqual(current.payload.history,[{question:'One',answer:'First'}]);
  await old.finish('Too late');await x.tick();
  a.equal(x.el('input').value,'Next');a.ok(x.el('input').disabled);
  await current.finish('Current');
  a.equal(x.el('log').children.at(-1).children[1].textContent,'Current');
  a.deepEqual(x.spoken,['First','Current']);a.equal(x.timers.size,0);
});
test('Chat deadline absorbs a late provider error without retry',async()=>{
  const x=await timedChat('body'),req=await x.send('Expired');
  await x.expire();
  a.equal(x.timers.size,0);
  req.reject({status:429});await x.tick();
  a.equal(x.requests.length,1);a.equal(x.el('input').disabled,false);
  a.equal(x.spoken.length,0);
});
for(const [stage,ms] of [['headers',40000],['headers',41000],['body',40000],['body',40001]]){
  test('Delayed chat timer blocks '+stage+' at '+ms+' ms',async()=>{
    const x=await timedChat(stage);
    const old=await x.send('Expired');
    x.advance(ms); // timer callback has not run
    await old.finish('Late reply');
    a.equal(x.el('log').children.length,0);
    a.equal(x.el('input').value,'Expired');a.equal(x.el('input').disabled,false);
    a.equal(x.spoken.length+x.ui.mics.length,0);
    a.equal(x.timers.size,0);a.equal(x.requests.length,1);
    a.ok(old.signal.aborted);
    if(stage==='headers')a.ok(!old.read);
    x.el('toggle').checked=true;
    const fresh=await x.send('Fresh');
    a.equal(fresh.payload.history,undefined);
    await fresh.finish('Accepted');
    a.deepEqual(x.spoken,['Accepted']);
  });
}
test('Delayed chat timer accepts a complete answer one millisecond before expiry',async()=>{
  const x=await timedChat('body');
  const req=await x.send('Valid');
  x.advance(39999);
  await req.finish('In time');
  a.deepEqual(x.spoken,['In time']);
  a.equal(x.el('log').children.at(-1).children[1].textContent,'In time');
  a.equal(x.timers.size,0);a.ok(!req.signal.aborted);
});
for(const change of ['profile','module','unreadable','consent','focus','start']){
  test('Chat dictation retires the panel on lost access at '+change,async()=>{
    const x=await pendingChat(change==='profile'?'en':'tr');
    const {el,tab,ui}=x,before=[...x.disk];
    const revoke=()=>tab.set(profileKey,'personal:editor');
    el('input').value='Private draft';
    el('mic').onclick();
    if(change==='consent')revoke();
    if(change==='focus')el('mic').onfocus=revoke;
    el('allow').onclick();
    const expected=['consent','focus'].includes(change)?0:1;
    a.equal(ui.mics.length,expected);
    if(expected){
      const mic=ui.mics[0];
      if(change==='start'){
        let stopped=false;mic.abort=()=>{stopped=true};
        revoke();mic.onstart();a.ok(stopped);
      }else{
        mic.onstart();
        if(change==='profile')revoke();
        if(change==='module')tab.set('jarvis.community.v1.modules.work','{"version":1,"profile":"work","enabled":[]}');
        if(change==='unreadable')tab.get=()=>{throw Error('unavailable')};
      }
      hear(mic,'Private result');mic.onend();
    }
    a.equal(el('input').value,'');
    a.ok(el('form').hidden&&el('mic').disabled);
    delete tab.get;tab.set(profileKey,'work:editor');tab.delete('jarvis.community.v1.modules.work');
    el('mic').onclick();el('allow').onclick();await x.submit();
    a.equal(ui.mics.length,expected);a.equal(x.requests.length+x.spoken.length,0);
    a.deepEqual([...x.disk],before);
  });
}
for(const change of ['profile','module','unreadable','voice-selection','next-part','stop']){
  test('Chat readout access at '+change,async()=>{
    const lines=[];
    let cancels=0;
    const engine={
      getVoices(){
        if(change==='voice-selection')revoke();
        return [{lang:'tr-TR',localService:true}];
      },
      speak(line){lines.push(line)},
      cancel(){cancels++}
    };
    const x=await pendingChat('tr',engine);
    function revoke(){x.tab.set(profileKey,'personal:editor')}
    const before=[...x.disk];
    x.el('auto').checked=false;
    await (await x.start('Question'))('Private reply '.repeat(28));
    const play=()=>x.el('play').onclick();
    const active=change==='next-part'||change==='stop';
    if(active){play();a.equal(lines.length,1)}
    if(change==='module')x.tab.set('jarvis.community.v1.modules.work','{"version":1,"profile":"work","enabled":[]}');
    else if(change==='unreadable')x.tab.get=()=>{throw Error('unavailable')};
    else if(change!=='voice-selection')revoke();
    if(change==='next-part')lines[0].onend();
    else play();
    if(change==='stop'){
      a.equal(cancels,1);
      lines[0].onend();a.equal(lines.length,1);
      return;
    }
    a.equal(lines.length,active?1:0);
    a.ok(x.el('form').hidden&&x.el('play').hidden);
    a.equal(x.el('log').children.length,0);
    delete x.tab.get;x.tab.set(profileKey,'work:editor');x.tab.delete('jarvis.community.v1.modules.work');
    play();lines[0]?.onend();
    a.equal(lines.length,active?1:0);a.equal(x.requests.length,1);
    a.equal(x.ui.mics.length,0);a.deepEqual([...x.disk],before);
  });
}

for(const change of ['profile','module','during-open','unreadable','allowed']){
  test('Chat memory restore access at '+change,async()=>{
    const disk=new Map(),tab=profileTab('personal:editor'),spoken=[],requests=[];
    const password='synthetic panel passphrase';
    const saved={question:'Saved question',answer:'Saved reply'};
    const memory=require('../web/chat-memory.js').create({
      language:'tr',mode:'live',crypto:require('node:crypto').webcrypto,
      storage:{getItem:key=>disk.get(key)??null,setItem:(key,value)=>disk.set(key,value)}
    });
    await memory.save({password,expected:null,turns:[saved]});
    const ui=screen(disk,true,tab,async(path,options)=>{
      if(path==='/api/status')return {ok:true,json:async()=>({ai:true})};
      requests.push(JSON.parse(options.body));
      return {ok:true,json:async()=>({answer:'New reply'})};
    },Date,spoken);
    await new Promise(r=>setImmediate(r));
    ui.click('ask');
    const {el,mem,submit}=chatElements(ui),before=[...disk];
    el('auto').checked=true;el('memory').onclick();
    const field=mem('password');field.value=password;
    const disable=()=>tab.set('jarvis.community.v1.modules.personal','{"version":1,"profile":"personal","enabled":[]}');
    if(change==='profile')tab.set(profileKey,'work:editor');
    if(change==='module')disable();
    if(change==='unreadable')tab.get=()=>{throw Error('unavailable')};
    const opened=mem('load').onclick();
    if(change==='during-open')disable();
    await opened;
    a.equal(field.value,'');a.equal(spoken.length+requests.length+ui.mics.length,0);
    a.deepEqual([...disk],before);
    if(change==='allowed'){
      a.equal(el('log').children.at(-1).children[1].textContent,saved.answer);
      a.equal(el('toggle').checked,false);
      return;
    }
    a.equal(el('log').children.length,0);
    a.ok(mem('panel').hidden&&el('form').hidden&&el('play').hidden);
    delete tab.get;tab.set(profileKey,'personal:editor');tab.delete('jarvis.community.v1.modules.personal');
    el('play').onclick();el('toggle').checked=true;el('input').value='Old';await submit();
    a.equal(spoken.length+requests.length,0);
    ui.click('close');ui.click('ask');
    const fresh=chatElements(ui);fresh.el('input').value='New';await fresh.submit();
    a.deepEqual(requests,[{question:'New',language:'tr'}]);
    a.deepEqual([...disk],before);
  });
}

for(const change of ['profile','module','unreadable','close','allowed']){
  test('Queued chat memory replacement at '+change,async()=>{
    const disk=new Map(),tab=profileTab('personal:editor'),spoken=[];
    const password='synthetic replacement test';
    const memory=require('../web/chat-memory.js').create({
      language:'tr',mode:'live',crypto:require('node:crypto').webcrypto,
      storage:{getItem:key=>disk.get(key)??null,setItem:(key,value)=>disk.set(key,value)}
    });
    await memory.save({password,expected:null,turns:[{question:'Old',answer:'Original'}]});
    const before=[...disk];
    let release,notify,withdrawn=false,queued=0,requests=0;
    const ready=new Promise(resolve=>{notify=resolve});
    const locks={request(name,options,fn){
      if(!name.includes('.memory.'))return Promise.resolve((fn??options)({name}));
      queued++;
      return new Promise((resolve,reject)=>{
        const cancel=()=>{withdrawn=true;reject(Error('cancelled'))};
        options.signal?.addEventListener('abort',cancel,{once:true});
        release=()=>{
          options.signal?.removeEventListener('abort',cancel);
          if(!withdrawn)try{resolve((fn??options)())}catch(error){reject(error)}
        };
        notify();
      });
    }};
    const ui=screen(disk,true,tab,async path=>{
      if(path==='/api/status')return {ok:true,json:async()=>({ai:true})};
      requests++;return {ok:true,json:async()=>({answer:'New reply'})};
    },Date,spoken,null,locks);
    await new Promise(r=>setImmediate(r));
    ui.click('ask');
    const {el,mem,submit}=chatElements(ui);
    el('input').value='New';await submit();el('memory').onclick();
    const first=mem('password'),again=mem('repeat'),save=mem('save');
    first.value=again.value=password;mem('replace').checked=true;
    const writing=save.onclick();
    await Promise.race([ready,writing]);
    a.equal(queued,1);a.equal(first.value+again.value,'');
    if(change==='profile')tab.set(profileKey,'work:editor');
    if(change==='module')tab.set('jarvis.community.v1.modules.personal','{"version":1,"profile":"personal","enabled":[]}');
    if(change==='unreadable')tab.get=()=>{throw Error('unavailable')};
    if(change==='close')ui.click('close');
    const removedBeforeRelease=withdrawn;
    release();await writing;
    if(change==='allowed'){
      a.deepEqual(await memory.open({password,expected:memory.inspect()}),[{question:'New',answer:'New reply'}]);
    }else{
      a.deepEqual([...disk],before);
      if(change==='close')a.ok(removedBeforeRelease);
      else a.ok(el('form').hidden&&mem('panel').hidden);
      delete tab.get;tab.set(profileKey,'personal:editor');tab.delete('jarvis.community.v1.modules.personal');
      first.value=again.value=password;await save.onclick();
      a.equal(queued,1);a.deepEqual([...disk],before);
    }
    a.equal(requests,1);a.equal(spoken.length+ui.mics.length,0);
  });
}

for(const scenario of ['expand','narrow','round-trip','silent','retry','approved']){
  test('Memory replacement consent for '+scenario,async()=>{
    const disk=new Map(),password='example passphrase only';
    const memory=require('../web/chat-memory.js').create({
      language:'tr',mode:'live',crypto:require('node:crypto').webcrypto,
      storage:{getItem:key=>disk.get(key)??null,setItem:(key,value)=>disk.set(key,value)}
    });
    await memory.save({password,expected:null,turns:[{question:'Old',answer:'Original'}]});
    const original=memory.inspect();
    const ui=screen(disk,false,profileTab('personal:editor'),async(path,options)=>{
      if(path==='/api/status')return {ok:true,json:async()=>({ai:true})};
      return {ok:true,json:async()=>({answer:'Reply '+JSON.parse(options.body).question})};
    });
    await new Promise(r=>setImmediate(r));
    ui.click('ask');
    const {el,mem,submit}=chatElements(ui);
    el('input').value='One';await submit();
    el('toggle').checked=true;el('input').value='Two';await submit();
    el('memory').onclick();
    const all=mem('all'),replace=mem('replace'),save=mem('save');
    function toggle(){all.checked=!all.checked;all.onchange()}
    function approve(){replace.checked=true;replace.onchange?.()}
    const fill=value=>{mem('password').value=mem('repeat').value=value};
    if(scenario==='narrow')toggle();
    approve();fill(password);
    if(scenario==='retry'){
      fill('short');await save.onclick();fill(password);
    }else if(scenario==='silent')all.checked=true;
    else{
      toggle();
      if(scenario==='round-trip')toggle();
    }
    if(scenario==='approved'){
      approve();
      const writing=save.onclick();
      const frozen=all.disabled&&replace.disabled;
      await writing;
      const restored=await memory.open({password,expected:memory.inspect()});
      a.deepEqual(restored.map(p=>p.question),['One','Two']);
      a.ok(frozen);
    }else{
      await save.onclick();
      a.ok(memory.inspect()===original,'The previous encrypted copy must survive');
      a.equal(replace.checked,false);
      a.equal(mem('preview').children.length,all.checked?8:4);
      a.ok(mem('status').textContent);
    }
  });
}

for(const lang of ['tr','en']){
  const tr=lang==='tr',task=tr?'Görev ekle Deneme':'Add task Deneme';
  const confirm=tr?'Onayla':'Confirm';
  const warning=tr?/Mikrofonun durumu doğrulanamadı/:/Microphone status could not be verified/;
  for(const action of ['stop','escape','input','timeout','success']){
    test(lang+' · panel microphone stop status '+action,()=>{
      const ui=screen(new Map(),true),e=ui.el;
      if(!tr)ui.click('en');
      const pending=action==='escape'||action==='timeout';
      if(pending)ui.type(task);
      ui.click('microphone');e.body.children.at(-1).children.at(-1).onclick();
      const mic=ui.mics[0];let attempts=0;
      mic.abort=()=>{
        attempts++;
        if(action!=='success')throw Error('PRIVATE DEVICE');
      };
      if(action==='input'){e.text.value=task;e.text.oninput()}
      else if(action==='escape')ui.events.keydown({key:'Escape'});
      else if(action==='timeout')ui.timers.at(-1)();
      else ui.click('microphone');
      a.equal(attempts,1);
      hear(mic,pending?confirm:task);mic.onend();mic.onerror({error:'network'});
      a.equal(ui.mics.length,1);a.equal(ui.state(),null);
      a.equal(e.draft.hidden,!pending);
      if(action==='input')a.equal(e.text.value,task);
      if(action==='success'){a.ok(e.panelMicWarning.hidden);return}
      a.ok(!e.panelMicWarning.hidden);a.match(e.panelMicWarning.textContent,warning);
      a.doesNotMatch(e.panelMicWarning.textContent,/PRIVATE|Deneme|Mic off|Mikrofon kapalı/i);
      if(!pending)ui.type(task);
      a.equal(e.draft.hidden,false);a.equal(ui.state(),null);
      ui.type(confirm);a.equal(ui.state().tasks.length,1);
      a.equal(ui.state().tasks[0].title,'Deneme');
      a.match(e.panelMicWarning.textContent,warning);
      ui.click(tr?'en':'tr');
      a.match(e.panelMicWarning.textContent,tr?/Microphone status could not be verified/:/Mikrofonun durumu doğrulanamadı/);
      a.equal(ui.mics.length,1);
    });
  }
}

for(const lang of ['tr','en'])for(const mode of ['manual','timeout','normal','close']){
  test('Check dialog stop '+lang+' '+mode,async()=>{
    const ui=screen(new Map(),true);
    if(lang==='en')ui.click('en');
    ui.document.createElement=()=>{
      const node=new Element();
      node.onfocus=()=>{ui.document.activeElement=node};
      return node;
    };
    const warning=()=>ui.el.body.children.find(n=>n.id==='checkMicWarning');
    const c=diagnostic(ui);
    a.equal(ui.document.activeElement,c.go);
    const phrase=lang==='tr'?'Görevlerimi göster':'List my tasks';
    c.go.onclick();hear(ui.mics[0],lang==='tr'?'Saat kaç?':'What time is it?');
    c.go.onclick();
    const mic=ui.mics[1];
    if(mode!=='normal')mic.abort=()=>{throw Error('PRIVATE')};
    if(mode==='timeout')ui.timers.at(-1)();
    else if(mode==='close')ui.click('close');
    else c.go.onclick();
    hear(mic,phrase);mic.onend();
    a.equal(ui.mics.length,2);
    a.equal(ui.state(),null);
    if(mode!=='close'){
      const code=mode==='normal'?'stopped':mode==='timeout'?'timeout':'stop-unverified';
      a.ok(c.result.textContent.endsWith('1/3 · '+code),c.result.textContent);
      a.equal(ui.document.activeElement,c.go);
      a.equal(ui.el.dialog.open,true);
      a.equal(warning().hidden,mode==='normal');
      if(mode==='normal')return;
      a.equal(warning().role,'alert');
      a.match(warning().textContent,lang==='tr'?/doğrulanamadı/:/not be verified/);
      a.equal(c.go['aria-describedby'],'voicePrivacy checkMicWarning');
      c.download.onclick();
      const out=await ui.downloads[0].text();
      a.ok(out.includes('last_error='+code));
      a.ok(!out.includes(phrase)&&!out.includes('PRIVATE'));
      c.go.onclick();c.go.onclick();
      a.match(c.result.textContent,/1\/3 · stopped$/);
      c.restart.onclick();a.equal(warning().hidden,false);
      ui.click('close');
    }
    a.equal(ui.el.panelMicWarning.hidden,false);
    ui.click(lang==='tr'?'en':'tr');
    const fresh=openCheck(ui);
    a.match(warning().textContent,lang==='tr'?/not be verified/:/doğrulanamadı/);
    a.equal(ui.document.activeElement,fresh.go);
    a.match(fresh.result.textContent,/0\/3$/);
  });
}

for(const lang of ['tr','en']){
  for(const cause of ['timeout','network'])for(const scenario of ['normal','combined','retry','replace','reset']){
    test((cause==='timeout'?'Timeout':'Network')+' report '+lang+' '+scenario,async()=>{
      const ui=screen(new Map(),true);
      if(lang==='en')ui.click('en');
      const c=diagnostic(ui);
      function failSession(mic){
        if(cause==='timeout')ui.timers.at(-1)();
        else mic.onerror({error:'network',message:'PRIVATE NETWORK'});
      }
      function failFirstStep(failed){
        c.go.onclick();
        const mic=ui.mics.at(-1);
        if(failed)mic.abort=()=>{throw Error('PRIVATE DEVICE')};
        failSession(mic);
        hear(mic,'PRIVATE RESULT');mic.onend();
        a.ok(c.result.textContent.endsWith('0/3 · '+cause));
      }
      failFirstStep(scenario!=='normal');
      if(scenario==='retry'){
        c.go.onclick();hear(ui.mics.at(-1),lang==='tr'?'Saat kaç?':'What time is it?');
        c.go.onclick();failSession(ui.mics.at(-1));
      }
      if(scenario==='replace')failFirstStep(false);
      if(scenario==='reset'){c.restart.onclick();failFirstStep(false)}
      const expected=['Jarvis Community '+require('../package.json').version+' | recognition',
        'Language = '+(lang==='tr'?'tr-TR':'en-US'),
        'Passed = '+(scenario==='retry'?1:0)+'/3','Status = '+cause,
        '1 time | '+(scenario==='retry'?'passed':'retry')+' | attempts='+
          (['replace','retry'].includes(scenario)?2:1)+' | last_error='+cause+
          (['combined','retry'].includes(scenario)?' | stop_error=stop-unverified':''),
        scenario==='retry'?'2 list | retry | attempts=1 | last_error='+cause:'2 list | pending | attempts=0 | last_error=-',
        '3 count | pending | attempts=0 | last_error=-'].join('\n');
      const preview=c.preview.value;
      c.preview.value='PRIVATE EDIT';c.download.onclick();
      const file=await ui.downloads[0].text();
      a.equal(file,preview);
      a.equal(file,expected);
      a.equal(ui.state(),null);
    });
  }
}

test('Network report cannot expose an unknown provider code or duplicate manual stop errors',async()=>{
  const ui=screen(new Map(),true),c=diagnostic(ui);
  c.go.onclick();
  ui.mics[0].abort=()=>{throw Error('PRIVATE')};
  ui.mics[0].onerror({error:'PRIVATE PROVIDER',message:'PRIVATE'});
  c.download.onclick();
  const out=await ui.downloads[0].text();
  a.equal(out,c.preview.value);
  a.doesNotMatch(out,/PRIVATE/);
  a.match(out,/last_error=unknown \| stop_error=stop-unverified/);
  c.go.onclick();
  ui.mics[1].abort=()=>{throw Error('PRIVATE')};
  c.go.onclick();
  a.match(c.preview.value,/last_error=stop-unverified\n/);
  a.doesNotMatch(c.preview.value,/stop_error=/);
});

for(const lang of ['tr','en']){
  for(const [ms,event,clock] of [
    [17999,'result','both'],[18000,'result','both'],[18001,'result','both'],
    [18001,'result','wall'],[18000,'result','steady'],[18000,'start','both'],
    [18000,'end','both'],[18000,'error','both'],[18000,'nomatch','both']
  ]){
    test('Recognition deadline '+[lang,ms,event,clock].join(' '),()=>{
      let elapsed=0,aborts=0;
      class Clock extends Date {static now(){return 1700000000000+(clock==='steady'?0:elapsed)}}
      const ui=screen(new Map(),true,new Map(),null,Clock,null,null,null,
        {performance:{now:()=>4000+(clock==='wall'?0:elapsed)}});
      if(lang==='en')ui.click('en');
      const c=diagnostic(ui),phrase=lang==='tr'?'Saat kaç?':'What time is it?';
      c.go.onclick();
      const mic=ui.mics[0],timer=ui.timers.at(-1);
      mic.abort=()=>{aborts++;mic.onend();if(ms===18001)throw Error('PRIVATE')};
      elapsed=ms;
      if(event==='result')hear(mic,phrase);
      else mic['on'+event]({error:'network'});
      const late=ms>=18000;
      a.ok(c.result.textContent.endsWith(late?'0/3 · timeout':'1/3'),c.result.textContent);
      const before=c.preview.value;
      a.equal(before.includes('stop_error=stop-unverified'),ms===18001);
      a.doesNotMatch(before,/PRIVATE/);
      elapsed+=100;
      timer();mic.onend();hear(mic,phrase);
      a.equal(c.preview.value,before);
      a.equal(aborts,late?1:0);
      if(late){
        c.go.onclick();timer();hear(mic,phrase);
        elapsed+=17999;hear(ui.mics[1],phrase);
        a.ok(c.result.textContent.endsWith('1/3'));
        a.match(c.preview.value,/attempts=2 \| last_error=timeout/);
      }
    });
  }
}

// Stable local origin. A restored browser profile outlives both the panel and server.
function coldPanel(database, tab, now,locks=null){
  const request=async()=>({ok:true,json:async()=>({ai:false})});
  return screen(database,false,tab,request,class extends Date{static now(){return now}},null,null,locks);
}
const receiptKey='jarvis.community.v1.reminder.receipts';
const workReceiptKey='jarvis.community.v1.work.reminder.receipts';
test('Cold reopening leaves stored work tasks, notes and two due rows intact, without a repeat',()=>{
  const db=new Map(),saved={revision:5,nextId:4,
    tasks:[{id:3,title:'Synthetic task',done:false}],
    workNotes:[{id:3,text:'Örnek not',priority:'high',requires:null}],
    reminders:[firstAlarm,secondAlarm]};
  const raw=JSON.stringify(saved);
  db.set(workKey,raw);
  const open=now=>coldPanel(db,profileTab(),now);
  a.equal(open(1999).el.reminders.children.length,2);
  a.equal(db.has(workReceiptKey),false);
  a.equal(open(2000).el.info.textContent,'Alpha');
  a.equal(db.get(workReceiptKey),'[[1,2000]]');
  a.doesNotMatch(open(2200).el.info.textContent,/Alpha/);
  a.equal(open(2300).el.info.textContent,'Beta');
  const next=open(2400);
  a.doesNotMatch(next.el.info.textContent,/Alpha|Beta/);
  a.equal(next.el.reminders.children.filter(r=>r.className.includes('due')).length,2);
  a.equal(db.get(workKey),raw);
  a.equal(db.get(workReceiptKey),'[[1,2000],[2,2300]]');
  a.equal(db.has(receiptKey),false);
});
test('A cold opening after a moved occurrence announces the new instant once and prunes dismissed ids',()=>{
  const db=new Map(),open=now=>coldPanel(db,new Map(),now);
  const save=(items,revision)=>db.set(storageKey,JSON.stringify({revision,nextId:3,tasks:[],reminders:items}));
  save([firstAlarm],1);
  const a1=open(2000);a.equal(a1.el.info.textContent,'Alpha');
  save([{...firstAlarm,at:3500}],2);a1.events.storage({key:storageKey});
  a.equal(db.has(receiptKey),false);
  a.doesNotMatch(open(3499).el.info.textContent,/Alpha/);
  const moved=open(3500);a.equal(moved.el.info.textContent,'Alpha');
  a.doesNotMatch(open(3501).el.info.textContent,/Alpha/);
  // Neither storage gate exists in this fixture. Refuse the uncoordinated write.
  moved.el.reminders.children[0].children.at(-1).onclick();moved.click('confirm');
  a.equal(db.get(receiptKey),'[[1,3500]]');
  a.equal(moved.state().reminders.length,1);
  const locked=coldPanel(db,new Map(),3502,{request(name,options,fn){
    a.equal(name,storageKey);fn();return Promise.resolve();
  }});
  locked.el.reminders.children[0].children.at(-1).onclick();locked.click('confirm');
  a.equal(db.has(receiptKey),false);
  a.equal(open(3600).state().reminders.length,0);
});
test('The same number and time in two profiles require separate delivery. Viewers never write',()=>{
  const db=new Map(),raw=JSON.stringify({revision:1,nextId:2,tasks:[],reminders:[firstAlarm]});
  db.set(storageKey,raw);db.set(workKey,raw);
  a.equal(coldPanel(db,new Map(),2300).el.info.textContent,'Alpha');
  const previous=[...db];
  a.equal(coldPanel(db,profileTab('work:viewer'),2300).el.info.textContent,'Alpha');
  a.deepEqual([...db],previous);
  a.equal(coldPanel(db,profileTab(),2300).el.info.textContent,'Alpha');
  a.doesNotMatch(coldPanel(db,profileTab('work:viewer'),2300).el.info.textContent,/Alpha/);
  a.equal(db.get(storageKey),db.get(workKey));
});
for(const bad of ['{','{}','[[1,"2000"]]','[[1,2000],[1,2000]]','[[1,2000,"text"]]','[[0,2000]]']){
  test('A malformed receipt cannot swallow the first alert or change the list · '+bad,()=>{
    const raw=JSON.stringify({revision:1,nextId:2,tasks:[],reminders:[firstAlarm]});
    const db=new Map([[storageKey,raw],[receiptKey,bad]]);
    a.equal(coldPanel(db,new Map(),2010).el.info.textContent,'Alpha');
    a.equal(db.get(storageKey),raw);
    a.equal(db.get(receiptKey),'[[1,2000]]');
    a.doesNotMatch(coldPanel(db,new Map(),2011).el.info.textContent,/Alpha/);
  });
}
test('A storage quota failure still shows a new alert and never rewrites the task document',()=>{
  const raw=JSON.stringify({revision:1,nextId:2,tasks:[],reminders:[firstAlarm]});
  const db=new Map([[storageKey,raw]]);
  db.set=()=>{throw Error('QuotaExceededError')};
  const ui=coldPanel(db,new Map(),2100);
  a.equal(ui.el.info.textContent,'Alpha');a.equal(db.get(storageKey),raw);
  ui.click('clock');ui.timers[0]();a.doesNotMatch(ui.el.info.textContent,/Alpha/);
});
test('A live timer receipt survives a cold restart and a previously unseen reminder is still due',()=>{
  const db=new Map();
  const save=items=>db.set(storageKey,JSON.stringify({revision:2,nextId:4,tasks:[],reminders:items}));
  save([firstAlarm,secondAlarm]);
  let now=1750;
  const ui=screen(db,false,new Map(),async()=>({json:async()=>({ai:false})}),class extends Date{static now(){return now}});
  now=2000;ui.timers[0]();
  a.equal(ui.el.info.textContent,'Alpha');
  a.equal(db.get(receiptKey),'[[1,2000]]');
  a.doesNotMatch(coldPanel(db,new Map(),2200).el.info.textContent,/Alpha/);
  a.equal(coldPanel(db,new Map(),2400).el.info.textContent,'Beta');
  save([{...secondAlarm,at:4000}]);
  a.doesNotMatch(coldPanel(db,new Map(),3500).el.info.textContent,/Alpha|Beta/);
  a.equal(db.has(receiptKey),false);
  a.equal(coldPanel(db,new Map(),4000).el.info.textContent,'Beta');
});
test('A damaged set of tasks is never rewritten or used to clear or publish delivery receipts',()=>{
  const db=new Map([[storageKey,'{'],[receiptKey,'[[1,2000]]']]);
  const before=[...db],ui=coldPanel(db,new Map(),4000);
  a.deepEqual([...db],before);
  a.doesNotMatch(ui.el.info.textContent,/Alpha/);
});

// Offline Windows package switch. Each panel uses a fresh VM, never a real profile.
const winTrial=require('../checks/windows-interruption.cjs');
for(const cut of ['backup','stage','switch','quota','no-space','broken','full+broken','normal']){
  test('Windows recovery / '+cut,()=>{
    let d=winTrial.disk();
    const db=new Map([[workKey,d.profile]]);
    const tab=profileTab(),open=t=>coldPanel(db,tab,t);
    a.equal(open(2000).el.info.textContent,'Alpha');
    const run=()=>winTrial.update(d,cut);
    if(['quota','no-space'].includes(cut))a.throws(run,/QuotaExceeded/);else run();
    if(cut.includes('broken'))d.profile='{"revision":';
    d=JSON.parse(JSON.stringify(d));
    if(cut==='full+broken'){
      d.full=true;
      a.equal(winTrial.restart(d),'read-only');
      a.equal(d.profile,'{"revision":');a.equal(d.archive.raw,winTrial.sample);
      const frozen=new Map([[workKey,d.archive.raw],[workReceiptKey,db.get(workReceiptKey)]]);
      frozen.set=()=>{throw Error('QuotaExceededError')};
      a.equal(coldPanel(frozen,profileTab(),2300).el.info.textContent,'Beta');
      a.equal(frozen.get(workReceiptKey),'[[1,2000]]');
      d.full=false;
    }
    a.equal(winTrial.restart(d),cut==='no-space'?'original':'ready');
    a.equal(d.active,['backup','stage','quota','no-space'].includes(cut)?'rc.201':'rc.202');
    a.equal(d.profile,winTrial.sample);
    db.set(workKey,d.profile);
    if(d.full)db.set=()=>{throw Error('QuotaExceededError')};
    a.equal(open(2300).el.info.textContent,'Beta');
    delete db.set;
    if(d.full)a.doesNotMatch(open(2400).el.info.textContent,/Alpha|Beta/);
    a.equal(open(3000).el.info.textContent,'Gamma');
    a.doesNotMatch(open(3100).el.info.textContent,/Alpha|Beta|Gamma/);
    a.equal(db.get(workKey),winTrial.sample);
    a.equal(db.get(workReceiptKey),'[[1,2000],[2,2300],[4,3000]]');
  });
}
test('Windows recovery refuses corrupt archive and preserves conflicting edits',()=>{
  const d=winTrial.disk();winTrial.update(d,'stage');
  d.profile=d.profile.replace('defteri','sonucu');
  a.equal(winTrial.restart(d),'conflict');
  a.match(d.profile,/sonucu/);
  d.archive.raw+=' ';d.profile='{';
  a.equal(winTrial.restart(d),'blocked');a.equal(d.profile,'{');
});
test('Windows recovery after damaged receipts leaves the new title visible',()=>{
  const db=new Map([[workKey,winTrial.sample],[workReceiptKey,'[[1,']]);
  a.match(coldPanel(db,profileTab(),2300).el.info.textContent,/Beta/);
  a.equal(coldPanel(db,profileTab(),3000).el.info.textContent,'Gamma');
  a.equal(db.get(workKey),winTrial.sample);
});

for(const lang of ['tr','en']){
  const task=lang==='tr'?'Görev ekle Güncel':'Add task Güncel';
  const yes=lang==='tr'?'Onayla':'Confirm';
  const hint=lang==='tr'?/Klavyeyle/:/keyboard/;
  for(const cause of ['network','offline','unfinished','typed','output-error','pending']){
    test('Keyboard recovery '+lang+' '+cause,()=>{
      const p=soundPanel(lang),e=p.el;
      let writes=0;
      const set=p.db.set.bind(p.db);
      p.db.set=(k,v)=>{if(k===storageKey)writes++;return set(k,v)};
      let late;
      if(['network','offline','pending'].includes(cause)){
        if(cause==='pending')p.type(task);
        p.click('microphone');e.body.children.at(-1).children.at(-1).onclick();
        const mic=p.mics[0];mic.onstart();
        mic.abort=()=>hear(mic,yes);
        if(cause==='network')mic.onerror({error:'network'});
        else p.events.offline();
        a.match(e.info.textContent,hint);
        late=()=>{hear(mic,yes);hear(mic,task+' OLD');mic.onend();mic.onstart()};
      }else{
        p.click('sound');p.lines[0].onend();
        p.click('clock');const line=p.lines.at(-1);
        line.onstart();const finish=p.timers.at(-1);line.onstart();
        a.equal(p.timers.at(-1),finish);
        if(cause==='unfinished')finish();
        if(cause==='typed'){e.text.value=task;e.text.oninput()}
        if(cause==='output-error')line.onerror();
        a.match(p.note(),hint);a.equal(p.enabled(),false);
        late=()=>{line.onstart();line.onend();line.onerror();finish()};
      }
      if(cause!=='pending'){
        e.text.value=task;e.text.oninput();late();
        a.equal(e.text.value,task);p.type(task);
      }
      const before=p.read(),approve=e.confirm.onclick;
      a.match(before[1],/Güncel/);late();a.deepEqual(p.read(),before);
      a.equal(writes,0);a.equal(e.draft.hidden,false);
      if(cause==='pending')p.type(yes);else approve();
      approve();late();
      a.equal(writes,1);a.equal(p.state().revision,1);
      a.deepEqual(p.state().tasks.map(t=>t.title),['Güncel']);
      a.equal(p.mics.length,['network','offline','pending'].includes(cause)?1:0);
    });
  }
}

for(const lang of ['tr','en'])for(const cut of ['listening','idle','prompt','network','review']){
  test('Reconnect approval '+lang+' '+cut,()=>{
    const p=soundPanel(lang),e=p.el;
    const add=lang==='tr'?'Görev ekle ':'Add task ',yes=lang==='tr'?'Onayla':'Confirm';
    const ask=()=>p.click('microphone');
    const button=()=>e.body.children.at(-1).children.at(-1).onclick;
    const back=()=>{p.events.online();p.events.online()};
    let writes=0;
    const set=p.db.set.bind(p.db);
    p.db.set=(key,val)=>{if(key===storageKey)writes++;return set(key,val)};
    ask();const first=button();first();
    const old=p.mics[0];old.onstart();
    old.abort=()=>hear(old,yes);
    if(cut==='idle'||cut==='prompt')ask();
    if(cut==='review'){p.type(add+'Kayıt');ask()}
    const previous=p.mics.at(-1);
    if(cut==='network')previous.onerror({error:'network'});
    else{
      p.events.offline();ask();a.equal(e.dialog.open,false);
      if(cut==='prompt'){
        back();ask();const stale=button();p.events.offline();back();stale();
        a.equal(e.dialog.open,false);
      }
    }
    const count=cut==='review'?2:1;
    back();first();a.equal(p.mics.length,count);
    ask();a.ok(e.dialog.open);const declined=button();
    e.body.children.at(-1).children[0].onclick();
    ask();declined();first();a.ok(e.dialog.open);a.equal(p.mics.length,count);
    const fresh=button();fresh();fresh();a.equal(p.mics.length,count+1);
    const current=p.mics.at(-1);
    for(const mic of [previous,old]){
      hear(mic,add+'OLD');hear(mic,yes);mic.onerror({error:'network'});mic.onend();
    }
    a.equal(writes,0);
    if(cut==='review')hear(current,lang==='tr'?'İptal':'Cancel');
    if(cut==='review')p.type(add+'Yeni');
    else hear(current,add+'Yeni');
    const before=p.read(),approve=e.confirm.onclick;
    a.match(before[1],/Yeni/);
    for(const mic of [old,previous,current]){hear(mic,yes);hear(mic,add+'OLD')}
    back();a.deepEqual(p.read(),before);a.equal(writes,0);
    approve();approve();hear(old,yes);back();
    a.equal(writes,1);a.equal(p.state().revision,1);
    a.deepEqual(p.state().tasks.map(t=>t.title),['Yeni']);
    a.equal(p.mics.length,count+1);
  });
}

for(const lang of ['tr','en'])for(const cause of ['network','offline','idle']){
  test('Retire pre-disconnect approval '+lang+' '+cause,()=>{
    const p=soundPanel(lang),e=p.el;
    p.type(lang==='tr'?'Görev ekle Yeni':'Add task Yeni');
    const old=e.confirm.onclick,cancel=e.cancel.onclick;
    if(cause!=='idle'){
      p.click('microphone');e.body.children.at(-1).children.at(-1).onclick();
      p.mics[0].onstart();
    }
    if(cause==='network')p.mics[0].onerror({error:'network'});
    else p.events.offline();
    const before=p.read();
    old();cancel();p.events.online();old();
    a.equal(p.state(),null);a.deepEqual(p.read(),before);
    a.equal(e.draft.hidden,false);a.match(before[1],/Yeni/);
    const current=e.confirm.onclick;
    current();current();old();
    a.equal(p.state().revision,1);a.deepEqual(p.state().tasks.map(t=>t.title),['Yeni']);
  });
}

for(const lang of ['tr','en'])for(const target of ['personal','work']){
  const source=target==='work'?'personal':'work';
  const add=lang==='tr'?'Görev ekle ':'Add task ',yes=lang==='tr'?'Onayla':'Confirm';
  const start=p=>{p.click('microphone');p.el.body.children.at(-1).children.at(-1).onclick()};
  const context=()=>profileTab(source+':editor');
  for(const late of ['start','result','error','cached']){
    test('Voice profile race '+lang+' '+target+' '+late,()=>{
      const db=new Map([['jarvis.community.lang',lang]]),tab=context(),p=screen(db,true,tab);
      start(p);const m=p.mics[0];
      if(late==='cached')p.click('microphone');
      let stopped=0;m.abort=()=>{stopped++;m.onend()};
      tab.set(profileKey,target+':editor');
      if(late==='cached')p.click('microphone');
      else{
        if(late==='start')m.onstart();
        if(late==='error')m.onerror({error:'network'});
        if(late==='result')hear(m,add+'OLD');
        a.equal(stopped,1);
        tab.set(profileKey,source+':editor');
        hear(m,add+'OLD');hear(m,yes);
      }
      a.equal(p.mics.length,1);a.ok(p.el.draft.hidden);
      a.equal(db.has(storageKey)||db.has(workKey),false);
    });
  }
  test('Voice profile double loss '+lang+' '+target,()=>{
    const tab=context(),db=new Map([['jarvis.community.lang',lang]]);
    const sourceKey=source==='work'?workKey:storageKey;
    const destKey=target==='work'?workKey:storageKey;
    const sentinel=JSON.stringify({revision:1,nextId:2,tasks:[{id:1,title:'PRIVATE',done:false}],reminders:[]});
    db.set(sourceKey,sentinel);
    let writes=0;const set=db.set.bind(db);
    db.set=(k,v)=>{if(k===destKey||k===sourceKey)writes++;return set(k,v)};
    const p=screen(db,true,tab);
    p.type(add+'OLD');const stale=p.el.confirm.onclick;
    start(p);const m=p.mics[0];
    p.events.offline();p.events.online();p.click('microphone');
    const oldGrant=p.el.body.children.at(-1).children.at(-1).onclick;
    p.events.offline();p.events.online();p.click('cancel');
    start(p);const delayed=p.mics.at(-1);
    tab.set(profileKey,target+':editor');
    const q=screen(db,true,tab);
    const replay=()=>{
      oldGrant();stale();
      for(const input of [m,delayed]){
        input.onstart();hear(input,add+'OLD');hear(input,yes);input.onend();
      }
    };
    replay();q.events.online();a.equal(q.mics.length,0);a.ok(q.el.draft.hidden);
    q.click('microphone');a.ok(q.el.dialog.open);replay();a.equal(q.mics.length,0);
    q.el.body.children.at(-1).children.at(-1).onclick();
    const fresh=q.mics[0];fresh.onstart();hear(fresh,add+'Yeni');
    const text=q.el.info.textContent;replay();hear(fresh,yes);
    a.equal(text,q.el.info.textContent);a.match(text,/Yeni/);a.doesNotMatch(text,/OLD|PRIVATE/);
    a.equal(writes,0);const save=q.el.confirm.onclick;save();save();replay();
    a.equal(writes,1);a.equal(db.get(sourceKey),sentinel);
    a.deepEqual(JSON.parse(db.get(destKey)).tasks.map(x=>x.title),['Yeni']);
  });
}

for(const lang of ['tr','en'])for(const locked of [false,true])test('Dual quota two panels with lost memory '+lang+' locks='+locked,async()=>{
  let full=false,time=1000,mirror,aborts=0,rejected=0;
  const raw=JSON.stringify({revision:1,nextId:5,tasks:[],reminders:
    ['OLD','WAIT','NEW','NEXT'].map((title,i)=>({id:i+1,title:'TEST '+title,at:2000+10000*i}))});
  const store=new Map([[storageKey,raw],['jarvis.community.lang',lang]]);
  store.set=(k,v)=>{
    if(full){rejected++;throw Error('QuotaExceededError')}
    return Map.prototype.set.call(store,k,v);
  };
  const indexedDB={open(){
    const req={result:{close(){},transaction(){
      let write;
      const tx={objectStore:()=>({
        get(){const read={};queueMicrotask(()=>{
          read.result=mirror;read.onsuccess();
          if(write){
            write.onsuccess();
            if(full){aborts++;tx.onabort();return}
            mirror=write.rows;
          }
          tx.oncomplete();
        });return read},
        put(rows){return write={rows}}
      })};
      return tx;
    }}};
    queueMicrotask(()=>req.onsuccess());
    return req;
  }};
  const clock=class extends Date{static now(){return time}};
  let tabs,manager;
  const log=[];
  function start(){
    manager=locked?wakeTabs():null;
    tabs=[1,2].map(()=>{
      const ui=screen(store,false,new Map(),async()=>({json:async()=>({ai:false})}),clock,null,null,manager?.locks,{indexedDB});
      const note=new Element(),query=ui.document.querySelector;
      ui.note=note;
      ui.document.querySelector=q=>q.includes('remNote')?note:query(q);
      Object.defineProperty(ui.el.info,'textContent',{set(v){if(v.includes('TEST'))log.push(v)}});
      return ui;
    });
  }
  async function tick(t){
    time=t;
    for(const u of tabs)u.events.focus();
    if(manager)await manager.flush();
    await new Promise(resolve=>setImmediate(resolve));
    for(const u of tabs)a.notEqual(u.el.reminders['aria-busy'],'true');
  }
  function close(){for(const u of tabs)u.events.pagehide({persisted:false});tabs=[]}
  start();await tick(3000);a.deepEqual(log,['TEST OLD']);
  full=true;await tick(13000);close();
  time=15000;start();await tick(time);await tick(23000);
  for(const u of tabs){
    a.match(u.note.textContent,lang==='tr'?/belirsiz/:/uncertain/);
    a.match(u.note.textContent,/\(3\)/);
    a.ok(u.el.reminders.children.some(row=>row.children[1].textContent==='TEST NEW'));
  }
  a.ok(aborts>=4&&rejected>=4);a.deepEqual(log,['TEST OLD']);
  full=false;await tick(24000);await tick(25000);
  a.deepEqual(log,['TEST OLD','TEST NEW']);
  await tick(33000);close();time=35000;start();await tick(time);
  a.deepEqual(log,['TEST OLD','TEST NEW','TEST NEXT']);
  a.equal(store.get(storageKey),raw);
  a.equal(store.get(receiptKey),'[[1,2000],[2,12000],[3,22000],[4,32000]]');
  a.equal(JSON.stringify(mirror),store.get(receiptKey));
});

test('Snooze needs a fresh confirmation, preserves identity and ignores an expired review',()=>{
  const {ui,at,db}=returningPanel([firstAlarm,secondAlarm]);
  const before=db.get(storageKey);
  const snooze=()=>ui.el.reminders.children[0].children.find(el=>el.id==='reminder-1-postpone').click();
  snooze();const old=ui.el.confirm.onclick;
  ui.click('cancel');snooze();old();a.equal(db.get(storageKey),before);
  at(12001);ui.click('confirm');a.equal(db.get(storageKey),before);
  snooze();ui.click('confirm');
  a.deepEqual(ui.state().reminders,[{...firstAlarm,at:22001},secondAlarm]);
});

for(const lang of ['tr','en'])for(const winner of ['dismiss','postpone']){
  test('Delayed reminder approval without Web Locks / '+lang+' / '+winner,()=>{
    const {ui,db}=returningPanel([firstAlarm,secondAlarm]);
    const other=screen(db,false,new Map(),null,class extends Date{static now(){return 1000}});
    const preview=(panel,action)=>{
      panel.click(lang);
      panel.el.reminders.children[0].children.find(b=>b.id==='reminder-1-'+action).click();
      return panel.el.confirm.onclick;
    };
    const approve=preview(ui,winner);
    const stale=preview(other,winner==='dismiss'?'postpone':'dismiss');
    approve();const saved=db.get(storageKey);
    stale();stale();approve();
    a.equal(db.get(storageKey),saved);
    a.equal(ui.state().revision,2);
    a.deepEqual(ui.state().reminders,winner==='dismiss'?[secondAlarm]:[{...firstAlarm,at:12000},secondAlarm]);
    a.match(other.el.info.textContent,lang==='tr'?/Liste değişti/:/List changed/);
  });
}
