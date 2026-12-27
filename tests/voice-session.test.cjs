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
  const options={
    listen:events=>source(inputs,events),speak:(text,events)=>source(outputs,{...events,text}),
    answer:(n,words)=>words==='ok'?'answer '+n:null,
    enabled:()=>allowed,change:(...args)=>states.push(args),
    now:()=>now,delay:(fn,ms)=>{timers.set(fn,now+ms);return fn},cancel:fn=>timers.delete(fn),
    ...extra
  };
  const session=create(options);
  return {session,options,inputs,outputs,states,timers,last:()=>states.at(-1)[0],block:()=>{allowed=false},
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

function interrupted(turn=2,code='no-speech'){
  const x=rig({diagnostics:true});
  x.session.start();
  for(let n=0;n<turn;n++){
    x.inputs[n].heard('ok');x.outputs[n].done();x.advance(600);
  }
  const mic=x.inputs.at(-1);
  mic.ready();
  if(code==='mismatch')mic.heard('PRIVATE');
  else if(code==='stop')x.session.stop();
  else {if(code==='timeout')mic.pending();mic.fail(code)}
  return x;
}

test('Only recoverable input failures after a completed turn allow a retry',()=>{
  for(const code of ['no-speech','mismatch','ambiguous','timeout']){
    a.equal(interrupted(0,code).session.retry(),null);
    for(const turn of [1,2]){
      const x=interrupted(turn,code);
      a.equal(x.session.retry().turn,turn);
      a.equal(x.session.report().completed,turn);
      a.equal(x.timers.size,0);a.equal(x.inputs.length,turn+1);
      a.doesNotMatch(JSON.stringify(x.session.report()),/PRIVATE/);
    }
  }
  for(const code of ['stop','unsupported','not-allowed','service-not-allowed','language-not-supported',
    'network','audio-capture','unknown','playback','no-voice','other']){
    a.equal(interrupted(2,code).session.retry(),null);
  }
  const x=rig();x.session.start();x.inputs[0].heard('ok');x.outputs[0].done();x.advance(600);
  x.inputs[1].heard('ok');x.outputs[1].fail('no-speech');a.equal(x.session.retry(),null);
});
test('One fresh run at turn two ignores old results, finishes in order and reports separate timings',()=>{
  const x=interrupted(1,'mismatch'),ticket=x.session.retry(),old=x.inputs[1];
  x.advance(9000);a.equal(ticket.remaining(),50400);
  const next=ticket.create(x.options);
  a.equal(ticket.create(x.options),null);a.equal(x.inputs.length,2);
  next.start();next.start();old.heard('ok');old.fail('network');x.outputs[0].done();
  a.equal(x.inputs.length,3);a.equal(x.outputs.length,1);a.equal(x.last(),'opening');
  x.inputs[2].heard('ok');x.outputs[1].done();x.advance(600);
  x.inputs[3].heard('ok');x.outputs[2].done();
  a.deepEqual(x.outputs.map(o=>o.text),['answer 0','answer 1','answer 2']);
  const result=next.report();
  a.deepEqual([result.from,result.completed,result.ms,result.reason],[1,3,600,'complete']);
  a.ok(result.steps.every(s=>s.turn>=2));a.equal(x.session.report().completed,1);
  a.equal(next.retry(),null);a.equal(x.timers.size,0);
});
test('A second interruption cannot chain retries or inherit diagnostics',()=>{
  const x=interrupted(2,'timeout');
  const next=x.session.retry().create({...x.options,diagnostics:undefined});
  next.start();x.inputs.at(-1).fail('no-speech');
  a.equal(next.report(),null);a.equal(next.retry(),null);a.equal(x.timers.size,0);
  const y=interrupted(1),later=y.session.retry().create(y.options);
  later.start();y.inputs.at(-1).heard('ok');y.outputs.at(-1).done();y.advance(600);
  y.inputs.at(-1).fail('no-speech');
  a.equal(later.report().completed,2);a.equal(later.retry(),null);
});
test('The original deadline includes the decision, deferred start and delayed final callbacks',()=>{
  for(const stage of ['offer','start','active','delayed']){
    const x=interrupted(),ticket=x.session.retry();
    x.advance(ticket.remaining()-1);
    if(stage==='offer'){
      x.advance(1);a.equal(ticket.create(x.options),null);continue;
    }
    const next=ticket.create(x.options);
    if(stage==='start')x.advance(1);
    next.start();
    x.advance(1,stage!=='delayed');x.inputs.at(-1).heard('ok');
    a.equal(x.last(),'timeout');a.equal(x.outputs.length,2);
    a.equal(x.inputs.length,stage==='start'?3:4);a.equal(x.timers.size,0);
  }
});
test('Revocation, an invalid clock or loss of eligibility prevents reopening',()=>{
  for(const reason of ['hidden','offline','permission-lost','stopped']){
    const x=interrupted(),ticket=x.session.retry();x.session.stop(reason);
    a.equal(ticket.create(x.options),null);
  }
  for(const change of [-1,NaN,Infinity]){
    const x=interrupted(),ticket=x.session.retry();x.advance(change,false);
    a.equal(ticket.remaining(),0);a.equal(ticket.create(x.options),null);
  }
  const x=interrupted(),next=x.session.retry().create(x.options);
  x.block();next.start();a.equal(x.last(),'stopped');a.equal(x.inputs.length,3);
});

test('A revoked input drops the pending transcript and offers only keyboard continuation',()=>{
  const x=rig({diagnostics:true});
  x.session.start();x.inputs[0].heard('ok');x.outputs[0].done();x.advance(600);
  const old=x.inputs[1];old.ready();old.pending();x.session.stop('permission-lost');
  a.ok(old.cancelled);a.equal(x.session.retry(),null);
  const typing=x.session.keyboard().create(x.options);
  typing.start();old.heard('ok');old.fail('network');
  a.equal(x.last(),'typing');a.equal(x.inputs.length,2);a.equal(x.outputs.length,1);
  a.equal(typing.submit(1,'PRIVATE'),false);a.equal(typing.submit(2,'ok'),false);
  a.equal(typing.submit(1,'ok'),true);a.equal(typing.submit(1,'ok'),false);
  a.equal(typing.submit(2,'ok'),true);a.equal(typing.submit(2,'ok'),false);
  a.equal(typing.requestVoice(2),null);a.equal(x.timers.size,0);
  a.deepEqual(x.states.filter(([s])=>s==='written').map(([,n])=>n),[1,2]);
  const r=typing.report();a.equal(r.completed,3);a.equal(r.from,1);
  a.deepEqual(r.steps.map(s=>s.phase),['typing','written','typing','written']);
  a.doesNotMatch(JSON.stringify(r),/PRIVATE|answer|ok/);
  a.equal(x.inputs.length,2);a.equal(x.outputs.length,1);
});
test('A keyboard segment and mic retry consume the same choice and never fork',()=>{
  for(const mode of ['keyboard','retry']){
    const x=interrupted(2),other=mode==='retry'?'keyboard':'retry';
    const chosen=x.session[mode]().create(x.options);
    a.equal(x.session[other]().create(x.options),null);chosen.start();
    chosen.stop();a.equal(chosen.submit(2,'ok'),false);a.equal(chosen.requestVoice(2),null);
    a.equal(x.timers.size,0);
  }
});
test('Only the next unfinished turn can return to voice with the original deadline',()=>{
  const x=interrupted(1,'not-allowed'),typing=x.session.keyboard().create(x.options);
  typing.start();x.advance(5000);
  a.ok(typing.submit(1,'ok'));a.equal(typing.requestVoice(1),null);
  const ticket=typing.requestVoice(2);
  a.equal(ticket.turn,2);a.equal(ticket.remaining(),54400);
  a.equal(x.inputs.length,2);a.equal(typing.report().completed,2);
  a.equal(typing.requestVoice(2),null);a.equal(typing.submit(2,'ok'),false);
  x.advance(5000);
  const resumed=ticket.create(x.options);a.equal(ticket.create(x.options),null);
  resumed.start();x.inputs[1].heard('ok');a.equal(x.outputs.length,1);
  x.inputs[2].heard('ok');x.outputs[1].done();
  a.deepEqual(x.outputs.map(o=>o.text),['answer 0','answer 2']);
  a.equal(resumed.report().completed,3);a.equal(resumed.retry(),null);
  a.equal(x.timers.size,0);
});
test('Closure and expiry invalidate text, delayed handoffs and a pending voice decision',()=>{
  for(const reason of ['stopped','hidden','timeout','late','revoke']){
    const x=interrupted(1,'network'),next=x.session.keyboard().create(x.options);
    next.start();
    if(reason==='late'||reason==='timeout')x.advance(59400,reason==='timeout');
    else if(reason==='revoke'){
      const grant=next.requestVoice(1);next.stop();a.equal(grant.create(x.options),null);
    }else next.stop(reason);
    a.equal(next.submit(1,'ok'),false);a.equal(next.requestVoice(1),null);
    a.equal(x.inputs.length,2);a.equal(x.outputs.length,1);a.equal(x.timers.size,0);
  }
});
test('Permission loss between turns advances from the finished reply without replaying it',()=>{
  const x=rig();x.session.start();x.inputs[0].heard('ok');x.outputs[0].done();
  x.session.stop('permission-lost');x.advance(700);
  a.equal(x.session.retry(),null);a.equal(x.session.keyboard().turn,1);
  a.equal(x.inputs.length,1);a.equal(x.outputs.length,1);
  const next=x.session.keyboard().create(x.options);next.start();a.ok(next.submit(1,'ok'));
  next.stop();a.equal(x.timers.size,0);
});
test('A stop, first-turn network or service failure, hidden page, readout error or expired practice cannot start typing',()=>{
  for(const code of ['stop','unknown','playback'])a.equal(interrupted(1,code).session.keyboard(),null);
  for(const code of ['network','service-not-allowed'])a.equal(interrupted(0,code).session.keyboard(),null);
  for(const reason of ['hidden','stopped','timeout']){
    const x=rig();x.session.start();x.inputs[0].heard('ok');x.outputs[0].done();x.advance(600);
    if(reason==='timeout')x.advance(59400);else x.session.stop(reason);
    a.equal(x.session.keyboard(),null);
  }
});

// The view must explicitly acknowledge that it kept the written answer.
function outputAt(index,{shown=true,diagnostics=true}={}){
  const seen=[];
  const x=rig({diagnostics,change(phase,turn,text){
    if(phase==='speaking'){seen.push(text);return shown}
  }});
  x.session.start();
  for(let n=0;n<=index;n++){
    x.inputs[n].heard('ok');
    if(n<index){x.outputs[n].done();x.advance(600)}
  }
  return {...x,seen,line:x.outputs[index]};
}
test('Readout loss offers only the next written turn after a displayed answer',()=>{
  for(const index of [0,1])for(const code of ['playback','no-voice']){
    const x=outputAt(index);x.line.fail(code);
    a.equal(x.session.retry(),null);
    const ticket=x.session.keyboard();
    a.equal(ticket?.turn,index+1);
    const r=x.session.report();
    a.equal(r.phase,'speaking');a.equal(r.reason,code);a.equal(r.turn,index+1);
    a.equal(r.completed,index);a.equal(r.retained,index+1);
    a.doesNotMatch(JSON.stringify(r),/answer|ok/);
    const typing=ticket.create(x.options);a.equal(ticket.create(x.options),null);
    typing.start();a.equal(typing.submit(index,'ok'),false);
    for(let n=index+1;n<3;n++)a.equal(typing.submit(n,'ok'),true);
    a.equal(typing.report().completed,3);a.equal(typing.report().from,index+1);
    a.equal(x.inputs.length,index+1);a.equal(x.outputs.length,index+1);
    a.equal(x.timers.size,0);
  }
});
test('Readout loss ignores late input and completion even without timing opt-in',()=>{
  const x=outputAt(1,{diagnostics:false});
  x.line.fail('playback');a.ok(x.line.cancelled);
  const ticket=x.session.keyboard();a.equal(ticket?.turn,2);
  const typing=ticket.create(x.options);typing.start();
  x.line.done();x.line.fail('playback');x.inputs[1].heard('ok');x.advance(700);
  a.equal(typing.submit(2,'ok'),true);a.equal(typing.submit(2,'ok'),false);
  a.equal(x.session.report(),null);a.equal(typing.report(),null);
  a.deepEqual(x.seen,['answer 0','answer 1']);
  a.equal(x.inputs.length,2);a.equal(x.outputs.length,2);
});
test('Readout loss never infers a visible reply from an adapter error or a truthy return value',()=>{
  for(const shown of [false,1,'true',{}]){
    const x=outputAt(1,{shown});x.line.fail('playback');
    a.equal(x.session.keyboard(),null);a.equal(x.session.report().retained,undefined);
  }
  for(const code of ['unknown','stopped','no-speech','private text']){
    const x=outputAt(1);x.line.fail(code);
    a.equal(x.session.keyboard(),null);a.equal(x.session.retry(),null);
    a.equal(x.session.report().retained,undefined);
  }
  for(const code of ['playback','no-voice'])a.equal(interrupted(1,code).session.keyboard(),null);
});
test('Readout loss on the final turn keeps the text but never creates a fourth prompt',()=>{
  const x=outputAt(2);x.line.fail('no-voice');x.line.done();x.advance(700);
  a.equal(x.session.report().retained,3);a.equal(x.session.report().completed,2);
  a.equal(x.session.report().reason,'no-voice');
  a.equal(x.session.keyboard(),null);a.equal(x.session.retry(),null);
  a.equal(x.inputs.length,3);a.equal(x.timers.size,0);
});
test('Readout loss uses the original deadline and stop revokes an unused offer',()=>{
  for(const how of ['stop','elapsed','rollback','late-start']){
    const x=outputAt(1);x.advance(59000,false);x.line.fail('playback');
    const offer=x.session.keyboard();a.equal(offer?.remaining(),400);
    if(how==='late-start'){
      const typing=offer.create(x.options);x.advance(400);typing.start();
      a.equal(typing.report(),null);a.equal(typing.submit(2,'ok'),false);
    }else{
      if(how==='stop')x.session.stop();
      else x.advance(how==='elapsed'?400:-1);
      a.equal(offer.remaining(),0);a.equal(offer.create(x.options),null);
    }
    a.equal(x.inputs.length,2);a.equal(x.timers.size,0);
  }
});
test('Readout loss after stop, hiding, disconnection or expiry cannot revive a practice',()=>{
  for(const reason of ['stopped','hidden','permission-lost','offline','timeout','disabled']){
    const x=outputAt(1);
    if(reason==='timeout')x.advance(59400,false);
    else if(reason==='disabled')x.block();
    else x.session.stop(reason);
    x.line.fail('playback');x.line.done();x.advance(1000);
    a.equal(x.session.report().reason,reason==='disabled'?'stopped':reason);
    a.equal(x.session.keyboard(),null);a.equal(x.session.retry(),null);
    a.equal(x.session.report().retained,undefined);a.equal(x.inputs.length,2);
  }
});
test('Readout loss can return to voice only through a separate keyboard choice for the next turn',()=>{
  const x=outputAt(1);x.line.fail('playback');
  const typing=x.session.keyboard().create(x.options);typing.start();
  a.equal(typing.requestVoice(1),null);
  const pending=typing.requestVoice(2);a.equal(pending.turn,2);
  a.equal(x.inputs.length,2);a.equal(typing.requestVoice(2),null);
  x.advance(4000);a.equal(pending.remaining(),55400);
  const mic=pending.create(x.options);a.equal(x.inputs.length,2);
  mic.start();x.line.done();x.inputs[2].heard('ok');x.outputs[2].done();
  a.deepEqual(x.seen,['answer 0','answer 1','answer 2']);
  a.equal(mic.report().completed,3);a.equal(x.inputs.length,3);
});
test('Readout loss cannot chain another continuation after a prior retry',()=>{
  const x=interrupted(1,'no-speech');
  const retry=x.session.retry().create({...x.options,change:phase=>phase==='speaking'});
  retry.start();x.inputs.at(-1).heard('ok');x.outputs.at(-1).fail('playback');
  a.equal(retry.report().retained,2);a.equal(retry.retry(),null);a.equal(retry.keyboard(),null);
  a.equal(x.timers.size,0);
});

test('Readout signal distinguishes a missing start from a missing end at the same deadline',()=>{
  for(const signal of [false,true]){
    const x=rig({diagnostics:true});x.session.start();x.advance(50);x.inputs[0].heard('ok');
    x.advance(150);if(signal)x.outputs[0].started();
    x.advance(59799);a.equal(x.session.report(),null);a.equal(x.inputs.length,1);
    x.advance(1);
    const r=x.session.report();
    a.equal(r.phase,'speaking');a.equal(r.reason,'timeout');a.equal(r.completed,0);
    a.equal(r.readoutStart,signal?200:null);a.equal(r.ms,60000);
    a.ok(x.outputs[0].cancelled);a.equal(x.timers.size,0);a.equal(x.session.keyboard(),null);
  }
});
test('Readout signal preserves the first relative time and never copies event data',()=>{
  const x=rig({diagnostics:true});x.advance(1700000000000);x.session.start();x.inputs[0].heard('ok');
  const line=x.outputs[0];line.started('SECRET');x.advance(120);line.started();x.session.stop();
  const r=x.session.report();
  a.equal(r.readoutStart,0);a.equal(r.reason,'stopped');a.ok(Object.isFrozen(r));
  a.equal(x.states.filter(([s])=>s==='reading').length,1);
  a.doesNotMatch(JSON.stringify(r),/SECRET|170000000|answer/);
  line.started();line.done();line.fail('playback');x.advance(61000);
  a.equal(x.session.report(),r);a.equal(x.last(),'stopped');a.equal(x.inputs.length,1);
});
test('Readout signal cannot leak between turns or finish a reply',()=>{
  const x=rig({diagnostics:true});x.session.start();x.inputs[0].heard('ok');
  x.outputs[0].started();x.outputs[0].done();x.advance(600);x.inputs[1].heard('ok');
  x.outputs[0].started();x.inputs[1].started();x.outputs[0].done();x.advance(59400);
  const r=x.session.report();
  a.equal(r.turn,2);a.equal(r.readoutStart,null);a.equal(r.completed,1);
  a.equal(x.inputs.length,2);a.equal(x.outputs.length,2);
});
test('Readout signal at the deadline or after loss of visibility is ignored',()=>{
  for(const late of [false,true]){
    const x=rig({diagnostics:true});x.session.start();x.inputs[0].heard('ok');
    if(late)x.advance(60000,false);else x.block();
    x.outputs[0].started();x.outputs[0].done();x.advance(800);
    a.equal(x.last(),late?'timeout':'stopped');a.equal(x.session.report().readoutStart,null);
    a.equal(x.inputs.length,1);a.equal(x.states.some(([s])=>s==='reading'),false);
  }
});
test('Readout signal is optional and does not require timings or allow a second start',()=>{
  const x=rig();x.session.start();x.inputs[0].heard('ok');x.outputs[0].started();x.outputs[0].started();
  a.equal(x.last(),'reading');a.equal(x.states.filter(([s])=>s==='reading').length,1);
  x.outputs[0].done();x.advance(600);x.inputs[1].heard('ok');x.outputs[1].done();x.advance(600);
  x.inputs[2].heard('ok');x.outputs[2].done();
  a.equal(x.last(),'complete');a.equal(x.session.report(),null);a.equal(x.inputs.length,3);
});
test('Readout signal does not displace a playback error or the next written turn',()=>{
  const x=rig({diagnostics:true,change:state=>state==='speaking'});
  x.session.start();x.inputs[0].heard('ok');x.outputs[0].started();x.outputs[0].fail('playback');
  const r=x.session.report();
  a.equal(r.reason,'playback');a.equal(r.retained,1);a.equal(r.readoutStart,undefined);
  a.equal(x.session.retry(),null);a.equal(x.session.keyboard().turn,1);
});
function readoutRig(){
  const lines=[],events=[];
  const ctx={document:{hidden:false},SpeechSynthesisUtterance:class{},
    speechSynthesis:{getVoices:()=>[{localService:true,lang:'tr-TR'}],
      speak:line=>lines.push(line),cancel(){lines.at(-1).onerror()}}};
  ctx.window=ctx;vm.runInNewContext(read('chat-voice'),ctx);
  const reader=ctx.JarvisChatVoice.reader('tr','a'.repeat(330),{
    started:(...args)=>events.push(['start',args.length]),done:()=>events.push('end'),fail:code=>events.push(code)
  });
  reader.start();return {lines,events,reader};
}
test('Readout signal is emitted once across chunks with no utterance payload',()=>{
  const {lines,events}=readoutRig();
  lines[0].onstart({utterance:'private'});lines[0].onstart();lines[0].onend();
  lines[1].onstart();lines[0].onerror();lines[1].onend();lines[1].onstart();
  a.deepEqual(events,[['start',0],'end']);
});
test('Readout signal from a finished chunk or cancelled reader never fires',()=>{
  const {lines,events,reader}=readoutRig();lines[0].onend();lines[0].onstart();
  reader.stop();lines[1].onstart();lines[1].onend();a.deepEqual(events,[]);
});

test('Readout handoff accepts the displayed reply once and finishes only in writing',()=>{
  for(const n of [0,1])for(const started of [false,true]){
    const x=outputAt(n);
    if(started)x.line.started();
    a.equal(x.session.writeInstead(n),true);a.ok(x.line.cancelled);
    a.equal(x.session.writeInstead(n),false);
    a.equal(x.session.requestVoice(n+1),null);
    a.equal(x.session.submit(n,'ok'),false);a.equal(x.session.submit(n+1,'PRIVATE'),false);
    for(let i=n+1;i<3;i++){
      a.equal(x.session.requestVoice(i),null);
      a.equal(x.session.submit(i,'ok'),true);
    }
    const report=x.session.report();
    a.equal(report.skippedReadout,n+1);a.equal(report.completed,3);a.equal(report.reason,'complete');
    a.deepEqual(report.steps.filter(s=>s.phase==='typing').map(s=>s.turn),n?[3]:[2,3]);
    a.doesNotMatch(JSON.stringify(report),/PRIVATE|answer|ok/);
    a.equal(x.inputs.length,n+1);a.equal(x.outputs.length,n+1);a.equal(x.timers.size,0);
  }
});
test('Readout handoff requires the exact visible turn and a remaining prompt',()=>{
  for(const shown of [false,1,'true',null]){
    const x=outputAt(0,{shown});a.equal(x.session.writeInstead(0),false);a.ok(!x.line.cancelled);
  }
  const x=outputAt(1);
  for(const value of [0,2,undefined,'1'])a.equal(x.session.writeInstead(value),false);
  x.line.done();a.equal(x.session.writeInstead(1),false);
  x.advance(600);a.equal(x.session.writeInstead(2),false);
  x.inputs[2].heard('ok');a.equal(x.session.writeInstead(2),false);x.outputs[2].done();
  a.equal(x.session.report().reason,'complete');a.equal(x.session.report().skippedReadout,undefined);
});
test('Readout handoff invalidates synchronous cancellation and late device callbacks',()=>{
  const x=outputAt(0);let cancellations=0;
  x.line.stop=()=>{
    cancellations++;x.line.started();x.line.done();x.line.fail('playback');
    a.equal(x.session.writeInstead(0),false);
  };
  a.equal(x.session.writeInstead(0),true);x.inputs[0].heard('ok');x.line.done();x.line.fail('no-voice');
  x.advance(800);x.session.submit(1,'ok');x.session.stop();x.line.started();x.advance(60000);
  const r=x.session.report();
  a.equal(r.reason,'stopped');a.equal(r.completed,2);a.equal(r.turn,3);a.equal(r.phase,'typing');
  a.equal(cancellations,1);a.equal(x.outputs.length,1);a.equal(x.inputs.length,1);
  a.equal(x.session.retry(),null);a.equal(x.session.keyboard(),null);
});
test('Readout handoff shares the original deadline even when the timer is delayed',()=>{
  for(const ms of [59999,60000,61000]){
    const x=outputAt(0);x.advance(ms,false);
    a.equal(x.session.writeInstead(0),ms<60000);
    x.advance(1,false);a.equal(x.session.submit(1,'ok'),false);
    const r=x.session.report();
    a.equal(r.reason,'timeout');a.equal(r.completed,ms<60000?1:0);
    a.equal(x.session.keyboard(),null);a.equal(x.timers.size,0);
  }
});
test('Readout handoff cannot revive stopped, hidden, expired or failed output',()=>{
  for(const reason of ['stopped','hidden','permission-lost','offline','timeout','failed','disabled']){
    const x=outputAt(0);
    if(reason==='timeout')x.advance(60000);
    else if(reason==='disabled')x.block();
    else if(reason==='failed')x.line.fail('playback');
    else x.session.stop(reason);
    a.equal(x.session.writeInstead(0),false);a.equal(x.session.submit(1,'ok'),false);
    a.equal(x.session.report().skippedReadout,undefined);
    a.equal(x.inputs.length,1);a.equal(x.outputs.length,1);
  }
});
test('Readout handoff keeps full stop and expiry authoritative during cancellation',()=>{
  for(const reason of ['hidden','timeout','stopped']){
    const x=outputAt(0);
    x.line.stop=()=>{if(reason==='timeout')x.advance(60000,false);else x.session.stop(reason)};
    a.equal(x.session.writeInstead(0),false);a.equal(x.session.report().reason,reason);
    a.equal(x.session.submit(1,'ok'),false);a.equal(x.timers.size,0);
  }
});
test('Readout handoff cannot chain another continuation from a retry',()=>{
  const x=interrupted(1,'no-speech');
  const retry=x.session.retry().create({...x.options,change:state=>state==='speaking'});
  retry.start();x.inputs.at(-1).heard('ok');
  a.equal(retry.writeInstead(1),false);a.ok(!x.outputs.at(-1).cancelled);
  retry.stop();a.equal(retry.keyboard(),null);
});
test('Readout handoff without timings generates no report and opens no mic',()=>{
  const x=outputAt(0,{diagnostics:false});
  a.ok(x.session.writeInstead(0));a.ok(x.session.submit(1,'ok'));a.ok(x.session.submit(2,'ok'));
  a.equal(x.session.report(),null);a.equal(x.inputs.length,1);a.equal(x.outputs.length,1);
});
test('Readout handoff fails closed when the output adapter cannot request cancellation',()=>{
  for(const stop of [()=>false,()=>{throw Error('PRIVATE')}]){
    const x=outputAt(0);x.line.stop=stop;
    a.equal(x.session.writeInstead(0),false);x.line.done();x.advance(600);
    a.equal(x.session.report().reason,'cancel-failed');a.equal(x.session.keyboard(),null);
    a.equal(x.session.submit(1,'ok'),false);a.equal(x.inputs.length,1);a.equal(x.timers.size,0);
    a.doesNotMatch(JSON.stringify(x.session.report()),/PRIVATE/);
  }
});
test('Readout handoff detects local cancel failure and blocks the remaining chunks',()=>{
  const lines=[],ctx={document:{hidden:false},SpeechSynthesisUtterance:class{},
    speechSynthesis:{getVoices:()=>[{localService:true,lang:'tr'}],speak:line=>lines.push(line),
      cancel(){throw Error('unavailable')}}};
  ctx.window=ctx;vm.runInNewContext(read('chat-voice'),ctx);
  const reader=ctx.JarvisChatVoice.reader('tr','a'.repeat(340),{done:()=>a.fail(),fail:()=>a.fail()});
  reader.start();a.equal(reader.stop(),false);lines[0].onend();lines[0].onerror();a.equal(lines.length,1);
});

test('Downgrading pending mic consent retires voice even before the keyboard is chosen',()=>{
  const x=outputAt(1);x.line.fail('playback');
  const typing=x.session.keyboard().create(x.options);typing.start();
  const pending=typing.requestVoice(2),oldCreate=pending.create;
  x.advance(4000);
  const keyboard=pending.onlyTyping();
  a.equal(pending.onlyTyping(),null);a.equal(oldCreate(x.options),null);
  a.equal(keyboard.remaining(),55400);
  const last=keyboard.create(x.options);last.start();
  a.equal(last.requestVoice(2),null);a.equal(keyboard.create(x.options),null);
  a.equal(x.inputs.length,2);last.stop();a.equal(x.timers.size,0);
});

test('Between turns a queued timer cannot reopen the mic or advance twice',()=>{
  for(const n of [0,1])for(let ms=0;ms<600;ms++){
    const x=outputAt(n);x.line.done();
    const queued=[...x.timers].find(([,at])=>at===(n+1)*600)[0];
    x.advance(ms);
    a.equal(x.session.typeBetweenTurns(1-n),false);
    a.equal(x.session.typeBetweenTurns(n),true);
    queued();x.line.done();x.line.fail('playback');
    a.equal(x.session.typeBetweenTurns(n),false);
    a.equal(x.session.requestVoice(n+1),null);
    a.equal(x.session.submit(n+1,'ok'),true);queued();
    a.equal(x.session.requestVoice(2),null);x.session.stop();queued();
    const report=x.session.report();
    a.equal(report.completed,n+2);a.equal(report.keyboardAfterPause,n+1);
    a.equal(report.skippedReadout,undefined);a.equal(x.inputs.length,n+1);
    a.equal(x.outputs.length,n+1);a.equal(x.timers.size,0);
  }
});

test('Gap handoff preserves the original deadline and the completed readout count',()=>{
  for(const ms of [59999,60000,60001]){
    const x=outputAt(0);x.advance(59990,false);x.line.done();x.advance(ms-59990,false);
    a.equal(x.session.typeBetweenTurns(0),ms<60000);
    x.advance(2);a.equal(x.session.report().reason,'timeout');
    a.equal(x.session.report().completed,1);a.equal(x.inputs.length,1);
  }
});

test('Gap handoff needs the visible original reply and cannot revive a stopped run',()=>{
  for(const loss of ['hidden','stopped','offline','permission-lost','disabled','unshown']){
    const x=outputAt(0,{shown:loss!=='unshown'});x.line.done();
    if(loss==='disabled')x.block();
    else if(loss!=='unshown')x.session.stop(loss);
    a.equal(x.session.typeBetweenTurns(0),false);
    x.session.stop();x.advance(600);a.equal(x.inputs.length,1);
  }
});

test('Gap handoff without diagnostics finishes silently with no new report',()=>{
  const x=rig({change(phase){x.states.push([phase]);return phase==='speaking'}});
  x.session.start();x.inputs[0].heard('ok');x.outputs[0].done();x.advance(600);
  x.inputs[1].heard('ok');x.outputs[1].done();
  a.equal(x.session.typeBetweenTurns(1),true);x.advance(601);
  a.equal(x.session.submit(2,'ok'),true);a.equal(x.session.report(),null);
  a.equal(x.outputs.length,2);a.equal(x.inputs.length,2);a.equal(x.last(),'complete');
});

test('Opt-in turns wait for a current selection, never a timer or a repeated click',()=>{
  const x=rig({waitForChoice:true,change:phase=>phase==='speaking'});
  x.session.start();
  for(let i=0;i<2;i++){
    x.inputs[i].heard('ok');x.outputs[i].done();x.advance(8000);
    a.equal(x.inputs.length,i+1);
    a.equal(x.session.continueTurn(i-1),false);
    a.equal(x.session.continueTurn(i),true);
    a.equal(x.session.continueTurn(i),false);
  }
  x.inputs[2].heard('ok');x.outputs[2].done();x.advance(60000);
  a.equal(x.inputs.length,3);a.equal(x.timers.size,0);
});

test('A manual pause shares the original deadline and rejects expired or stopped choices',()=>{
  for(const reason of ['timeout','hidden','stopped','offline','permission-lost']){
    const x=rig({waitForChoice:true,diagnostics:true,change:p=>p==='speaking'});
    x.session.start();x.inputs[0].heard('ok');x.outputs[0].done();
    x.advance(59999);a.equal(x.inputs.length,1);
    if(reason==='timeout')x.advance(1,false);else x.session.stop(reason);
    a.equal(x.session.continueTurn(0),false);a.equal(x.session.typeBetweenTurns(0),false);
    a.equal(x.session.report().reason,reason);a.equal(x.session.report().completed,1);
    a.equal(x.timers.size,0);
  }
});

test('First-turn denial offers a single keyboard continuation with the original zero-based deadline',()=>{
  const x=rig();x.session.start();x.advance(6000);x.inputs[0].fail('not-allowed');
  const ticket=x.session.keyboard();a.equal(ticket?.turn,0);a.equal(x.session.retry(),null);
  x.advance(4000);const next=ticket.create(x.options);a.equal(ticket.create(x.options),null);
  next.start();a.equal(next.remainingMs(),50000);a.equal(next.requestVoice(0),null);
  a.ok(next.submit(0,'ok'));a.equal(next.requestVoice(1),null);
  x.advance(50000,false);a.equal(next.submit(1,'ok'),false);
  a.equal(x.last(),'timeout');a.equal(x.inputs.length,1);a.equal(x.outputs.length+x.timers.size,0);
});

test('First device failure preserves the diagnosis and grants exactly one keyboard handoff',()=>{
  const x=interrupted(0,'audio-capture'),ticket=x.session.keyboard();
  a.equal(x.session.report().reason,'audio-capture');
  a.equal(x.session.retry(),null);a.equal(ticket.turn,0);
  const next=ticket.create(x.options);
  a.equal(ticket.create(x.options),null);
  next.start();a.ok(next.submit(0,'ok'));a.equal(next.requestVoice(1),null);
  next.stop();a.equal(x.inputs.length,1);a.equal(x.timers.size,0);
});

test('Turn one timeout offers typing exactly once with no new deadline or voice',()=>{
  const x=rig({diagnostics:true});
  x.session.start();x.advance(18000);x.inputs[0].fail('timeout');
  a.equal(x.session.report().reason,'input-timeout');
  a.equal(x.session.retry(),null);
  const ticket=x.session.keyboard();
  a.equal(ticket?.remaining(),42000);
  x.advance(2000);
  const next=ticket.create(x.options);
  a.equal(ticket.create(x.options),null);
  next.start();a.equal(next.remainingMs(),40000);
  a.equal(next.requestVoice(0),null);
  a.ok(next.submit(0,'ok'));a.equal(next.requestVoice(1),null);
  x.advance(40000,false);a.equal(next.submit(1,'ok'),false);
  a.equal(x.last(),'timeout');a.equal(x.inputs.length,1);a.equal(x.outputs.length,0);
});

test('first silence grants a single keyboard ticket and no voice ticket',()=>{
  const x=rig({diagnostics:true});x.session.start();x.advance(5000);x.inputs[0].fail('no-speech');
  const ticket=x.session.keyboard();
  a.equal(ticket?.remaining(),55000);a.equal(x.session.retry(),null);
  const next=ticket.create(x.options);a.equal(ticket.create(x.options),null);
  next.start();a.equal(next.requestVoice(0),null);
  x.advance(55000,false);a.equal(next.submit(0,'ok'),false);
  a.equal(x.last(),'timeout');a.equal(x.inputs.length,1);a.equal(x.outputs.length,0);
});

for(const failure of ['mismatch','ambiguous'])test('first '+failure+' allows one keyboard correction with the original deadline',()=>{
  const x=rig({diagnostics:true});x.session.start();x.advance(5000);
  if(failure==='mismatch')x.inputs[0].heard('PRIVATE');
  else {x.inputs[0].pending();x.inputs[0].fail('ambiguous')}
  a.equal(x.session.report().reason,failure);
  const ticket=x.session.keyboard();
  a.equal(ticket?.remaining(),55000);a.equal(x.session.retry(),null);
  a.equal(x.session.report().completed,0);
  const next=ticket.create(x.options);a.equal(ticket.create(x.options),null);
  next.start();a.equal(next.requestVoice(0),null);
  a.equal(next.submit(0,'wrong'),false);
  x.advance(54999,false);a.ok(next.submit(0,'ok'));
  x.advance(1,false);a.equal(next.submit(1,'ok'),false);
  a.equal(x.last(),'timeout');a.equal(x.inputs.length,1);a.equal(x.outputs.length,0);
});

for(const stage of ['offer','created','typing','return']){
  test('Partial rollback preserves the shared deadline at '+stage,()=>{
    const x=interrupted(2),ticket=x.session.keyboard();
    x.advance(20000,false);a.equal(ticket.remaining(),38800);
    if(stage==='offer')x.advance(-5000,false);
    const edit=ticket.create(x.options);
    if(stage==='created')x.advance(-5000,false);
    edit.start();
    x.advance(10000,false);a.equal(edit.remainingMs(),28800);
    if(stage==='typing')x.advance(-5000,false);
    const back=edit.requestVoice(2);
    x.advance(10000,false);a.equal(back.remaining(),18800);
    if(stage==='return')x.advance(-5000,false);
    const text=back.onlyTyping();a.equal(text.remaining(),18800);
    x.advance(18799,false);a.equal(text.remaining(),1);
    x.advance(1,false);a.equal(text.remaining(),0);
    a.equal(text.create(x.options),null);a.equal(x.inputs.length,3);
  });
}
