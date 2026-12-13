const {test}=require('node:test');
const a=require('node:assert/strict');
const {create,modelInput,limits}=require('../web/chat.js');
const {createHash}=require('node:crypto');

test('Only an explicit true adds previous questions and replies to the next request', async()=>{
  const sent=[];
  const chat=create('tr',body=>{sent.push(body);return ' Yanıt '+body.question+' '});
  await chat.send(' İlk soru ',true);
  await chat.send('İkinci soru',true);
  await chat.send('Yeni konu');
  await chat.send('Dördüncü','true');
  a.deepEqual(sent,[
    {language:'tr',question:'İlk soru'},
    {language:'tr',question:'İkinci soru',history:[{question:'İlk soru',answer:'Yanıt İlk soru'}]},
    {language:'tr',question:'Yeni konu'},
    {language:'tr',question:'Dördüncü'}
  ]);
  a.deepEqual(chat.recent(),[{question:'Dördüncü',answer:'Yanıt Dördüncü'}]);
});
test('A long follow-up chain keeps only the three most recent completed pairs',async()=>{
  const sent=[];
  const chat=create('en',body=>{sent.push(body);return 'ok'});
  for(let n=1;n<=10;n++)await chat.send(String(n),true);
  a.deepEqual(sent.at(-1).history.map(t=>t.question),['7','8','9']);
  a.deepEqual(chat.recent().map(t=>t.question),['8','9','10']);
  a.equal(Math.max(...sent.map(p=>p.history?.length||0)),limits.pairs);
});
test('Reading a snapshot or mutating a provider payload cannot change retained history',async()=>{
  const chat=create('en',body=>{
    if(body.history)body.history[0].question='changed';
    return 'answer';
  });
  await chat.send('original');
  chat.recent()[0].answer='changed';
  await chat.send('more',true);
  a.deepEqual(chat.recent()[0],{question:'original',answer:'answer'});
});
test('Different windows have independent local history and clear independently',async()=>{
  const first=create('tr',()=> 'A'), next=create('tr',()=> 'B');
  await first.send('one');
  a.deepEqual(next.recent(),[]);
  await next.send('two');
  first.clear();
  a.deepEqual(first.recent(),[]);
  a.deepEqual(next.recent(),[{question:'two',answer:'B'}]);
});
test('Invalid inputs and options never invoke a provider',async()=>{
  let called=false;
  const chat=create('en',()=>{called=true});
  for(const bad of [null,{},[],2,'  ','x'.repeat(1001)]){
    a.equal((await chat.send(bad)).status,'invalid');
    a.equal(modelInput(bad),null);
  }
  a.equal(called,false);
  a.throws(()=>create('xx',()=>{}),TypeError);
  a.throws(()=>create('tr'),TypeError);
});
test('Errors, rate limits and malformed responses are not retried or added to context',async()=>{
  let count=0;
  const chat=create('en',({question})=>{
    count++;
    if(question==='limit')throw {status:429};
    if(question==='error')throw Error('private details');
    if(question==='bad')return {text:'unexpected'};
    if(question==='long')return 'a'.repeat(4001);
    if(question==='empty')return ' ';
    return 'first';
  });
  await chat.send('start');
  for(const value of ['limit','bad','long','empty','error']){
    a.deepEqual(await chat.send(value,true),{status:value==='limit'?'slow':'error'});
  }
  a.equal(count,6);
  a.deepEqual(chat.recent(),[{question:'start',answer:'first'}]);
});
test('A double click is ignored and a late reply after clearing cannot overwrite a new request',async()=>{
  const queue=[];
  const chat=create('tr',(body,signal)=>new Promise(resolve=>queue.push({resolve,signal,body})));
  const old=chat.send('Geçmiş');
  a.deepEqual(await chat.send('Yinelenen'),{status:'busy'});
  a.equal(queue.length,1);
  chat.clear();
  a.equal(queue[0].signal.aborted,true);
  const fresh=chat.send('Yeni',true);
  a.equal(queue[1].body.history,undefined);
  queue[0].resolve('Gecikmiş');
  a.deepEqual(await old,{status:'stale'});
  a.equal((await chat.send('duplicate')).status,'busy');
  queue[1].resolve('Yeni yanıt');
  a.equal((await fresh).status,'ok');
  a.deepEqual(chat.recent(),[{question:'Yeni',answer:'Yeni yanıt'}]);
});
test('Clearing also discards a rejected promise from a cancelled request',async()=>{
  const chat=create('en',(_,signal)=>new Promise((resolve,reject)=>{
    signal.addEventListener('abort',()=>reject(Error('cancelled')),{once:true});
  }));
  const p=chat.send('abort');
  chat.clear();
  a.deepEqual(await p,{status:'stale'});
  a.deepEqual(chat.recent(),[]);
});
test('Standalone chat is deterministic, has verified inline hashes, and needs no device or API',async()=>{
  const {buildChat}=await import('../checks/build-pilot.mjs');
  const page=await buildChat();
  a.equal(page,await buildChat());
  a.match(page,/connect-src 'none'/);
  a.match(page,/MIT License/);
  a.ok(page.includes('v'+require('../package.json').version));
  a.doesNotMatch(page,/localStorage|sessionStorage|indexedDB|fetch\(|getUserMedia|<script src|innerHTML|\/api\/|SpeechRecognition/);
  const chunks=[...page.matchAll(/<(script|style)>([\s\S]*?)<\/\1>/g)];
  a.equal(chunks.length,4);
  for(const [, ,body] of chunks){
    a.ok(page.includes("'sha256-"+createHash('sha256').update(body).digest('base64')+"'"));
  }
});
