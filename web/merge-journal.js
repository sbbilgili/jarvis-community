(function(root,build){
 if(typeof module==='object'&&module.exports)module.exports=build(require('./field-merge.js'));
 else root.JarvisJournal=build(root.JarvisFields);
})(globalThis,F=>{
 'use strict';
 const pack=JSON.stringify;
 function read(raw){
   const d=F.read(raw);
   if((d.result!==null&&(!d.result?.picks||!d.result?.state))||pack(Object.keys(d).sort())!==pack(['A','B','base','key','result'])||
      F.compare(d).some(r=>r.source!=='conflict')||pack(d)!==raw)throw Error('invalid trial');
   return d;
 }
 function transition(raw,expected,next){
   if(raw!==expected)throw Error('stale');
   const old=raw===undefined?null:read(raw);
   const d=read(next);
   if(d.result){
     if(!old||old.result||pack({...d,result:null})!==raw)throw Error('wrong source');
   }else if(old&&(!old.result||old.key===d.key))throw Error('unfinished or reused');
   return d;
 }
 async function transact(expected,next){
   const db=await new Promise((resolve,reject)=>{
     const q=indexedDB.open('jarvis-synthetic-merge-213',1);
     q.onupgradeneeded=()=>q.result.createObjectStore('trials');
     q.onsuccess=()=>resolve(q.result);
     q.onerror=()=>reject(q.error);
   });
   try{
     return await new Promise((resolve,reject)=>{
       const write=next!==undefined;
       const tx=db.transaction('trials',write?'readwrite':'readonly',{durability:'strict'});
       const table=tx.objectStore('trials'),q=table.get('active');
       let raw,problem;
       function processRow(key,value){
         try{
           raw=value;
           if(key!==undefined&&read(raw).key!==key)throw Error('bad pointer');
           if(!write)return;
           const d=transition(raw,expected,next);
           if(d.result)table.put(next,d.key);
           else{
             table.add(next,d.key);
             table.put(d.key,'active');
           }
         }catch(e){problem=e;tx.abort()}
       }
       q.onsuccess=()=>{
         const key=q.result;
         if(key===undefined)return processRow();
         if(typeof key!=='string'||key==='active')return tx.abort();
         const row=table.get(key);
         row.onsuccess=()=>processRow(key,row.result);
       };
       tx.onabort=()=>reject(problem||tx.error);
       tx.oncomplete=()=>resolve(write?undefined:raw);
     });
   }finally{db.close()}
 }
 return Object.freeze({read,transition,load:()=>transact(),save:(before,d)=>transact(before,pack(d))});
});
