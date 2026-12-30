const {test} = require('node:test');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const {once} = require('node:events');
const {version} = require('../package.json');
const builders = import('../checks/build-pilot.mjs');
const names = ['smart-hub','shared-hub','displays'];

function policy(html) {
  return html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)"/)[1];
}
function checkHashes(html, outer) {
  const directives = policy(html).split('; ');
  for (const type of ['script','style']) {
    const key = type+'-src ';
    const items = directives.find(x=>x.startsWith(key)).slice(key.length).split(' ');
    for (const hash of items) assert.match(hash, /^'sha256-[A-Za-z0-9+/]{43}='$/);
    for (const [, code] of html.matchAll(new RegExp('<'+type+'>([\\s\\S]*?)</'+type+'>', 'g'))) {
      const hash = "'sha256-"+createHash('sha256').update(code).digest('base64')+"'";
      assert.ok(items.includes(hash));
      assert.ok(outer.split('; ').find(x=>x.startsWith(key)).split(' ').includes(hash));
    }
  }
}
test('Device panel embeds exactly the three independently usable trials',async()=>{
  const {devicePages,buildDevicePanel}=await builders;
  const html=await buildDevicePanel();
  assert.equal(await buildDevicePanel(),html);
  assert.ok(html.includes(version));
  const pages=JSON.parse(html.match(/id="bundles">([^<]+)<\/script>/)[1]);
  assert.deepEqual(Object.keys(pages),names);
  assert.deepEqual([...html.matchAll(/data-open="([^"]+)"/g)].map(r=>r[1]),names);
  assert.match(policy(html),/frame-src 'self'/);
  assert.doesNotMatch(policy(html),/worker-src|blob:|unsafe-|http/);
  for (const [id,base64] of Object.entries(pages)) {
    const inner = Buffer.from(base64,'base64').toString();
    assert.equal(inner,await devicePages[id]());
    assert.match(policy(inner),/connect-src 'none'/);
    assert.doesNotMatch(inner,/<script[^>]* src=|<link rel="stylesheet"|<iframe/);
    checkHashes(inner,policy(html));
  }
  checkHashes(html,policy(html));
});
test('Device panel disallows shared origin, persisted state, external resources and automatic access',async()=>{
  const {buildDevicePanel}=await builders;
  const html=await buildDevicePanel();
  assert.match(html,/setAttribute\('sandbox', 'allow-scripts'\)/);
  assert.match(html,/event.source === current.contentWindow/);
  assert.doesNotMatch(html,/allow-same-origin|allow-forms|allow-popups|allow-downloads|localStorage|sessionStorage|indexedDB|\.contentDocument|\bfetch\(|getUserMedia|XMLHttpRequest|<script[^>]* src=|<link rel="stylesheet"/);
  assert.match(policy(html),/connect-src 'none'/);
  for (const feature of ['camera','microphone','geolocation','display-capture','usb','serial']) {
    assert.ok(html.includes(feature+" 'none'"));
  }
});
test('Local app opens an isolated copy without a profile, remote service or any extra endpoints', async t=>{
  const {makeServer}=await import('../server.mjs');
  const {buildDevicePanel}=await builders;
  let calls=0;
  const server=makeServer({key:'synthetic',request:async()=>{calls++;}});
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  t.after(()=>server.close());
  const root='http://127.0.0.1:'+server.address().port;
  const main=await (await fetch(root)).text();
  assert.match(main,/href="device-panel.html" target="_blank" rel="noopener noreferrer"/);
  const res=await fetch(root+'/device-panel.html');
  assert.equal(res.status,200);
  const page=await res.text();
  assert.equal(page,await buildDevicePanel());
  assert.equal(res.headers.get('content-security-policy'),policy(page)+"; frame-ancestors 'none'");
  assert.equal(res.headers.get('cache-control'),'no-store');
  for (const f of ['microphone','camera','geolocation','display-capture']) {
    assert.ok(res.headers.get('permissions-policy').includes(f+'=()'));
  }
  for (const path of ['/device-panel.html?target=watch','/device-panel.template.html','/device-panel.js']) {
    assert.equal((await fetch(root+path)).status,404);
  }
  assert.equal((await fetch(root+'/device-panel.html',{method:'POST'})).status,404);
  assert.equal(calls,0);
});
