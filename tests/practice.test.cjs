// Exercise the real practice controller with a fake clock and no speech service.
const {test}=require('node:test');
const a=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const vm=require('node:vm');

function page(){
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
  window.SpeechRecognition=class {
    start(){inputs.push(this);this.onstart()}
    abort(){this.onend()}
  };
  const ctx=vm.createContext({document,window,navigator,Date:{now:()=>now},
    setTimeout(fn,ms){timers.set(fn,now+ms);return fn},clearTimeout(fn){timers.delete(fn)}});
  for(const file of ['chat','speech','chat-panel','voice-session','practice']){
    vm.runInContext(source(file+'.js'),ctx);
  }
  const app=ctx.JarvisPractice.mount('en',{stopAudio(){}});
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
    inputs[0].onresult({results:[[{transcript:'Solar energy'}]]});inputs[0].onend();
    advance(2500);inputs[1].onerror({error:'no-speech'});
    elements.typeInstead.click();a.equal(elements.writing.hidden,false);
  }
  return {e:elements,app,inputs,requests,network,advance,interrupted,timers,navigator};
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
