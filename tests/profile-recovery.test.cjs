const test=require('node:test'),a=require('node:assert/strict');
const R=require('../web/profile-recovery.js');
const snap=(f,k,epoch=0)=>({head:{...f.head,slot:k,epoch},live:f[k].live});
for(const k of ['A','B']){
 const other=k==='A'?'B':'A';
 test(k+' restores one linked record only',()=>{
   const f=R.initial(),s=R.session(),x=snap(f,k),b=f[k].backup,orig=structuredClone(f);
   const plan=s.preview(x,b),added=structuredClone(plan.task);
   plan.task.note.text='mutated';
   const next=s.commit(x,b,plan.ticket,true);
   a.deepEqual(next.current.tasks,[...x.live.current.tasks,added]);
   a.equal(next.current.history.at(-1).action,'restore');
   a.equal(s.preview({...x,live:next},b),null);
   a.equal(s.commit(x,b,plan.ticket,true),null);
   a.deepEqual(f,orig);
 });
 test(k+' rejects foreign and relabelled backup before preview',()=>{
   const f=R.initial(),s=R.session(),x=snap(f,k),b=f[k].backup;
   const p=s.preview(x,b);
   for(const foreign of [f[other].backup,{...b,raw:f[other].backup.raw},{...b,id:crypto.randomUUID()},{...b,raw:b.raw.slice(1)}]){
     a.throws(()=>s.preview(x,foreign));
   }
   a.equal(s.commit(x,b,p.ticket,true),null);
 });
 for(const mode of ['switch','return','edit','swap','cancel','restart','no consent']){
   test(k+' blocks old approval after '+mode,()=>{
     const f=R.initial(),s=R.session(),x=snap(f,k),b=f[k].backup;
     const p=s.preview(x,b);
     const current=mode==='switch'?snap(f,other,1):mode==='return'?snap(f,k,2):structuredClone(x);
     if(mode==='edit')current.live.current.tasks[0].note.text='new';
     if(mode==='cancel')s.cancel();
     const target=mode==='restart'?R.session():s;
     a.equal(target.commit(current,mode==='swap'?f[other].backup:b,p.ticket,mode!=='no consent'),null);
   });
 }
}
