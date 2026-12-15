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
