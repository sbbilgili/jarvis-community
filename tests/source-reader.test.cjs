const test=require('node:test'),assert=require('node:assert/strict');
const api=require('../web/source-reader.js');
const bytes=s=>new TextEncoder().encode(s);
const meta=b=>({name:'Pilot.py',type:'text/x-python',size:b.length});
const open=s=>{const b=bytes(s);return api.create().open(meta(b),()=>b)};
test('Code citations preserve exact indentation, BOM, mixed endings, empty lines and Turkish names',async()=>{
  const item=await open('\uFEFF# Örnek\r\n\rdef ölçü():\n    return 0\n');
  assert.equal(item.lines,4);
  assert.deepEqual(item.lookup('ölçü').sources,[{line:3,quote:'def ölçü():'}]);
  assert.deepEqual(item.lookup('2-4').sources.map(s=>s.quote),['','def ölçü():','    return 0']);
  assert.equal(item.lookup('ölç').status,'missing');
});
test('Code lookup accepts only literal names or bounded line ranges',async()=>{
  const item=await open('item = 0\n'.repeat(7));
  for(const bad of ['0','1-6','6-3','8','.*','../a.py','item()','1\n2'])assert.equal(item.lookup(bad).status,'invalid');
  assert.equal(item.lookup('item').count,7);assert.equal(item.lookup('item').sources.length,5);
});
test('Reject sensitive labels, split assignments, keys, addresses and invisible controls before indexing',async()=>{
  for(const marker of ['API_KEY =','userPassword =','aPi-\nKeY:','şifre =','Authorization: Bearer','-----BEGIN PRIVATE KEY-----',
    'https://name:demo@host.invalid','user@example.invalid','a'.repeat(36),'test\u202etest','sıfır\u200b']){
    const item=await open('ordinary = 3\n'+marker+'\nSYNTHETIC_ONLY');
    assert.deepEqual(item,{status:'blocked'});
  }
});
test('No read for paths, directories, private names, wrong types or size',async()=>{
  let reads=0;
  for(const patch of [{name:'.env'},{name:'.env.js'},{name:'secret.py'},{name:'dir/a.py'},{name:'C:\\a.js'},
    {name:'test.js.exe'},{type:'text/html'},{size:65537},{webkitRelativePath:'folder/test.py'}]){
    const r=await api.create().open({...meta(bytes('x')),...patch},()=>{reads++});
    assert.equal(r.status,'invalid');
  }
  assert.equal(reads,0);
});
test('Reject invalid encoding, binary data and extra lines',async()=>{
  for(const b of [Uint8Array.of(255),Uint8Array.of(0,3)])assert.equal((await api.create().open(meta(b),()=>b)).status,'encoding');
  assert.equal((await open('x\n'.repeat(5001))).status,'large');
  assert.equal((await open('x '.repeat(300))).lookup('1').status,'long');
});
test('Late source after cancellation or replacement cannot return results',async()=>{
  const r=api.create(),b=bytes('ok');
  for(const action of [()=>r.cancel(),()=>r.open(meta(b),()=>b)]){
    let finish;
    const pending=r.open(meta(b),()=>new Promise(resolve=>{finish=resolve}));
    action();finish(b);
    assert.deepEqual(await pending,{status:'cancelled'});
  }
});
test('Source timeout does not release text',async()=>{
  let t=0;const b=bytes('safe');
  const r=await api.create(()=>t).open(meta(b),()=>{t=3001;return b});
  assert.deepEqual(r,{status:'timeout'});
});
test('Code preview has no evaluation, external scripts, command or persistence APIs',async()=>{
  const {buildSource}=await import('../checks/build-pilot.mjs');
  const html=await buildSource();
  assert.match(html,/connect-src 'none'/);
  assert.match(html,/form-action 'none'/);
  assert.doesNotMatch(html,/JarvisCommands|<script[^>]+src=|\.innerHTML|\bfetch\(|\beval\(|new Function|import\(|localStorage|indexedDB/);
});
