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
