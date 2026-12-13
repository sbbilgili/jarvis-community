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
  for(const path of ['/','/app.css','/app.js','/commands.js','/extension-panel.js','/extensions.js','/speech.js','/backup.js']){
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
