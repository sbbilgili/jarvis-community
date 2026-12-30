// Isolated three-way reconciliation for one edit versus one explicit deletion.
(function(root,build){
 if(typeof module==='object'&&module.exports)module.exports=build(require('./identity-backup.js'));
 else root.JarvisConflict=build(root.JarvisIdentity);
})(globalThis,L=>{
 'use strict';
 const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const check=v=>{if(!v)throw Error('inconsistent branches')};
 const ids=t=>[t.id,t.note.id,t.reminder.id];
 const sorted=tasks=>tasks.slice().sort((a,b)=>a.id.localeCompare(b.id));
 function fixture(reverse=false){
   const base=L.fixture().current;
   const changed=structuredClone(base),target=changed.tasks[1];
   target.done=false;target.note.text='Doğu girişi';target.reminder.at=Date.UTC(2026,11,31,16);
   changed.revision++;changed.tasks.reverse();
   const removed=L.remove(base,target.id);
   return {base,left:reverse?removed:changed,right:reverse?changed:removed,result:null};
 }
 function compare({base,left,right}){
   for(const branch of [base,left,right]){
     L.encode(branch);check(branch.profile===base.profile);
   }
   const swapped=left.history.length>right.history.length;
   const del=swapped?left:right,edit=swapped?right:left;
   check(edit.revision>base.revision&&eq(edit.history,base.history));
   const event=del.history.at(-1);
   check(event?.action==='delete'&&event.revision===del.revision&&del.revision>base.revision);
   const key=event.ids[0],before=base.tasks.find(t=>t.id===key),after=edit.tasks.find(t=>t.id===key);
   check(before&&after&&eq(ids(before),event.ids)&&eq(ids(after),event.ids)&&!eq(before,after));
   check(eq(del.history.slice(0,-1),base.history));
   const rest=sorted(base.tasks.filter(t=>t.id!==key));
   check(eq(sorted(del.tasks),rest)&&eq(sorted(edit.tasks.filter(t=>t.id!==key)),rest));
   return {before,after,del,edit,editor:swapped?'B':'A',eraser:swapped?'A':'B'};
 }
 function project(data,choice){
   check(choice==='edit'||choice==='delete');
   const {del,edit,after}=compare(data);
   const state=structuredClone(del);
   state.revision=Math.max(edit.revision,del.revision)+1;
   if(choice==='edit'){
     state.tasks.push(structuredClone(after));
     state.history.push({revision:state.revision,action:'restore',ids:ids(after)});
   }
   L.encode(state);
   // When deletion wins the edited bundle remains only in the inactive source branch.
   return {choice,key:after.id,state};
 }
 function read(raw){
   const data=JSON.parse(raw);
   compare(data);
   if(data.result!==null)check(eq(data.result,project(data,data.result.choice)));
   return data;
 }
 function session(){
   let pending;
   function cancel(){pending=null}
   function preview(data,choice){
     cancel();
     if(data.result!==null||!['edit','delete'].includes(choice))return null;
     const result=project(data,choice),ticket=Object.freeze({});
     pending={ticket,base:JSON.stringify(data),result};
     return {ticket,choice,state:structuredClone(result.state)};
   }
   function commit(latest,ticket,explicit){
     if(!pending||ticket!==pending.ticket)return null;
     const p=pending;cancel();
     if(explicit!==true||latest.result!==null||JSON.stringify(latest)!==p.base)return null;
     return read(JSON.stringify({...latest,result:p.result}));
   }
   return Object.freeze({preview,cancel,commit});
 }
 return Object.freeze({fixture,compare,session,read});
});
