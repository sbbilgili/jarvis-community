// One synthetic v7 task. Compare each related record with its common ancestor.
(function(root,build){
 if(typeof module==='object'&&module.exports)module.exports=build(require('./identity-backup.js'));
 else root.JarvisFields=build(root.JarvisIdentity);
})(globalThis,L=>{
 'use strict';
 const equal=(x,y)=>JSON.stringify(x)===JSON.stringify(y);
 const check=b=>{if(!b)throw Error('incompatible copies')};
 const fields=['note','reminder'];
 const task=(s,key)=>s.tasks.find(t=>t.id===key);
 function fixture(mode='split'){
   const base=L.fixture().current,key=base.tasks[1].id;
   const A=structuredClone(base),B=structuredClone(base);
   A.revision++;B.revision++;B.tasks.reverse();
   task(A,key).note.text='Doğu girişi';
   task(B,key).reminder.at=Date.UTC(2026,11,31,16);
   if(mode==='note'||mode==='both')task(B,key).note.text='Batı girişi';
   if(mode==='reminder'||mode==='both')task(A,key).reminder.at=Date.UTC(2026,11,31,13);
   if(mode==='same'){
     task(B,key).note.text=task(A,key).note.text;
     task(A,key).reminder.at=task(B,key).reminder.at;
   }
   return {base,key,A,B,result:null};
 }
 function compare({base,key,A,B}){
   L.encode(base);
   const original=task(base,key);check(original);
   const lookup=new Map(base.tasks.map(t=>[t.id,t]));
   for(const branch of [A,B]){
     L.encode(branch);
     check(branch.profile===base.profile&&branch.revision>base.revision&&
       equal(branch.history,base.history)&&branch.tasks.length===base.tasks.length);
     for(const t of branch.tasks){
       if(t.id!==key)check(equal(t,lookup.get(t.id)));
       else check(t.title===original.title&&t.done===original.done&&
         t.note.id===original.note.id&&t.reminder.id===original.reminder.id);
     }
     check(task(branch,key));
   }
   return fields.map(field=>{
     const before=original[field],a=task(A,key)[field],b=task(B,key)[field];
     const source=equal(a,b)?(equal(before,a)?'base':'same'):equal(before,b)?'A':equal(before,a)?'B':'conflict';
     return structuredClone({field,before,A:a,B:b,source});
   });
 }
 function project(data,picks){
   const rows=compare(data);
   check(picks&&typeof picks==='object'&&!Array.isArray(picks));
   const conflicts=rows.filter(r=>r.source==='conflict');
   if(Object.keys(picks).length!==conflicts.length||conflicts.some(r=>!Object.hasOwn(picks,r.field)||!['A','B'].includes(picks[r.field])))return null;
   if(rows.every(r=>r.source==='base'))return null;
   const state=structuredClone(data.base),target=task(state,data.key);
   for(const r of rows){
     const side=r.source==='conflict'?picks[r.field]:r.source==='B'?'B':'A';
     target[r.field]=r[side];
   }
   state.revision=Math.max(data.A.revision,data.B.revision)+1;
   L.encode(state);
   return {picks:structuredClone(picks),state};
 }
 function read(raw){
   const d=JSON.parse(raw);compare(d);
   if(d.result!==null)check(d.result&&equal(d.result,project(d,d.result.picks)));
   return d;
 }
 function session(){
   let pending=null;
   function cancel(){pending=null}
   function preview(data,picks={}){
     cancel();
     if(data.result!==null)return null;
     const result=project(data,picks);
     if(!result)return null;
     const ticket=Object.freeze({});
     pending={ticket,result,base:JSON.stringify(data)};
     return {ticket,task:structuredClone(task(result.state,data.key))};
   }
   function commit(data,ticket,explicit){
     if(!pending||ticket!==pending.ticket)return null;
     const p=pending;cancel();
     if(explicit!==true||data.result!==null||JSON.stringify(data)!==p.base)return null;
     return read(JSON.stringify({...data,result:p.result}));
   }
   return Object.freeze({cancel,preview,commit});
 }
 return Object.freeze({fixture,compare,read,session});
});
