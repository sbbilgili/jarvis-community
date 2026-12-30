(function(root,build){
 if(typeof module==='object'&&module.exports)module.exports=build(require('./merge-journal.js'));
 else root.JarvisInterrupt=build(root.JarvisJournal);
})(globalThis,J=>{
 'use strict';
 const pack=JSON.stringify;
 const database=globalThis.document?.body?.hasAttribute('data-recovery-panel')?
   'jarvis-isolated-main-217':'jarvis-synthetic-interrupt-214';
 function verify(row){
   if(row===undefined)return;
   const d=J.read(row.raw);
   if(pack(Object.keys(row).sort())!=='["attempt","raw"]'||(row.attempt!==null&&
      (d.result||!Number.isSafeInteger(row.attempt)||row.attempt<1)))throw Error('invalid attempt');
   return d;
 }
 // Never replace an observed decision with an older copy of the same trial.
 function reconcile(previous,current){
   const d=verify(current);
   if(!previous)return d;
   if(!d)throw Error('missing trial');
   const prior=verify(previous);
   if(prior.key!==d.key)return d;
   if(pack({...prior,result:null})!==pack({...d,result:null})||
      (prior.result&&previous.raw!==current.raw)||
      (!d.result&&(current.attempt??0)<(previous.attempt??0)))throw Error('inconsistent trial');
   return d;
 }
 function change(row,expected,action,next){
   const old=verify(row);
   if(pack(row)!==pack(expected))throw Error('stale preview');
   if(action==='begin'){
     if(!old||old.result||row.attempt===Number.MAX_SAFE_INTEGER)throw Error('closed');
     // Only the counter survives interruption. It cannot approve a merge.
     return {raw:row.raw,attempt:(row.attempt||0)+1};
   }
   const d=J.transition(row?.raw,expected?.raw,next);
   if(!(action==='seed'&&!d.result||action==='finish'&&d.result&&row.attempt))throw Error('bad transition');
   return {raw:next,attempt:null};
 }
 async function transact(expected,action,next,interrupt=false){
   const db=await new Promise((resolve,reject)=>{
     const q=indexedDB.open(database,1);
     q.onupgradeneeded=()=>q.result.createObjectStore('trials');
     q.onsuccess=()=>resolve(q.result);
     q.onerror=()=>reject(q.error);
   });
   try{
     return await new Promise((resolve,reject)=>{
       const tx=db.transaction('trials',action?'readwrite':'readonly',{durability:'strict'});
       const table=tx.objectStore('trials'),q=table.get('active');
       let row,problem;
       tx.onabort=()=>reject(problem||tx.error||Error('aborted'));
       tx.oncomplete=()=>resolve(row);
       q.onsuccess=()=>{
         try{
           row=q.result;
           if(!action){verify(row);return}
           const updated=change(row,expected,action,next);
           if(action==='seed'&&row)table.add(row,verify(row).key);
           row=updated;
           const write=table.put(row,'active');
           if(interrupt)write.onsuccess=()=>tx.abort();
         }catch(e){problem=e;tx.abort()}
       };
     });
   }finally{db.close()}
 }
 async function merge(row,session,data,ticket,approved,interrupt=false){
   if(!row||row.raw!==pack(data))throw Error('source changed');
   const result=session.commit(data,ticket,approved);
   if(!result)throw Error('fresh approval required');
   // A retry already has a durable interruption marker. Compare and finish
   // in one transaction so simultaneous retries cannot both publish a decision.
   if(row.attempt!==null&&!interrupt)return transact(row,'finish',pack(result));
   const pending=await transact(row,'begin');
   return transact(pending,'finish',pack(result),interrupt);
 }
 return Object.freeze({database,verify,reconcile,change,load:()=>transact(),seed:(row,d)=>transact(row,'seed',pack(d)),merge});
});
