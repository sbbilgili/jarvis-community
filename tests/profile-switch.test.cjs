const test=require('node:test'),a=require('node:assert/strict');
const R=require('../web/profile-recovery.js');
for(const slot of ['A','B']){
 const target=slot==='A'?'B':'A';
 function sample(){
   const f=R.initial(),old={head:{...f.head,slot},live:f[slot].live};
   const b=f[slot].backup,s=R.session(),p=s.preview(old,b);
   const saved={head:old.head,live:s.commit(old,b,p.ticket,true)};
   return {old,saved,b};
 }
 test(slot+' switch after silent commit updates only pointer',()=>{
   const {old,saved}=sample(),before=structuredClone(saved);
   a.deepEqual(R.switchHead(saved,old,target),{...old.head,epoch:1,slot:target});
   a.deepEqual(saved,before);
 });
 test(slot+' cancelled restore keeps original and allows switch',()=>{
   const {old}=sample();
   a.equal(R.switchHead(old,old,target).slot,target);
   a.equal(old.live.current.tasks.length,2);
 });
 test(slot+' reject stale epoch, foreign source, invalid target',()=>{
   const {old,saved}=sample();
   a.throws(()=>R.switchHead(saved,{...old,head:{...old.head,epoch:2}},target));
   a.throws(()=>R.switchHead(saved,sample().old,target));
   for(const invalid of [slot,'C',null])a.throws(()=>R.switchHead(saved,old,invalid));
 });
 test(slot+' completed restore consumes stale ticket, no second insertion',()=>{
   const {old,saved,b}=sample(),session=R.session(),p=session.preview(old,b);
   a.equal(session.commit(saved,b,p.ticket,true),null);
   a.equal(session.preview(saved,b),null);
   a.equal(saved.live.current.history.filter(e=>e.action==='restore').length,1);
 });
}
