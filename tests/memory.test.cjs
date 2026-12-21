const {test}=require('node:test');
const a=require('node:assert/strict');
const {webcrypto}=require('node:crypto');
const Chat=require('../web/chat.js');
const fs=require('node:fs');
const path=require('node:path');
const turns=[{question:'Güneş enerjisi ☀️',answer:'Konu\nAşama 1'},{question:'Örnek ver',answer:'Güneşli çatı'}];
const password='a synthetic phrase for tests';
function setup(options={}){
  const data=new Map();
  const storage={
    getItem:k=>data.get(k)??null,
    setItem:(k,v)=>data.set(k,v),
    removeItem:k=>data.delete(k)
  };
  const args={language:'tr',mode:'practice',crypto:webcrypto,storage,...options};
  const create=override=>require('../web/chat-memory.js').create({...args,...override});
  const memory=create();
  const save=(extra={})=>memory.save({expected:null,password,turns,...extra});
  return {memory,data,storage,save,create};
}
test('Creating a session and chatting writes no memory until a save',async()=>{
  const {memory,data}=setup();
  const chat=Chat.create('tr',()=> 'Yanıt');
  await chat.send('Bir soru');
  a.equal(data.size,0);a.equal(memory.inspect(),null);
});
test('The saved value contains no visible transcript or password and opens across sessions',async()=>{
  const {memory,data,create,save}=setup();
  await save();
  const expected=memory.inspect();
  a.equal(data.size,1);a.match(expected,/^v1\./);
  for(const clear of [password,...turns.flatMap(t=>[t.question,t.answer])])a.ok(!expected.includes(clear));
  a.deepEqual(await create().open({password,expected}),turns);
});
test('Re-saving identical text changes the encrypted value and requires explicit replacement',async()=>{
  const {memory,save}=setup();await save();
  const expected=memory.inspect();
  await a.rejects(save({expected}),/confirm/);
  await save({expected,replace:true});a.notEqual(memory.inspect(),expected);
  await a.rejects(save({expected,replace:true}),/changed/);
});
test('Wrong password and modified ciphertext preserve the stored copy',async()=>{
  const {memory,save,data}=setup();await save();
  const expected=memory.inspect();
  await a.rejects(memory.open({password:'another synthetic phrase',expected}),/unlock/);
  a.equal(memory.inspect(),expected);
  const bad=expected.slice(0,50)+(expected[50]==='a'?'b':'a')+expected.slice(51);
  data.set([...data.keys()][0],bad);
  await a.rejects(memory.open({password,expected:bad}),/unlock/);
  a.equal(memory.inspect(),bad);
});
test('Moving a record to a different language or mode prevents decryption',async()=>{
  const {memory,save,create,storage}=setup();await save();
  const expected=memory.inspect();
  for(const opt of [{language:'en'},{mode:'live'},{mode:'sample'}]){
    const other=create(opt);a.equal(other.inspect(),null);
    const moved=create({...opt,storage:{...storage,getItem:()=>expected}});
    await a.rejects(moved.open({password,expected}),/unlock/);
  }
});
test('Unsupported scopes and invalid messages are refused before writing',async()=>{
  const {create,save,data}=setup();
  a.throws(()=>create({mode:'tasks'}));a.throws(()=>create({language:'es'}));
  for(const invalid of [[],null,[{}],[turns[0],...turns,turns[1]],
    [{...turns[1],role:'system'}],[{...turns[1],question:' '}],[{...turns[1],answer:'x'.repeat(4001)}]]){
    await a.rejects(save({turns:invalid}),/invalid/);
  }
  for(const bad of ['short',' '.repeat(16),null,12,'x'.repeat(129)])await a.rejects(save({password:bad}),/password/);
  a.equal(data.size,0);
});
test('Bad headers, large input and truncated values fail closed without removing data',async()=>{
  for(const raw of ['','{}','v1.invalid!' ,'v1.abc=','v2.'+'a'.repeat(128),'v1.'+'A'.repeat(200000)]){
    const {memory}=setup({storage:{getItem:()=>raw}});
    await a.rejects(memory.open({password,expected:raw}),/unlock/);
    a.equal(memory.inspect(),raw);
  }
});
test('Unavailable storage, quota errors and failed readback are reported without a plaintext fallback',async()=>{
  const blocked=setup({storage:{getItem(){throw Error('denied')}}});
  a.throws(()=>blocked.memory.inspect(),/storage/);
  const {storage,save,data}=setup();storage.setItem=()=>{throw Error('quota')};
  await a.rejects(save(),/storage/);
  storage.setItem=()=>{};await a.rejects(save(),/storage/);
  a.equal(data.size,0);
  const empty=setup({crypto:null});await a.rejects(empty.save(),/crypto/);
  a.equal(empty.data.size,0);
});
test('Only the selected slot can be removed and a stale delete is rejected',async()=>{
  const {memory,save,data}=setup();data.set('tasks','untouched');
  await save();const expected=memory.inspect();
  await a.rejects(memory.erase({expected}),/confirm/);
  await a.rejects(memory.erase({expected:'old',confirm:true}),/changed/);
  await memory.erase({expected,confirm:true});
  a.equal(memory.inspect(),null);a.equal(data.get('tasks'),'untouched');
});
test('Closing while encryption or decryption is pending discards the result',async()=>{
  const {memory,save,data}=setup();
  const first=new AbortController();
  const write=save({signal:first.signal});first.abort();
  await a.rejects(write,/cancelled/);a.equal(data.size,0);
  await save();const expected=memory.inspect();
  const second=new AbortController();
  const read=memory.open({password,expected,signal:second.signal});second.abort();
  await a.rejects(read,/cancelled/);a.equal(memory.inspect(),expected);
});
test('A second tab changing the slot during encryption wins over an outdated writer',async()=>{
  const {memory,storage,save}=setup();
  const write=save();storage.getItem=()=> 'another tab';
  await a.rejects(write,/changed/);a.equal(memory.inspect(),'another tab');
});
test('All three maximum-size pairs including Unicode and control characters survive a round trip',async()=>{
  const {save,memory}=setup();
  const big=Array.from({length:3},()=>({question:'早'.repeat(1000),answer:'\u0001'.repeat(3999)+'a'}));
  await save({turns:big});a.deepEqual(await memory.open({password,expected:memory.inspect()}),big);
});
test('Restore is local, copies values and never silently opts the next question into history',async()=>{
  const calls=[],chat=Chat.create('tr',p=>{calls.push(p);return 'yeni'});
  const copy=structuredClone(turns);
  a.equal(chat.restore(copy),true);copy[0].answer='modified';
  a.deepEqual(chat.recent(),turns);a.equal(calls.length,0);
  a.equal(chat.restore(turns),false);
  await chat.send('bağımsız');a.equal(calls[0].history,undefined);
  chat.clear();a.ok(chat.restore(turns));await chat.send('açıkla',true);
  a.deepEqual(calls[1].history,turns);
});
test('A pending request or malformed snapshot cannot be replaced by restore',async()=>{
  const chat=Chat.create('tr',()=> 'yanıt');
  a.equal(chat.restore([{...turns[0],tools:[]}]),false);
  const request=chat.send('yeni');
  a.equal(chat.restore(turns),false);await request;
  a.equal(chat.recent()[0].question,'yeni');
});
test('Memory exercise is reproducible, versioned and isolated from provider, microphone and task code',async()=>{
  const {buildMemory}=await import('../checks/build-pilot.mjs');
  const page=await buildMemory();
  a.equal(page,await buildMemory());a.match(page,/connect-src 'none'/);
  a.ok(page.includes('v'+require('../package.json').version));
  a.match(page,/MIT License/);
  a.doesNotMatch(page,/fetch\(|getUserMedia|SpeechRecognition|<script src|innerHTML|\/api\/|JarvisCommands|XMLHttpRequest|sendBeacon|indexedDB/);
  const bodies=[...page.matchAll(/<(script|style)>([\s\S]*?)<\/\1>/g)];
  a.equal(bodies.length,6);
  for(const [, ,body] of bodies)a.ok(page.includes("'sha256-"+require('node:crypto').createHash('sha256').update(body).digest('base64')+"'"));
  const module=fs.readFileSync(path.join(__dirname,'../web/chat-memory.js'),'utf8');
  a.doesNotMatch(module,/Math.random|console\.|localStorage|\.clear\(/);
});
test('A delayed storage lock rechecks cancellation and never resurrects a deleted snapshot',async()=>{
  let perform,notify;
  const ready=new Promise(resolve=>{notify=resolve});
  const {memory,save}=setup({locks:{request:(key,options,fn)=>new Promise((resolve,reject)=>{
    perform=()=>{try{resolve(fn())}catch(error){reject(error)}};notify();
  })}});
  const controller=new AbortController();
  const work=save({signal:controller.signal});
  await ready;
  controller.abort();perform();
  await a.rejects(work,/cancelled/);a.equal(memory.inspect(),null);
});
test('Two serialized writers cannot both commit against the same empty snapshot',async()=>{
  let last=Promise.resolve();
  const {memory,save}=setup({locks:{request:(_,fn)=>{
    const result=last.then(fn);last=result.catch(()=>{});return result;
  }}});
  const results=await Promise.allSettled([save(),save()]);
  a.equal(results.filter(r=>r.status==='fulfilled').length,1);
  a.equal(results.find(r=>r.status==='rejected').reason.message,'changed');
  a.ok(memory.inspect());
});
