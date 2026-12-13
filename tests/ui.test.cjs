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
  add(item){this.append(item)}
  replaceChildren(...nodes){this.children=nodes}
  prepend(...nodes){this.children.unshift(...nodes)}
  showModal(){this.open=true}
  close(){this.open=false}
  setAttribute(k,v){this[k]=v}
  getBoundingClientRect(){return {top:25}}
  getContext(){return {}}
  scrollIntoView(){}
  focus(){}
}
function screen(storage=new Map(),voice=false){
  const elements=Object.fromEntries([...html.matchAll(/\bid="([^"]+)"/g)].map(m=>[m[1],new Element()]));
  const events={},timers=[],mics=[];
  const context={
    location:{origin:'null'},innerHeight:900,
    localStorage:{getItem:key=>storage.get(key)??null,setItem:(key,val)=>storage.set(key,val)},
    document:{hidden:true,documentElement:{},getElementById:id=>elements[id],
      querySelector:()=>new Element(),querySelectorAll:()=>[],createElement:()=>new Element(),
      addEventListener(){},createElementNS:()=>new Element()},
    Option:class extends Element{},matchMedia:()=>({matches:true}),addEventListener:(k,fn)=>{events[k]=fn},
    setInterval:fn=>timers.push(fn),setTimeout:fn=>timers.push(fn),clearTimeout(){},window:null
  };
  if(voice)context.SpeechRecognition=class {start(){mics.push(this)}abort(){}};
  context.window=context;
  vm.createContext(context);
  for(const [,file] of html.matchAll(/<script src="(.+?)"><\/script>/g))
    vm.runInContext(read(file),context,{filename:file});
  const type=str=>{elements.text.value=str;elements.command.onsubmit({preventDefault(){}})};
  const click=id=>elements[id].onclick();
  const state=()=>JSON.parse(storage.get(storageKey)||'null');
  return {el:elements,click,type,state,storage,events,timers,mics};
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
