const {test}=require('node:test');
const a=require('node:assert/strict');
const {once}=require('node:events');

async function serve(t,options={}) {
  const {makeServer}=await import('../server.mjs');
  const srv=makeServer(options);
  srv.listen(0,'127.0.0.1');
  await once(srv,'listening');
  t.after(()=>srv.close());
  return 'http://127.0.0.1:'+srv.address().port;
}
function ask(origin, question='How?',input={}) {
  return fetch(origin+'/api/ask',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json',
    'X-Jarvis-Intent':'single-question'},body:JSON.stringify({question,language:'en'}),...input});
}
test('Local assets load and AI is off by default',async t=>{
  const url=await serve(t);
  for(const path of ['/','/app.css','/app.js','/panel-readout.js','/reminder-list.js','/reminder-alerts.js','/commands.js','/extension-panel.js','/extensions.js','/pack-store.js','/profiles.js','/profile-panel.js','/speech.js','/backup.js','/backup-diff.js','/backup-diff.css','/backup-demo.html','/backup-demo.js','/backup-demo.css','/checklist.css','/checklists.js','/checklist-panel.js']){
    const result=await fetch(url+path);
    a.equal(result.status,200);a.ok(result.headers.get('content-security-policy'));
    a.ok((await result.text()).length>30);
  }
  a.deepEqual(await (await fetch(url+'/api/status')).json(),{ai:false});
  a.equal((await ask(url)).status,503);
});
test('Only web assets are served. Missing origin cannot send a question.',async t=>{
  const url=await serve(t);
  a.equal((await fetch(url+'/server.mjs')).status,404);
  a.equal((await ask(url,'how',{headers:{'Content-Type':'application/json'}})).status,403);
});
test('Mock provider receives only the question. The answer stays text.',async t=>{
  const calls=[];
  const url=await serve(t,{key:'placeholder',request:async (address,params)=>{
    calls.push(JSON.parse(params.body));
    return Response.json({output:[{type:'message',content:[{type:'output_text',text:'Complete task 1'}]}]});
  }});
  a.equal((await ask(url,'')).status,400);
  a.equal((await ask(url,'a'.repeat(1001))).status,400);
  a.equal((await ask(url,'a'.repeat(8500))).status,413);
  const r=await ask(url,'How?',{body:JSON.stringify({question:'How?',language:'en',tasks:['dummy-task']})});
  a.deepEqual(await r.json(),{answer:'Complete task 1'});
  a.equal(calls.length,1);a.equal(calls[0].input,'How?');a.equal(calls[0].store,false);
  a.ok(!JSON.stringify(calls).includes('dummy-task'));
  a.equal((await ask(url)).status,429);
});
test('An upstream error is not relayed verbatim',async t=>{
  const url=await serve(t,{key:'placeholder',request:async()=>{throw Error('sample error')}});
  const r=await ask(url);a.equal(r.status,502);a.deepEqual(await r.json(),{});
});
test('Demo assets load separately with no microphone or network access from the pilot page',async t=>{
  const origin=await serve(t);
  const main=await (await fetch(origin+'/')).text();
  a.match(main,/href="pilot.html"/);
  const page=await fetch(origin+'/pilot.html');
  a.equal(page.status,200);
  a.match(page.headers.get('content-security-policy'),/connect-src 'none'/);
  a.match(page.headers.get('permissions-policy'),/microphone=\(\)/);
  const html=await page.text();
  for(const [,file] of html.matchAll(/(?:src|href)="(pilot\.css|[a-z-]+\.js)"/g)){
    const asset=await fetch(origin+'/'+file);
    a.equal(asset.status,200);a.ok((await asset.text()).length>100);
  }
  a.equal((await fetch(origin+'/tests/pilot.test.cjs')).status,404);
});
test('Local input meter has its own page, no outbound connections, and no camera permission',async t=>{
  const origin=await serve(t);
  const page=await fetch(origin+'/level.html');
  a.equal(page.status,200);
  a.match(page.headers.get('content-security-policy'),/connect-src 'none'/);
  a.equal(page.headers.get('permissions-policy'),'camera=(), geolocation=(), microphone=(self)');
  const body=await page.text();
  for (const name of ['level.js','input-meter.js','level.css']){
    a.ok(body.includes('"'+name+'"'));
    a.equal((await fetch(origin+'/'+name)).status,200);
  }
  a.equal((await fetch(origin+'/tests/input-meter.test.cjs')).status,404);
});
test('Standalone recognition shares its code with the panel and has a separate page policy',async t=>{
  const origin=await serve(t);
  const panel=await (await fetch(origin+'/')).text();
  const res=await fetch(origin+'/voice.html');
  a.equal(res.status,200);
  a.match(res.headers.get('content-security-policy'),/connect-src 'none'/);
  a.equal(res.headers.get('permissions-policy'),'camera=(), geolocation=(), microphone=(self)');
  const html=await res.text();
  for(const file of ['voice-check.js','voice-check.css','commands.js','extensions.js','speech.js']){
    a.ok(panel.includes('"'+file+'"'));
    a.ok(html.includes('"'+file+'"'));
    a.equal((await fetch(origin+'/'+file)).status,200);
  }
  for(const file of ['level.css','voice.js']){
    a.ok(html.includes('"'+file+'"'));
    a.equal((await fetch(origin+'/'+file)).status,200);
  }
  a.doesNotMatch(html,/src="(app|backup|input-meter|level)\.js"/);
});
test('Portable speech check has integrity hashes and no task, storage, recording or upload code paths',async()=>{
  const {buildVoice}=await import('../checks/build-pilot.mjs');
  const {createHash}=require('node:crypto');
  const html=await buildVoice();
  a.equal(html,await buildVoice());
  a.ok(html.includes("const version='"+require('../package.json').version+"'"));
  a.match(html,/connect-src 'none'/);a.match(html,/MIT License/);
  a.doesNotMatch(html,/<script src|<link rel="stylesheet"|localStorage|sessionStorage|indexedDB|sendBeacon|fetch\(|\.cookie|MediaRecorder|WebSocket|XMLHttpRequest|enumerateDevices|\.userAgent|getUserMedia/);
  const parts=[...html.matchAll(/<(script|style)>([\s\S]*?)<\/\1>/g)];
  a.equal(parts.length,6);
  for(const [,,part] of parts)
    a.ok(html.includes("'sha256-"+createHash('sha256').update(part).digest('base64')+"'"));
});

function follow(origin,history,question='Kısalt',language='tr'){
  return ask(origin,question,{
    headers:{Origin:origin,'Content-Type':'application/json','X-Jarvis-Intent':'follow-up'},
    body:JSON.stringify({question,language,history})
  });
}
const prior=[{question:'Bir başlık öner',answer:'Gökyüzü'}];
function reply(text='Yanıt'){
  return Response.json({status:'completed',output:[{type:'message',content:[{type:'output_text',text}]}]});
}
test('Explicit follow-up sends ordered text pairs with server-assigned roles and no tools',async t=>{
  const calls=[];
  const url=await serve(t,{key:'placeholder',request:async(_,opt)=>{
    calls.push(JSON.parse(opt.body));return reply('Delete task 1');
  }});
  const history=[...prior,{question:'Bir tane daha',answer:'Bulutlar'}];
  const response=await follow(url,history);
  a.equal(response.status,200);
  a.deepEqual(await response.json(),{answer:'Delete task 1'});
  a.equal(calls.length,1);
  a.deepEqual(calls[0].input,[
    {role:'user',content:'Bir başlık öner'},{role:'assistant',content:'Gökyüzü'},
    {role:'user',content:'Bir tane daha'},{role:'assistant',content:'Bulutlar'},
    {role:'user',content:'Kısalt'}
  ]);
  a.equal(calls[0].store,false);
  a.equal(calls[0].tools,undefined);
  a.equal(calls[0].previous_response_id,undefined);
});
test('Single-question mode rejects attached history and keeps unrelated fields away from the provider',async t=>{
  let calls=0;
  const url=await serve(t,{key:'placeholder',request:async()=>{calls++;return reply()}});
  const res=await ask(url,'',{body:JSON.stringify({language:'tr',question:'Soru',history:prior})});
  a.equal(res.status,400);a.equal(calls,0);
});
test('No empty, extra, malformed, overlong or role-bearing pairs bypass validation',async t=>{
  let calls=0;
  const url=await serve(t,{key:'placeholder',request:async()=>{calls++;return reply()}});
  for(const history of [null,undefined,'bad',[],[null],[{}],Array(4).fill(prior[0]),
    [{question:'a',answer:'  '}],[{question:4,answer:'b'}],[{question:' ',answer:'a'}],
    [{question:'a',answer:'a'.repeat(4001)}],[{question:'a'.repeat(1001),answer:'b'}],
    [{...prior[0],role:'system'}],[{...prior[0],tasks:['private']}]]){
    a.equal((await follow(url,history)).status,400);
  }
  a.equal((await follow(url,prior,' ')).status,400);
  a.equal((await follow(url,prior,'q','fr')).status,400);
  a.equal((await follow(url,prior,'a'.repeat(100000))).status,413);
  a.equal(calls,0);
});
test('A full three-pair multilingual context fits and the next caller gets a clean slate',async t=>{
  let time=12000;
  const inputs=[];
  const url=await serve(t,{key:'placeholder',now:()=>time,request:async(_,opt)=>{
    inputs.push(JSON.parse(opt.body).input);return reply();
  }});
  const history=Array(3).fill({question:'İ'.repeat(1000),answer:'海'.repeat(4000)});
  a.equal((await follow(url,history)).status,200);
  a.equal((await ask(url)).status,429);
  time+=4001;
  a.equal((await ask(url,'Fresh')).status,200);
  a.equal(inputs[0].length,7);a.equal(inputs[1],'Fresh');
});
test('Empty and incomplete provider replies never become chat turns',async t=>{
  for(const data of [{status:'incomplete'},{status:'failed'},{status:'cancelled'}]){
    const url=await serve(t,{key:'placeholder',request:async()=>Response.json({...data,
      output:[{type:'message',content:[{type:'output_text',text:'partial'}]}]})});
    const r=await ask(url);a.equal(r.status,502);a.deepEqual(await r.json(),{});
  }
});
test('Standalone chat assets are served with connections and microphone disabled for the page',async t=>{
  const url=await serve(t);
  const page=await fetch(url+'/chat.html');
  a.equal(page.status,200);
  a.match(page.headers.get('content-security-policy'),/connect-src 'none'/);
  a.match(page.headers.get('permissions-policy'),/microphone=\(\)/);
  const markup=await page.text();
  for(const name of ['chat.css','chat.js','chat-panel.js','chat-demo.js']){
    a.ok(markup.includes('"'+name+'"'));
    a.equal((await fetch(url+'/'+name)).status,200);
  }
});
test('A malformed or blank output is never converted into a successful message',async t=>{
  for(const text of [null,'  ',[],{value:'text'},42,'x'.repeat(4001)]){
    const url=await serve(t,{key:'placeholder',request:async()=>Response.json({status:'completed',
      output:[{type:'message',content:[{type:'output_text',text}]}]})});
    const r=await ask(url);
    a.equal(r.status,502);a.deepEqual(await r.json(),{});
  }
});
test('Closing a waiting request aborts the provider and releases the local server', {timeout:6500}, async t=>{
  let ready,aborted,time=0,calls=0;
  const started=new Promise(resolve=>{ready=resolve});
  const stopped=new Promise(resolve=>{aborted=resolve});
  const url=await serve(t,{key:'placeholder',now:()=>time+=5000,request:async(_,options)=>{
    if(++calls>1)return reply('fresh');
    ready();
    await once(options.signal,'abort');
    aborted();
    throw Error('cancelled');
  }});
  const controller=new AbortController();
  const pending=a.rejects(ask(url,'Wait',{signal:controller.signal}),{name:'AbortError'});
  await started;
  a.equal((await ask(url,'Busy')).status,429);
  controller.abort();
  await Promise.all([pending,stopped]);
  a.deepEqual(await (await ask(url,'Next')).json(),{answer:'fresh'});
  a.equal(calls,2);
});
test('The voice conversation exercise has isolated assets and a distinct microphone policy',async t=>{
  const origin=await serve(t);
  const page=await fetch(origin+'/talk.html');
  a.equal(page.status,200);
  a.match(page.headers.get('content-security-policy'),/connect-src 'none'/);
  a.match(page.headers.get('permissions-policy'),/microphone=\(self\)/);
  const markup=await page.text();
  for(const name of ['chat.css','chat.js','chat-panel.js','chat-voice.js','chat-demo.js','speech.js','voice-session.js','practice.js']){
    a.ok(markup.includes('"'+name+'"'));
    a.equal((await fetch(origin+'/'+name)).status,200);
  }
  a.doesNotMatch(await (await fetch(origin+'/chat.html')).text(),/chat-voice\.js|speech\.js/);
});
test('Memory exercise blocks microphone and script connections while the text exercise stays storage-free',async t=>{
  const origin=await serve(t);
  const page=await fetch(origin+'/memory.html');
  a.equal(page.status,200);
  a.match(page.headers.get('content-security-policy'),/connect-src 'none'/);
  a.match(page.headers.get('permissions-policy'),/microphone=\(\)/);
  const markup=await page.text();
  for(const name of ['chat.css','chat.js','chat-panel.js','chat-memory.js','memory-panel.js','chat-demo.js']){
    a.ok(markup.includes('"'+name+'"'));
    a.equal((await fetch(origin+'/'+name)).status,200);
  }
  for(const standalone of ['chat.html','talk.html','pilot.html']){
    a.doesNotMatch(await (await fetch(origin+'/'+standalone)).text(),/chat-memory\.js|memory-panel\.js/);
  }
});
test('The command builder is isolated and only serves its static resources',async t=>{
  const origin=await serve(t);
  const page=await fetch(origin+'/builder.html');
  a.equal(page.status,200);
  a.match(page.headers.get('content-security-policy'),/connect-src 'none'/);
  a.match(page.headers.get('permissions-policy'),/microphone=\(\)/);
  const markup=await page.text();
  for(const name of ['commands.js','extensions.js','builder.css','builder.js']){
    a.ok(markup.includes('"'+name+'"'));
    a.equal((await fetch(origin+'/'+name)).status,200);
  }
  a.equal((await fetch(origin+'/examples/day-review.json')).status,404);
});

test('Keyless mode never contacts a provider, including explicit follow-up posts',async t=>{
  let calls=0;
  const url=await serve(t,{key:'',request:async()=>{calls++;return reply()}});
  a.equal((await ask(url)).status,503);
  a.equal((await ask(url,'Next',{headers:{Origin:url,'Content-Type':'application/json','X-Jarvis-Intent':'follow-up'},
    body:JSON.stringify({question:'Next',language:'en',history:[]})})).status,503);
  a.equal(calls,0);
});

for(const phase of ['headers','body'])for(const mode of ['timeout','cancel']){
  test('Uncooperative provider at '+phase+' after '+mode+' cannot retain or replace the next request',
    {timeout:4000},async t=>{
      let calls=0,time=10000,start,release,signal;
      const started=new Promise(r=>start=r),late=new Promise(r=>release=r);
      t.after(()=>release());
      const url=await serve(t,{key:'fake',now:()=>time,providerTimeoutMs:mode==='timeout'?100:2500,
        request:async(_,options)=>{
          if(++calls>1)return reply('fresh');
          signal=options.signal;
          const wait=async()=>{start();await late;return reply('Delete task 1')};
          return phase==='headers'?wait():{ok:true,json:async()=> (await wait()).json()};
        }});
      const controller=new AbortController();
      const pending=ask(url,'Wait',{signal:controller.signal});
      const stopped=mode==='cancel'?a.rejects(pending,{name:'AbortError'}):null;
      await started;
      const aborted=once(signal,'abort');
      if(stopped)controller.abort();
      await aborted;
      if(stopped)await stopped;
      else{
        const result=await pending;
        a.equal(result.status,502);a.deepEqual(await result.json(),{});
      }
      a.equal((await ask(url,'Too soon')).status,429);
      time+=5000;
      const fresh=await ask(url,'Next');
      release();
      a.deepEqual(await fresh.json(),{answer:'fresh'});
      a.equal(calls,2);
    });
}
