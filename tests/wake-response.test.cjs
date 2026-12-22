'use strict';
const test=require('node:test');
const a=require('node:assert/strict');
const create=require('../web/wake-request.js');
const flush=()=>new Promise(resolve=>setImmediate(resolve));

function setup(t){
  let now=0;
  const timers=new Set(),calls=[];
  t.mock.method(globalThis,'setTimeout',(fn,ms)=>{
    const item={fn,ms};timers.add(item);return item;
  });
  t.mock.method(globalThis,'clearTimeout',item=>timers.delete(item));
  const session=create({profile:'test',language:'tr',now:()=>now,
    respond(body,signal){return new Promise((resolve,reject)=>calls.push({signal,resolve,reject}))}});
  function send(){
    session.begin()({text:'Jarvis',final:true});
    const review=session.preview('Test');
    const state={review};
    session.confirm(review,true).then(r=>state.result=r);
    return state;
  }
  async function advance(ms,run=true){
    now+=ms;
    if(run)for(const item of [...timers]){
      item.ms-=ms;
      if(item.ms<=0){timers.delete(item);item.fn()}
    }
    await flush();
  }
  return {session,send,calls,timers,advance};
}
test('An unresponsive provider cannot hold the caller after three seconds',async t=>{
  const {send,advance,calls,timers,session}=setup(t);
  const r=send();
  await advance(2999);a.equal(r.result,undefined);
  await advance(1);a.deepEqual(r.result,{status:'timeout'});
  a.ok(calls[0].signal.aborted);
  a.equal((await session.confirm(r.review,true)).status,'blocked');
  await advance(60000);a.equal(calls.length,1);a.equal(timers.size,0);
});
test('Manual cancel settles immediately even if the provider ignores abort',async t=>{
  const {send,session,timers}=setup(t);
  const r=send();session.cancel();await flush();
  a.deepEqual(r.result,{status:'stale'});a.equal(timers.size,0);
});
test('A late reply cannot replace a new approved answer',async t=>{
  const {send,calls,advance}=setup(t);
  const old=send();await advance(3000);
  const current=send();calls[0].resolve('old');await flush();
  a.deepEqual(old.result,{status:'timeout'});a.equal(current.result,undefined);
  calls[1].resolve('new');await flush();
  a.deepEqual(current.result,{status:'ok',answer:'new'});a.equal(calls.length,2);
});
test('A late rejection does not retry or leak into the following request',async t=>{
  const {send,calls,advance}=setup(t);
  const old=send();await advance(3000);calls[0].reject(Error('late'));
  await flush();a.deepEqual(old.result,{status:'timeout'});a.equal(calls.length,1);
});
test('A delayed timer cannot accept a response at the deadline',async t=>{
  const {send,calls,advance}=setup(t);
  const r=send();await advance(3000,false);calls[0].resolve('late');
  await flush();a.deepEqual(r.result,{status:'timeout'});
});
test('Starting another turn settles the first without awaiting its provider',async t=>{
  const {send,calls,advance}=setup(t);
  const old=send();await advance(2500);const fresh=send();await advance(500);
  a.deepEqual(old.result,{status:'stale'});a.equal(fresh.result,undefined);
  a.equal(calls[1].signal.aborted,false);
  calls[1].resolve('ok');await flush();a.equal(fresh.result.status,'ok');
});
test('A completed response disarms its timer and ignores a queued callback',async t=>{
  const {send,calls,timers}=setup(t);
  const r=send(),queued=[...timers][0];a.equal(queued.ms,3000);
  calls[0].resolve('ok');await flush();a.equal(timers.size,0);
  const fresh=send();queued.fn();calls[1].resolve('next');await flush();
  a.equal(r.result.status,'ok');a.equal(fresh.result.answer,'next');
});
