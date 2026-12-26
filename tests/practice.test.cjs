// Exercise the real practice controller with a fake clock and no speech service.
const {test}=require('node:test');
const a=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const vm=require('node:vm');

function page(language='en',engine=null,recognition=true){
  const elements={},timers=new Map(),inputs=[],requests=[];
  let now=0;
  class Element{
    children=[];hidden=false;value='';textContent='';
    setAttribute(){}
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
    start(){inputs.push(this);this.onstart()}
    abort(){this.onend()}
  };
  const ctx=vm.createContext({document,window,navigator,Date:{now:()=>now},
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
  return {document,window,jump(ms){now+=ms},wake(type="focus"){window.dispatchEvent(new Event(type))},grant,e:elements,app,inputs,requests,network,advance,interrupted,timers,navigator};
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
for(const lang of ['tr','en']){
  function pending(){
    const p=page(lang);p.interrupted();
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
      test(lang+' · '+outcome+' before focus at '+elapsed+' ms respects the writer deadline',async()=>{
        const p=page(lang),{e}=p;p.interrupted();
        let deliver;
        p.navigator.permissions.query=()=>new Promise((resolve,reject)=>{
          deliver=()=>outcome==='error'?reject(Error('test only')):resolve({state:'denied'});
        });
        const waiting=e.resumeVoice.click(),late=[...p.timers.keys()];
        // A user editing the draft invalidates the pending permission check.
        if(elapsed===60001){e.typedWords.value='draft';e.typedWords.oninput()}
        p.jump(elapsed-2500);deliver();await waiting;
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
  test(lang+' · grant at 59999 ms requires one explicit turn-two approval and retains 1 ms',async()=>{
    const {p,e,resolve}=pending();p.jump(59999-2500);await resolve();
    a.equal(e.practiceConsent.hidden,false);a.equal(p.inputs.length,2);
    p.wake();const approve=e.startPractice.onclick;approve();approve();
    a.equal(p.inputs.length,3);
    a.ok(e.practiceStatus.textContent.includes(lang==='tr'?'Örnek ver':'Give an example'));
    p.advance(1);closed(p,3);
  });
  for(const elapsed of [60000,60001]){
    for(const first of ['grant','wake']){
      test(lang+' · delayed permission at '+elapsed+' ms, '+first+' first',async()=>{
        const {p,resolve}=pending(),late=[...p.timers.keys()];
        p.jump(elapsed-2500);
        if(first==='wake')p.wake('pageshow');
        await resolve();closed(p,2);
        p.wake();p.wake('pageshow');for(const fn of late)fn();
        p.advance(60000);closed(p,2);
      });
    }
  }
  test(lang+' · permission from expired practice cannot change a new draft or deadline',async()=>{
    const {p,e,resolve}=pending();p.jump(60000-2500);p.wake();closed(p,2);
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
  test(lang+' · simulated first denial waits for typing and finishes without any recognition API',()=>{
    const p=page(lang,null,false),{e}=p;p.network(false);
    e.practiceTiming.checked=true;e.simulateDenial.click();p.advance(1000);
    a.match(e.practiceStatus.textContent,lang==='tr'?/Simülasyon/:/Simulation/);
    a.match(e.timingText.value,/mode=simulation[\s\S]+result=not-allowed/);
    a.ok(!e.typeInstead.hidden&&e.retryTurn.hidden&&e.writing.hidden);
    a.equal(p.document.activeElement,e.typeInstead);
    p.advance(9000);a.equal(e.practiceLog.children.length,0);
    e.typeInstead.click();a.match(e.writingTime.textContent,/50 /);
    for(const line of prompts){
      a.ok(!e.writing.hidden&&e.resumeVoice.hidden);
      e.typedWords.value=line;e.sendWords.click();
    }
    a.equal(e.practiceLog.children.length,3);noDevice(p);
  });
  test(lang+' · simulated denial respects cancellation before and after the choice appears',()=>{
    for(const ms of [999,1000]){
      const p=page(lang),{e}=p;e.simulateDenial.click();p.advance(ms);
      e.stopPractice.click();p.advance(61000);e.typeInstead.click();
      a.ok(e.retryBox.hidden&&e.writing.hidden&&!e.practiceActions.hidden);noDevice(p);
    }
  });
  test(lang+' · simulated denial expires at the original deadline before and after switching',()=>{
    for(const typing of [true,false]){
      const p=page(lang),{e}=p;e.simulateDenial.click();p.advance(10000);
      if(typing)e.typeInstead.click();
      p.advance(49999);a.ok(typing?!e.writing.hidden:!e.retryBox.hidden);
      p.advance(1);e.typeInstead.click();
      a.ok(e.retryBox.hidden&&e.writing.hidden&&!e.practiceActions.hidden);noDevice(p);
    }
  });
}
