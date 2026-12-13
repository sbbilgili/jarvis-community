const {test}=require('node:test');
const a=require('node:assert/strict');
const vm=require('node:vm');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const {createHash}=require('node:crypto');

class Element{
  constructor(){this.children=[];this.value='';this.hidden=false;this.disabled=false;this.textContent=''}
  setAttribute(key,value){this[key]=value}
  append(...items){this.children.push(...items)}
  focus(){this.focused=true}
  click(){if(!this.disabled)return this.onclick?.()}
  find(cls){return this.className===cls?this:this.children.map(el=>el.find(cls)).find(Boolean)}
}

function setup({language='tr',mic=true,voices,enabled=false}={}){
  const root=new Element(),input=new Element(),mics=[],spoken=[],timers=[],locks=[];
  input.maxLength=90;
  const context={
    document:{hidden:false,createElement:()=>new Element()},
    setTimeout:fn=>timers.push(fn),clearTimeout(){},
    SpeechSynthesisUtterance:class {constructor(text){this.text=text}},
    speechSynthesis:{
      getVoices:()=>voices||[{lang:'tr-TR',localService:false},{lang:'en-US',localService:true},{lang:'tr-TR',localService:true}],
      speak:line=>spoken.push(line),cancel:()=>spoken.at(-1)?.onerror?.()
    }
  };
  context.window=context;
  if(mic)context.SpeechRecognition=class {
    start(){mics.push(this);this.onstart()}
    abort(){this.aborted=true;this.onerror({error:'aborted'});this.onend()}
  };
  vm.createContext(context);
  for(const file of ['speech.js','chat-voice.js'])
    vm.runInContext(readFileSync(join(__dirname,'../web',file),'utf8'),context,{filename:file});
  const control=context.JarvisChatVoice.attach(root,{input,language,autoRead:enabled,onCapture:state=>locks.push(state)});
  const el=name=>root.find('chat-'+name);
  const click=name=>el(name).click();
  const start=()=>{click('mic');click('allow')};
  const hear=(text,m=mics.at(-1))=>m.onresult({results:[[{transcript:text}]]});
  return {context,input,mics,spoken,timers,control,el,click,start,hear,locks};
}

test('Dictation needs separate consent, leaves an editable draft and never reopens the microphone',()=>{
  const x=setup();
  x.click('mic');a.equal(x.mics.length,0);a.equal(x.el('consent').hidden,false);
  x.click('deny');a.equal(x.mics.length,0);a.equal(x.control.capturing,false);
  x.start();a.equal(x.mics[0].lang,'tr-TR');a.equal(x.control.capturing,true);
  x.hear('Görev 1 sil');x.hear('Onayla');x.mics[0].onend();
  a.equal(x.input.value,'Görev 1 sil');a.equal(x.mics.length,1);
  a.equal(x.input.focused,true);a.equal(x.control.capturing,false);
  a.equal(x.locks.at(-1),false);
});
test('English dictation appends to existing typing and rejects an oversized result without truncation',()=>{
  const x=setup({language:'en'});x.input.value='What is';
  x.start();a.equal(x.mics[0].lang,'en-US');x.hear('solar energy?');
  a.equal(x.input.value,'What is solar energy?');
  x.click('mic');x.hear('x'.repeat(91));
  a.equal(x.input.value,'What is solar energy?');
  a.match(x.el('voice-status').textContent,/long/);
});
test('Typing cancels capture and prevents a late result from overwriting the typed draft',()=>{
  const x=setup();x.start();x.input.value='Ben yazdım';x.input.oninput();
  x.hear('Bunu atla');a.equal(x.input.value,'Ben yazdım');a.ok(x.mics[0].aborted);
});
test('Stopping before the permission decision prevents a delayed start',()=>{
  const x=setup();x.click('mic');x.control.stop();x.click('allow');
  a.equal(x.mics.length,0);a.ok(x.el('consent').hidden);
});
test('A stopped session cannot populate a subsequent session',()=>{
  const x=setup();x.start();x.click('mic');x.click('mic');
  x.hear('old',x.mics[0]);a.equal(x.input.value,'');x.hear('new');
  a.equal(x.input.value,'new');a.equal(x.mics.length,2);
});
test('No available recognizer leaves keyboard input and local playback working',()=>{
  const x=setup({mic:false});a.ok(x.el('mic').disabled);a.equal(x.input.disabled,false);
  x.control.reply('Oynat');x.click('play');a.equal(x.spoken[0].text,'Oynat');
});
test('Denial, network failure and timeout leave existing text available without retrying',()=>{
  for(const error of ['not-allowed','network','timeout']){
    const x=setup();x.input.value='Taslak';x.start();
    if(error==='timeout')x.timers[0]();else x.mics[0].onerror({error,message:'private'});
    a.equal(x.input.value,'Taslak');a.equal(x.mics.length,1);a.equal(x.control.capturing,false);
    a.ok(x.el('voice-status').textContent);a.doesNotMatch(x.el('voice-status').textContent,/private/);
  }
});
test('Only matching local voices can read an answer and playback defaults to off',()=>{
  const x=setup();x.control.reply('Merhaba');a.equal(x.spoken.length,0);
  x.click('play');a.equal(x.spoken[0].voice.localService,true);a.equal(x.spoken[0].lang,'tr-TR');
  x.spoken[0].onend();a.equal(x.mics.length,0);
  const y=setup({voices:[{lang:'en-US',localService:true},{lang:'tr-TR',localService:false}],enabled:true});
  y.control.reply('Yalnızca metin');y.click('play');
  a.equal(y.spoken.length,0);a.match(y.el('voice-status').textContent,/yerel ses/i);
});
test('Long responses are read completely and stale playback callbacks cannot queue another chunk',()=>{
  const x=setup({language:'en',enabled:true});
  const answer='A long answer in several sentences. '.repeat(64).trim();
  x.control.reply(answer);
  for(let i=0;i<x.spoken.length&&i<100;i++)x.spoken[i].onend();
  a.ok(x.spoken.length>1);
  a.equal(x.spoken.map(u=>u.text).join('').replace(/\s/g,''),answer.replace(/\s/g,''));
  x.click('play');const old=x.spoken.at(-1),count=x.spoken.length;
  x.click('play');old.onend();a.equal(x.spoken.length,count);
});
test('Opening the microphone stops playback and blocks simultaneous readout',()=>{
  const x=setup({enabled:true});x.control.reply('Soru '.repeat(130));
  x.start();x.spoken[0].onend();x.click('play');
  a.equal(x.spoken.length,1);a.equal(x.mics.length,1);
  a.ok(x.el('play').disabled);
});
test('Busy, hidden, cleared and disposed sessions cannot start unintended audio',()=>{
  const x=setup({enabled:true});
  x.control.busy(true);x.click('mic');a.ok(x.el('consent').hidden);
  x.context.document.hidden=true;x.control.stop();x.control.busy(false);x.control.reply('Gizli');
  a.equal(x.spoken.length,0);
  x.context.document.hidden=false;x.control.clear();x.click('play');a.equal(x.spoken.length,0);
  x.start();x.control.dispose();x.hear('Sonradan');a.equal(x.input.value,'');
  x.click('mic');x.click('allow');a.equal(x.mics.length,1);
});
test('A cleared session asks again and ignores a late result',()=>{
  const x=setup();x.start();x.control.clear();x.hear('Eski konuşma');x.click('mic');
  a.equal(x.input.value,'');a.equal(x.mics.length,1);a.equal(x.el('consent').hidden,false);
});
test('Standalone voice conversation has integrity hashes and no provider, recorder, storage or task controller',async()=>{
  const {buildTalk}=await import('../checks/build-pilot.mjs');
  const page=await buildTalk();a.equal(page,await buildTalk());
  a.match(page,/connect-src 'none'/);a.match(page,/MIT License/);
  a.ok(page.includes('v'+require('../package.json').version));
  a.doesNotMatch(page,/localStorage|sessionStorage|indexedDB|fetch\(|getUserMedia|MediaRecorder|<script src|innerHTML|\/api\/|JarvisCommands|XMLHttpRequest|sendBeacon/);
  const chunks=[...page.matchAll(/<(script|style)>([\s\S]*?)<\/\1>/g)];
  a.equal(chunks.length,6);
  for(const [, ,body] of chunks)a.ok(page.includes("'sha256-"+createHash('sha256').update(body).digest('base64')+"'"));
});
test('A permission denial requires another explicit decision before starting',()=>{
  const x=setup();x.start();x.mics[0].onerror({error:'not-allowed'});
  x.click('mic');a.equal(x.mics.length,1);a.ok(!x.el('consent').hidden);
  x.click('allow');a.equal(x.mics.length,2);
});
test('A dictation with ambiguous fragments is rejected without altering earlier typing',()=>{
  const x=setup();x.input.value='ilk';x.start();
  x.mics[0].onresult({results:[[{transcript:'ikinci'}],[{transcript:'üçüncü'}]]});
  a.equal(x.input.value,'ilk');a.equal(x.control.capturing,false);
});
test('Readout errors do not expose engine details or prevent replay',()=>{
  const x=setup({enabled:true});x.control.reply('Merhaba');
  x.spoken[0].onerror({message:'private details'});a.doesNotMatch(x.el('voice-status').textContent,/private/);
  x.click('play');a.equal(x.spoken.length,2);
  x.control.clear();x.spoken[1].onend();a.equal(x.spoken.length,2);
});
