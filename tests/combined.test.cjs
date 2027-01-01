'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const bridge=require('../web/wake-bridge.js'),dialogue=require('../web/dialogue.js');
for(const language of ['tr','en']){
 const topic=language==='tr'?'Rüzgâr':'Wind',why=language==='tr'?'Neden?':'Why?';
 function setup(timeout=3000){
  const calls=[];let t=0;
  const provider=id=>(body,signal)=>new Promise((resolve,reject)=>calls.push({id,body,signal,resolve,reject}));
  const now=()=>t;
  const x=bridge(dialogue.create({respond:provider('A'),alternate:provider('B'),timeout,now}),language,now);
  function draft(value){t+=2000;a.equal(x.capture()('Jarvis'),'wake');a.ok(x.approve(true)(value))}
  async function seed(){
   draft(topic);const q=x.send();calls[0].resolve('ok');a.equal(await q,'reading');a.ok(x.completion()());
  }
  return {x,calls,draft,seed,advance:n=>t+=n};
 }
 const check=(title,fn)=>test(language+' B01-B03 '+title,fn);
 check('switch mid follow-up, late reply, single new response and explicit context',async()=>{
  const {x,calls,draft,seed}=setup();await seed();draft(why);const old=x.send(true);
  a.equal(await x.send(true),'blocked');a.ok(x.select('B'));a.ok(calls[1].signal.aborted);
  a.equal(await old,'stale');a.equal(x.view().mode,'asleep');a.equal(await x.send(true),'blocked');
  draft(why);const current=x.send(true);a.equal(calls.length,3);a.equal(calls[2].id,'B');
  a.deepEqual(calls[2].body.history,[{question:topic,answer:'ok'}]);calls[1].resolve('late');
  calls[2].resolve(dialogue.answer(calls[2].body));a.equal(await current,'reading');
  a.equal(x.view().history.length,2);a.ok(x.view().history[1].answer.includes(topic));
 });
 check('no transcript transfer by default, no fallback on failure',async()=>{
  const {x,calls,draft,seed}=setup();await seed();x.select('B');draft(why);const q=x.send('true');
  a.equal(calls[1].body.history,undefined);calls[1].reject(Error('fixture'));a.equal(await q,'error');
  a.equal(calls.length,2);a.equal(x.view().history[0].question,topic);
 });
 check('A B A invalidates old permit, draft, wake callback and playback',async()=>{
  const {x,calls,draft}=setup();const wake=x.capture();x.capture()('Jarvis');const old=x.approve(true);
  x.select('B');x.select('A');a.equal(wake('Jarvis'),'stale');a.equal(old('old'),false);
  draft('discard');x.select('B');a.equal(await x.send(),'blocked');
  draft(topic);const q=x.send();calls[0].resolve('ok');await q;const done=x.completion();
  x.select('A');a.equal(done(),false);a.equal(x.view().history.length,1);
 });
 check('profile reset forgets model and prior turns even on return',async()=>{
  const {x,calls,draft,seed}=setup();await seed();x.select('B');draft(why);const q=x.send(true);
  x.change('work',language);a.equal(x.view().model,'A');a.ok(calls[1].signal.aborted);
  calls[1].resolve('old');a.equal(await q,'stale');a.deepEqual(x.view().history,[]);
  x.change('personal',language);a.deepEqual(x.view().history,[]);
 });
 check('deadline at boundary preserves prior history and does not retry',async()=>{
  const {x,calls,draft,seed,advance}=setup();await seed();draft(why);const q=x.send(true);
  advance(3000);calls[1].resolve('late');a.equal(await q,'timeout');a.deepEqual(x.view().history,[{question:topic,answer:'ok'}]);
  a.equal(x.view().history.length,1);a.equal(x.view().mode,'asleep');a.equal(calls.length,2);
 });
 check('timer aborts an unfinished request even when the provider ignores it',async()=>{
  const {x,calls,draft}=setup(20);draft(topic);const q=x.send();
  a.equal(await q,'timeout');a.ok(calls[0].signal.aborted);calls[0].resolve('late');
  await new Promise(r=>setImmediate(r));a.deepEqual(x.view().history,[]);a.equal(calls.length,1);
 });
 check('interrupt then switch revokes the follow-up window',async()=>{
  const {x,calls,draft}=setup();draft(topic);const q=x.send();a.ok(x.interrupt());
  x.select('B');a.equal(x.approve(true),null);calls[0].resolve('late');a.equal(await q,'stale');
  a.deepEqual(x.view().history,[]);
 });
 check('same or unsupported model leaves current turn intact',async()=>{
  const {x,calls,draft}=setup();draft(topic);const q=x.send();a.equal(x.select('cloud'),false);
  a.ok(x.select('A'));a.equal(calls[0].signal.aborted,false);calls[0].resolve('ok');a.equal(await q,'reading');
 });
 check('sleep during alternate response discards it and requires another wake',async()=>{
  const {x,calls,draft}=setup();x.select('B');draft(topic);const q=x.send();x.sleep();
  a.equal(await q,'stale');calls[0].reject(Error('late'));a.equal(x.approve(true),null);
  a.equal(x.view().model,'B');a.deepEqual(x.view().history,[]);
 });
}
