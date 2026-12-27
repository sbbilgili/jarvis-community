const {test}=require('node:test');
const a=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const match=(text,language='tr',final=true)=>require('../web/wake.js')({text,language,final});
test('Wake: Turkish direct addresses and both capital I variants',()=>{
  for(const s of ['Jarvis','JARVİS!','JARVIS','Hey, Jarvis?','Merhaba Jarvis.','  merhaba,   JarviS  ','JARVI\u0307S'])a.equal(match(s),true,s);
});
test('Wake: English greetings and explicit language boundaries',()=>{
  for(const s of ['Jarvis','Hey Jarvis','Hello, Jarvis!','HELLO JARVIS?'])a.equal(match(s,'en'),true,s);
  a.equal(match('Merhaba Jarvis','en'),false);a.equal(match('Hello Jarvis'),false);
});
test('Wake: mentions and quotations stay idle',()=>{
  for(const s of ['Jarvis hakkında konuşalım','“Jarvis”','Jarvis dedi','Jarvis’in','Say Jarvis','Jarvis is ready','"Hey Jarvis"','Not Jarvis']) {
    for(const lang of ['tr','en'])a.equal(match(s,lang),false,s);
  }
});
test('Wake: no command, confirmation or repeated phrase is accepted',()=>{
  for(const s of ['Jarvis, sil','Jarvis onaylıyorum','Hey Jarvis, yes','Jarvis! Jarvis','Jarvis. Delete','Jarvis\n','Jarvis;']) {
    for(const lang of ['tr','en'])a.equal(match(s,lang),false,s);
  }
});
test('Wake: incomplete results and invalid input fail closed',()=>{
  const detect=require('../web/wake.js');
  for(const input of [null,{},'Jarvis',{text:'Jarvis',language:'tr'}, {text:'Jarvis',language:'tr',final:1}])a.equal(detect(input),false);
  for(const s of [null,42,{},['Jarvis'],'','   ',' '.repeat(100)+'Jarvis'])a.equal(match(s),false);
  a.equal(match('Jarvis','fr'),false);a.equal(match('Jarvis','en',false),false);
});
test('Wake: reject hidden characters, lookalikes and markup',()=>{
  for(const s of ['Jarvis\u200b','Jar\u0000vis','Jarvіs','Jarvis\u202e','Ｊａｒｖｉｓ','<b>Jarvis</b>','Jarvis<svg>','Jarvis2'])a.equal(match(s),false,s);
});
test('Wake: a match leaves no activation behind',()=>{
  for(let i=0;i<100;i++){
    a.equal(match('Jarvis'),true);a.equal(match('Jarvis nasıl çalışır?'),false);
  }
});
test('Wake: portable page is reproducible and isolated',async()=>{
  const {buildWake}=await import('../checks/build-pilot.mjs');
  const html=await buildWake();
  a.equal(await buildWake(),html);
  a.ok(html.includes(JSON.parse(readFileSync(join(__dirname,'../package.json'))).version));
  a.match(html,/connect-src 'none'/);
  a.doesNotMatch(html,/<script[^>]+src=|getUserMedia|SpeechRecognition|speechSynthesis|localStorage|sessionStorage|fetch\(|XMLHttpRequest|WebSocket|JarvisCommands|innerHTML/);
});

function exercise(notify){
  return require('../web/wake-events.js')(notify);
}
const final=text=>({text,final:true});
test('Wake events: duplicate final updates the indicator once',()=>{
  const seen=[],send=exercise(value=>seen.push(value)).begin('tr');
  send(final('Merhaba Jarvis'));send(final('Merhaba Jarvis'));send(final('Başka'));
  a.deepEqual(seen,[true]);
});
test('Wake events: a negative final cannot be replaced by a late match',()=>{
  const seen=[],send=exercise(value=>seen.push(value)).begin('en');
  send(final('I said Jarvis'));send(final('Hello Jarvis'));
  a.deepEqual(seen,[false]);
});
test('Wake events: partial text waits for a final and language stays bound',()=>{
  const seen=[],send=exercise(value=>seen.push(value)).begin('tr');
  for(const event of [null,{}, {text:'Jarvis',final:false},{text:'Jarvis',final:1}])send(event);
  a.deepEqual(seen,[]);
  send({...final('Hello Jarvis'),language:'en'});
  a.deepEqual(seen,[false]);
});
test('Wake events: cancel and reset reject callbacks even after restart',()=>{
  const seen=[],events=exercise(value=>seen.push(value));
  const stale=events.begin('tr');
  events.cancel();events.cancel();stale(final('Jarvis'));
  const current=events.begin('en');stale(final('Jarvis'));current(final('Hello Jarvis'));
  a.deepEqual(seen,[true]);
});
test('Wake events: a newer attempt supersedes an unfinished one',()=>{
  const seen=[],events=exercise(value=>seen.push(value));
  const old=events.begin('en'),current=events.begin('tr');
  old(final('Jarvis'));current(final('Jarvis dedi.'));old(final('Jarvis'));
  a.deepEqual(seen,[false]);
});
test('Wake events: independent attempts can repeat the same word',()=>{
  const seen=[],events=exercise(value=>seen.push(value));
  for(let i=0;i<3;i++)events.begin('tr')(final('Jarvis'));
  a.deepEqual(seen,[true,true,true]);
});
test('Wake events: consume before notifying the display',()=>{
  let count=0;
  const send=exercise(()=>{if(++count===1)send(final('Jarvis'))}).begin('tr');
  send(final('Jarvis'));a.equal(count,1);
});
test('Wake events: invalid language cannot start or retain a pending attempt',()=>{
  const seen=[],events=exercise(value=>seen.push(value));
  const old=events.begin('tr');
  a.throws(()=>events.begin('xx'),TypeError);old(final('Jarvis'));
  a.deepEqual(seen,[]);
});

// Run the actual page scripts without audio or browser permissions.
function wakePage(hidden=false){
  const listeners={},elements={};
  const element=()=>({value:'',children:[],dataset:{},focus(){},setAttribute(){},
    replaceChildren(){this.children=[]},append(child){this.children.push(child)}});
  const addEventListener=(type,fn)=>{listeners[type]=fn};
  const document={hidden,documentElement:{},addEventListener,createElement:element,
    getElementById:id=>elements[id]??=element()};
  const vm=require('node:vm');
  const context=vm.createContext({window:{addEventListener},document});
  for(const file of ['wake.js','wake-events.js','wake-demo.js'])
    vm.runInContext(readFileSync(join(__dirname,'../web',file),'utf8'),context);
  return {el:elements,document,listeners,state:()=>elements.screen.dataset.state,
    hide(value){document.hidden=value;listeners.visibilitychange?.()}};
}
test('Wake visibility: a pending result cannot cross a hidden interval',()=>{
  const p=wakePage();p.el.hold.onclick();
  p.hide(true);p.hide(false);p.el.deliver.onclick();
  a.equal(p.state(),'idle');a.ok(p.el.deliver.disabled&&p.el.cancel.disabled);
});
test('Wake visibility: an old match clears but the editable draft survives',()=>{
  const p=wakePage();p.el.phrase.value='Jarvis';p.el.test.onclick();a.equal(p.state(),'yes');
  p.hide(true);p.hide(false);
  a.equal(p.state(),'idle');a.equal(p.el.phrase.value,'Jarvis');
  p.el.test.onclick();a.equal(p.state(),'yes');
});
test('Wake visibility: hidden keyboard and button starts stay inactive',()=>{
  const p=wakePage(true);p.el.phrase.value='Jarvis';
  p.el.phrase.onkeydown({key:'Enter'});a.equal(p.state(),'idle');
  p.el.twice.onclick();a.equal(p.state(),'idle');
  p.el.hold.onclick();p.hide(false);p.el.deliver.onclick();a.equal(p.state(),'idle');
});
test('Wake visibility: hidden examples cannot replace the draft',()=>{
  const p=wakePage();p.el.phrase.value='draft';p.hide(true);
  p.el.samples.children[0].onclick();a.equal(p.el.phrase.value,'draft');
  a.equal(p.state(),'idle');
});
test('Wake visibility: a result arriving before the visibility event is discarded',()=>{
  const p=wakePage();p.el.hold.onclick();p.document.hidden=true;
  p.el.deliver.onclick();p.hide(false);p.el.deliver.onclick();
  a.equal(p.state(),'idle');a.ok(p.el.deliver.disabled);
});
test('Wake visibility: repeated hide and return never resume a pending attempt',()=>{
  const p=wakePage();p.el.en.onclick();p.el.hold.onclick();
  for(let i=0;i<3;i++){p.hide(true);p.hide(false)}
  a.ok(p.el.deliver.disabled);a.equal(p.state(),'idle');
  p.el.hold.onclick();p.el.deliver.onclick();a.equal(p.state(),'yes');
});
test('Wake visibility: page departure clears the draft and stale callback',()=>{
  const p=wakePage();p.el.phrase.value='Jarvis';p.el.hold.onclick();
  p.listeners.pagehide();p.hide(false);p.el.deliver.onclick();
  a.equal(p.el.phrase.value,'');a.equal(p.state(),'idle');a.ok(p.el.deliver.disabled);
});

for(const lang of ['tr','en']){
  test('Wake off: no events survive off, cancel, or re-enable '+lang,()=>{
    const seen=[],events=exercise(ok=>seen.push(ok));
    const old=events.begin(lang);
    old({text:'Jar',final:false});
    events.setEnabled(false);
    const blocked=events.begin(lang);
    for(const fn of [old,blocked])fn(final('Jarvis'));
    events.setEnabled('true');
    events.begin(lang)(final('Jarvis'));
    events.setEnabled(true);
    const cancelled=events.begin(lang);
    events.cancel();
    const fresh=events.begin(lang);
    for(const fn of [old,blocked,cancelled])fn(final('Jarvis'));
    a.deepEqual(seen,[]);
    fresh(final(lang==='tr'?'Merhaba Jarvis':'Hello Jarvis'));
    fresh(final('Jarvis'));
    a.deepEqual(seen,[true]);
  });
}
