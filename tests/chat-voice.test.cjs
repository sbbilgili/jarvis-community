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
  replaceChildren(...items){this.children=items}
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
  a.equal(chunks.length,8);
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

function failedReadout(options={}){
  const x=setup({enabled:true,...options});
  x.context.speechSynthesis.cancel=()=>{throw Error('PRIVATE ENGINE MESSAGE')};
  x.input.value='Private draft';
  x.control.reply('A long reply. '.repeat(45));
  return x;
}

test('Failed readout cancellation blocks dictation and keeps the current draft',()=>{
  const x=failedReadout();x.start();
  a.equal(x.mics.length,0);a.ok(x.el('consent').hidden);a.ok(x.el('mic').disabled);
  a.equal(x.control.capturing,false);a.equal(x.input.value,'Private draft');
  a.match(x.el('voice-status').textContent,/durdur/i);
  a.doesNotMatch(x.el('voice-status').textContent,/PRIVATE/);
});

test('Failed interruption invalidates earlier dictation consent',()=>{
  const x=setup({enabled:true});
  x.start();x.hear('Example');x.mics[0].onend();
  x.control.reply('One');x.context.speechSynthesis.cancel=()=>{throw Error()};
  x.click('mic');a.equal(x.mics.length,1);
  x.context.speechSynthesis.cancel=()=>{};
  x.click('retry-stop');a.equal(x.spoken.length,1);a.equal(x.mics.length,1);
  x.click('mic');a.ok(!x.el('consent').hidden);a.equal(x.mics.length,1);
  x.click('allow');a.equal(x.mics.length,2);
});

test('Late start, end and error cannot restart audio or submit text after stop failure',()=>{
  const x=failedReadout({language:'en'}),old=x.spoken[0];
  x.click('play');old.onstart();old.onend();old.onerror();
  x.control.busy(true);x.control.busy(false);x.control.reply('New reply');
  a.equal(x.spoken.length,1);a.equal(x.mics.length,0);a.equal(x.input.value,'Private draft');
  a.match(x.el('retry-stop').textContent,/retry/i);a.ok(!x.el('auto').checked);
  x.click('retry-stop');a.equal(x.spoken.length,1);a.ok(x.el('mic').disabled);
  x.context.speechSynthesis.cancel=()=>{old.onend();old.onerror()};
  x.click('retry-stop');a.equal(x.spoken.length,1);a.ok(!x.el('mic').disabled);
  x.click('play');a.equal(x.spoken[1].text,'New reply');
  old.onend();old.onstart();old.onerror();a.equal(x.spoken.length,2);
});

test('An incoming reply cannot speak over a readout whose cancellation failed',()=>{
  const x=failedReadout();x.control.reply('Next');
  a.equal(x.spoken.length,1);a.ok(x.el('mic').disabled);
  x.control.clear();a.ok(!x.el('retry-stop').hidden);a.equal(x.input.value,'Private draft');
  x.context.speechSynthesis.cancel=()=>{};x.click('retry-stop');
  a.ok(x.el('play').hidden);a.equal(x.mics.length,0);
});

test('A repeated recovery click never replays audio, even across visibility changes',()=>{
  const x=failedReadout();x.click('play');
  const retry=x.el('retry-stop').onclick;
  let calls=0;x.context.speechSynthesis.cancel=()=>{calls++};
  x.context.document.hidden=true;retry();a.equal(calls,0);
  x.context.document.hidden=false;retry();retry();
  a.equal(calls,1);a.equal(x.mics.length,0);a.equal(x.spoken.length,1);
  a.ok(x.el('retry-stop').hidden);a.ok(x.input.focused);
});

test('A new chat in the same page cannot bypass pending stop by switching language',()=>{
  const x=failedReadout();x.click('play');x.control.dispose();
  const root=new Element();
  const next=x.context.JarvisChatVoice.attach(root,{language:'en',input:new Element(),autoRead:true,onCapture(){}});
  next.reply('Example');a.equal(x.spoken.length,1);a.ok(root.find('chat-mic').disabled);
  a.match(root.find('chat-voice-status').textContent,/Could not stop/);
  x.context.speechSynthesis.cancel=()=>{};root.find('chat-retry-stop').click();
  a.ok(!root.find('chat-mic').disabled);a.equal(x.mics.length,0);a.equal(x.spoken.length,1);
});

// Use the real panel, conversation model and audio controls with an in-memory
// provider. Its promises share the model's realm to control microtask order.
function providerPanel(language){
  const x=setup({language}),root=new Element(),queue=[];
  Object.assign(x.context,{AbortController,queue});
  for(const file of ['chat.js','chat-panel.js'])
    vm.runInContext(readFileSync(join(__dirname,'../web',file),'utf8'),x.context,{filename:file});
  const respond=vm.runInContext('(payload,signal)=>new Promise((resolve,reject)=>queue.push({payload,signal,resolve,reject}))',x.context);
  const panel=x.context.JarvisChatPanel.mount(root,{language,respond,voice:x.context.JarvisChatVoice,autoRead:true});
  const el=key=>root.find('chat-'+key);
  const send=question=>{
    panel.input.value=question;
    return el('form').onsubmit({preventDefault(){}});
  };
  return {...x,queue,panel,el,send};
}
for(const lang of ['tr','en']){
  test('Provider handoff ignores a cleared success before rendering in '+lang,async()=>{
    const x=providerPanel(lang),old=x.send('First');
    x.queue[0].resolve('Old answer');
    await Promise.resolve(); // model settled, panel continuation still queued
    x.el('reset').click();
    const next=x.send('Second');
    await old;
    a.equal(x.spoken.length,0);a.equal(x.mics.length,0);
    a.equal(x.panel.input.value,'Second');a.ok(x.panel.input.disabled);
    a.equal(x.el('log').children.length,0);a.ok(x.el('play').hidden);
    a.equal(x.queue[1].payload.history,undefined);
    x.queue[1].resolve('Current answer');await next;
    a.deepEqual(x.spoken.map(u=>u.text),['Current answer']);
    a.equal(x.el('log').children.length,2);a.equal(x.mics.length,0);
  });
}
test('Provider handoff ignores a cleared error before the next render',async()=>{
  const x=providerPanel('en'),old=x.send('First');
  x.queue[0].reject({status:429});await Promise.resolve();
  x.panel.clear();const next=x.send('Second');
  await old;a.ok(x.panel.input.disabled);a.match(x.el('status').textContent,/Waiting/);
  x.queue[1].resolve('Valid');await next;a.equal(x.spoken.length,1);
});
test('Provider handoff cannot expose a cleared answer through replay or erase a draft',async()=>{
  const x=providerPanel('tr');x.el('auto').checked=false;
  const old=x.send('First');x.queue[0].resolve('Old answer');await Promise.resolve();
  x.el('reset').click();x.panel.input.value='New draft';await old;
  a.equal(x.panel.input.value,'New draft');a.ok(x.el('play').hidden);
  x.el('play').click();a.equal(x.spoken.length+x.mics.length,0);
});
test('Provider handoff discards a response arriving after abort during a newer request',async()=>{
  const x=providerPanel('en'),old=x.send('First');x.el('reset').click();
  a.ok(x.queue[0].signal.aborted);
  const next=x.send('New');x.queue[0].resolve('Stale');await old;
  a.equal(x.spoken.length+x.mics.length,0);a.equal(x.panel.input.value,'New');
  x.queue[1].resolve('Valid');await next;a.equal(x.spoken.length,1);
});
test('Provider handoff does not play an answer if focus clears the panel during render',async()=>{
  const x=providerPanel('en');
  x.el('log').focus=()=>x.panel.clear();
  const pending=x.send('Question');x.queue[0].resolve('Old answer');await pending;
  a.equal(x.el('log').children.length,0);
  a.equal(x.spoken.length+x.mics.length,0);a.ok(x.el('play').hidden);
});

for(const lang of ['tr','en']){
  test('Conversation stop needs a new press to restart listening or playback '+lang,async()=>{
    const x=providerPanel(lang);
    function press(name,repeat=false){
      let blocked=false;
      x.el('panel').onkeydown({key:'Enter',repeat,target:{tagName:'BUTTON'},preventDefault(){blocked=true}});
      if(!blocked)x.el(name).click();
    }
    press('mic');press('allow',true);a.equal(x.mics.length,0);
    press('allow');a.equal(x.mics.length,1);
    press('mic');press('mic',true);a.equal(x.mics.length,1);
    a.ok(x.mics[0].aborted);
    press('mic');a.equal(x.mics.length,2);
    x.hear('stale',x.mics[0]);a.equal(x.panel.input.value,'');
    x.hear('follow-up');a.equal(x.panel.input.value,'follow-up');
    a.equal(x.queue.length,0);
    const pending=x.send('follow-up');x.queue[0].resolve('local reply');await pending;
    press('play');press('play',true);a.equal(x.spoken.length,1);
    press('play');a.equal(x.spoken.length,2);
    x.el('panel').onkeydown({key:'Enter',repeat:true,target:{tagName:'TEXTAREA'},preventDefault(){a.fail('typing blocked')}});
  });
}
