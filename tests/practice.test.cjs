// Exercise the real practice controller with a fake clock and no speech service.
const {test}=require('node:test');
const a=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const vm=require('node:vm');

function page(language='en',engine=null,recognition=true,signalStart=true,dualClock=false){
  const elements={},timers=new Map(),inputs=[],requests=[];
  let now=0,wallOffset=0;
  class Element{
    children=[];hidden=false;value='';textContent='';
    setAttribute(){}
    remove(){this.removed=true}
    focus(){document.activeElement=this}
    contains(node){return node===this||this.children.includes(node)}
    append(...items){this.children.push(...items)}
    prepend(item){this.children.unshift(item)}
    replaceChildren(){this.children=[]}
    click(){if(!this.disabled)return this.onclick?.()}
  }
  const source=file=>readFileSync(join(__dirname,'../web',file),'utf8');
  for(const [tag,id] of source('talk.html').matchAll(/<[^>]* id="(\w+)"[^>]*>/g)){
    elements[id]=Object.assign(new Element(),{hidden:tag.includes('hidden')});
  }
  elements.practiceMeter.children=[{},{},{}];
  const document={getElementById:id=>elements[id],createElement:()=>new Element(),createTextNode:t=>t};
  const window=new EventTarget();
  const grant=Object.assign(new EventTarget(),{state:'granted'});
  const navigator={onLine:true,permissions:{query:()=>new Promise(resolve=>requests.push(()=>resolve(grant)))}};
  if(recognition)window.SpeechRecognition=class {
    start(){inputs.push(this);if(signalStart)this.onstart()}
    abort(){this.onend()}
  };
  const ctx=vm.createContext({document,window,navigator,Date:{now:()=>now+wallOffset},
    ...(dualClock?{performance:{now:()=>now}}:{}),
    setTimeout(fn,ms){timers.set(fn,now+ms);return fn},clearTimeout(fn){timers.delete(fn)}});
  if(engine){
    window.speechSynthesis=engine;
    ctx.SpeechSynthesisUtterance=window.SpeechSynthesisUtterance=class{};
  }
  for(const file of ['chat','speech','chat-voice','chat-panel','voice-session','practice']){
    vm.runInContext(source(file+'.js'),ctx);
  }
  const app=ctx.JarvisPractice.mount(language,{stopAudio(){}});
  elements.guided.click();
  function advance(ms){
    const end=now+ms;
    while(timers.size){
      const [fn,time]=[...timers].sort((a,b)=>a[1]-b[1])[0];
      if(time>end)break;
      now=time;timers.delete(fn);fn();
    }
    now=end;
  }
  function network(online){
    navigator.onLine=online;
    window.dispatchEvent(new Event(online?'online':'offline'));
  }
  function interrupted(){
    elements.withMic.click();elements.startPractice.click();
    const first=inputs.at(-1);
    first.onresult({results:[[{transcript:language==='tr'?'Güneş enerjisi':'Solar energy'}]]});first.onend();
    advance(2500);inputs.at(-1).onerror({error:'no-speech'});
    elements.typeInstead.click();a.equal(elements.writing.hidden,false);
  }
  function wireDemo(remount=false,realPanel=false){
    // Exercise the demo's key and lifecycle handlers against the mounted practice.
    const events=new EventTarget();
    document.addEventListener=events.addEventListener.bind(events);
    document.documentElement={};
    if(remount)app.dispose();
    else ctx.JarvisPractice={mount:()=>app};
    const panel=ctx.JarvisChatPanel;
    ctx.JarvisChatPanel={...panel,mount:(root,options)=>{
      if(!realPanel)return {stopAudio(){},clear(){},dispose(){}};
      const view=panel.mount(root,options);
      elements.command=view.input;
      return view;
    }};
    vm.runInContext(source('chat-demo.js'),ctx);
    if(remount){elements[language].click();elements.guided.click()}
    return ()=>events.dispatchEvent(Object.assign(new Event('keydown'),{key:'Escape'}));
  }
  return {document,window,wireDemo,shiftWall(ms){wallOffset+=ms},jump(ms){now+=ms},wake(type="focus"){window.dispatchEvent(new Event(type))},grant,e:elements,app,inputs,requests,network,advance,interrupted,timers,navigator};
}

test('A disconnect while checking permission invalidates a grant even after reconnection',async()=>{
  const p=page(),{e}=p;p.interrupted();
  const wait=e.resumeVoice.click();
  p.network(false);p.network(true);
  p.requests[1]();await wait;
  a.ok(e.practiceConsent.hidden);a.ok(!e.writing.hidden);
  a.equal(p.inputs.length,2);a.equal(e.practiceLog.children.length,1);
  a.equal(p.requests.length,2);
  const fresh=e.resumeVoice.click();p.requests[2]();await fresh;
  a.equal(e.practiceConsent.hidden,false);a.equal(p.inputs.length,2);
  e.startPractice.click();a.equal(p.inputs.length,3);
  p.app.stop();
});

test('Offline typing keeps the draft and the original deadline without permission checks',()=>{
  const p=page(),{e}=p;p.interrupted();
  e.typedWords.value='PRIVATE';p.network(false);
  a.equal(e.typedWords.value,'PRIVATE');a.match(e.writingHint.textContent,/offline/i);
  e.typedWords.value='';e.resumeVoice.click();a.equal(p.requests.length,1);
  e.typedWords.value='Give an example';e.sendWords.click();
  e.resumeVoice.click();a.equal(p.requests.length,1);
  e.typedWords.value='PRIVATE';p.advance(57499);a.equal(e.typedWords.value,'PRIVATE');
  p.advance(1);p.network(true);a.equal(e.typedWords.value,'');
  a.ok(e.writing.hidden);a.equal(p.inputs.length,2);a.equal(p.timers.size,0);
});

test('A new offline indication at the end of a permission check keeps the writer open',async()=>{
  const p=page(),{e}=p;p.interrupted();
  const wait=e.resumeVoice.click();p.navigator.onLine=false;p.requests[1]();await wait;
  a.ok(e.practiceConsent.hidden);a.ok(!e.writing.hidden);a.equal(p.inputs.length,2);
  p.app.stop();
});

test('An older grant cannot supersede a second permission check after a network change',async()=>{
  const p=page(),{e}=p;p.interrupted();
  const old=e.resumeVoice.click();p.network(false);p.network(true);
  const current=e.resumeVoice.click();a.equal(p.requests.length,3);
  p.requests[1]();await old;
  a.ok(e.practiceConsent.hidden);a.ok(e.resumeVoice.disabled);
  p.requests[2]();await current;
  a.ok(!e.practiceConsent.hidden);a.equal(p.inputs.length,2);e.cancelPractice.click();
});

test('The silent offline example discards a pending result and allows one local continuation',()=>{
  const p=page(),{e}=p;e.practiceTiming.checked=true;e.simulateOffline.click();p.advance(5500);
  a.match(e.timingText.value,/completed=1\/3 \| turn=2 \| phase=closing[\s\S]+result=offline/);
  a.ok(e.retryTurn.hidden);a.equal(e.practiceLog.children.length,1);
  e.practiceTiming.checked=true;e.typeInstead.click();a.ok(e.resumeVoice.hidden);
  for(const phrase of ['Give an example','Summarize']){
    e.typedWords.value=phrase;e.sendWords.click();
  }
  a.equal(e.practiceLog.children.length,3);a.match(e.timingText.value,/result=complete/);
  a.doesNotMatch(e.timingText.value,/Solar|example|Summarize/);
  a.equal(p.requests.length+p.inputs.length+p.timers.size,0);
});

test('Stopping a silent disconnect example before the pending result cancels all work',()=>{
  const p=page(),{e}=p;e.simulateOffline.click();p.advance(4800);p.app.stop();p.advance(60000);
  a.equal(e.practiceLog.children.length,1);a.ok(e.retryBox.hidden);a.ok(e.writing.hidden);
  a.equal(p.requests.length+p.inputs.length+p.timers.size,0);
});

test('A pending second input lost offline cannot be replayed by reconnect or a late microphone result',()=>{
  const p=page(),{e,inputs}=p;
  e.withMic.click();e.startPractice.click();
  inputs[0].onresult({results:[[{transcript:'Solar energy'}]]});inputs[0].onend();p.advance(2500);
  inputs[1].onresult({results:[[{transcript:'Give an example'}]]});
  p.network(false);e.typeInstead.click();a.ok(!e.writing.hidden);a.ok(e.resumeVoice.disabled);
  e.resumeVoice.click();a.equal(p.requests.length,1);
  e.typedWords.value='PRIVATE';e.typedWords.oninput();
  p.network(true);p.network(true);inputs[1].onend();
  a.equal(e.typedWords.value,'PRIVATE');a.ok(!e.resumeVoice.disabled);a.ok(e.practiceConsent.hidden);
  a.equal(e.practiceLog.children.length,1);a.equal(inputs.length,2);
  p.app.stop();a.equal(e.typedWords.value,'');
});

test('A network event from a previous turn cannot change a stopped or keyboard-only practice',async()=>{
  const p=page(),{e}=p;p.interrupted();const wait=e.resumeVoice.click();
  p.network(false);p.app.stop();p.network(true);p.requests[1]();await wait;
  a.ok(e.practiceConsent.hidden);a.equal(e.writingHint.textContent,'');
  e.simulateNoEnd.click();p.advance(1500);e.writeInstead.click();
  e.typedWords.value='PRIVATE';const hint=e.writingHint.textContent;
  p.network(false);p.network(true);
  a.equal(e.typedWords.value,'PRIVATE');a.ok(e.resumeVoice.hidden);
  a.equal(e.writingHint.textContent,hint);
  p.app.stop();a.equal(p.inputs.length,2);a.equal(p.requests.length,2);
});

async function pendingReturn(){
  const p=page();p.interrupted();
  const wait=p.e.resumeVoice.click();p.requests[1]();await wait;
  a.equal(p.e.practiceConsent.hidden,false);
  return p;
}

for(const loss of ['offline','permission','late offline event','late permission event']){
  test('Mic return offers explicit keyboard-only continuation on '+loss,async()=>{
    const p=await pendingReturn(),{e,grant}=p,stale=e.startPractice.onclick;
    if(loss==='offline')p.network(false);
    if(loss==='permission'){grant.state='denied';grant.dispatchEvent(new Event('change'))}
    if(loss==='late offline event'){p.navigator.onLine=false;stale()}
    if(loss==='late permission event'){grant.state='prompt';stale()}
    a.ok(e.practiceConsent.hidden);a.ok(!e.retryBox.hidden);a.ok(e.retryTurn.hidden);
    a.ok(!e.typeInstead.hidden);a.ok(e.writing.hidden);
    p.network(true);grant.state='granted';grant.dispatchEvent(new Event('change'));stale();
    a.equal(p.inputs.length,2);a.equal(e.practiceLog.children.length,1);
    e.typeInstead.click();a.ok(!e.writing.hidden);a.ok(e.resumeVoice.hidden);
    e.resumeVoice.click();stale();a.equal(p.requests.length,2);
    for(const prompt of ['Give an example','Summarize']){
      e.typedWords.value=prompt;e.sendWords.click();
    }
    a.equal(e.practiceLog.children.length,3);a.equal(p.inputs.length,2);
    a.equal(p.timers.size,0);a.ok(e.writing.hidden);
  });
}

test('Return fallback cannot extend the deadline or restore a cancelled offer',async()=>{
  for(const action of ['expiry','stop','hidden','cancel','writer']){
    const p=await pendingReturn(),{e}=p;
    p.advance(57499);
    if(action==='cancel')e.cancelPractice.click();
    p.network(false);
    if(action==='writer'){e.typeInstead.click();e.typedWords.value='draft'}
    if(action==='hidden')p.app.stop('hidden');
    if(action==='stop')p.app.stop();
    if(action==='expiry'||action==='writer')p.advance(1);
    p.network(true);e.typeInstead.click();e.startPractice.click();
    a.ok(e.retryBox.hidden&&e.writing.hidden&&e.practiceConsent.hidden);
    a.equal(e.typedWords.value,'');a.equal(p.inputs.length,2);a.equal(p.timers.size,0);
  }
});

test('A saved confirmation callback cannot approve a later mic session',async()=>{
  const p=await pendingReturn(),{e}=p,old=e.startPractice.onclick;
  e.cancelPractice.click();e.withMic.click();old();
  a.equal(p.inputs.length,2);a.ok(!e.practiceConsent.hidden);
  e.startPractice.click();a.equal(p.inputs.length,3);p.app.stop();
});

test('Typing during disconnect survives reconnection and a delayed grant',async()=>{
  const p=page(),{e}=p;p.interrupted();
  const wait=e.resumeVoice.click();p.network(false);p.advance(400);
  e.typedWords.value='example';e.typedWords.oninput();
  p.network(true);p.requests[1]();await wait;p.advance(500);
  a.equal(e.typedWords.value,'example');a.equal(p.inputs.length,2);
  a.ok(e.practiceConsent.hidden);a.equal(e.practiceLog.children.length,1);p.app.stop();
});

test('Turkish third turn keeps two replies and rejects stale consent after a disconnect',async()=>{
  const p=page('tr'),{e}=p;
  e.withMic.click();e.startPractice.click();
  for(const phrase of ['Güneş enerjisi','Örnek ver']){
    const mic=p.inputs.at(-1);
    mic.onresult({results:[[{transcript:phrase}]]});mic.onend();p.advance(2500);
  }
  p.inputs[2].onerror({error:'no-speech'});e.typeInstead.click();
  const wait=e.resumeVoice.click();p.requests[1]();await wait;
  const stale=e.startPractice.onclick;
  p.network(false);p.network(false);p.network(true);stale();
  a.match(e.retryInfo.textContent,/Özetle/);a.equal(e.practiceLog.children.length,2);
  e.typeInstead.click();e.typedWords.value='Özetle';e.sendWords.click();stale();
  a.equal(e.practiceLog.children.length,3);a.equal(p.inputs.length,3);a.equal(p.timers.size,0);
});

test('A stable offline hint alone does not cancel an explicitly approved local recognizer',async()=>{
  const p=page(),{e}=p;p.navigator.onLine=false;p.interrupted();
  const wait=e.resumeVoice.click();p.requests[1]();await wait;
  a.equal(p.inputs.length,2);e.startPractice.click();a.equal(p.inputs.length,3);p.app.stop();
});

for(const language of ['tr','en']){
  test('Readout stop failure keeps the visible reply and requires separate recovery in '+language,()=>{
    const lines=[];
    const engine={getVoices:()=>[{lang:language,localService:true}],
      speak:line=>lines.push(line),cancel(){throw Error('PRIVATE')}};
    const p=page(language,engine),{e}=p;
    e.withMic.click();e.practiceRead.checked=true;e.startPractice.click();
    p.inputs[0].onresult({results:[[{transcript:language==='tr'?'Güneş enerjisi':'Solar energy'}]]});
    p.inputs[0].onend();const old=lines[0];old.onstart();
    const row=e.practiceLog.children[0];e.writeInstead.click();
    a.ok(e.withMic.disabled);a.equal(e.practiceLog.children[0],row);
    a.doesNotMatch(e.practiceStatus.textContent,/PRIVATE/);
    old.onstart();old.onend();old.onerror();p.advance(1000);
    e.withMic.click();e.startPractice.click();a.equal(p.inputs.length,1);
    a.ok(!e.retryStop.hidden);e.retryStop.click();a.ok(e.withMic.disabled);
    engine.cancel=()=>{old.onerror();old.onend()};e.retryStop.click();
    a.ok(e.retryStop.hidden);a.ok(!e.withMic.disabled);
    a.equal(p.inputs.length,1);a.equal(lines.length,1);a.equal(e.practiceLog.children[0],row);
    e.withMic.click();a.equal(p.inputs.length,1);e.startPractice.click();
    old.onstart();old.onend();p.advance(800);a.equal(p.inputs.length,2);
    a.equal(lines.length,1);p.app.stop();
  });
}

function betweenTurns(language,index=0){
  const lines=[],engine={getVoices:()=>[{lang:language,localService:true}],
    speak:line=>lines.push(line),cancel(){throw Error('finished audio must not be cancelled')}};
  const p=page(language,engine),{e}=p;
  const phrases=language==='tr'?['Güneş enerjisi','Örnek ver','Özetle']:['Solar energy','Give an example','Summarize'];
  e.practiceTiming.checked=true;e.withMic.click();e.practiceRead.checked=true;e.startPractice.click();
  const read=n=>{
    const mic=p.inputs[n];mic.onresult({results:[[{transcript:phrases[n]}]]});mic.onend();
    lines[n].onstart();
  };
  read(0);
  if(index){lines[0].onend();p.advance(600);read(1)}
  const press=e.writeInstead.onclick;
  lines[index].onend();
  return {...p,lines,press,phrases,read};
}

for(const language of ['tr','en']){
  test('Keyboard choice survives readout completion during the gap in '+language,()=>{
    for(const n of [0,1])for(const ms of [0,300,599]){
      const p=betweenTurns(language,n),{e,lines,press,phrases}=p;
      const row=e.practiceLog.children[0];p.advance(ms);press();press();
      lines[n].onstart();lines[n].onend();lines[n].onerror();p.advance(1000);
      a.equal(p.inputs.length,n+1);a.equal(lines.length,n+1);
      a.equal(e.practiceLog.children[0],row);a.ok(!e.writing.hidden&&e.resumeVoice.hidden);
      for(const phrase of phrases.slice(n+1)){
        e.typedWords.value=phrase;e.sendWords.click();
      }
      a.equal(e.practiceLog.children.length,3);a.equal(p.timers.size,0);
      a.match(e.timingText.value,/completed=3\/3/);
      a.ok(e.timingText.value.includes('keyboard_from='+(n+2)));
      a.doesNotMatch(e.timingText.value,/readout_skipped|Solar energy|Güneş enerjisi/);
    }
  });
}

test('A gap click at the next listening turn or during another reply stays inert',()=>{
  const p=betweenTurns('en'),{e}=p;
  a.ok(!e.writeInstead.hidden);a.match(e.writeInstead.textContent,/typ/i);
  p.advance(600);a.ok(e.writeInstead.hidden);p.press();a.equal(p.inputs.length,2);
  p.read(1);p.press();a.ok(e.writing.hidden);a.ok(!e.writeInstead.hidden);
  p.lines[1].onend();p.press();a.ok(e.writing.hidden);
  e.writeInstead.click();a.ok(!e.writing.hidden);p.app.stop();
});

for(const language of ['tr','en']){
  test('Manual pacing in silent practice waits twice, then accepts typing in '+language,()=>{
    const p=page(language),{e}=p;
    a.ok(!e.waitForChoice.checked);e.waitForChoice.checked=true;e.practiceTiming.checked=true;
    e.simulate.click();p.advance(15000);
    a.equal(e.practiceLog.children.length,1);a.ok(!e.continueTurn.hidden&&!e.writeInstead.hidden);
    const old=e.continueTurn.onclick,lateWrite=e.writeInstead.onclick;
    old();old();p.advance(15000);old();lateWrite();
    a.equal(e.practiceLog.children.length,2);a.ok(!e.continueTurn.hidden&&e.writing.hidden);
    e.writeInstead.click();a.ok(!e.writing.hidden&&e.resumeVoice.hidden);
    e.typedWords.value=language==='tr'?'Özetle':'Summarize';e.sendWords.click();
    a.equal(e.practiceLog.children.length,3);a.match(e.timingText.value,/turn_control=manual/);
    a.match(e.timingText.value,/completed=3\/3/);a.ok(!e.waitForChoice.checked);
    a.equal(p.inputs.length+p.requests.length+p.timers.size,0);
  });
}

function gatedMic(){
  const p=page(),{e}=p;e.waitForChoice.checked=true;e.withMic.click();
  a.match(e.practiceWarning.textContent,/separate mic choice/);
  e.waitForChoice.checked=false;e.startPractice.click();
  p.say=(index,phrase)=>{
    const m=p.inputs[index];m.onresult({results:[[{transcript:phrase}]]});m.onend();p.advance(2600);
  };
  p.say(0,'Solar energy');return p;
}

test('Manual mic consent stays bound to the displayed turn and never auto-reopens',()=>{
  const p=gatedMic(),{e}=p;
  p.advance(12000);a.equal(p.inputs.length,1);
  const next=e.continueTurn.onclick;next();next();a.equal(p.inputs.length,2);
  p.say(1,'Give an example');next();p.advance(12000);a.equal(p.inputs.length,2);
  e.continueTurn.click();p.say(2,'Summarize');a.equal(p.inputs.length,3);
  a.ok(e.continueTurn.hidden&&e.writeInstead.hidden);a.equal(p.timers.size,0);
  e.withMic.click();a.match(e.practiceWarning.textContent,/reopens the mic/);e.cancelPractice.click();
});

test('Manual keyboard handoff before the second mic ignores stale navigation and permission results',async()=>{
  const p=gatedMic(),{e}=p;const stale=e.continueTurn.onclick;
  e.writeInstead.click();e.typedWords.value='Draft';e.typedWords.oninput();
  p.requests[0]();await Promise.resolve();stale();p.network(false);p.network(true);
  a.equal(e.typedWords.value,'Draft');a.equal(p.inputs.length,1);a.ok(e.resumeVoice.hidden);
  p.advance(57400);a.equal(e.typedWords.value,'');a.ok(e.writing.hidden);
});

test('Manual next button cannot restart a stopped, offline, hidden or expired run',()=>{
  for(const event of ['stop','offline','hidden','expired','clear']){
    const p=gatedMic(),{e}=p;const late=e.continueTurn.onclick;
    if(event==='offline')p.network(false);
    else if(event==='expired')p.advance(57400);
    else if(event==='clear')p.app.clear();
    else p.app.stop(event);
    p.network(true);late();a.equal(p.inputs.length,1);a.ok(e.continueTurn.hidden);
    p.app.stop();a.equal(p.timers.size,0);
  }
});

test('A revoked grant blocks the next manual mic even before its change event',async()=>{
  const p=gatedMic(),{e}=p;
  p.requests[0]();await new Promise(r=>setImmediate(r));
  p.grant.state='denied';e.continueTurn.click();
  a.equal(p.inputs.length,1);a.ok(e.continueTurn.hidden);a.ok(!e.typeInstead.hidden);
  e.typeInstead.click();a.ok(!e.writing.hidden);p.app.stop();
});

test('Manual pacing survives an interrupted mic retry without a new time budget',()=>{
  const p=gatedMic(),{e}=p;
  e.continueTurn.click();p.inputs[1].onerror({error:'no-speech'});
  e.retryTurn.click();a.match(e.practiceWarning.textContent,/separate mic choice/);
  e.startPractice.click();p.say(2,'Give an example');p.advance(10000);
  a.equal(p.inputs.length,3);a.ok(!e.continueTurn.hidden);
  e.writeInstead.click();a.ok(!e.writing.hidden);p.advance(44800);
  a.ok(e.writing.hidden);a.equal(p.timers.size,0);
});

test('Manual next refuses a disconnect even if the offline event is delayed',()=>{
  const p=gatedMic(),{e}=p;p.navigator.onLine=false;e.continueTurn.click();
  a.equal(p.inputs.length,1);a.ok(e.continueTurn.hidden);a.ok(!e.typeInstead.hidden);
  p.network(true);a.equal(p.inputs.length,1);p.app.stop();
});

for(const lang of ['tr','en']){
  test('Choice countdown uses the first deadline without changing status in '+lang,()=>{
    const p=page(lang),{e}=p,clock=e.turnTime;
    const label=n=>lang==='tr'?'Kalan süre · '+n+' sn':'Time left · '+n+' s';
    e.waitForChoice.checked=true;e.simulate.click();p.advance(3599);
    a.ok(clock.hidden);p.advance(1);a.ok(!clock.hidden);
    const status=e.practiceStatus.textContent;
    a.equal(clock.textContent,label(57));p.advance(400);
    a.equal(clock.textContent,label(56));a.equal(e.practiceStatus.textContent,status);
    const late=[...p.timers.keys()];
    e.continueTurn.click();a.ok(clock.hidden);p.advance(4000);
    a.equal(clock.textContent,label(52));
    late.at(-1)();a.equal(p.timers.size,2);
    p.advance(51999);a.equal(clock.textContent,label(1));p.advance(1);
    a.ok(clock.hidden);a.equal(clock.textContent,'');a.equal(p.timers.size,0);
    a.equal(p.inputs.length,0);
  });
}
test('Choice countdown stays off in automatic practice and clears on exit',()=>{
  const p=page(),{e}=p;e.simulate.click();p.advance(3800);
  a.ok(e.turnTime.hidden);p.app.stop();
  for(const exit of ['stop','type','hide','offline']){
    const q=gatedMic(),clock=q.e.turnTime;
    a.equal(clock.textContent,'Time left · 58 s');
    const late=[...q.timers.keys()].at(-1);
    if(exit==='type')q.e.writeInstead.click();
    else if(exit==='offline')q.network(false);
    else q.app.stop(exit==='hide'?'hidden':'stopped');
    late();a.ok(clock.hidden);a.equal(clock.textContent,'');
    q.app.stop();a.equal(q.timers.size,0);
  }
});
test('Choice countdown does not reset after retry',()=>{
  const p=gatedMic(),{e}=p;e.continueTurn.click();p.inputs[1].onerror({error:'no-speech'});
  p.advance(5000);e.retryTurn.click();e.startPractice.click();p.say(2,'Give an example');
  a.equal(e.turnTime.textContent,'Time left · 50 s');
  e.writeInstead.click();a.ok(e.turnTime.hidden);p.advance(49800);
  a.ok(e.writing.hidden);a.equal(p.timers.size,0);
});

// Move wall time without delivering the scheduled callbacks, as on resume.
test('Wake countdown callback alone closes an expired choice and leaves a new practice intact',()=>{
  const p=gatedMic(),{e}=p,late=[...p.timers.keys()];
  const next=e.continueTurn.onclick,write=e.writeInstead.onclick;
  p.jump(57400);late.at(-1)();
  a.ok(e.continueTurn.hidden&&e.turnTime.hidden&&e.stopPractice.hidden);
  a.match(e.practiceStatus.textContent,/60-second/);a.equal(p.timers.size,0);
  e.simulate.click();const status=e.practiceStatus.textContent;
  next();write();for(const callback of late)callback();
  a.equal(e.practiceStatus.textContent,status);a.equal(p.inputs.length,1);
  p.advance(12500);a.equal(e.practiceLog.children.length,3);a.equal(p.timers.size,0);
});
test('Wake focus closes a listening mic before delayed events arrive',()=>{
  const p=page(),{e}=p;e.withMic.click();e.startPractice.click();
  const mic=p.inputs[0],late=mic.onresult;
  let aborts=0;mic.abort=()=>{aborts++};
  p.jump(61000);p.wake();p.wake();
  a.equal(aborts,1);a.ok(e.stopPractice.hidden);
  late.call(mic,{results:[[{transcript:'Solar energy'}]]});
  a.equal(e.practiceLog.children.length,0);a.equal(p.timers.size,0);
});
test('Wake pageshow expires an outstanding retry confirmation before timers run',()=>{
  const p=gatedMic(),{e}=p;e.continueTurn.click();
  p.inputs[1].onerror({error:'no-speech'});e.retryTurn.click();
  const approve=e.startPractice.onclick;
  p.jump(60000);p.wake('pageshow');
  a.ok(e.practiceConsent.hidden&&e.retryBox.hidden);a.equal(p.timers.size,0);
  approve();a.equal(p.inputs.length,2);
});
test('Wake before expiry keeps the choice and the first deadline, then clears typed input',()=>{
  const p=gatedMic(),{e}=p;
  p.jump(57399);p.wake();a.ok(!e.continueTurn.hidden);
  e.writeInstead.click();e.typedWords.value='Draft';
  p.jump(1);p.wake();a.ok(e.writing.hidden);a.equal(e.typedWords.value,'');
  a.equal(p.inputs.length,1);a.equal(p.timers.size,0);
});
test('Wake late manual and automatic transitions cannot reopen the mic without a focus event',()=>{
  const p=gatedMic(),next=p.e.continueTurn.onclick;
  p.jump(60000);next();a.equal(p.inputs.length,1);a.equal(p.timers.size,0);
  const q=page(),{e}=q;e.withMic.click();e.startPractice.click();
  q.inputs[0].onresult({results:[[{transcript:'Solar energy'}]]});q.inputs[0].onend();
  q.advance(1900);const auto=[...q.timers.keys()].at(-1);
  q.jump(61000);auto();a.equal(q.inputs.length,1);a.equal(q.timers.size,0);
});

for(const lang of ['tr','en']){
  async function afterHide(){
    const p=page(lang),{e,inputs,requests,document}=p;
    const lines=lang==='tr'?['Güneş enerjisi','Örnek ver','Özetle']:['Solar energy','Give an example','Summarize'];
    function writer(){
      e.withMic.click();e.startPractice.click();
      const mic=inputs.at(-1);
      mic.onresult({results:[[{transcript:lines[0]}]]});mic.onend();
      p.advance(2500);inputs.at(-1).onerror({error:'no-speech'});
      e.typeInstead.click();a.equal(e.writing.hidden,false);
    }
    writer();
    const mic=inputs.at(-1),input=e.typedWords.oninput,submit=e.sendWords.onclick;
    const old=e.resumeVoice.click();
    document.hidden=true;p.app.stop('hidden');document.hidden=false;p.wake();
    a.equal(e.typedWords.value,'');a.ok(e.writing.hidden);a.ok(e.practiceConsent.hidden);
    writer();a.equal(inputs.length,4);
    async function deliver(){
      requests[0]();requests[1]();await old;
      mic.onresult({results:[[{transcript:lines[1]}]]});mic.onerror({error:'not-allowed'});mic.onend();
      input();submit();
      a.equal(inputs.length,4);a.ok(e.practiceConsent.hidden);a.equal(e.practiceLog.children.length,1);
    }
    return {p,e,deliver,lines};
  }
  test(lang+' · retired input must not enable the mic during a new permission check',async()=>{
    const {p,e,deliver}=await afterHide();
    const current=e.resumeVoice.click();a.ok(e.resumeVoice.disabled);
    await deliver();a.ok(e.resumeVoice.disabled);
    e.typedWords.value='new draft';e.typedWords.oninput();p.requests[3]();await current;
    a.ok(e.practiceConsent.hidden);a.equal(e.typedWords.value,'new draft');p.app.stop();
    a.equal(p.timers.size,0);
  });
  test(lang+' · old callbacks cannot erase the offline hint or submit the new draft',async()=>{
    const {p,e,deliver,lines}=await afterHide();
    e.typedWords.value=lines[1];e.typedWords.oninput();p.network(false);
    const hint=e.writingHint.textContent;
    await deliver();a.equal(e.typedWords.value,lines[1]);a.equal(e.writingHint.textContent,hint);
    a.ok(e.resumeVoice.disabled);p.app.stop();a.equal(p.timers.size,0);
  });
  test(lang+' · old microphone events cannot change the current deadline or advance the lesson',async()=>{
    const {p,e,deliver,lines}=await afterHide();
    e.typedWords.value=lines[1];e.typedWords.oninput();
    p.advance(57499);await deliver();a.equal(e.typedWords.value,lines[1]);
    p.advance(1);a.ok(e.writing.hidden);a.equal(e.typedWords.value,'');
    a.equal(p.inputs.length,4);a.equal(p.timers.size,0);
  });
}

for(const lang of ['tr','en']){
  function thirdWriter(){
    const p=page(lang),{e}=p;
    const lines=lang==='tr'?['Güneş enerjisi','Örnek ver','Özetle']:['Solar energy','Give an example','Summarize'];
    e.withMic.click();e.startPractice.click();
    p.inputs[0].onresult({results:[[{transcript:lines[0]}]]});p.inputs[0].onend();
    p.advance(2500);p.inputs[1].onerror({error:'no-speech'});e.typeInstead.click();
    const old={key:e.typedWords.onkeydown,input:e.typedWords.oninput,send:e.sendWords.onclick,
      voice:e.resumeVoice.onclick,grant:e.resumeVoice.click()};
    e.typedWords.value=lines[1];e.typedWords.oninput();e.sendWords.click();
    a.equal(e.practiceLog.children.length,2);
    return {p,e,old,last:lines[2]};
  }
  test(lang+' · retired Enter and late second-turn events leave the third draft alone',async()=>{
    const {p,e,old,last}=thirdWriter();
    e.typedWords.value=last;e.typedWords.oninput();
    let consumed=false;
    old.key({key:'Enter',preventDefault(){consumed=true}});
    old.input();old.send();await old.voice();p.requests[1]();await old.grant;
    a.equal(consumed,false);a.equal(e.typedWords.value,last);a.equal(e.practiceLog.children.length,2);
    a.ok(e.practiceConsent.hidden);a.equal(p.inputs.length,2);a.equal(p.requests.length,2);
    p.advance(57499);a.equal(e.typedWords.value,last);
    p.advance(1);a.equal(e.typedWords.value,'');a.ok(e.writing.hidden);a.equal(p.timers.size,0);
  });
  test(lang+' · composing Enter cannot commit the third turn, plain Enter submits once',async()=>{
    const {p,e,old,last}=thirdWriter();
    e.typedWords.value=last;e.typedWords.oninput();
    for(const flags of [{isComposing:true},{repeat:true},{keyCode:229}]){
      e.typedWords.onkeydown({key:'Enter',...flags,preventDefault(){a.fail('composition consumed')}});
      a.equal(e.practiceLog.children.length,2);a.equal(e.typedWords.value,last);
    }
    p.requests[1]();await old.grant;
    const submit=e.typedWords.onkeydown;
    submit({key:'Enter',preventDefault(){}});submit({key:'Enter',preventDefault(){}});
    a.equal(e.practiceLog.children.length,3);a.equal(p.inputs.length,2);a.equal(p.timers.size,0);
  });
  test(lang+' · a delayed second-turn grant cannot replace third-turn consent',async()=>{
    const {p,e,old}=thirdWriter(),fresh=e.resumeVoice.click();
    old.input();old.send();p.requests[1]();await old.grant;
    a.ok(e.practiceConsent.hidden);a.ok(e.resumeVoice.disabled);
    p.requests[2]();await fresh;a.equal(e.practiceConsent.hidden,false);
    a.equal(p.inputs.length,2);e.cancelPractice.click();a.equal(p.timers.size,0);
  });
  for(const offlineFirst of [true,false]){
    test(lang+' · third-turn correction survives '+(offlineFirst?'offline submit':'later disconnect')+' until edited',async()=>{
      const {p,e,old,last}=thirdWriter();
      const offline=lang==='tr'?/Bağlantı kesildi/:/Offline/;
      const mismatch=lang==='tr'?/İfade eşleşmedi/:/No match/;
      e.typedWords.value='?';e.typedWords.oninput();
      if(offlineFirst)p.network(false);
      e.sendWords.click();
      if(!offlineFirst)p.network(false);
      const hint=()=>e.writingHint.textContent;
      a.match(hint(),offline);a.match(hint(),mismatch);a.ok(e.resumeVoice.disabled);
      p.network(true);p.requests[1]();await old.grant;
      a.doesNotMatch(hint(),offline);a.match(hint(),mismatch);
      a.equal(e.typedWords.value,'?');a.equal(e.practiceLog.children.length,2);
      a.ok(e.practiceConsent.hidden);a.equal(p.inputs.length,2);a.equal(p.requests.length,2);
      p.network(false);e.typedWords.value=last;e.typedWords.oninput();
      a.match(hint(),offline);a.doesNotMatch(hint(),mismatch);
      p.advance(57499);a.equal(e.typedWords.value,last);
      if(offlineFirst){
        e.sendWords.click();a.equal(e.practiceLog.children.length,3);
      }else{
        p.advance(1);a.ok(e.writing.hidden);a.equal(e.practiceLog.children.length,2);
      }
      a.equal(p.inputs.length,2);a.equal(p.timers.size,0);
    });
  }
}

// Sleep advances wall time without running timers. The writer opens at 2500 ms.
for(const lang of ['tr','en'])for(const rollback of [false,true]){
  const label=lang+(rollback?' · permission rollback':'');
  function writer(){
    const p=page(lang,null,true,true,rollback);
    p.interrupted();
    return p;
  }
  function sleep(p,elapsed){
    // No callback runs between the permission request and the response.
    if(rollback){
      p.jump(50000-2500);
      p.shiftWall(-20000);
      p.jump(elapsed-50000);
    }else p.jump(elapsed-2500);
  }
  function pending(){
    const p=writer();
    const wait=p.e.resumeVoice.click();
    return {p,e:p.e,resolve:async()=>{p.requests[1]();await wait}};
  }
  function closed(p,starts){
    const {getEventListeners}=require('node:events');
    a.ok(p.e.practiceConsent.hidden&&p.e.writing.hidden&&p.e.stopPractice.hidden);
    a.equal(p.e.typedWords.value,'');a.equal(p.e.practiceLog.children.length,1);
    a.equal(p.inputs.length,starts);a.equal(p.timers.size,0);
    for(const [target,event] of [[p.window,'online'],[p.window,'offline'],[p.grant,'change']])
      a.equal(getEventListeners(target,event).length,0,event);
  }
  for(const outcome of ['denied','error']){
    for(const elapsed of [59999,60000,60001]){
      test(label+' · '+outcome+' before focus at '+elapsed+' ms respects the writer deadline',async()=>{
        const p=writer(),{e}=p;
        let deliver;
        p.navigator.permissions.query=()=>new Promise((resolve,reject)=>{
          deliver=()=>outcome==='error'?reject(Error('test only')):resolve({state:'denied'});
        });
        const waiting=e.resumeVoice.click(),late=[...p.timers.keys()];
        // A user editing the draft invalidates the pending permission check.
        if(elapsed===60001){e.typedWords.value='draft';e.typedWords.oninput()}
        sleep(p,elapsed);deliver();await waiting;
        if(elapsed<60000){
          a.ok(!e.writing.hidden&&e.practiceConsent.hidden&&!e.resumeVoice.disabled);
          a.match(e.writingHint.textContent,lang==='tr'?/İzin doğrulanamadı/:/Access could not be verified/);
          p.advance(1);
        }
        closed(p,2);p.wake();p.wake('pageshow');
        for(const fn of late)fn();
        closed(p,2);
      });
    }
  }
  test(label+' · grant at 59999 ms requires one explicit turn-two approval and retains 1 ms',async()=>{
    const {p,e,resolve}=pending();sleep(p,59999);await resolve();
    a.equal(e.practiceConsent.hidden,false);a.equal(p.inputs.length,2);
    p.wake();const approve=e.startPractice.onclick;approve();approve();
    a.equal(p.inputs.length,3);
    a.ok(e.practiceStatus.textContent.includes(lang==='tr'?'Örnek ver':'Give an example'));
    p.advance(1);closed(p,3);
  });
  for(const elapsed of [60000,60001]){
    for(const first of ['click','pageshow','timer']){
      test(label+' · late approval at '+elapsed+' ms, '+first+' first preserves the next writer',async()=>{
        const {p,e,resolve}=pending();
        sleep(p,59999);await resolve();
        a.ok(!e.practiceConsent.hidden);a.equal(p.inputs.length,2);
        e.practiceConsent.children=[e.startPractice,e.cancelPractice];
        if(first==='click')e.startPractice.focus();
        if(first==='pageshow')e.guided.focus();
        const approve=e.startPractice.onclick,late=[...p.timers.keys()];
        if(first==='timer')p.advance(elapsed-59999);
        else p.jump(elapsed-59999);
        if(first==='pageshow')p.wake('pageshow');
        approve();approve();closed(p,2);
        a.equal(p.document.activeElement,first==='pageshow'?e.guided:e.practiceStatus);
        a.ok(e.retryBox.hidden);a.equal(e.startPractice.onclick,null);
        a.match(e.practiceStatus.textContent,/60/);
        // Deliver callbacks from the retired dialog while another draft is open.
        p.interrupted();e.typedWords.value='draft';e.typedWords.oninput();
        const status=e.practiceStatus.textContent,focus=p.document.activeElement;
        approve();approve();for(const fn of late)fn();
        p.wake();p.wake('pageshow');p.advance(57499);
        a.equal(e.typedWords.value,'draft');a.equal(p.inputs.length,4);
        a.equal(e.practiceStatus.textContent,status);a.equal(p.document.activeElement,focus);
        a.equal(e.practiceLog.children.length,1);a.ok(!e.writing.hidden&&e.practiceConsent.hidden);
        p.advance(1);closed(p,4);
      });
    }
    for(const first of ['grant','wake']){
      test(label+' · delayed permission at '+elapsed+' ms, '+first+' first',async()=>{
        const {p,resolve}=pending(),late=[...p.timers.keys()];
        sleep(p,elapsed);
        if(first==='wake')p.wake('pageshow');
        await resolve();closed(p,2);
        p.wake();p.wake('pageshow');for(const fn of late)fn();
        p.advance(60000);closed(p,2);
      });
    }
  }
  test(label+' · permission from expired practice cannot change a new draft or deadline',async()=>{
    const {p,e,resolve}=pending();sleep(p,60000);p.wake();closed(p,2);
    p.interrupted();e.typedWords.value='draft';e.typedWords.oninput();
    await resolve();p.wake('pageshow');p.advance(57499);
    a.equal(e.typedWords.value,'draft');a.equal(e.practiceLog.children.length,1);
    a.ok(e.practiceConsent.hidden&&!e.writing.hidden);a.equal(p.inputs.length,4);
    p.advance(1);closed(p,4);
  });
}

for(const lang of ['tr','en']){
  const label=n=>lang==='tr'?'Kalan süre · '+n+' sn':'Time left · '+n+' s';
  test(lang+' · typing countdown keeps the original deadline across drafts and turns',()=>{
    const p=page(lang),{e}=p;p.interrupted();
    const clock=e.writingTime,first=e.practiceStatus.textContent;
    a.equal(clock?.textContent,label(58));a.ok(!clock.hidden&&e.turnTime.hidden);
    const late=[...p.timers.keys()].at(-1);
    e.typedWords.value='draft';e.typedWords.oninput();p.advance(500);
    a.equal(clock.textContent,label(57));a.equal(e.typedWords.value,'draft');
    a.equal(e.practiceStatus.textContent,first);a.equal(p.document.activeElement,e.typedWords);
    e.typedWords.value=lang==='tr'?'Örnek ver':'Give an example';e.sendWords.click();
    late();a.equal(e.practiceLog.children.length,2);a.equal(p.timers.size,2);
    a.equal(clock.textContent,label(57));p.advance(56999);a.equal(clock.textContent,label(1));
    p.advance(1);a.ok(clock.hidden&&e.writing.hidden);a.equal(clock.textContent,'');a.equal(p.timers.size,0);
  });
  test(lang+' · keyboard handoff transfers one timer and refreshes immediately on wake',()=>{
    const p=page(lang),{e}=p;e.waitForChoice.checked=true;e.simulate.click();p.advance(3600);
    const old=e.turnTime.textContent;e.writeInstead.click();
    a.equal(e.writingTime?.textContent,old);a.ok(e.turnTime.hidden);
    p.jump(15000);p.wake('pageshow');p.wake();
    a.equal(e.writingTime.textContent,label(42));a.equal(p.timers.size,2);
    p.app.stop();a.ok(e.writingTime.hidden);a.equal(p.timers.size,0);
  });
}

for(const lang of ['tr','en']){
  const label=n=>lang==='tr'?'Kalan süre · '+n+' sn':'Time left · '+n+' s';
  test(lang+' · retry choice counts down silently and hands the deadline to typing',()=>{
    const p=page(lang),{e}=p;e.simulateBreak.click();p.advance(9600);
    const clock=e.retryTime,info=e.retryInfo.textContent,focus=p.document.activeElement;
    a.equal(clock?.textContent,label(51));a.ok(!clock.hidden&&!e.retryTurn.hidden&&!e.typeInstead.hidden);
    p.advance(400);a.equal(clock.textContent,label(50));a.equal(e.retryInfo.textContent,info);
    a.equal(p.document.activeElement,focus);a.equal(e.practiceLog.children.length,2);
    const late=[...p.timers.keys()];e.typeInstead.click();for(const fn of late)fn();
    a.ok(clock.hidden&&e.retryBox.hidden);a.equal(e.writingTime.textContent,label(50));
    p.advance(49999);a.equal(e.writingTime.textContent,label(1));p.advance(1);
    a.ok(e.writing.hidden);a.equal(p.inputs.length+p.requests.length+p.timers.size,0);
  });
  test(lang+' · keyboard-only retry refreshes on wake and closes before late clicks',()=>{
    const p=page(lang),{e}=p;e.simulateLoss.click();p.advance(5300);
    a.equal(e.retryTime?.textContent,label(55));a.ok(e.retryTurn.hidden&&!e.typeInstead.hidden);
    p.jump(54699);p.wake('pageshow');a.equal(e.retryTime.textContent,label(1));
    p.jump(1);p.wake();e.typeInstead.click();e.retryTurn.click();
    a.ok(e.retryTime.hidden&&e.retryBox.hidden&&e.writing.hidden&&e.practiceConsent.hidden);
    a.equal(e.retryTime.textContent,'');a.equal(p.inputs.length+p.requests.length+p.timers.size,0);
  });
  test(lang+' · consent downgrade restores the retry clock with no fresh time',async()=>{
    const p=page(lang),{e}=p;p.interrupted();
    const wait=e.resumeVoice.click();p.requests[1]();await wait;p.advance(4500);p.network(false);
    a.equal(e.retryTime?.textContent,label(53));a.ok(!e.retryTime.hidden&&e.retryTurn.hidden);
    p.advance(1000);a.equal(e.retryTime.textContent,label(52));p.app.stop();
    a.ok(e.retryTime.hidden);a.equal(p.timers.size,0);a.equal(p.inputs.length,2);
  });
}

for(const lang of ['tr','en']){
  const phrases=lang==='tr'?['Güneş enerjisi','Örnek ver','Özetle']:['Solar energy','Give an example','Summarize'];
  test(lang+' · start offline with the keyboard and finish three replies without audio',()=>{
    const p=page(lang),{e}=p;p.network(false);e.waitForChoice.checked=true;
    e.startTyping.click();
    for(const [i,value] of phrases.entries()){
      a.ok(!e.writing.hidden&&e.resumeVoice.hidden);
      a.equal(p.document.activeElement,e.typedWords);
      a.ok(e.writingLabel.textContent.endsWith(value));
      e.resumeVoice.click();p.advance(10000);
      e.typedWords.value=value;e.sendWords.click();
      a.equal(e.practiceLog.children.length,i+1);
    }
    a.ok(e.writing.hidden);a.equal(p.inputs.length+p.requests.length+p.timers.size,0);
  });
  test(lang+' · correction and repeated start cannot extend the keyboard deadline',()=>{
    const p=page(lang),{e}=p;e.startTyping.click();p.advance(30000);
    e.typedWords.value='?';e.sendWords.click();e.startTyping.click();
    a.equal(e.practiceLog.children.length,0);
    e.typedWords.value=phrases[0];e.sendWords.click();
    p.advance(29999);a.ok(!e.writing.hidden);
    const send=e.sendWords.onclick;p.jump(1);e.typedWords.value=phrases[1];send();
    a.ok(e.writing.hidden);a.equal(e.practiceLog.children.length,1);
    a.equal(p.inputs.length+p.requests.length+p.timers.size,0);
  });
}

for(const lang of ['tr','en']){
  const prompts=lang==='tr'?['Güneş enerjisi','Örnek ver','Özetle']:['Solar energy','Give an example','Summarize'];
  for(const outcome of ['complete','cancel','timeout']){
    test(lang+' · keyboard focus returns to the typing launcher after '+outcome,()=>{
      const p=page(lang),{e}=p;
      e.writing.children=[e.typedWords,e.sendWords];
      e.startTyping.click();
      if(outcome==='complete'){
        for(const line of prompts){e.typedWords.value=line;e.sendWords.click()}
      }else if(outcome==='cancel'){
        e.stopPractice.focus();e.stopPractice.click();
      }else{
        e.sendWords.focus();p.advance(60000);
      }
      a.equal(p.document.activeElement===e.startTyping,true);
      p.document.activeElement.click();
      a.ok(!e.writing.hidden&&p.document.activeElement===e.typedWords);
      a.equal(e.practiceLog.children.length,0);
      a.equal(p.requests.length+p.inputs.length,0);
      p.app.stop();a.equal(p.timers.size,0);
    });
  }
  test(lang+' · expiry respects focus outside the writer and preserves simulation focus',()=>{
    const p=page(lang),{e}=p;e.startTyping.click();e.guided.focus();p.advance(60000);
    a.equal(p.document.activeElement,e.guided);
    e.simulate.click();e.stopPractice.focus();e.stopPractice.click();
    a.equal(p.document.activeElement,e.simulate);
    e.startTyping.click();e.stopPractice.focus();p.document.hidden=true;p.app.stop();
    a.equal(p.document.activeElement,e.stopPractice);
  });
}

for(const lang of ['tr','en']){
  const prompts=lang==='tr'?['Güneş enerjisi','Örnek ver','Özetle']:['Solar energy','Give an example','Summarize'];
  test(lang+' · no recognizer offers typing without starting the clock or requesting access',()=>{
    const p=page(lang,null,false),{e}=p;
    a.ok(e.withMic.disabled&&e.writing.hidden&&e.practiceConsent.hidden);
    a.ok(e.practiceStatus.textContent.includes(e.startTyping.textContent));
    a.ok(p.document.activeElement===e.startTyping);
    p.advance(61000);a.equal(p.timers.size,0);
    e.withMic.onclick();a.ok(e.practiceConsent.hidden);
    e.single.click();e.guided.focus();e.guided.click();
    a.ok(p.document.activeElement===e.startTyping);
    a.equal(p.inputs.length+p.requests.length,0);
  });
  test(lang+' · without recognition the focused button completes and restarts a local lesson',()=>{
    const p=page(lang,null,false),{e}=p;p.network(false);
    e.writing.children=[e.typedWords];p.document.activeElement?.click();
    for(const line of prompts){
      a.ok(!e.writing.hidden&&e.resumeVoice.hidden);
      e.typedWords.value=line;e.sendWords.click();
    }
    a.equal(e.practiceLog.children.length,3);
    a.ok(p.document.activeElement===e.startTyping);
    p.document.activeElement.click();a.equal(e.practiceLog.children.length,0);
    a.ok(!e.writing.hidden);p.app.stop();
    a.equal(p.inputs.length+p.requests.length+p.timers.size,0);
  });
  test(lang+' · supported recognition preserves the mode selector and mic choice',()=>{
    const p=page(lang),{e}=p;e.single.click();e.guided.focus();e.guided.click();
    a.ok(p.document.activeElement===e.guided&&!e.withMic.disabled);
    e.withMic.click();a.ok(!e.practiceConsent.hidden);
    a.equal(p.inputs.length+p.requests.length,0);
  });
}

for(const lang of ['tr','en']){
  const prompts=lang==='tr'?['Güneş enerjisi','Örnek ver','Özetle']:['Solar energy','Give an example','Summarize'];
  test(lang+' · first denial waits for an explicit choice and never reopens voice',async()=>{
    const p=page(lang),{e}=p;e.withMic.click();e.startPractice.click();p.advance(6000);
    const first=p.inputs[0];first.onerror({error:'not-allowed'});
    a.ok(!e.retryBox.hidden&&!e.typeInstead.hidden&&e.retryTurn.hidden&&e.writing.hidden);
    a.ok(e.practiceActions.hidden&&!e.stopPractice.hidden);
    a.equal(p.document.activeElement,e.typeInstead);
    p.requests[0]();await new Promise(r=>setImmediate(r));first.onend();
    p.advance(4000);e.typeInstead.click();
    a.match(e.writingTime.textContent,/50 /);
    for(const line of prompts){
      a.ok(!e.writing.hidden&&e.resumeVoice.hidden);
      e.resumeVoice.click();e.typedWords.value=line;e.sendWords.click();
    }
    a.equal(e.practiceLog.children.length,3);a.equal(p.inputs.length,1);
    a.equal(p.requests.length,1);a.equal(p.timers.size,0);
  });
  test(lang+' · first permission denial expires on wake without processing late actions',async()=>{
    const p=page(lang),{e}=p;e.withMic.click();e.startPractice.click();
    p.grant.state='denied';p.requests[0]();await new Promise(r=>setImmediate(r));
    a.ok(!e.typeInstead.hidden&&e.retryTurn.hidden);
    p.jump(60000);p.wake();e.typeInstead.click();
    a.ok(e.retryBox.hidden&&e.writing.hidden&&!e.practiceActions.hidden);
    a.equal(p.inputs.length,1);a.equal(p.requests.length,1);a.equal(p.timers.size,0);
  });
  test(lang+' · cancelling the first denial discards the offer',()=>{
    const p=page(lang),{e}=p;e.withMic.click();e.startPractice.click();
    p.inputs[0].onerror({error:'not-allowed'});a.ok(!e.stopPractice.hidden);
    e.stopPractice.click();e.typeInstead.click();
    a.ok(e.retryBox.hidden&&e.writing.hidden&&!e.practiceActions.hidden);
    a.equal(p.inputs.length,1);a.equal(p.requests.length,1);a.equal(p.timers.size,0);
  });
}

for(const lang of ['tr','en']){
  const prompts=lang==='tr'?['Güneş enerjisi','Örnek ver','Özetle']:['Solar energy','Give an example','Summarize'];
  const noDevice=p=>{
    a.equal(p.inputs.length,0);a.equal(p.requests.length,0);a.equal(p.timers.size,0);
  };
  for(const [button,code,message] of [
    ['simulateDenial','not-allowed',lang==='tr'?/Simülasyon .*izin reddedildi/:/Simulation .*Permission denied/],
    ['simulateAmbiguous','ambiguous',lang==='tr'?/Simülasyon .*iki ifade/:/Simulation .*Two phrases/],
    ['simulateMismatch','mismatch',lang==='tr'?/Simülasyon .*ifade eşleşmedi/:/Simulation .*Phrase mismatch/],
    ['simulateSilence','no-speech',lang==='tr'?/Simülasyon .*konuşma algılanmadı/:/Simulation .*No speech detected/],
    ['simulateDevice','audio-capture',lang==='tr'?/Simülasyon .*mikrofona erişilemedi/:/Simulation .*microphone unavailable/]
  ]){
    test(lang+' · simulated '+code+' waits for typing and finishes without any recognition API',()=>{
      const p=page(lang,null,false),{e}=p;p.network(false);
      e.practiceTiming.checked=true;e[button].click();p.advance(1000);
      a.match(e.practiceStatus.textContent,message);
      a.match(e.timingText.value,new RegExp('mode=simulation[\\s\\S]+result='+code));
      a.ok(!e.typeInstead.hidden&&e.retryTurn.hidden&&e.writing.hidden);
      a.equal(p.document.activeElement,e.typeInstead);
      p.advance(9000);a.equal(e.practiceLog.children.length,0);
      e.typeInstead.click();a.equal(e.timingText.value,'');a.match(e.writingTime.textContent,/50 /);
      for(const line of prompts){
        a.ok(!e.writing.hidden&&e.resumeVoice.hidden);
        e.typedWords.value=line;e.sendWords.click();
      }
      a.equal(e.practiceLog.children.length,3);noDevice(p);
    });
    test(lang+' · simulated '+code+' respects cancellation before and after the choice appears',()=>{
      for(const ms of [999,1000]){
        const p=page(lang),{e}=p;e[button].click();p.advance(ms);
        e.stopPractice.click();p.advance(61000);e.typeInstead.click();
        a.ok(e.retryBox.hidden&&e.writing.hidden&&!e.practiceActions.hidden);noDevice(p);
      }
    });
    test(lang+' · simulated '+code+' expires at the original deadline before and after switching',()=>{
      for(const typing of [true,false]){
        const p=page(lang),{e}=p;e[button].click();p.advance(10000);
        if(typing)e.typeInstead.click();
        p.advance(49999);a.ok(typing?!e.writing.hidden:!e.retryBox.hidden);
        p.advance(1);e.typeInstead.click();
        a.ok(e.retryBox.hidden&&e.writing.hidden&&!e.practiceActions.hidden);noDevice(p);
      }
    });
  }
}

for(const lang of ['tr','en']){
  const failDevice=()=>{
    const p=page(lang),{e}=p;
    e.withMic.click();e.startPractice.click();p.advance(6000);
    p.inputs[0].onerror({error:'audio-capture'});
    a.match(e.practiceStatus.textContent,lang==='tr'?/Mikrofona erişilemedi/:/Cannot access the microphone/);
    a.ok(!e.typeInstead.hidden&&e.retryTurn.hidden&&e.writing.hidden);
    a.equal(p.document.activeElement,e.typeInstead);
    return p;
  };
  test(lang+' · unavailable input device keeps turn one keyboard-only after explicit choice',async()=>{
    const p=failDevice(),{e}=p;
    p.requests[0]();await new Promise(r=>setImmediate(r));p.inputs[0].onend();
    p.advance(4000);e.typeInstead.click();a.match(e.writingTime.textContent,/50 /);
    const lines=lang==='tr'?['Güneş enerjisi','Örnek ver','Özetle']:['Solar energy','Give an example','Summarize'];
    for(const line of lines){
      a.ok(!e.writing.hidden&&e.resumeVoice.hidden);
      e.typedWords.value=line;e.sendWords.click();
    }
    a.equal(e.practiceLog.children.length,3);a.equal(p.inputs.length,1);
    a.equal(p.requests.length,1);a.equal(p.timers.size,0);
  });
  test(lang+' · unavailable device offer respects cancellation and original deadline',()=>{
    for(const elapsed of [0,59999,60000,60001]){
      const p=failDevice(),{e}=p;
      if(!elapsed)e.stopPractice.click();else p.jump(elapsed-6000);
      e.typeInstead.click();
      a.equal(!e.writing.hidden,elapsed===59999);
      if(elapsed===59999)p.jump(1);
      p.wake();e.typeInstead.click();
      a.ok(e.retryBox.hidden&&e.writing.hidden&&!e.practiceActions.hidden);
      a.equal(e.practiceLog.children.length,0);a.equal(p.inputs.length,1);
      a.equal(p.requests.length,1);a.equal(p.timers.size,0);
    }
  });
}

for(const lang of ['tr','en']){
  test(lang+' · device rehearsal stays silent even with speech available and discards cancelled text',()=>{
    const p=page(lang),{e}=p;
    a.match(e.simulateDevice.textContent,lang==='tr'?/Mikrofon arızası/:/Mic failure/);
    e.simulateDevice.click();p.advance(999);
    a.ok(e.retryBox.hidden);p.advance(1);
    e.typeInstead.click();e.typedWords.value='PRIVATE';
    e.stopPractice.click();p.advance(61000);
    a.equal(e.typedWords.value,'');a.equal(e.practiceLog.children.length,0);
    a.ok(e.writing.hidden&&e.retryBox.hidden&&!e.practiceActions.hidden);
    a.equal(p.inputs.length,0);a.equal(p.requests.length,0);a.equal(p.timers.size,0);
  });
}

for(const lang of ['tr','en']){
  for(const first of ['simulateDevice','simulateDenial']){
    test(lang+' · cancelled '+first+' typing callback cannot accept a new first-turn offer',()=>{
      const p=page(lang),{e}=p;
      e[first].click();p.advance(1000);
      const stale=e.typeInstead.onclick;
      a.equal(typeof stale,'function');
      e.stopPractice.click();p.advance(9000);
      e[first==='simulateDevice'?'simulateDenial':'simulateDevice'].click();p.advance(1000);
      const status=e.practiceStatus.textContent,time=e.retryTime.textContent;
      stale();
      a.ok(!e.retryBox.hidden&&e.writing.hidden);
      a.equal(p.document.activeElement,e.typeInstead);
      a.equal(e.practiceStatus.textContent,status);a.equal(e.retryTime.textContent,time);
      a.equal(e.practiceLog.children.length,0);
      p.advance(49000);stale(); // First session's original deadline.
      a.ok(!e.retryBox.hidden&&e.writing.hidden);
      e.typeInstead.click();a.match(e.writingTime.textContent,/10 /);
      e.typedWords.value='draft';stale();a.equal(e.typedWords.value,'draft');
      p.advance(9999);a.ok(!e.writing.hidden);
      p.advance(1);stale();a.ok(e.writing.hidden&&e.retryBox.hidden);
      a.equal(e.typedWords.value,'');a.equal(e.practiceLog.children.length,0);
      a.equal(p.inputs.length,0);a.equal(p.requests.length,0);a.equal(p.timers.size,0);
    });
  }
}

for(const lang of ['tr','en']){
  for(const previousDemo of [false,true])for(const simulated of [false,true]){
    test(lang+' · '+(previousDemo?'simulation':'mic')+' stale retry cannot '+(simulated?'resume a new simulation':'open a new mic confirmation'),()=>{
      const p=page(lang),{e}=p;
      function interrupt(demo){
        if(demo){e.simulateBreak.click();p.advance(9600)}
        else{
          e.withMic.click();e.startPractice.click();
          const mic=p.inputs.at(-1);
          mic.onresult({results:[[{transcript:lang==='tr'?'Güneş enerjisi':'Solar energy'}]]});mic.onend();
          p.advance(2500);p.inputs.at(-1).onerror({error:'no-speech'});
        }
        a.ok(!e.retryBox.hidden&&!e.retryTurn.hidden);
      }
      interrupt(previousDemo);
      const stale=e.retryTurn.onclick;
      a.equal(typeof stale,'function');p.app.stop();
      interrupt(simulated);
      const time=e.retryTime.textContent,rows=[...e.practiceLog.children];
      const inputs=p.inputs.length,queries=p.requests.length;
      stale();
      a.ok(e.practiceConsent.hidden&&!e.retryBox.hidden&&!e.retryTurn.hidden);
      a.equal(p.document.activeElement,e.retryTurn);a.equal(e.retryTime.textContent,time);
      a.deepEqual(e.practiceLog.children,rows);
      a.equal(p.inputs.length,inputs);a.equal(p.requests.length,queries);
      e.retryTurn.click();stale();
      if(simulated){
        p.advance(5000);a.equal(e.practiceLog.children.length,3);
        a.equal(p.inputs.length,inputs);a.equal(p.requests.length,queries);
      }else{
        a.ok(!e.practiceConsent.hidden&&e.retryBox.hidden);
        a.equal(p.inputs.length,inputs);a.equal(p.requests.length,queries);
        p.advance(57499);a.ok(!e.practiceConsent.hidden);
        e.startPractice.click();stale();a.equal(p.inputs.length,inputs+1);
        p.advance(1);a.ok(e.practiceConsent.hidden&&e.retryBox.hidden);
        a.deepEqual(e.practiceLog.children,rows);
      }
      a.equal(p.timers.size,0);
    });
  }
}

for(const lang of ['tr','en']){
  test(lang+' · stale cancel cannot dismiss a later microphone prompt',()=>{
    const p=page(lang),{e}=p;
    e.withMic.click();const stale=e.cancelPractice.onclick;
    e.cancelPractice.click();e.withMic.click();stale();
    a.ok(!e.practiceConsent.hidden);a.equal(p.document.activeElement,e.cancelPractice);
    e.cancelPractice.click();a.ok(e.practiceConsent.hidden&&!e.practiceActions.hidden);
    a.equal(p.inputs.length+p.requests.length+p.timers.size,0);
  });
  test(lang+' · stale cancel after approval cannot stop active listening',()=>{
    const p=page(lang),{e}=p;
    e.withMic.click();const stale=e.cancelPractice.onclick;
    e.startPractice.click();const mic=p.inputs[0];let aborts=0;
    mic.abort=()=>{aborts++};stale();
    a.equal(aborts,0);a.ok(!e.stopPractice.hidden);
    e.stopPractice.click();a.equal(aborts,1);
    a.equal(p.inputs.length,1);a.equal(p.requests.length,1);a.equal(p.timers.size,0);
  });
  test(lang+' · stale cancel preserves the next draft, history and deadline',()=>{
    const p=page(lang),{e}=p;
    e.withMic.click();const stale=e.cancelPractice.onclick;e.cancelPractice.click();
    e.startTyping.click();
    e.typedWords.value=lang==='tr'?'Güneş enerjisi':'Solar energy';e.sendWords.click();
    a.equal(e.practiceLog.children.length,1);
    const row=e.practiceLog.children[0];
    p.advance(10000);e.typedWords.value='PRIVATE';e.typedWords.oninput();stale();
    a.equal(e.typedWords.value,'PRIVATE');a.equal(p.document.activeElement,e.typedWords);
    a.deepEqual(e.practiceLog.children,[row]);a.match(e.writingTime.textContent,/50 /);
    p.advance(49999);stale();a.ok(!e.writing.hidden);
    p.advance(1);a.ok(e.writing.hidden);a.equal(e.typedWords.value,'');
    a.equal(p.inputs.length+p.requests.length+p.timers.size,0);
  });
}

for(const lang of ['tr','en']){
  for(const end of ['button','escape','deadline']){
    test(lang+' · stale stop preserves the next draft until '+end,()=>{
      const p=page(lang),{e}=p;
      const escape=end==='escape'?p.wireDemo():null;
      if(end==='button'){e.simulateDevice.click();p.advance(1000)}
      else e.startTyping.click();
      const stale=e.stopPractice.onclick;
      a.equal(typeof stale,'function');e.stopPractice.click();
      a.ok(e.stopPractice.hidden);p.advance(5000);
      e.startTyping.click();e.typedWords.value=lang==='tr'?'Güneş enerjisi':'Solar energy';
      e.sendWords.click();a.equal(e.practiceLog.children.length,1);
      const row=e.practiceLog.children[0];
      e.typedWords.value='PRIVATE';e.typedWords.oninput();
      p.advance(10000);stale();
      a.equal(e.typedWords.value,'PRIVATE');a.match(e.writingTime.textContent,/50 /);
      a.equal(p.document.activeElement,e.typedWords);a.deepEqual(e.practiceLog.children,[row]);
      p.advance(49999);stale();a.equal(e.typedWords.value,'PRIVATE');
      if(end==='button')e.stopPractice.click();
      else if(escape)escape();
      else p.advance(1);
      a.ok(e.writing.hidden&&e.stopPractice.hidden&&!e.practiceActions.hidden);
      a.equal(e.typedWords.value,'');a.deepEqual(e.practiceLog.children,[row]);
      a.equal(p.inputs.length+p.requests.length+p.timers.size,0);
    });
  }
}

for(const lang of ['tr','en']){
  const first=lang==='tr'?'Güneş enerjisi':'Solar energy';
  const transition=(p,type,persisted=true)=>
    p.window.dispatchEvent(Object.assign(new Event(type),{persisted}));
  function cleared(p,inputs,queries){
    const {e}=p;
    a.ok(e.practiceConsent.hidden&&e.writing.hidden&&e.stopPractice.hidden&&e.retryBox.hidden);
    a.ok(!e.practiceActions.hidden&&e.practiceLog.hidden);
    a.equal(e.typedWords.value,'');a.equal(e.timingText.value,'');
    a.equal(e.practiceLog.children.length,0);a.equal(p.timers.size,0);
    a.equal(p.inputs.length,inputs);a.equal(p.requests.length,queries);
    for(const [target,event] of [[p.window,'online'],[p.window,'offline'],[p.grant,'change']])
      a.equal(require('node:events').getEventListeners(target,event).length,0,event);
  }
  for(const persisted of [true,false]){
    test(lang+' · pagehide clears written history and draft before pageshow, persisted='+persisted,()=>{
      const p=page(lang),{e}=p;p.wireDemo();
      e.practiceTiming.checked=true;e.startTyping.click();
      e.typedWords.value=first;e.sendWords.click();a.equal(e.practiceLog.children.length,1);
      e.typedWords.value='PRIVATE';e.typedWords.oninput();
      const submit=e.sendWords.onclick,late=[...p.timers.keys()];
      transition(p,'pagehide',persisted);cleared(p,0,0);
      if(!persisted)return;
      p.jump(70000);transition(p,'pageshow');p.wake();cleared(p,0,0);
      e.startTyping.click();e.typedWords.value=first;
      submit();for(const fn of late)fn();
      a.equal(e.practiceLog.children.length,0);a.equal(e.typedWords.value,first);
      a.match(e.writingTime.textContent,/60 /);e.sendWords.click();
      a.equal(e.practiceLog.children.length,1);e.stopPractice.click();
    });
  }
  test(lang+' · pagehide aborts listening once and pageshow ignores delayed results',async()=>{
    const p=page(lang),{e}=p;p.wireDemo();
    e.withMic.click();const approve=e.startPractice.onclick;approve();
    const mic=p.inputs[0],result=mic.onresult,end=mic.onend;
    let aborts=0;mic.abort=()=>{aborts++};
    transition(p,'pagehide');a.equal(aborts,1);cleared(p,1,1);
    transition(p,'pageshow');approve();p.requests[0]();await new Promise(r=>setImmediate(r));
    result.call(mic,{results:[[{transcript:first}]]});end.call(mic);
    p.advance(61000);cleared(p,1,1);a.equal(aborts,1);
    e.withMic.click();a.equal(p.inputs.length,1);e.startPractice.click();
    a.equal(p.inputs.length,2);e.stopPractice.click();
  });
  for(const before of [true,false]){
    test(lang+' · pagehide retires a pending voice return, grant before pageshow='+before,async()=>{
      const p=page(lang),{e}=p;p.wireDemo();p.interrupted();
      const pending=e.resumeVoice.click();a.equal(p.requests.length,2);
      transition(p,'pagehide');cleared(p,2,2);
      const resolve=async()=>{p.requests[0]();p.requests[1]();await pending};
      if(before)await resolve();
      transition(p,'pageshow');cleared(p,2,2);
      e.startTyping.click();e.typedWords.value='NEW';e.typedWords.oninput();
      if(!before)await resolve();
      p.grant.dispatchEvent(new Event('change'));p.wake();
      a.ok(e.practiceConsent.hidden&&!e.writing.hidden);
      a.equal(e.typedWords.value,'NEW');a.equal(p.inputs.length,2);
      transition(p,'pagehide');cleared(p,2,2);
    });
  }
}

for(const from of ['tr','en']){
  const to=from==='tr'?'en':'tr';
  for(const outcome of ['granted','denied','error']){
    for(const draft of [false,true]){
      test(from+' → '+to+' · pending voice return '+outcome+' with draft='+draft,async()=>{
        const p=page(from),{e}=p;
        p.wireDemo(true);p.interrupted();
        let deliver,queries=0;
        p.navigator.permissions.query=()=>new Promise((resolve,reject)=>{
          queries++;
          deliver=()=>outcome==='error'?reject(Error('offline')):resolve(p.grant);
        });
        const pending=e.resumeVoice.click();
        a.equal(typeof deliver,'function');a.ok(e.resumeVoice.disabled);
        const late=[...p.timers.keys()];
        e[to].click();a.equal(p.document.documentElement.lang,to);
        a.ok(e.practice.hidden&&e.practiceConsent.hidden&&e.writing.hidden);
        a.equal(e.practiceLog.children.length,0);a.equal(p.timers.size,0);
        e.guided.click();e.startTyping.click();p.advance(10000);
        const first=to==='tr'?'Güneş enerjisi':'Solar energy';
        if(draft){
          e.typedWords.value=first;e.sendWords.click();a.equal(e.practiceLog.children.length,1);
          e.typedWords.value='PRIVATE';e.typedWords.oninput();
        }
        const rows=[...e.practiceLog.children],hint=e.writingHint.textContent;
        p.grant.state=outcome;p.requests[0]();deliver();await pending;
        for(const fn of late)fn();
        p.grant.dispatchEvent(new Event('change'));p.wake('pageshow');
        a.ok(!e.writing.hidden&&e.practiceConsent.hidden&&e.retryBox.hidden);
        a.equal(p.document.activeElement,e.typedWords);a.equal(e.typedWords.value,draft?'PRIVATE':'');
        a.equal(e.writingHint.textContent,hint);a.deepEqual(e.practiceLog.children,rows);
        a.equal(e.writingTime.textContent,to==='tr'?'Kalan süre · 50 sn':'Time left · 50 s');
        a.equal(require('node:events').getEventListeners(p.grant,'change').length,0);
        p.advance(49999);a.ok(!e.writing.hidden);
        p.advance(1);a.ok(e.writing.hidden);a.equal(e.typedWords.value,'');
        a.equal(queries,1);
        a.equal(p.inputs.length,2);a.equal(p.timers.size,0);
      });
    }
  }
}

for(const from of ['tr','en']){
  const to=from==='tr'?'en':'tr';
  const prepare=()=>{
    const p=page(from),{e}=p;p.wireDemo(true);
    e.startTyping.click();e.typedWords.value=from==='tr'?'Güneş enerjisi':'Solar energy';
    e.sendWords.click();a.equal(e.practiceLog.children.length,1);
    e.typedWords.value='PRIVATE';e.typedWords.oninput();p.advance(6000);
    return p;
  };
  test(from+' · draft language change cancellation keeps focus, history and original deadline',()=>{
    const p=prepare(),{e}=p;
    const row=e.practiceLog.children[0],messages=[];
    p.window.confirm=message=>{messages.push(message);p.jump(4000);return false};
    e[from].click();a.equal(messages.length,0);
    e[to].focus();e[to].click();
    a.equal(p.document.documentElement.lang,from);a.equal(messages.length,1);
    a.match(messages[0],from==='tr'?/İngilizce/:/Turkish/);a.doesNotMatch(messages[0],/PRIVATE/);
    a.equal(p.document.activeElement,e.typedWords);a.equal(e.typedWords.value,'PRIVATE');
    a.deepEqual(e.practiceLog.children,[row]);a.match(e.writingTime.textContent,/50 /);
    p.advance(49999);a.ok(!e.writing.hidden);p.advance(1);
    a.ok(e.writing.hidden);a.equal(e.typedWords.value,'');
    a.equal(p.timers.size+p.requests.length+p.inputs.length,0);
  });
  test(from+' · draft language change approval clears only after the decision',()=>{
    const p=prepare(),{e}=p;let calls=0;
    p.window.confirm=()=>{calls++;a.equal(e.typedWords.value,'PRIVATE');return true};
    e[to].click();a.equal(calls,1);a.equal(p.document.documentElement.lang,to);
    a.ok(e.practice.hidden&&e.writing.hidden);a.equal(e.typedWords.value,'');
    a.equal(e.practiceLog.children.length,0);a.equal(p.timers.size,0);
    e.guided.click();e.startTyping.click();e[from].click();
    a.equal(calls,1);a.equal(p.document.documentElement.lang,from);
    a.equal(p.timers.size+p.requests.length+p.inputs.length,0);
  });
  test(from+' · draft language change cannot pause expiry while confirmation is open',()=>{
    const p=prepare(),{e}=p;
    p.window.confirm=()=>{p.jump(54000);return false};
    e[to].click();a.equal(p.document.documentElement.lang,from);
    a.ok(e.writing.hidden&&!e.practiceActions.hidden);a.equal(e.typedWords.value,'');
    a.equal(p.timers.size+p.requests.length+p.inputs.length,0);
  });
}

for(const from of ['tr','en']){
  const to=from==='tr'?'en':'tr';
  test(from+' · draft language change without a dialog keeps the interrupted voice draft',async()=>{
    const p=page(from),{e}=p;p.wireDemo(true);p.interrupted();
    const pending=e.resumeVoice.click();
    e.typedWords.value='PRIVATE';e.typedWords.oninput();
    e[to].click();p.requests[0]();p.requests[1]();await pending;
    a.equal(p.document.documentElement.lang,from);a.equal(e.typedWords.value,'PRIVATE');
    a.ok(e.practiceConsent.hidden&&!e.writing.hidden);a.equal(e.practiceLog.children.length,1);
    a.equal(p.inputs.length,2);a.equal(p.requests.length,2);
    e.stopPractice.click();a.equal(p.timers.size,0);
  });
}

for(const from of ['tr','en']){
  const to=from==='tr'?'en':'tr';
  function single(){
    const p=page(from);p.wireDemo(true,true);p.e.single.click();
    a.ok(!p.e.manual.hidden);return p;
  }
  test(from+' · single command guard preserves a draft and clears on approval',()=>{
    const p=single(),{e}=p,field=e.command,messages=[];
    field.value='PRIVATE';field.oninput();
    p.window.confirm=text=>{messages.push(text);return messages.length===2};
    e[from].click();a.equal(messages.length,0);
    e[to].focus();e[to].click();
    a.equal(messages.length,1);a.doesNotMatch(messages[0],/PRIVATE/);
    a.match(messages[0],from==='tr'?/İngilizce/:/Turkish/);
    a.equal(p.document.documentElement.lang,from);a.equal(p.document.activeElement,field);
    a.equal(e.command,field);a.equal(field.value,'PRIVATE');
    e[to].click();a.equal(messages.length,2);a.equal(p.document.documentElement.lang,to);
    a.equal(field.value,'');a.equal(e.command.value,'');a.notEqual(e.command,field);
    a.equal(p.inputs.length+p.requests.length+p.timers.size,0);
  });
  test(from+' · single command guard ignores placeholder but protects the same text when typed',()=>{
    const p=single(),{e}=p;
    a.ok(e.command.placeholder);a.equal(e.command.value,'');
    p.window.confirm=()=>a.fail('empty field prompted');
    e[to].click();a.equal(p.document.documentElement.lang,to);
    e.command.value=e.command.placeholder;delete p.window.confirm;
    e[from].click();a.equal(p.document.documentElement.lang,to);
    a.equal(e.command.value,e.command.placeholder);
  });
  test(from+' · single command guard protects the hidden field without leaving practice',()=>{
    const p=single(),{e}=p;
    e.command.value='PRIVATE';e.guided.click();e.startTyping.click();
    let calls=0;p.window.confirm=()=>{calls++;return false};
    e[to].click();a.equal(calls,1);a.equal(e.command.value,'PRIVATE');
    a.ok(!e.writing.hidden);a.equal(p.document.activeElement,e.typedWords);
    e.typedWords.value='DRAFT';e.typedWords.oninput();
    p.window.confirm=text=>{calls++;a.doesNotMatch(text,/PRIVATE|DRAFT/);return true};
    e[to].click();a.equal(calls,2);a.equal(e.typedWords.value,'');a.equal(e.command.value,'');
    a.equal(p.inputs.length+p.requests.length+p.timers.size,0);
  });
}

for(const from of ['tr','en']){
  test(from+' · single command guard retains the command when guided practice expires in the dialog',()=>{
    const p=page(from),{e}=p;p.wireDemo(true,true);
    e.single.click();e.command.value='COMMAND';e.guided.click();
    e.startTyping.click();e.typedWords.value='TEMP';e.typedWords.oninput();
    let prompts=0;
    p.window.confirm=message=>{
      prompts++;a.doesNotMatch(message,/COMMAND|TEMP/);
      p.jump(60000);return false;
    };
    e[from==='tr'?'en':'tr'].click();
    a.equal(prompts,1);a.equal(p.document.documentElement.lang,from);
    a.ok(e.writing.hidden);a.equal(e.typedWords.value,'');
    e.single.click();a.equal(e.command.value,'COMMAND');
    a.equal(p.inputs.length+p.requests.length+p.timers.size,0);
  });
}

for(const from of ['tr','en']){
  const to=from==='tr'?'en':'tr';
  for(const approve of [false,true]){
    for(const mode of ['single','guided','pending','abort-error']){
      test(from+' · language dialog retires speech '+mode+' approve='+approve,async()=>{
        const p=page(from),{e}=p;p.wireDemo(true,true);
        e.single.click();const field=e.command;field.value='PRIVATE';field.oninput();
        function find(el,cls){
          if(el.className===cls)return el;
          for(const child of el.children||[]){
            if(child.removed)continue;
            const match=find(child,cls);if(match)return match;
          }
        }
        if(mode==='single'||mode==='abort-error'){
          find(e.manual,'chat-mic').click();find(e.manual,'chat-allow').click();
        }else{
          e.guided.click();e.withMic.click();e.startPractice.click();
        }
        a.equal(p.inputs.length,1);
        const mic=p.inputs[0],result=mic.onresult,end=mic.onend;
        const deliver=()=>result.call(mic,{results:[[{transcript:from==='tr'?'Güneş enerjisi':'Solar energy'}]]});
        if(mode==='pending')deliver();
        let aborts=0,atPrompt=-1,prompts=0;
        mic.abort=()=>{
          aborts++;
          if(mode==='abort-error')throw Error('mock abort failure');
          end.call(mic);
        };
        p.window.confirm=message=>{
          prompts++;atPrompt=aborts;a.doesNotMatch(message,/PRIVATE/);
          if(mode!=='pending')deliver();
          end.call(mic);return approve;
        };
        e[to].click();a.equal(prompts,1);
        if(approve)e.command.value='NEW';
        deliver();end.call(mic);mic.onerror({error:'not-allowed'});
        for(const resolve of p.requests)resolve();
        await new Promise(r=>setImmediate(r));p.advance(61000);
        a.equal(e.command.value,approve?'NEW':'PRIVATE');
        a.equal(p.document.documentElement.lang,approve?to:from);
        a.equal(e.practiceLog.children.length,0);a.equal(p.inputs.length,1);
        a.equal(atPrompt,1);a.equal(aborts,1);a.equal(p.timers.size,0);
        a.equal(require('node:events').getEventListeners(p.grant,'change').length,0);
      });
    }
  }
}

for(const lang of ['tr','en']){
  const warning=lang==='tr'?/Mikrofonun durumu doğrulanamadı/:/Microphone status could not be verified/;
  const opposite=lang==='tr'?'en':'tr';
  for(const trigger of ['stop','timeout','dialog','success']){
    test(lang+' · microphone status warning on guided '+trigger,async()=>{
      const p=page(lang),{e}=p;p.wireDemo(true,true);
      if(trigger==='dialog')e.command.value='PRIVATE';
      e.withMic.click();e.startPractice.click();
      const mic=p.inputs[0];let aborts=0,dialog;
      mic.abort=()=>{aborts++;if(trigger!=='success')throw Error('SECRET')};
      if(trigger==='timeout')p.advance(18000);
      else if(trigger==='dialog'){
        p.window.confirm=message=>{dialog=message;return false};
        e[opposite].click();a.match(dialog,warning);
      }else e.stopPractice.click();
      a.equal(aborts,1);
      if(trigger==='success'){a.ok(e.captureWarning.hidden);return}
      a.doesNotMatch(e.practiceStatus.textContent,/Mic off|Mikrofon kapalı/i);
      a.ok(!e.captureWarning.hidden);a.match(e.captureWarning.textContent,warning);
      a.doesNotMatch(e.captureWarning.textContent,/SECRET|PRIVATE/);
      mic.onresult({results:[[{transcript:'LATE'}]]});mic.onend();p.requests[0]();
      await new Promise(r=>setImmediate(r));p.advance(61000);
      a.equal(e.practiceLog.children.length,0);a.equal(p.inputs.length,1);
      a.equal(p.timers.size,0);a.equal(e.command.value,trigger==='dialog'?'PRIVATE':'');
      e.startTyping.click();a.ok(!e.writing.hidden&&!e.captureWarning.hidden);
      a.doesNotMatch(e.practiceStatus.textContent,/Mic off|Mikrofon kapalı/i);
      e.stopPractice.click();
    });
  }
  test(lang+' · microphone status warning survives single command language switch',()=>{
    const p=page(lang),{e}=p;p.wireDemo(true,true);e.single.click();
    const find=(node,cls)=>{
      if(node.className===cls)return node;
      for(const child of node.children||[]){
        if(child.removed)continue;
        const match=find(child,cls);if(match)return match;
      }
    };
    e.command.value='PRIVATE';
    find(e.manual,'chat-mic').click();find(e.manual,'chat-allow').click();
    const mic=p.inputs[0];mic.abort=()=>{throw Error('SECRET')};
    let dialog;p.window.confirm=text=>{dialog=text;return true};
    e[opposite].click();a.match(dialog,warning);
    a.equal(p.document.documentElement.lang,opposite);
    a.ok(!e.captureWarning.hidden);
    a.match(e.captureWarning.textContent,lang==='tr'?/Microphone status could not be verified/:/Mikrofonun durumu doğrulanamadı/);
    a.doesNotMatch(e.captureWarning.textContent+dialog,/SECRET|PRIVATE/);
    e.command.value='NEW';mic.onresult({results:[[{transcript:'LATE'}]]});mic.onend();
    a.equal(e.command.value,'NEW');a.equal(p.inputs.length,1);a.equal(p.timers.size,0);
    e.guided.click();a.doesNotMatch(e.practiceStatus.textContent,/Mic off|Mikrofon kapalı/i);
  });
}

for(const lang of ['tr','en']){
  test('Recognition deadline rejects pending speech on late disconnect '+lang,()=>{
    const p=page(lang),{e}=p;
    e.withMic.click();e.startPractice.click();
    const mic=p.inputs[0];
    p.jump(17999);
    mic.onresult({results:[[{transcript:lang==='tr'?'Güneş enerjisi':'Solar energy'}]]});
    p.jump(1);mic.onend();
    a.equal(e.practiceLog.children.length,0);
    a.equal(p.inputs.length,1);
    a.match(e.practiceStatus.textContent,/18/);
    a.equal(e.typeInstead.hidden,false);
  });
}

for(const lang of ['tr','en']){
  const lines=lang==='tr'?['Güneş enerjisi','Örnek ver','Özetle']:['Solar energy','Give an example','Summarize'];
  function begin(signalStart=true){
    const p=page(lang,null,true,signalStart),{e}=p;
    e.withMic.click();e.startPractice.click();
    return p;
  }
  for(const phase of ['opening','listening','closing']){
    test('Turn one timeout '+lang+' '+phase+' keeps the draft and original budget',async()=>{
      const p=begin(phase!=='opening'),{e}=p,mic=p.inputs[0];
      if(phase==='closing')mic.onresult({results:[[{transcript:lines[0]}]]});
      p.advance(17999);a.ok(e.retryBox.hidden);
      p.advance(1);a.match(e.practiceStatus.textContent,/18/);
      a.ok(!e.retryBox.hidden&&!e.typeInstead.hidden&&e.retryTurn.hidden&&e.writing.hidden);
      a.equal(p.document.activeElement,e.typeInstead);
      const accept=e.typeInstead.onclick;
      p.advance(2000);e.typeInstead.click();
      a.match(e.writingTime.textContent,/40 /);
      e.typedWords.value='PRIVATE';accept();p.requests[0]();
      await new Promise(r=>setImmediate(r));
      mic.onresult({results:[[{transcript:lines[0]}]]});mic.onend();
      a.equal(e.typedWords.value,'PRIVATE');a.equal(e.practiceLog.children.length,0);
      for(const line of lines){
        a.ok(!e.writing.hidden&&e.resumeVoice.hidden);
        e.resumeVoice.click();e.typedWords.value=line;e.sendWords.click();
      }
      a.equal(e.practiceLog.children.length,3);
      a.equal(p.inputs.length,1);a.equal(p.requests.length,1);a.equal(p.timers.size,0);
    });
  }
  test('Turn one timeout '+lang+' expires on wake and cannot be reused after cancel',()=>{
    for(const at of [0,59999,60000,60001]){
      const p=begin(),{e}=p;p.advance(18000);
      const accept=e.typeInstead.onclick;a.equal(typeof accept,'function');
      if(at)p.jump(at-18000);else e.stopPractice.click();
      accept();a.equal(!e.writing.hidden,at===59999);
      if(at===59999)p.jump(1);
      p.wake();accept();
      a.ok(e.retryBox.hidden&&e.writing.hidden&&!e.practiceActions.hidden);
      a.equal(p.timers.size,0);a.equal(p.inputs.length,1);
    }
  });
  test('Turn one timeout '+lang+' offline example uses no devices',()=>{
    const p=page(lang,null,false),{e}=p;
    e.simulateTimeout.click();p.advance(17999);a.ok(e.retryBox.hidden);
    p.advance(1);a.match(e.practiceStatus.textContent,/18/);
    a.equal(p.document.activeElement,e.typeInstead);e.typeInstead.click();
    a.match(e.writingTime.textContent,/42 /);
    for(const line of lines){e.typedWords.value=line;e.sendWords.click()}
    a.equal(e.practiceLog.children.length,3);
    a.equal(p.requests.length+p.inputs.length+p.timers.size,0);
  });
}

for(const lang of ['tr','en']){
  const lines=lang==='tr'?['Güneş enerjisi','Örnek ver','Özetle']:['Solar energy','Give an example','Summarize'];
  function silence(event){
    const p=page(lang),{e}=p;
    e.practiceTiming.checked=true;e.withMic.click();e.startPractice.click();p.advance(5000);
    p.inputs[0][event]({error:'no-speech',message:'PRIVATE'});
    return p;
  }
  for(const event of ['onerror','onnomatch','onend']){
    test(lang+' first silence '+event+' waits for typing and ignores retired input',async()=>{
      const p=silence(event),{e}=p;
      a.ok(!e.typeInstead.hidden&&e.retryTurn.hidden&&e.writing.hidden);
      a.equal(p.document.activeElement,e.typeInstead);
      a.match(e.practiceStatus.textContent,lang==='tr'?/Yazıyla devam/:/Continue by typing/);
      a.match(e.timingText.value,/result=no-speech/);
      a.doesNotMatch(e.timingText.value,/PRIVATE/);
      a.match(e.retryTime.textContent,/55 /);
      const accept=e.typeInstead.onclick;
      p.advance(3000);accept();a.match(e.writingTime.textContent,/52 /);
      e.typedWords.value='DRAFT';accept();p.requests[0]();
      await new Promise(r=>setImmediate(r));
      const mic=p.inputs[0];
      mic.onresult({results:[[{transcript:lines[0]}]]});mic.onend();
      a.equal(e.typedWords.value,'DRAFT');a.equal(e.practiceLog.children.length,0);
      for(const line of lines){
        a.ok(e.resumeVoice.hidden&&!e.writing.hidden);
        e.resumeVoice.click();e.typedWords.value=line;e.sendWords.click();
      }
      a.equal(e.practiceLog.children.length,3);a.equal(p.inputs.length,1);
      a.equal(p.requests.length,1);a.equal(p.timers.size,0);
    });
  }
  test(lang+' first silence cancels or expires at the original deadline',()=>{
    for(const at of [0,59999,60000,60001]){
      const p=silence('onerror'),{e}=p,accept=e.typeInstead.onclick;
      a.equal(typeof accept,'function');
      if(at)p.jump(at-5000);else e.stopPractice.click();
      accept();a.equal(!e.writing.hidden,at===59999);
      if(at===59999)p.jump(1);
      p.wake();accept();
      a.ok(e.retryBox.hidden&&e.writing.hidden&&!e.practiceActions.hidden);
      a.equal(p.timers.size,0);a.equal(p.inputs.length,1);
    }
  });
}

for(const lang of ['tr','en'])for(const scenario of ['mismatch','ambiguous batch','ambiguous split']){
  const reason=scenario.split(' ')[0];
  const lines=lang==='tr'?['Güneş enerjisi','Örnek ver','Özetle']:['Solar energy','Give an example','Summarize'];
  function wrong(){
    const p=page(lang),{e}=p;
    e.practiceTiming.checked=true;e.withMic.click();e.startPractice.click();p.advance(5000);
    const mic=p.inputs[0];
    const valid=[{transcript:lines[0]}],other=[{transcript:'PRIVATE VOICE'}];
    if(scenario==='ambiguous batch')mic.onresult({results:[valid,other]});
    else{
      if(scenario==='ambiguous split'){
        mic.onresult({results:[valid]});
        a.equal(e.practiceLog.children.length,0);
        a.ok(e.retryBox.hidden);
      }
      mic.onresult({results:[other]});
    }
    mic.onend();
    a.equal(e.practiceLog.children.length,0);
    return p;
  }
  test(lang+' first '+scenario+' awaits a valid written correction without replaying old speech',async()=>{
    const p=wrong(),{e}=p;
    a.ok(!e.typeInstead.hidden&&e.retryTurn.hidden&&e.writing.hidden);
    a.equal(p.document.activeElement,e.typeInstead);
    a.match(e.practiceStatus.textContent,lang==='tr'?/Yazıyla devam et/:/Continue by typing/);
    a.ok(e.timingText.value.includes('result='+reason));
    a.doesNotMatch(e.timingText.value+e.practiceStatus.textContent+e.retryInfo.textContent,/PRIVATE/);
    a.match(e.retryTime.textContent,/55 /);
    const accept=e.typeInstead.onclick;
    p.advance(3000);accept();a.match(e.writingTime.textContent,/52 /);
    a.equal(e.typedWords.value,'');a.ok(e.writingLabel.textContent.includes(lines[0]));
    e.typedWords.value='PRIVATE DRAFT';e.sendWords.click();
    a.match(e.writingHint.textContent,lang==='tr'?/İfade eşleşmedi/:/No match/);
    accept();p.requests[0]();await new Promise(r=>setImmediate(r));
    p.inputs[0].onresult({results:[[{transcript:lines[0]}]]});p.inputs[0].onend();
    a.equal(e.typedWords.value,'PRIVATE DRAFT');a.equal(e.practiceLog.children.length,0);
    for(const line of lines){
      a.ok(e.resumeVoice.hidden&&!e.writing.hidden);
      e.resumeVoice.click();e.typedWords.value=line;e.sendWords.click();
    }
    a.equal(e.practiceLog.children.length,3);a.equal(p.inputs.length,1);
    a.equal(p.requests.length,1);a.equal(p.timers.size,0);
  });
  test(lang+' first '+scenario+' correction expires on wake and cannot survive cancellation',()=>{
    for(const at of [0,59999,60000,60001]){
      const p=wrong(),{e}=p,accept=e.typeInstead.onclick;
      a.equal(typeof accept,'function');
      if(at)p.jump(at-5000);else e.stopPractice.click();
      accept();a.equal(!e.writing.hidden,at===59999);
      if(at===59999)p.jump(1);
      p.wake();accept();
      a.ok(e.retryBox.hidden&&e.writing.hidden&&!e.practiceActions.hidden);
      a.equal(e.practiceLog.children.length,0);a.equal(p.timers.size,0);a.equal(p.inputs.length,1);
    }
  });
}

const specialCases=['simulateDenial','simulateDevice','simulateTimeout','simulateSilence',
  'simulateMismatch','simulateAmbiguous','simulateBreak','simulateLoss','simulateOffline','simulateOutput'];
test('Special examples keep three main actions outside a closed native disclosure',()=>{
  const html=readFileSync(join(__dirname,'../web/talk.html'),'utf8');
  const group=html.match(/<details id="specialExamples">([\s\S]*?)<\/details>/);
  a.ok(group);
  const buttons=text=>Array.from(text.matchAll(/<button type="button" id="(\w+)"/g),m=>m[1]);
  a.deepEqual(buttons(html.split('<div id="practiceActions">')[1].split(group[0])[0]),['startTyping','simulate','withMic']);
  a.deepEqual(buttons(group[1]),specialCases);
  a.match(group[1],/^\s*<summary id="specialSummary">/);
});
for(const lang of ['tr','en']){
  test(lang+' Special examples reset on mode change and leave the main choices available',()=>{
    const p=page(lang),{e}=p;
    a.match(e.specialSummary.textContent,lang==='tr'?/Özel denemeler/:/Special scenarios/);
    e.specialExamples.open=true;e.single.click();e.guided.click();
    a.equal(e.specialExamples.open,false);a.equal(e.practiceActions.hidden,false);
    a.equal(p.inputs.length+p.requests.length,0);
  });
  for(const id of specialCases)test(lang+' Special examples start and cancel '+id,()=>{
    const p=page(lang),{e}=p;
    e.specialExamples.open=true;e[id].focus();e[id].click();
    a.equal(e.specialExamples.open,false);
    a.equal(p.document.activeElement,e.stopPractice);
    e.stopPractice.click();p.advance(61000);
    a.equal(p.document.activeElement,e.specialSummary);
    a.equal(e.practiceActions.hidden,false);a.equal(e.practiceLog.children.length,0);
    a.equal(p.inputs.length+p.requests.length+p.timers.size,0);
  });
}

for(const lang of ['tr','en']){
  for(const phase of ['active','offer','writing','later','resumed','main','direct','elsewhere']){
    test(lang+' Special cancel focus '+phase,()=>{
      const p=page(lang),{e}=p,escape=p.wireDemo();
      e.writing.children=[e.typedWords,e.sendWords];
      const later=phase==='later'||phase==='resumed';
      e.specialExamples.open=true;
      e[later?'simulateBreak':'simulateMismatch'].click();
      if(later){
        p.advance(9600);a.ok(!e.retryTurn.hidden);
        e.retryTurn.focus();
        if(phase==='resumed')e.retryTurn.click();
      }else if(phase==='offer'||phase==='writing'){
        p.advance(1000);a.equal(p.document.activeElement,e.typeInstead);
        if(phase==='writing'){e.typeInstead.click();a.equal(p.document.activeElement,e.typedWords)}
      }
      if(phase==='elsewhere')e.guided.focus();
      escape();
      if(phase==='main'||phase==='direct'){
        e[phase==='main'?'simulate':'startTyping'].click();escape();
      }
      const target=({main:'simulate',direct:'startTyping',elsewhere:'guided'})[phase]||'specialSummary';
      a.equal(p.document.activeElement,e[target]);
      a.equal(e.specialExamples.open,false);a.ok(!e.practiceActions.hidden);
      p.advance(61000);a.equal(p.document.activeElement,e[target]);
      a.equal(p.inputs.length+p.requests.length+p.timers.size,0);
    });
  }
}

for(const lang of ['tr','en'])for(const id of ['simulateNoStart','simulateNoEnd']){
  for(const phase of ['immediate','waiting','stop button','write button','typing','external']){
    test('Readout cancel focus '+[lang,id,phase].join(' '),()=>{
      const p=page(lang),{e}=p,escape=p.wireDemo();
      e.writing.children=[e.typedWords,e.sendWords];
      e.readoutExamples.open=true;e[id].focus();e[id].click();
      a.equal(e.readoutExamples.open,false);
      a.equal(p.document.activeElement,e.stopPractice);
      if(phase!=='immediate'){
        p.advance(1600);
        a.equal(e.practiceLog.children.length,1);
        a.equal(e.writeInstead.hidden,false);
      }
      if(phase==='typing'){
        e.writeInstead.click();a.equal(p.document.activeElement,e.typedWords);
        e.typedWords.value='PRIVATE';
      }
      if(phase==='write button')e.writeInstead.focus();
      if(phase==='external')e.guided.focus();
      if(phase==='stop button')e.stopPractice.click();else escape();
      const target=phase==='external'?e.guided:e.readoutSummary;
      a.equal(p.document.activeElement,target);
      a.ok(!e.practiceActions.hidden&&e.stopPractice.hidden&&!e.readoutExamples.open);
      a.equal(e.typedWords.value,'');
      p.advance(61000);a.equal(p.document.activeElement,target);
      a.equal(p.inputs.length+p.requests.length+p.timers.size,0);
      e.simulate.click();escape();a.equal(p.document.activeElement,e.simulate);
      e.specialExamples.open=true;e.simulateSilence.click();escape();
      a.equal(p.document.activeElement,e.specialSummary);
    });
  }
}

for(const lang of ['tr','en'])for(const id of ['simulateNoStart','simulateNoEnd']){
  for(const phase of ['waiting','write button','typing','external','wake']){
    test('Readout expiry focus '+[lang,id,phase].join(' '),()=>{
      const p=page(lang),{e}=p;
      e.writing.children=[e.typedWords,e.sendWords];
      e.practiceTiming.checked=true;e.readoutExamples.open=true;e[id].click();
      p.advance(1600);
      a.equal(e.practiceLog.children.length,1);
      if(phase==='typing'){
        e.writeInstead.click();e.typedWords.value='PRIVATE';
      }
      if(phase==='write button')e.writeInstead.focus();
      if(phase==='external')e.guided.focus();
      const before=p.document.activeElement;
      p.advance(59999-1600);
      a.equal(p.document.activeElement,before);a.equal(e.stopPractice.hidden,false);
      if(phase==='wake'){p.jump(2);p.wake('pageshow')}else p.advance(1);
      const target=phase==='external'?e.guided:e.readoutSummary;
      a.equal(p.document.activeElement,target);
      a.ok(e.stopPractice.hidden&&!e.practiceActions.hidden&&!e.readoutExamples.open);
      a.match(e.practiceStatus.textContent,/60/);
      a.match(e.timingText.value,/result=timeout/);
      a.doesNotMatch(e.timingText.value,/PRIVATE/);
      a.equal(e.typedWords.value,'');
      p.wake();p.advance(61000);
      a.equal(p.document.activeElement,target);
      a.equal(p.inputs.length+p.requests.length+p.timers.size,0);
      e.simulate.click();e.stopPractice.click();a.equal(p.document.activeElement,e.simulate);
    });
  }
}

for(const lang of ['tr','en']){
  for(const id of specialCases){
    test(lang+' Special expiry focus '+id,()=>{
      const p=page(lang),{e}=p;
      e.specialExamples.open=true;e[id].click();p.advance(59999);
      a.ok(!e.retryBox.hidden&&!e.typeInstead.hidden);
      const accept=e.typeInstead.onclick;
      a.ok([e.retryTurn,e.typeInstead].includes(p.document.activeElement));
      p.advance(1);
      a.equal(p.document.activeElement,e.specialSummary);
      a.ok(e.retryBox.hidden&&!e.specialExamples.open&&e.stopPractice.hidden);
      a.match(e.practiceStatus.textContent,/60/);
      accept();p.advance(61000);
      a.ok(e.writing.hidden&&!e.practiceActions.hidden);
      a.equal(p.inputs.length+p.requests.length+p.timers.size,0);
      e.simulate.click();e.stopPractice.click();a.equal(p.document.activeElement,e.simulate);
    });
  }
  for(const phase of ['writing','external','wake','late click','stop button','later typing']){
    test(lang+' Special expiry focus '+phase,()=>{
      const p=page(lang),{e}=p;
      e.writing.children=[e.typedWords,e.sendWords];
      const later=phase==='later typing';
      e[later?'simulateBreak':'simulateMismatch'].click();p.advance(10000);
      const accept=e.typeInstead.onclick;
      if(later||phase==='writing'){accept();e.typedWords.value='PRIVATE'}
      if(phase==='external')e.guided.focus();
      if(phase==='stop button')e.stopPractice.focus();
      const before=p.document.activeElement;
      p.advance(49999);a.equal(p.document.activeElement,before);
      if(phase==='wake'){p.jump(2);p.wake('pageshow')}
      else if(phase==='late click'){p.jump(1);accept()}
      else p.advance(1);
      a.equal(p.document.activeElement,phase==='external'?e.guided:e.specialSummary);
      a.ok(e.retryBox.hidden&&e.writing.hidden&&!e.practiceActions.hidden);
      a.equal(e.typedWords.value,'');a.match(e.practiceStatus.textContent,/60/);
      a.equal(p.inputs.length+p.requests.length+p.timers.size,0);
    });
  }
}

for(const lang of ['tr','en'])for(const stage of ['offer','click','writing']){
  test(lang+' · Partial rollback during '+stage+' never adds typing time',()=>{
    const p=page(lang),{e}=p;
    e.simulateMismatch.click();p.advance(20000);
    if(stage==="writing")e.typeInstead.click();
    p.advance(30000);
    const ten=stage==="writing"?e.writingTime.textContent:e.retryTime.textContent;
    a.match(ten, /\b10\b/);
    p.jump(-20000);
    if(stage!=='click')p.wake();
    if(stage==='offer')a.equal(e.retryTime.textContent,ten);
    if(stage!=='writing')e.typeInstead.click();
    a.equal(e.writingTime.textContent,ten);
    p.jump(9999);p.wake('pageshow');a.equal(e.writing.hidden,false);
    p.jump(1);p.wake();a.ok(e.writing.hidden&&e.retryBox.hidden);
    a.equal(p.inputs.length,0);a.equal(p.timers.size,0);
  });
}

for(const lang of ['tr','en'])for(const via of ['initial','retry','return']){
  for(const action of ['cancel','escape','outside']){
    test(lang+' · consent cancellation via '+via+' · '+action,async()=>{
      const p=page(lang,null,true,true,true),{e}=p,escape=p.wireDemo();
      e.practiceConsent.children=[e.startPractice,e.cancelPractice];
      if(via==='initial')e.withMic.click();
      else{
        if(via==='return'){
          p.interrupted();
          const grant=e.resumeVoice.click();
          p.jump(47500);p.shiftWall(-20000);p.jump(9999);
          p.requests[1]();await grant;
        }else{
          e.withMic.click();e.startPractice.click();
          p.inputs[0].onresult({results:[[{transcript:lang==='tr'?'Güneş enerjisi':'Solar energy'}]]});
          p.inputs[0].onend();p.advance(2500);p.inputs[1].onerror({error:'no-speech'});
          e.retryTurn.click();
        }
      }
      a.ok(!e.practiceConsent.hidden);a.equal(p.document.activeElement,e.cancelPractice);
      const cancel=e.cancelPractice.onclick,approve=e.startPractice.onclick;
      const history=[...e.practiceLog.children],late=[...p.timers.keys()];
      a.equal(history.length,via==='initial'?0:1);
      if(action==='outside')e.guided.focus();
      if(action==='escape'){e.startPractice.focus();escape()}else cancel();
      a.equal(p.document.activeElement,action==='outside'?e.guided:e.practiceStatus);
      a.ok(e.practiceConsent.hidden&&e.stopPractice.hidden&&e.retryBox.hidden);
      a.equal(p.timers.size,0);
      const message=e.practiceStatus.textContent;
      cancel();approve();for(const fn of late)fn();
      p.wake('pageshow');p.advance(61000);
      a.equal(e.practiceStatus.textContent,message);
      a.deepEqual(e.practiceLog.children,history);
      a.equal(p.inputs.length,via==='initial'?0:2);
      e.withMic.click();cancel();approve();
      a.ok(!e.practiceConsent.hidden);a.equal(p.document.activeElement,e.cancelPractice);
      e.cancelPractice.click();a.equal(p.timers.size,0);
    });
  }
}

for(const lang of ['tr','en'])for(const turn of [1,2,3]){
  const lines=lang==='tr'?['Güneş enerjisi','Örnek ver','Özetle']:['Solar energy','Give an example','Summarize'];
  for(const action of ['stop','escape','outside'])for(const writing of turn===1?[false]:[false,true]){
    test(lang+' · voice stop focus on turn '+turn+' · '+action+(writing?' handoff':''),()=>{
      const p=page(lang),{e}=p,escape=p.wireDemo();
      e.withMic.click();e.startPractice.click();
      const deliver=(mic,transcript)=>{
        mic.onresult({results:[[{transcript}]]});mic.onend();
      };
      for(let i=1;i<turn;i++){
        deliver(p.inputs.at(-1),lines[i-1]);p.advance(2500);
      }
      a.equal(p.inputs.length,turn);
      const mic=p.inputs.at(-1);
      if(writing){
        mic.onerror({error:'no-speech'});e.typeInstead.click();
        a.ok(!e.writing.hidden);
      }
      const stop=e.stopPractice.onclick;
      const history=[...e.practiceLog.children],late=[...p.timers.keys()];
      a.equal(history.length,turn-1);
      if(action==='outside')e.guided.focus();else e.stopPractice.focus();
      if(action==='stop')stop();else escape();
      a.equal(p.document.activeElement,action==='outside'?e.guided:e.practiceStatus);
      a.match(e.practiceStatus.textContent,lang==='tr'?/Prova durdu/:/Practice stopped/);
      a.ok(e.stopPractice.hidden&&e.practiceConsent.hidden&&!e.practiceActions.hidden);
      a.equal(p.timers.size,0);
      stop();deliver(mic,lines[turn-1]);for(const fn of late)fn();
      p.advance(61000);p.wake('pageshow');
      a.deepEqual(e.practiceLog.children,history);
      a.equal(p.inputs.length,turn);a.equal(p.timers.size,0);
      e.withMic.click();stop();a.ok(!e.practiceConsent.hidden);
      e.cancelPractice.click();
    });
  }
}

// No timers run while the page is suspended. The first reply is already visible.
for(const lang of ['tr','en'])for(const phase of ['listening','retry','writing']){
  function secondTurn(){
    const p=page(lang,null,true,true,true),{e}=p;
    e.withMic.click();e.startPractice.click();
    const mic=p.inputs[0];
    mic.onresult({results:[[{transcript:lang==='tr'?'Güneş enerjisi':'Solar energy'}]]});
    mic.onend();p.advance(2500);
    if(phase!=='listening')p.inputs[1].onerror({error:'no-speech'});
    if(phase==='writing'){
      e.writing.children=[e.typedWords];e.typeInstead.click();
      e.typedWords.value='draft';e.typedWords.oninput();
    }
    a.equal(e.practiceLog.children.length,1);
    a.equal(p.document.activeElement,e[{listening:'stopPractice',retry:'retryTurn',writing:'typedWords'}[phase]]);
    return p;
  }
  for(const event of ['focus','pageshow'])for(const ms of [59999,60000,60001]){
    test(lang+' · voice expiry focus · '+phase+' '+event+' at '+ms,()=>{
      const p=secondTurn(),{e}=p,first=e.practiceLog.children[0],focus=p.document.activeElement;
      const late=[...p.timers.keys()];
      p.jump(ms-2500);p.shiftWall(-20000);p.wake(event);
      if(ms===59999){
        a.equal(p.document.activeElement,focus);a.doesNotMatch(e.practiceStatus.textContent,/60/);
        if(phase==='writing')a.equal(e.typedWords.value,'draft');
        p.jump(1);p.wake(event);
      }
      a.equal(p.document.activeElement,e.practiceStatus);
      a.match(e.practiceStatus.textContent,/60/);
      for(const fn of late)fn();
      p.inputs[1].onend();p.wake();p.wake('pageshow');
      a.deepEqual(e.practiceLog.children,[first]);a.equal(p.inputs.length,2);
      a.equal(e.typedWords.value,'');a.equal(p.timers.size,0);
      a.ok(e.practiceConsent.hidden&&e.retryBox.hidden&&e.stopPractice.hidden&&e.writing.hidden);
      a.equal(p.document.activeElement,e.practiceStatus);
    });
  }
  for(const outside of [false,true]){
    test(lang+' · voice expiry focus · '+phase+' timer outside='+outside,()=>{
      const p=secondTurn(),{e}=p;
      if(outside)e.guided.focus();
      p.advance(57500);
      a.equal(p.document.activeElement,outside?e.guided:e.practiceStatus);
      a.match(e.practiceStatus.textContent,/60/);a.equal(e.practiceLog.children.length,1);
      a.equal(p.timers.size,0);a.equal(p.inputs.length,2);
    });
  }
}

for(const lang of ['tr','en'])for(const completed of [0,1,2]){
  for(const at of [59999,60000,60001,'timer','outside']){
    test(lang+' · direct expiry focus · '+completed+' answers at '+at,()=>{
      const p=page(lang,null,true,true,true),{e}=p;
      e.writing.children=[e.typedWords,e.sendWords];
      e.startTyping.click();
      const lines=lang==='tr'?['Güneş enerjisi','Örnek ver']:['Solar energy','Give an example'];
      for(const line of lines.slice(0,completed)){
        e.typedWords.value=line;e.typedWords.oninput();e.sendWords.click();
      }
      const history=[...e.practiceLog.children],late=[...p.timers.keys()];
      a.equal(history.length,completed);
      e.typedWords.value='draft';e.typedWords.oninput();
      if(at==='outside')e.guided.focus();
      if(at==='timer')p.advance(60000);
      else{
        p.jump(at==='outside'?60001:at);p.wake('pageshow');
        if(at===59999){
          a.equal(p.document.activeElement,e.typedWords);a.equal(e.typedWords.value,'draft');
          p.jump(1);p.wake();
        }
      }
      for(const fn of late)fn();
      p.wake('pageshow');
      a.equal(p.document.activeElement,at==='outside'?e.guided:completed?e.practiceStatus:e.startTyping);
      a.match(e.practiceStatus.textContent,/60/);
      a.deepEqual(e.practiceLog.children,history);
      a.equal(p.timers.size,0);a.equal(p.inputs.length+p.requests.length,0);
      a.equal(e.typedWords.value,'');a.ok(e.writing.hidden&&e.stopPractice.hidden);
    });
  }
}

for(const lang of ['tr','en'])for(const completed of [0,1,2]){
  for(const action of ['stop','escape','send','outside']){
    test(lang+' · direct stop focus · '+completed+' answers via '+action,()=>{
      const p=page(lang,null,true,true,true),{e}=p,escape=p.wireDemo();
      e.writing.children=[e.typedWords,e.sendWords];
      e.startTyping.click();
      const lines=lang==='tr'?['Güneş enerjisi','Örnek ver']:['Solar energy','Give an example'];
      for(const line of lines.slice(0,completed)){
        e.typedWords.value=line;e.typedWords.oninput();e.sendWords.click();
      }
      e.typedWords.value='draft';e.typedWords.oninput();
      const history=[...e.practiceLog.children],late=[...p.timers.keys()],stop=e.stopPractice.onclick;
      a.equal(history.length,completed);
      if(action==='stop')e.stopPractice.focus();
      if(action==='send')e.sendWords.focus();
      if(action==='outside')e.guided.focus();
      if(action==='stop')stop();else escape();
      const target=action==='outside'?e.guided:completed?e.practiceStatus:e.startTyping;
      a.equal(p.document.activeElement,target);
      a.match(e.practiceStatus.textContent,lang==='tr'?/Prova durdu/:/Practice stopped/);
      a.ok(e.writing.hidden&&e.stopPractice.hidden&&!e.practiceActions.hidden);
      a.equal(e.typedWords.value,'');a.equal(p.timers.size,0);
      stop();for(const fn of late)fn();
      p.advance(61000);p.wake('pageshow');
      a.deepEqual(e.practiceLog.children,history);a.equal(p.document.activeElement,target);
      e.startTyping.click();stop();
      a.equal(p.document.activeElement,e.typedWords);a.equal(e.practiceLog.children.length,0);
      a.equal(p.inputs.length+p.requests.length,0);p.app.stop();
    });
  }
}

for(const lang of ['tr','en']){
  for(const [phase,ms,count] of [['empty',0,0],['pause',3800,1],['second',8100,2],['choice',3800,1]]){
    for(const action of ['stop','escape','outside',...(phase==='choice'?['timeout']:[])]){
      test(lang+' · simulation exit focus · '+phase+' via '+action,()=>{
        const p=page(lang,null,true,true,true),{e}=p,escape=p.wireDemo();
        e.waitForChoice.checked=phase==='choice';
        e.simulate.click();p.advance(ms);
        const history=[...e.practiceLog.children],late=[...p.timers.keys()],stop=e.stopPractice.onclick;
        a.equal(history.length,count);
        if(action==='outside')e.guided.focus();
        else if(phase==='choice'&&action!=='stop')e.continueTurn.focus();
        else e.stopPractice.focus();
        if(action==='timeout')p.advance(60000-ms);
        else if(action==='stop')stop();
        else escape();
        const target=action==='outside'?e.guided:count?e.practiceStatus:e.simulate;
        a.equal(p.document.activeElement,target);
        a.match(e.practiceStatus.textContent,action==='timeout'?/60/:lang==='tr'?/Prova durdu/:/Practice stopped/);
        a.ok(e.stopPractice.hidden&&e.continueTurn.hidden&&!e.practiceActions.hidden);
        stop();for(const fn of late)fn();
        p.advance(61000);p.wake('pageshow');
        a.deepEqual(e.practiceLog.children,history);a.equal(p.document.activeElement,target);
        a.equal(p.timers.size+p.inputs.length+p.requests.length,0);
        e.simulate.click();stop();
        a.equal(p.document.activeElement,e.stopPractice);a.equal(e.practiceLog.children.length,0);
        p.app.stop();
      });
    }
  }
}

for(const lang of ['tr','en'])for(const handoff of [false,true]){
  for(const submit of ['typedWords','sendWords'])for(const restart of ['Enter','click']){
    test(lang+' · held Enter · handoff='+handoff+' via '+submit+' then '+restart,()=>{
      const p=page(lang),{e}=p;
      e.writing.children=[e.typedWords,e.sendWords];
      const lines=lang==='tr'?['Güneş enerjisi','Örnek ver','Özetle']:['Solar energy','Give an example','Summarize'];
      if(handoff){
        e.waitForChoice.checked=true;e.simulate.click();p.advance(3800);e.writeInstead.click();
      }else e.startTyping.click();
      const keydown=(target,key,repeat)=>{
        let prevented=false;
        target.onkeydown?.({key,repeat,preventDefault(){prevented=true}});
        return prevented;
      };
      for(const line of lines.slice(handoff?1:0)){
        e.typedWords.value=line;e.typedWords.oninput();e[submit].focus();
        if(!keydown(e[submit],'Enter',false))e[submit].click();
      }
      const launcher=handoff?e.simulate:e.startTyping,history=[...e.practiceLog.children];
      a.equal(history.length,3);a.equal(p.document.activeElement,launcher);
      for(let i=0;i<3;i++)a.ok(keydown(launcher,'Enter',true));
      for(const key of ['Tab',' ','Escape'])a.equal(keydown(launcher,key,true),false);
      a.deepEqual(e.practiceLog.children,history);a.equal(p.timers.size,0);
      if(restart==='Enter')a.equal(keydown(launcher,'Enter',false),false);
      launcher.click();a.equal(e.practiceLog.children.length,0);
      a.equal(p.document.activeElement,handoff?e.stopPractice:e.typedWords);
      a.equal(p.requests.length+p.inputs.length,0);p.app.stop();
    });
  }
}

for(const lang of ['tr','en'])for(const manual of [false,true]){
  for(const exit of ['Enter','Escape','click','early']){
    test(lang+' · held simulation start · manual='+manual+' via '+exit,()=>{
      const p=page(lang),{e}=p,escape=p.wireDemo();
      const key=(key,repeat)=>{
        let prevented=false;
        e.stopPractice.onkeydown?.({key,repeat,preventDefault(){prevented=true}});
        if(key==='Enter'&&!prevented)e.stopPractice.click();
        return prevented;
      };
      e.waitForChoice.checked=manual;e.simulate.focus();e.simulate.click();
      a.equal(p.document.activeElement,e.stopPractice);
      for(const ms of [0,200,300]){
        p.advance(ms);a.ok(key('Enter',true));
        a.ok(!e.stopPractice.hidden);
      }
      for(const other of ['Tab',' ','Escape'])a.equal(key(other,true),false);
      if(exit!=='early'){
        p.advance(600);a.equal(e.practiceLog.children.length,1);
        a.ok(key('Enter',true));
      }
      if(exit==='Escape')escape();
      else if(exit==='click')e.stopPractice.click();
      else a.equal(key('Enter',false),false);
      a.ok(e.stopPractice.hidden);
      a.equal(p.document.activeElement,exit==='early'?e.simulate:e.practiceStatus);
      p.advance(61000);
      a.equal(e.practiceLog.children.length,exit==='early'?0:1);
      a.equal(p.requests.length+p.inputs.length+p.timers.size,0);
    });
  }
}

for(const lang of ['tr','en']){
  test(lang+' · held simulation start · voice stop remains available',()=>{
    const p=page(lang),{e}=p;
    e.simulate.click();e.stopPractice.click();
    e.withMic.click();e.startPractice.click();
    a.equal(p.inputs.length,1);a.equal(p.document.activeElement,e.stopPractice);
    e.stopPractice.onkeydown({key:'Enter',repeat:true,preventDefault(){a.fail('Voice stop blocked')}});
    e.stopPractice.click();
    a.ok(e.stopPractice.hidden);a.equal(p.timers.size,0);
  });
}

for(const lang of ['tr','en']){
  const phrases=lang==='tr'?['Güneş enerjisi','Örnek ver','Özetle']:['Solar energy','Give an example','Summarize'];
  const key=(button,name='Enter',repeat=false)=>{
    let prevented=false;
    button.onkeydown?.({key:name,repeat,preventDefault(){prevented=true}});
    if(name==='Enter'&&!prevented)button.click();
    return prevented;
  };
  for(const via of ['initial','retry','return']){
    for(const action of ['Enter','Escape','click','approve']){
      test(lang+' · consent repeat · '+via+' via '+action,async()=>{
        const p=page(lang),{e}=p,escape=p.wireDemo();
        e.practiceConsent.children=[e.cancelPractice,e.startPractice];
        const say=turn=>{
          const mic=p.inputs.at(-1);
          mic.onresult({results:[[{transcript:phrases[turn]}]]});mic.onend();p.advance(2500);
        };
        if(via==='initial'){
          e.withMic.focus();key(e.withMic);
        }else if(via==='retry'){
          e.withMic.click();e.startPractice.click();say(0);
          p.inputs[1].onerror({error:'no-speech'});key(e.retryTurn);
        }else{
          p.interrupted();const request=e.resumeVoice.click();p.requests[1]();await request;
        }
        const history=[...e.practiceLog.children],count=p.inputs.length,queries=p.requests.length;
        a.equal(history.length,via==='initial'?0:1);
        a.equal(count,via==='initial'?0:2);
        a.equal(p.document.activeElement,e.cancelPractice);
        const target=action==='approve'?e.startPractice:e.cancelPractice;
        a.equal(key(e.cancelPractice,'Tab',true),false);target.focus();
        for(let i=0;i<3;i++){
          key(target,'Enter',true);p.advance(100);
          a.equal(p.inputs.length,count);a.equal(p.requests.length,queries);
          a.equal(p.document.activeElement,target);a.ok(!e.practiceConsent.hidden);
          a.deepEqual(e.practiceLog.children,history);
        }
        if(action==='Escape')escape();
        else if(action==='click')target.click();
        else a.equal(key(target),false);
        a.ok(e.practiceConsent.hidden);
        if(action==='approve'){
          a.equal(p.inputs.length,count+1);
          for(let i=history.length;i<3;i++)say(i);
          a.equal(p.inputs.length,count+3-history.length);
          a.equal(e.practiceLog.children.length,3);
        }else{
          p.advance(61000);a.equal(p.inputs.length,count);
          a.deepEqual(e.practiceLog.children,history);a.equal(p.document.activeElement,e.practiceStatus);
        }
        a.equal(p.timers.size,0);
      });
    }
  }
}

// Model the browser's default button activation after a repeated keydown.
function repeatOn(button){
  button.focus();
  let blocked=false;
  button.onkeydown?.({key:'Enter',repeat:true,preventDefault(){blocked=true}});
  if(!blocked)button.click();
}
test('consent repeat · manual choices require fresh activation',()=>{
  const p=gatedMic(),{e}=p;
  repeatOn(e.continueTurn);a.equal(p.inputs.length,1);
  repeatOn(e.writeInstead);a.ok(e.writing.hidden);
  e.continueTurn.click();a.equal(p.inputs.length,2);
  p.say(1,'Give an example');e.writeInstead.click();
  e.typedWords.value='Summarize';e.typedWords.oninput();
  repeatOn(e.sendWords);a.equal(e.practiceLog.children.length,2);
  a.equal(e.typedWords.value,'Summarize');
  e.sendWords.click();a.equal(e.practiceLog.children.length,3);
  a.equal(p.timers.size,0);
});
test('consent repeat · no implicit entry, retry, handoff or permission query',()=>{
  const p=page(),{e}=p;
  repeatOn(e.withMic);a.ok(e.practiceConsent.hidden);
  e.withMic.click();e.startPractice.click();
  const first=p.inputs[0];
  first.onresult({results:[[{transcript:'Solar energy'}]]});first.onend();p.advance(2500);
  p.inputs[1].onerror({error:'no-speech'});
  repeatOn(e.retryTurn);a.ok(e.practiceConsent.hidden);
  repeatOn(e.typeInstead);a.ok(e.writing.hidden);
  e.typeInstead.click();a.ok(!e.writing.hidden);
  const queries=p.requests.length;
  repeatOn(e.resumeVoice);a.equal(p.requests.length,queries);
  a.equal(p.inputs.length,2);a.equal(e.practiceLog.children.length,1);
  p.app.stop();a.equal(p.timers.size,0);
});
for(const lang of ['tr','en']){
  test(lang+' · consent repeat · held approval never renews original deadline',()=>{
    const p=page(lang),{e}=p;
    e.practiceConsent.children=[e.cancelPractice,e.startPractice];
    e.withMic.click();e.startPractice.click();
    const first=p.inputs[0],phrase=lang==='tr'?'Güneş enerjisi':'Solar energy';
    first.onresult({results:[[{transcript:phrase}]]});first.onend();p.advance(2500);
    p.inputs[1].onerror({error:'no-speech'});e.retryTurn.click();
    const old=e.startPractice.onclick;
    p.advance(57499);repeatOn(e.startPractice);
    a.ok(!e.practiceConsent.hidden);a.equal(p.inputs.length,2);
    p.advance(1);a.ok(e.practiceConsent.hidden);old();
    a.equal(p.inputs.length,2);a.equal(e.practiceLog.children.length,1);
    a.equal(p.timers.size,0);a.equal(p.document.activeElement,e.practiceStatus);
  });
}
