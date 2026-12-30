'use strict';
const test=require('node:test'),a=require('node:assert/strict'),T=require('../web/transfer-lab.js');
const invalid=['no note','no alarm','unknown','null','not approved','other task','duplicate','switched','cancel','changed packet','stale','auto'];
for(const slot of ['A','B'])for(const mode of [0,1,2,3,4,5,6,7,...invalid]){
 test(slot+' field selection '+mode,async()=>{
   const source=T.seed(slot),target=slot+'-'+crypto.randomUUID();
   const vault=await T.receiveCopy(slot,target,{...await T.sendCopy(source,target,true),approved:true});
   let live=structuredClone(source);
   live.receipt=vault.used=vault.pin.meta.id;
   const ids=source.state.tasks.slice(2).map(t=>t.id);
   for(const [i,id] of ids.entries()){
     const t=source.state.tasks[i+2];
     live=await T.edit(slot,live,vault,{approved:true,expected:JSON.stringify(live),id,
       value:{title:'Yerel',text:'Not '+i,label:'Yerel '+i,at:Date.UTC(2027,1,2,10,i),done:true}});
     t.title='Kaynak';t.note.text='Kaynak '+i;t.reminder.title='Saat '+i;
     t.done=false;t.reminder.at=Date.UTC(2027,2,3,11,i);source.state.revision++;
   }
   const before=structuredClone([live,vault]);
   const arg=await T.sendCopy(source,target,true);
   const view=await T.review(slot,live,vault,arg);
   const rows=ids.map((id,i)=>{
     const pick=mask=>Boolean(mode&mask)===Boolean(i)?'local':'source';
     return {id,choice:pick(1),noteFrom:pick(2),reminderFrom:pick(4),approved:true};
   });
   arg.ticket=view.ticket;arg.decisions=rows.slice().reverse();
   const r=rows[1];
   switch(mode){
     case 'no note':delete r.noteFrom;break;
     case 'no alarm':delete r.reminderFrom;break;
     case 'unknown':r.noteFrom='other';break;
     case 'null':r.reminderFrom=null;break;
     case 'not approved':r.approved=false;break;
     case 'other task':r.id=source.state.tasks[0].id;break;
     case 'duplicate':r.id=ids[0];break;
     case 'switched':await a.rejects(T.decide(slot==='A'?'B':'A',live,vault,arg));break;
     case 'cancel':T.discard(arg.ticket);break;
     case 'changed packet':arg.text+=' ';break;
     case 'auto':r.reminderFrom='auto';break;
     case 'stale':{
       const next=await T.edit(slot,live,vault,{approved:true,expected:JSON.stringify(live),id:ids[0],
         value:{title:'Son',text:'Son',label:'Son',at:Date.UTC(2027,3,1),done:false}});
       await a.rejects(T.decide(slot,next,vault,arg));break;
     }
   }
   if(invalid.includes(mode)){
     await a.rejects(T.decide(slot,live,vault,arg));a.deepEqual([live,vault],before);return;
   }
   const saved=await T.decide(slot,live,vault,arg);
   await T.validateDecision(slot,structuredClone(saved),vault);
   a.deepEqual([live,vault],before);
   a.deepEqual(saved.state.tasks.slice(0,2),live.state.tasks.slice(0,2));
   a.equal(saved.state.tasks.length,4);
   for(const [i,row] of rows.entries()){
     const from={local:live.state.tasks[2+i],source:source.state.tasks[2+i]};
     const actual=saved.state.tasks[2+i];
     a.deepEqual(actual,{...from[row.choice],note:from[row.noteFrom].note,reminder:from[row.reminderFrom].reminder});
     a.equal(actual.note.taskId,row.id);a.equal(actual.reminder.taskId,row.id);
     a.deepEqual(saved.resolution.entries[i].previous,from.local);
   }
   await a.rejects(T.decide(slot,live,vault,arg));
   saved.state.tasks[2].reminder.at++;
   await a.rejects(T.validateDecision(slot,saved,vault));
 });
}
