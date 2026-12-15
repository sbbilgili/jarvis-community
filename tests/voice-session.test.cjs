const {test}=require('node:test');
const a=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const {create}=require('../web/voice-session.js');
const read=name=>fs.readFileSync(path.join(__dirname,'../web',name+'.js'),'utf8');

function rig(extra={}){
  const inputs=[],outputs=[],states=[],timers=new Map();
  let now=0,allowed=true;
  function source(list,events){
    const device={...events,start(){list.push(device)},stop(){device.cancelled=true;events.fail('late')}};
    return device;
  }
  const session=create({
    listen:events=>source(inputs,events),speak:(text,events)=>source(outputs,{...events,text}),
    answer:(n,words)=>words==='ok'?'answer '+n:null,
    enabled:()=>allowed,change:(...args)=>states.push(args),
    now:()=>now,delay:(fn,ms)=>{timers.set(fn,now+ms);return fn},cancel:fn=>timers.delete(fn),
    ...extra
  });
  return {session,inputs,outputs,states,timers,last:()=>states.at(-1)[0],block:()=>{allowed=false},
    advance(ms,run=true){
      now+=ms;
      if(run)for(const [fn,at] of [...timers])if(at<=now&&timers.delete(fn))fn();
    }};
}
test('Voice practice starts once and waits for each output before reopening, with a three-turn limit',()=>{
  const x=rig();a.equal(x.inputs.length,0);x.session.start();x.session.start();
  for(let i=0;i<3;i++){
    const source=x.inputs[i];source.ready();a.equal(x.last(),'listening');
    source.heard('ok');source.heard('late');source.fail('late');
    a.equal(x.outputs.length,i+1);a.equal(x.inputs.length,i+1);a.equal(x.last(),'speaking');
    const line=x.outputs[i];a.equal(line.text,'answer '+i);line.done();line.done();line.fail('late');
    if(i<2){a.equal(x.inputs.length,i+1);x.advance(600)}
  }
  x.advance(60000);x.session.start();a.equal(x.last(),'complete');
  a.equal(x.inputs.length,3);a.equal(x.timers.size,0);
});
test('Stop invalidates permission, listening, playback and cooldown callbacks even on a synchronous abort',()=>{
  for(const stage of ['opening','listening','speaking','pause']){
    const x=rig();x.session.start();const mic=x.inputs[0];
    if(stage!=='opening')mic.ready();
    if(['speaking','pause'].includes(stage))mic.heard('ok');
    if(stage==='pause')x.outputs[0].done();
    a.equal(x.last(),stage);x.session.stop();x.session.stop();
    mic.ready();mic.heard('ok');x.outputs[0]?.done();x.advance(60000);
    a.equal(x.inputs.length,1);a.equal(x.last(),'stopped');a.equal(x.timers.size,0);
    if(stage==='speaking')a.ok(x.outputs[0].cancelled);
    if(stage==='opening'||stage==='listening')a.ok(mic.cancelled);
  }
});
test('A session deadline covers missing events and delayed timers in every phase',()=>{
  for(const stage of ['opening','speaking','pause','late','early-clock']){
    const x=rig();x.session.start();
    if(stage==='speaking'||stage==='pause')x.inputs[0].heard('ok');
    if(stage==='pause')x.outputs[0].done();
    if(stage==='late'||stage==='early-clock'){
      x.advance(stage==='late'?60001:-1,false);x.inputs[0].heard('ok');
    }else x.advance(60000);
    a.equal(x.last(),'timeout');a.equal(x.inputs.length,1);a.equal(x.timers.size,0);
  }
});
test('Visibility loss blocks even a final response or delayed resume',()=>{
  for(const stage of ['ready','result','reading','pause']){
    const x=rig();x.session.start();
    if(['reading','pause'].includes(stage))x.inputs[0].heard('ok');
    if(stage==='pause')x.outputs[0].done();
    x.block();
    if(stage==='ready')x.inputs[0].ready();
    if(stage==='result')x.inputs[0].heard('ok');
    if(stage==='reading')x.outputs[0].done();
    x.advance(600);a.equal(x.last(),'stopped');a.equal(x.inputs.length,1);
  }
});
test('No retry on permission loss, network loss, playback error or an unexpected phrase',()=>{
  for(const code of ['not-allowed','network','no-speech','playback','mismatch']){
    const x=rig();x.session.start();
    if(code==='playback'){x.inputs[0].heard('ok');x.outputs[0].fail(code)}
    else if(code==='mismatch')x.inputs[0].heard('delete everything');
    else x.inputs[0].fail(code);
    x.advance(60000);a.equal(x.inputs.length,1);a.equal(x.last(),code);
    a.equal(x.timers.size,0);a.doesNotMatch(JSON.stringify(x.states),/delete everything/);
  }
});
test('A broken input, reply or output adapter cannot strand an active session',()=>{
  const broken=()=>{throw Error('internal')};
  for(const name of ['listen','answer','speak']){
    const x=rig({[name]:broken});x.session.start();x.inputs[0]?.heard('ok');
    a.equal(x.last(),'error');a.equal(x.timers.size,0);a.doesNotMatch(JSON.stringify(x.states),/internal/);
  }
});
function recognition(){
  const inputs=[],log=[],context={
    SpeechRecognition:class {
      start(){inputs.push(this);this.onstart()}
      abort(){this.cancelled=true;this.onend()}
    },
    setTimeout:fn=>{context.expire=fn},clearTimeout(){}
  };
  context.window=context;
  vm.runInNewContext(read('speech'),context);
  const session=context.JarvisSpeech.session('tr-TR',()=>{},items=>log.push(items[0]),code=>log.push(code),{waitForEnd:true});
  session.start();
  const mic=inputs[0];const result=()=>mic.onresult({results:[[{transcript:'Güneş enerjisi'}]]});
  return {mic,result,session,log,expire:context.expire};
}
test('Only practice waits for recognition disconnect before delivering the final text',()=>{
  const x=recognition();x.result();a.deepEqual(x.log,[]);x.mic.onend();x.mic.onend();
  a.deepEqual(x.log,['Güneş enerjisi']);
});
test('An undelivered final phrase is discarded on stop, engine failure, timeout or a second final',()=>{
  for(const code of ['stop','not-allowed','timeout','ambiguous']){
    const x=recognition();x.result();
    if(code==='stop')x.session.stop();
    else if(code==='timeout')x.expire();
    else if(code==='ambiguous')x.result();
    else x.mic.onerror({error:code});
    x.mic.onend();a.deepEqual(x.log,code==='stop'?[]:[code]);a.ok(x.mic.cancelled);
  }
});
test('A reconnected input needs a new session and cannot use the previous final result',()=>{
  const previous=rig();previous.session.start();
  const input=previous.inputs[0];input.fail('network');
  previous.session.start();a.equal(previous.inputs.length,1);
  const next=rig();next.session.start();
  input.ready();input.heard('ok');a.equal(previous.outputs.length,0);a.equal(next.outputs.length,0);
  next.inputs[0].heard('ok');a.equal(next.outputs.length,1);
  next.session.stop();a.equal(next.timers.size,0);
});
test('Guided practice shares the local outline and only accepts the prompted intent for this turn',()=>{
  const context={};vm.runInNewContext(read('chat-panel'),context);
  for(const language of ['tr','en']){
    const steps=context.JarvisChatPanel.lesson(language);
    a.equal(steps.length,3);
    for(const step of steps){
      a.ok(step.matches(' '+step.prompt.toLocaleUpperCase(language)+'! '));
      a.ok(step.reply.startsWith(steps[0].prompt));
      for(const other of steps)if(other!==step)a.ok(!step.matches(other.prompt));
      for(const words of ['Onaylıyorum','Delete all tasks','Görev ekle Test','<i>Özetle</i>',null,'a'.repeat(100)])
        a.ok(!step.matches(words));
    }
    a.ok(steps[1].matches(language==='tr'?'Bir örnek ver':'Show an example'));
    a.ok(steps[2].matches(language==='tr'?'Özet':'Summarise'));
  }
});
test('Missing permission or playback never allows a fourth input or a leaked device',()=>{
  const denied=rig({enabled:()=>false});denied.session.start();
  a.equal(denied.inputs.length,0);a.equal(denied.timers.size,0);
  const x=rig();x.session.start();x.inputs[0].heard('ok');x.outputs[0].fail('no-voice');
  x.outputs[0].done();x.advance(700);a.equal(x.inputs.length,1);a.equal(x.last(),'no-voice');
});

test('Timings require explicit opt-in and are unavailable before the terminal event',()=>{
  for(const diagnostics of [undefined,false,1,'yes',true]){
    const x=rig({diagnostics});
    a.equal(x.session.report(),null);x.session.start();
    x.inputs[0].ready();a.equal(x.session.report(),null);
    x.session.stop();a.equal(!!x.session.report(),diagnostics===true);
  }
  const early=rig({diagnostics:true});early.session.stop();early.session.start();
  a.equal(early.session.report(),null);a.equal(early.inputs.length,0);
});
test('Three turns have bounded, immutable relative timings and no prompts or reply bodies',()=>{
  const x=rig({diagnostics:true});x.advance(1700000000000);x.session.start();
  for(let n=0;n<3;n++){
    const mic=x.inputs[n];
    x.advance(20);mic.ready();mic.ready();
    x.advance(100);mic.pending();mic.pending();mic.ready();a.equal(x.last(),'closing');
    a.equal(x.outputs.length,n);
    x.advance(10);mic.heard('ok');mic.pending();x.advance(30);x.outputs[n].done();
    if(n<2)x.advance(600);
  }
  const r=x.session.report();
  a.equal(r.completed,3);a.equal(r.turn,3);a.equal(r.reason,'complete');
  a.equal(r.ms,1680);a.equal(r.steps.length,14);
  a.deepEqual(r.steps.slice(0,5),[
    {turn:1,phase:'opening',ms:0},{turn:1,phase:'listening',ms:20},
    {turn:1,phase:'closing',ms:120},{turn:1,phase:'speaking',ms:130},{turn:1,phase:'pause',ms:160}
  ]);
  a.ok([r,r.steps,...r.steps].every(Object.isFrozen));
  a.doesNotMatch(JSON.stringify(r),/answer|170000000|ok/);
  x.advance(60000);x.session.stop();a.equal(x.session.report(),r);
});
test('A third-turn recognition timeout distinguishes mic startup, listening and missing end',()=>{
  for(const stage of ['opening','listening','closing']){
    const x=rig({diagnostics:true});x.session.start();
    for(let n=0;n<2;n++){
      x.inputs[n].heard('ok');x.outputs[n].done();x.advance(600);
    }
    const mic=x.inputs[2];
    if(stage!=='opening')mic.ready();
    if(stage==='closing')mic.pending();
    x.advance(18000);mic.fail('timeout');
    const r=x.session.report();
    a.equal(r.turn,3);a.equal(r.completed,2);a.equal(r.phase,stage);
    a.equal(r.reason,'input-timeout');a.equal(r.ms,19200);
    mic.heard('ok');mic.pending();mic.ready();x.advance(60000);
    a.equal(x.outputs.length,2);a.equal(x.inputs.length,3);
    a.equal(x.session.report(),r);a.equal(x.timers.size,0);
  }
});
test('Overall deadline takes precedence over delayed input and never marks unfinished output complete',()=>{
  for(const phase of ['closing','speaking','pause']){
    const x=rig({diagnostics:true});x.session.start();
    x.inputs[0].pending();
    if(phase!=='closing')x.inputs[0].heard('ok');
    if(phase==='pause')x.outputs[0].done();
    x.advance(64000,false);
    if(phase==='closing')x.inputs[0].fail('timeout');
    else if(phase==='speaking')x.outputs[0].done();
    else x.advance(0);
    const r=x.session.report();
    a.equal(r.ms,60000);a.equal(r.turn,1);a.equal(r.phase,phase);
    a.equal(r.completed,phase==='pause'?1:0);a.equal(r.reason,'timeout');
    a.equal(x.inputs.length,1);a.equal(x.timers.size,0);
  }
});
test('Unknown, spoofed and sensitive error values cannot become status or report data',()=>{
  for(const code of ['complete','speaking','opening','hidden','constructor','user secret',{message:'user secret'},null]){
    const x=rig({diagnostics:true});x.session.start();x.inputs[0].fail(code);
    a.equal(x.last(),'error');a.equal(x.session.report().reason,'error');
    a.equal(x.session.report().completed,0);a.equal(x.timers.size,0);
  }
  const x=rig({diagnostics:true});x.session.start();x.inputs[0].heard('user secret');
  a.equal(x.session.report().reason,'mismatch');a.doesNotMatch(JSON.stringify(x.session.report()),/secret/);
});
test('Visibility, connection, user stop and permission loss stay distinct and never restart input',()=>{
  for(const reason of ['permission-lost','offline','hidden','stopped','anything else']){
    const x=rig({diagnostics:true});x.session.start();
    const mic=x.inputs[0];mic.ready();mic.pending();x.session.stop(reason);
    const r=x.session.report();a.equal(r.phase,'closing');
    a.equal(r.reason,reason==='anything else'?'stopped':reason);
    mic.heard('ok');mic.fail('network');x.session.start();
    a.equal(x.inputs.length,1);a.ok(mic.cancelled);a.equal(x.session.report(),r);
  }
});
test('An invalid clock stops a timed session without exposing non-finite or wall time values',()=>{
  for(const ms of [NaN,Infinity,-50]){
    const x=rig({diagnostics:true});x.session.start();x.advance(ms,false);x.inputs[0].ready();
    a.equal(x.last(),'timeout');a.equal(x.session.report().ms,0);a.ok(x.inputs[0].cancelled);
  }
});
test('The recognition adapter reports only an empty pending signal while a final waits for disconnect',()=>{
  const ctx={SpeechRecognition:class {start(){ctx.mic=this}abort(){this.onend()}},setTimeout(){},clearTimeout(){}};
  ctx.window=ctx;vm.runInNewContext(read('speech'),ctx);
  for(const waitForEnd of [true,false]){
    const events=[];
    const s=ctx.JarvisSpeech.session('tr-TR',()=>events.push('start'),()=>events.push('received'),
      code=>events.push(code),{waitForEnd,onPending:(...args)=>events.push(args)});
    s.start();ctx.mic.onstart();
    ctx.mic.onresult({results:[[{transcript:'private'}]]});
    ctx.mic.onstart();
    a.deepEqual(events,waitForEnd?['start',[]]:['start','received']);
    s.stop();ctx.mic.onend();
    a.deepEqual(events,waitForEnd?['start',[]]:['start','received']);
  }
});
