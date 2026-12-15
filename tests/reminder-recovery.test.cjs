'use strict';
const {test}=require('node:test'),a=require('node:assert/strict');
const B=require('../web/backup'),T=require('../web/task-reminders');
const date='2030-05-14',at=hour=>Date.parse(date+'T'+hour+':00:00');
const now=at('08'),space={id:'cb376a7c-94b1-45b8-91e9-af5f021c501f',name:'Studio'};
function state(...items){
  return {revision:3,nextId:items.length+1,tasks:[],reminders:items.map(([title,at],i)=>({title,at,id:i+1}))};
}
const old=state(['Prova',at(10)]),local=state(['Prova',at(11)]);
const incoming=state(['PROVA',at(10)],['Prova',at(12)],['Kargo',at(14)]);
test('An older snapshot cannot silently undo a move or add a second time in the panel',()=>{
  for(const area of [space,null]){
    const saved=B.encode(old,now,'work',area);
    const later=T.move(old,1,{date,time:'11:00'},{now,space:area}).apply(old,now);
    const report=B.compare(later,saved,'work',area);
    a.equal(report.optionalCount,1);
    a.deepEqual(report.rows[0].similar,{title:'Prova',at:at(11),others:0});
    a.equal(report.reviewSelected().apply(later),later);
    const both=report.reviewSelected(report.rows).apply(later);
    a.deepEqual(both.reminders,[...later.reminders,{id:2,title:'Prova',at:at(10)}]);
    a.deepEqual(B.preview(later,saved,'work',area).apply(later),both);
    a.equal(B.compare(both,saved,'work',area).optionalCount,0);
    a.throws(()=>B.compare(later,saved,'work',area?null:space),/workspace/);
  }
});
test('Selections use normalized titles but preserve exact instants, order and new IDs',()=>{
  const s=state(['İŞ   Günü',at(10)],['İş günü',at(11)]);
  const raw=B.encode(state(['is gunu',at(10)+1],['İŞ   Günü',at(10)],['İŞ   Günü',at(10)],['iş günü',at(12)]));
  const r=B.compare(s,raw);
  a.equal(r.optionalCount,3);a.equal(r.rows[1].status,'same');
  a.equal(r.rows[2].similar.others,1);
  a.throws(()=>r.rows[0].similar.at=0,TypeError);
  a.doesNotMatch(JSON.stringify(r),/"id":/);
  const selection=[r.rows[3],r.rows[0]],plan=r.reviewSelected(selection);
  selection.length=0;plan.reminders[0].title='Changed';
  const next=plan.apply(s);
  a.deepEqual(next.reminders.slice(2),[{id:3,title:'is gunu',at:at(10)+1},{id:4,title:'iş günü',at:at(12)}]);
  a.equal(B.compare(next,raw).reviewSelected().apply(next),next);
  a.throws(()=>plan.apply(next),/stale/);
});
test('A fresh restore keeps intentional repeats and a replay matches their multiplicity',()=>{
  const raw=B.encode(state(['Check',now],['Check',now],['Check',now+1]));
  const s=state(),first=B.compare(s,raw).reviewSelected().apply(s);
  a.equal(first.reminders.length,3);
  const replay=B.compare(first,raw);
  a.equal(replay.counts.same,3);a.equal(replay.optionalCount,0);
  a.equal(replay.reviewSelected().apply(first),first);
});
test('Ordinary additions proceed independently. Foreign, stale or duplicate choices are rejected',()=>{
  const raw=B.encode(incoming),r=B.compare(local,raw),[one,two,other]=r.rows;
  a.deepEqual(r.reviewSelected().counts,{tasks:0,reminders:1,skipped:2});
  a.deepEqual(r.reviewSelected([two]).apply(local).reminders.map(x=>x.at),[at(11),at(12),at(14)]);
  for(const invalid of [null,{},[one,one],[other],[{...one}],[B.compare(local,raw).rows[0]],[0],new Array(1)]){
    a.throws(()=>r.reviewSelected(invalid),/selection/);
  }
  const changed=structuredClone(local);changed.reminders[0].at++;
  a.throws(()=>r.reviewSelected([one]).apply(changed),/stale/);
  a.throws(()=>B.compare(local,raw,'work'),/profile/);
});
test('The combined count limit applies to selected rows, never to declined ones',()=>{
  const s=state(...Array.from({length:4999},()=>['Prova',at(11)]));
  const r=B.compare(s,B.encode(incoming));
  a.throws(()=>r.reviewSelected([r.rows[0]]),/large/);
  a.equal(r.reviewSelected().apply(s).reminders.length,5000);
  a.equal(s.reminders.length,4999);
});
test('A combined plain list must still fit a new formatted backup',()=>{
  const title='録'.repeat(100);
  const s=state(...Array.from({length:2500},()=>[title,now]));
  const raw=B.encode(state(...Array.from({length:2500},()=>['記'.repeat(100),now])));
  // Use the remaining JSON escape budget for a true byte-limit case.
  const wide=Array.from({length:2500},(_,i)=>[String(i).padStart(4,'0')+'\ud800'.repeat(96),now]);
  const half=state(...wide);
  a.ok(B.encode(half).length<B.maxBytes);
  a.throws(()=>B.compare(half,raw).reviewSelected(),/large/);
  a.equal(B.compare(s,raw).reviewSelected().counts.reminders,2500);
});
test('Compact v4 input cannot create a new workspace too large to back up again',()=>{
  const file=JSON.parse(B.encode(state(),now,'work',space));
  file.reminders=Array.from({length:5000},()=>({title:'\ud800'.repeat(61),at:now}));
  const compact=JSON.stringify(file);
  a.ok(compact.length<B.maxBytes&&JSON.stringify(file,null,2).length>B.maxBytes);
  a.throws(()=>B.recover(compact),/large/);
});
