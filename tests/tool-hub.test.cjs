const test=require('node:test'),assert=require('node:assert/strict');
const {once}=require('node:events');
const {createHash}=require('node:crypto');
const tools=['txt','pdf','docx','xlsx','source','research'];
async function start(t){
  const server=(await import('../server.mjs')).makeServer();
  server.listen(0,'127.0.0.1');await once(server,'listening');
  t.after(()=>server.close());
  return 'http://127.0.0.1:'+server.address().port;
}
test('Main hub is modal and does not open a shared tab or relay child messages',async t=>{
  const root=await start(t),doc=await fetch(root),html=await doc.text();
  assert.match(doc.headers.get('content-security-policy'),/frame-src 'self'/);
  assert.match(html,/id="tools"/);assert.doesNotMatch(html,/href="research.html"/);
  const host=await (await fetch(root+'/tool-hub.js')).text();
  assert.match(host,/setAttribute\('sandbox','allow-scripts'\)/);
  assert.doesNotMatch(host,/allow-same-origin|postMessage|localStorage|sessionStorage|\.contentDocument/);
});
test('Only exact immutable tool paths are recognized',async t=>{
  const root=await start(t);
  for(const suffix of ['','__proto__','constructor','memory','pdf?query=denied','../tools/not-found','txt%2Fdocx'])
    assert.equal((await fetch(root+'/tools/'+suffix)).status,404);
});
test('All tool responses enforce sandbox, offline operation, no devices and no caching',async t=>{
  const root=await start(t);
  for(const id of tools){
    const r=await fetch(root+'/tools/'+id);
    assert.equal(r.status,200);
    const policy=r.headers.get('content-security-policy');
    assert.match(policy,/sandbox allow-scripts$/);assert.match(policy,/frame-ancestors 'self'/);
    assert.match(policy,/connect-src 'none'/);assert.doesNotMatch(policy,/allow-same-origin|unsafe-inline/);
    assert.match(r.headers.get('permissions-policy'),/microphone=\(\)/);
    assert.equal(r.headers.get('cache-control'),'no-store');
    const html=await r.text();
    assert.doesNotMatch(html,/<script src=|JarvisTaskContext|JarvisProfilePanel/);
    for(const [,code] of html.matchAll(/<script(?: type="module")?>([\s\S]*?)<\/script>/g))
      assert.ok(policy.includes('sha256-'+createHash('sha256').update(code).digest('base64')));
  }
});
test('Portable hub embeds only the same six standalone tool builds',async()=>{
  const {toolPages,buildHub}=await import('../checks/build-pilot.mjs');
  const html=await buildHub(),data=JSON.parse(html.match(/id="bundles">([^<]+)/)[1]);
  assert.deepEqual(Object.keys(data),tools);
  for(const name of tools)assert.equal(Buffer.from(data[name],'base64').toString(),await toolPages[name]());
  assert.match(html,/connect-src 'none'/);assert.doesNotMatch(html,/allow-same-origin|postMessage|sessionStorage|localStorage/);
});
