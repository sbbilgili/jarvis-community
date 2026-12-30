'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const F=require('../web/field-merge.js'),I=require('../web/merge-interrupt.js');
function trial(){
 const raw=JSON.stringify(F.fixture('both'));
 const seed=I.change(undefined,undefined,'seed',raw);
 const pending=I.change(seed,seed,'begin');
 function finish(note,reminder){
   const s=F.session(),d=I.verify(pending),p=s.preview(d,{note,reminder});
   return I.change(pending,pending,'finish',JSON.stringify(s.commit(d,p.ticket,true)));
 }
 return {seed,pending,finish};
}
for(const pair of ['AA','AB','BA','BB'])test('silent recovery '+pair,()=>{
 const {seed,pending,finish}=trial(),saved=finish(...pair);
 const d=I.reconcile(pending,saved);
 a.deepEqual(I.reconcile(undefined,saved),d);
 a.deepEqual(I.reconcile(saved,saved),d);
 a.deepEqual(I.reconcile(seed,saved),d);
 a.deepEqual({...d,result:null},I.verify(seed));
 a.equal(F.session().preview(d,d.result.picks),null);
 a.throws(()=>I.reconcile(saved,pending));
 a.throws(()=>I.reconcile(saved,seed));
 a.throws(()=>I.reconcile(saved,undefined));
});
test('reject two conflicting decisions for a completed trial',()=>{
 const {finish}=trial();
 a.throws(()=>I.reconcile(finish('A','B'),finish('B','A')));
});
test('reject rollback and damaged data',()=>{
 const {seed,pending}=trial();
 a.throws(()=>I.reconcile(pending,seed));
 a.throws(()=>I.reconcile(pending,{raw:seed.raw.slice(1),attempt:1}));
});
test('a different trial requires new choices',()=>{
 const x=trial(),next=trial().seed;
 a.equal(I.reconcile(x.finish('A','B'),next).result,null);
});
