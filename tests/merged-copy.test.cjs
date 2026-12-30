'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const T=require('../web/transfer-lab.js'),L=require('../web/identity-backup.js');
for(const slot of ['A','B'])for(const mode of ['roundtrip','no consent','implicit','same receiver','other slot','stale','aborted','tamper','broken','foreign','wrong code','no repeat','cancel','bad history','bad receipt','alternate target']){
 test(slot+' merged backup '+mode,async()=>{
   const dest=()=>slot+'-'+crypto.randomUUID(),receiver=dest(),target=dest();
   const src=T.seed(slot),vault=await T.receiveCopy(slot,receiver,{...await T.sendCopy(src,receiver,true),approved:true});
   let live=structuredClone(src);
   live.receipt=vault.used=vault.pin.meta.id;
   for(const i of [0,2,3]){
     const t=live.state.tasks[i];
     live=await T.edit(slot,live,vault,{approved:true,id:t.id,expected:JSON.stringify(live),
       value:{title:t.title,text:'Yerel '+i,label:'Alarm '+i,at:Date.UTC(2027,4,5,10,i),done:false}});
   }
   for(const i of [3,2])src.state=L.remove(src.state,src.state.tasks[i].id);
   src.state.tasks[0].note.text='Kaynak notu';src.state.tasks[0].reminder.at+=60000;src.state.revision++;
   const input=await T.sendCopy(src,receiver,true);
   const {ticket,items}=await T.review(slot,live,vault,input);
   const decisions=items.map(({local},i)=>({id:local.id,approved:true,choice:['keep','archive','source'][i],
     ...(i===2?{noteFrom:slot==='A'?'local':'source',reminderFrom:slot==='A'?'source':'local'}:{})}));
   const merged=await T.decide(slot,live,vault,{...input,ticket,decisions});
   const arg={approved:true,target,expected:JSON.stringify(merged)};
   const original=structuredClone(vault);
   switch(mode){
     case 'no consent':arg.approved=false;break;
     case 'implicit':arg.approved=1;break;
     case 'same receiver':arg.target=receiver;break;
     case 'other slot':arg.target=(slot==='A'?'B':'A')+target.slice(1);break;
     case 'stale':arg.expected=JSON.stringify(live);break;
     case 'aborted':arg.signal=AbortSignal.abort();break;
     case 'tamper':merged.state.tasks[0].note.text='x';arg.expected=JSON.stringify(merged);break;
     case 'bad receipt':vault.used='other';break;
     case 'bad history':merged.state.history.pop();arg.expected=JSON.stringify(merged);break;
     case 'foreign':vault.merged=await T.sendCopy(T.seed(slot),target,true);break;
     case 'broken':vault.merged={text:'{',code:'x'};break;
     case 'wrong code':vault.merged={...await T.sendCopy(merged,target,true),code:'x'};break;
     case 'alternate target':vault.merged=await T.sendCopy(merged,dest(),true);break;
   }
   if(!['roundtrip','cancel','no repeat'].includes(mode)){
     await a.rejects(T.mergedCopy(slot,merged,vault,arg));return;
   }
   const copy=await T.mergedCopy(slot,merged,vault,arg);
   a.deepEqual(vault,original);
   a.ok(!copy.text.includes('Yerel 2'));
   const cached={...vault,merged:copy};
   await a.rejects(T.mergedCopy(slot,merged,cached,{...arg,approved:false}));
   a.deepEqual(await T.mergedCopy(slot,merged,cached,arg),copy);
   const {pin,packet}=await T.receiveCopy(slot,target,{...copy,approved:true});
   const session=T.session(),plan=await session.preview(slot,pin,packet);
   a.deepEqual(plan.state,merged.state);
   a.deepEqual(plan.state.history.map(e=>e.action),['delete','delete','restore']);
   if(mode==='cancel')session.cancel();
   a.equal(session.consume(slot,pin,packet,plan.ticket,mode!=='no repeat'),mode==='roundtrip');
   a.equal(session.consume(slot,pin,packet,plan.ticket,true),false);
 });
}
