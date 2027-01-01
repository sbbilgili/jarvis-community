'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const {create}=require('../web/local-session.js');
const tick=()=>new Promise(r=>setImmediate(r));
for(const language of ['tr','en']){
 function fixture(opts={}){
  const calls=[];
  const fake=id=>(body,signal)=>new Promise((resolve,reject)=>calls.push({id,body,signal,resolve,reject}));
  return {calls,s:create({language,first:fake('A'),second:fake('B'),...opts})};
 }
 for(const [reason,act] of [['switched',s=>s.select('B')],['cancelled',s=>s.cancel()],['offline',s=>s.disconnect()],['cleared',s=>s.clear()]]){
  test(language+' B01 '+reason+' settles before uncooperative reply',async()=>{
   const {s,calls}=fixture();
   const seed=s.send('first');calls[0].resolve('one');await seed;
   const old=s.send('old',true);act(s);
   a.equal(calls[1].signal.aborted,true);a.deepEqual(await old,{status:reason});
   if(reason==='offline'){a.equal((await s.send('blocked')).status,'offline');s.reconnect()}
   const fresh=s.send('fresh',true);
   a.equal(calls.length,3);a.equal(calls[2].id,reason==='switched'?'B':'A');
   a.equal(calls[2].body.language,language);
   a.deepEqual(calls[2].body.history,reason==='cleared'?undefined:[{question:'first',answer:'one'}]);
   calls[1].resolve('late');await tick();
   a.equal((await s.send('busy')).status,'busy');
   calls[2].resolve('new');a.equal((await fresh).answer,'new');
   a.equal(s.recent().at(-1).answer,'new');a.equal(calls.length,3);
  });
 }
 test(language+' B01 timeout aborts and never retries',async()=>{
  const {s,calls}=fixture({timeout:15});
  a.equal((await s.send('a')).status,'timeout');a.ok(calls[0].signal.aborted);
  calls[0].reject(Error('late'));await tick();a.deepEqual(s.recent(),[]);a.equal(calls.length,1);
 });
 test(language+' B01 deadline wins even if the timer is delayed',async()=>{
  let n=0;const {s,calls}=fixture({now:()=>n});const p=s.send('a');n=3000;
  calls[0].resolve('late');a.equal((await p).status,'timeout');a.deepEqual(s.recent(),[]);
 });
 test(language+' B01 allowlist, context opt-in, error isolation and no fallback',async()=>{
  const {s,calls}=fixture();
  for(const id of ['cloud','__proto__','constructor',null,{},'https://example.invalid'])a.equal(s.select(id),false);
  a.equal(s.model(),'A');a.equal((await s.send(' ')).status,'invalid');a.equal(calls.length,0);
  const p=s.send('q');calls[0].resolve('ok');await p;s.select('B');
  const q=s.send('q2','true');a.equal(calls[1].body.history,undefined);
  calls[1].reject(Error('private'));a.deepEqual(await q,{status:'error'});
  a.equal(calls.length,2);a.deepEqual(s.recent(),[{question:'q',answer:'ok'}]);
  s.select('A');const r=s.send('q3',true);calls[2].body.history[0].answer='changed';
  calls[2].resolve(' ');a.equal((await r).status,'error');a.equal(s.recent()[0].answer,'ok');
 });
}
