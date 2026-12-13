const {test} = require('node:test');
const a = require('node:assert/strict');
const {create, level} = require('../web/input-meter.js');

// A controllable clock and input. Never requests an actual device.
function fixture(options={}) {
  let id=0, now=0, closed=0, requests=0, input=0;
  const timers=new Map(), calls=[], history=[];
  function track() {
    return {readyState:'live', muted:false, stops:0, stop(){this.stops++;this.readyState='ended'}};
  }
  function stream() {
    const audio=track();
    return {audio,getTracks:()=>[audio],getAudioTracks:()=>[audio]};
  }
  const env={
    isSecureContext:true, performance:{now:()=>now},
    navigator:{mediaDevices:{getUserMedia:config=>{
      requests++;calls.push(config);
      return options.request ? options.request() : stream();
    }}},
    AudioContext:class {
      state=options.resume?'suspended':'running';
      resume(){return options.resume()}
      close(){closed++;return Promise.resolve()}
      createMediaStreamSource(){return {connect(){}}}
      createAnalyser(){return {getFloatTimeDomainData(buffer){
        if (options.throwRead) throw Error('internal detail');
        buffer.fill(input);
      }}}
    },
    setInterval(fn,delay){timers.set(++id,{fn,delay,repeat:true});return id},
    setTimeout(fn,delay){timers.set(++id,{fn,delay});return id},
    clearInterval:key=>timers.delete(key), clearTimeout:key=>timers.delete(key)
  };
  function fire(delay) {
    const item=[...timers.entries()].find(([,task])=>task.delay===delay);
    a.ok(item,'No timer for '+delay);
    if(!item[1].repeat) timers.delete(item[0]);
    now+=delay;
    item[1].fn();
  }
  const meter=create(data=>history.push(data),env);
  return {meter,env,calls,history,fire,stream,setInput:value=>{input=value},
    latest:()=>history.at(-1), count:()=>requests, closed:()=>closed, timers:()=>timers.size};
}

test('Energy scale is finite and treats negative samples symmetrically',()=>{
  a.equal(level([]),0);a.equal(level([0,0]),0);a.equal(level([NaN]),0);
  a.equal(level([2]),1);a.equal(level([.1,-.1]),level([.1,.1]));
  a.ok(Math.abs(level([.01]) - 1/3) < 1e-6);
});

test('No permission on setup. A single press requests only audio and closes at 5 seconds',async()=>{
  let source;
  const s=fixture({request:()=>source=s.stream()});
  a.equal(s.count(),0);
  const started=s.meter.start();
  await s.meter.start();await started;
  a.deepEqual(s.calls,[{audio:true,video:false}]);
  a.equal(s.latest().seconds,5);
  s.setInput(.1);
  for(let i=0;i<3;i++)s.fire(80);
  a.ok(s.latest().value>0);
  s.fire(5000);
  a.deepEqual(s.latest(),{status:'signal',seconds:0,value:0});
  s.meter.stop();
  a.equal(source.audio.stops,1);a.equal(s.closed(),1);a.equal(s.timers(),0);
  for(const state of s.history)a.deepEqual(Object.keys(state).sort(),['seconds','status','value']);
});

test('Silence, a brief transient and a muted track do not pass',async()=>{
  let source;
  const s=fixture({request:()=>source=s.stream()});
  for(const condition of ['quiet','transient','muted']){
    s.setInput(0);await s.meter.start();
    if(condition!=='quiet')s.setInput(.5);
    if(condition==='muted')source.audio.muted=true;
    s.fire(80);s.setInput(condition==='muted' ? .5 : 0);
    for(let i=0;i<4;i++)s.fire(80);
    s.fire(5000);
    a.equal(s.latest().status,'quiet');
    a.equal(source.audio.stops,1);
  }
  a.equal(s.closed(),3);
});

test('Stopping during a permission prompt releases even a late grant and protects the retry',async()=>{
  const pending=[];
  const s=fixture({request:()=>new Promise(resolve=>pending.push(resolve))});
  const old=s.meter.start();
  s.meter.stop();
  const fresh=s.meter.start();
  const older=s.stream(),current=s.stream();
  pending[1](current);await fresh;
  pending[0](older);await old;
  a.equal(older.audio.stops,1);a.equal(current.audio.stops,0);
  a.equal(s.latest().status,'measuring');
  s.meter.stop();
  a.equal(current.audio.stops,1);a.equal(s.latest().status,'stopped');
  a.equal(s.timers(),0);a.equal(s.closed(),2);
});

test('Ignored permission expires. A late denial cannot end a new session',async()=>{
  let reject;
  const s=fixture({request:()=>s.count()===1?new Promise((_,no)=>{reject=no}):s.stream()});
  const old=s.meter.start();s.fire(20000);
  a.equal(s.latest().status,'timeout');a.equal(s.closed(),1);
  await s.meter.start();reject({name:'NotAllowedError'});await old;
  a.equal(s.latest().status,'measuring');s.meter.stop();
});

test('Device removal and stale end events do not affect subsequent readings',async()=>{
  let stream;
  const s=fixture({request:()=>stream=s.stream()});
  await s.meter.start();
  const ended=stream.audio.onended;
  ended();a.equal(s.latest().status,'disconnected');
  a.equal(stream.audio.stops,1);a.equal(s.timers(),0);
  await s.meter.start();ended();a.equal(s.latest().status,'measuring');
  s.meter.stop();a.equal(s.closed(),2);
});

test('A suspended context cannot retain a stream after stop',async()=>{
  let stream,resume;
  const s=fixture({request:()=>stream=s.stream(),resume:()=>new Promise(done=>{resume=done})});
  const start=s.meter.start();await Promise.resolve();
  a.equal(typeof resume,'function');
  s.meter.stop();resume();await start;
  a.equal(stream.audio.stops,1);a.equal(s.closed(),1);a.equal(s.timers(),0);
  a.equal(s.latest().status,'stopped');
});

test('Invalid measurements shut down and never leak exception text',async()=>{
  let stream;
  const s=fixture({request:()=>stream=s.stream(),throwRead:true});
  await s.meter.start();a.equal(stream.audio.stops,1);
  a.equal(s.latest().status,'unavailable');a.equal(s.timers(),0);
  a.doesNotMatch(JSON.stringify(s.history),/internal detail/);
});

test('Permission, device and capture failures produce only fixed labels',async()=>{
  for(const [name,expected] of Object.entries({NotAllowedError:'denied',SecurityError:'denied',
    NotFoundError:'missing',NotReadableError:'busy',AbortError:'busy',OtherError:'unavailable'})){
    const s=fixture({request:()=>Promise.reject({name,message:'private'})});
    await s.meter.start();
    a.equal(s.latest().status,expected);a.doesNotMatch(JSON.stringify(s.history),/private/);
    a.equal(s.closed(),1);a.equal(s.timers(),0);
  }
});

test('Insecure contexts and missing APIs never request permission',async()=>{
  const s=fixture();
  for(const patch of [{isSecureContext:false},{navigator:{}},{AudioContext:undefined}]){
    const results=[],meter=create(state=>results.push(state),{...s.env,...patch});
    a.equal(meter.supported,false);await meter.start();
    a.equal(results[0].status,'unsupported');
  }
  a.equal(s.count(),0);
});

test('Portable meter has a reproducible script policy and no dependencies on the panel',async()=>{
  const {buildLevel}=await import('../checks/build-pilot.mjs');
  const html=await buildLevel();
  a.equal(await buildLevel(),html);
  a.ok(html.includes('v'+require('../package.json').version));
  a.match(html,/connect-src 'none'/);a.match(html,/MIT License/);
  a.doesNotMatch(html,/<script src|<link rel="stylesheet"|localStorage|sessionStorage|SpeechRecognition|MediaRecorder|fetch\(|sendBeacon|WebSocket|XMLHttpRequest|enumerateDevices|\.destination/);
  const pieces=[...html.matchAll(/<(script|style)>([\s\S]*?)<\/\1>/g)];
  a.equal(pieces.length,3);
  for (const [,,source] of pieces) {
    const hash=require('node:crypto').createHash('sha256').update(source).digest('base64');
    a.ok(html.includes("'sha256-"+hash+"'"));
  }
});
