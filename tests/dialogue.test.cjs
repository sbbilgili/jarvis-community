'use strict';
const {test}=require('node:test'),a=require('node:assert/strict');
const {create,answer}=require('../web/dialogue.js');
for(const language of ['tr','en']){
 const tr=language==='tr',topic=tr?'Güneş enerjisi':'Solar energy',example=tr?'Örnek ver':'Give an example',summary=tr?'Özetle':'Summarize',why=tr?'Neden?':'Why?';
 const fresh=()=>create({language,respond:answer});
 async function turn(s,q,inc=true){
  const r=await s.send(q,inc);a.equal(r.status,'ok');a.ok(s.finish(r.ticket));return r.answer;
 }
 const check=(name,fn)=>test(language+' B03 '+name,fn);
 check('topic, example and summary retain the original subject',async()=>{
  const s=fresh();await turn(s,topic);a.ok((await turn(s,example)).includes(topic));
  a.ok((await turn(s,summary)).includes(topic));a.ok((await turn(s,why)).includes(topic));a.equal(s.recent().length,3);
 });
 check('explicit context only and no invented subject',async()=>{
  const s=fresh();await turn(s,topic);a.equal(await turn(s,why,'true'),answer({language,question:why}));
  a.equal(s.recent().length,1);
 });
 check('topic replacement overrides earlier topic',async()=>{
  const s=fresh();await turn(s,topic);await turn(s,'Didim');const r=await turn(s,summary);
  a.ok(r.includes('Didim'));a.ok(!r.includes(topic));
 });
 check('interrupt output, stale completion, explicit restart and one draft',async()=>{
  const s=fresh(),r=await s.send(topic);a.equal(s.listen(true),null);a.ok(s.stop());
  a.equal(s.state(),'idle');a.equal(s.listen(1),null);a.equal(s.listen(false),null);
  const grant=s.listen(true);a.ok(grant);a.equal(s.finish(r.ticket),false);
  a.equal(s.draft({...grant},why),null);a.equal(s.draft(grant,why),why);a.equal(s.draft(grant,why),null);
  a.equal(s.recent().length,1);a.ok((await turn(s,why)).includes(topic));
 });
 check('profile switch invalidates delayed response even on return',async()=>{
  let resolve;const s=create({language,respond:b=>b.question===topic?new Promise(r=>resolve=r):answer(b)});
  const old=s.send(topic);s.reset('work');const r=await s.send(example,true);
  resolve('late');a.equal((await old).status,'stale');a.equal(s.state(),'reading');
  a.equal(r.answer,answer({language,question:example}));s.reset('personal');a.deepEqual(s.recent(),[]);
 });
 check('language change revokes input and old completion',async()=>{
  const s=fresh(),r=await s.send(topic);s.stop();const old=s.listen(true);
  s.reset('personal',tr?'en':'tr');const current=s.listen(true);
  a.equal(s.draft(old,'old'),null);a.equal(s.finish(r.ticket),false);a.deepEqual(s.recent(),[]);
  a.equal(s.draft(current,'new'),'new');
 });
 check('listen expiry at boundary and cancellation',()=>{
  let time=0;const s=create({language,respond:answer,now:()=>time});
  const p=s.listen(true);time=14999;a.equal(s.state(),'listening');time++;a.equal(s.draft(p,topic),null);
  const n=s.listen(true);s.stop();a.equal(s.draft(n,topic),null);a.equal(s.state(),'idle');
 });
 check('busy and cancellation never replay a pending question',async()=>{
  let done,count=0;const s=create({language,respond:body=>{count++;return body.question===why?new Promise(r=>done=r):answer(body)}});
  await turn(s,topic);const old=s.send(why,true);a.equal((await s.send('x')).status,'busy');
  s.stop();done('discard');a.equal((await old).status,'stale');a.equal(count,2);
  a.ok((await turn(s,summary)).includes(topic));a.equal(s.recent().length,2);
 });
 check('return from work starts empty, no mutable alias',async()=>{
  const s=fresh();s.reset('work');await turn(s,topic);s.recent()[0].question='tampered';
  a.equal(s.recent()[0].question,topic);s.reset('personal');a.deepEqual(s.recent(),[]);
 });
}
