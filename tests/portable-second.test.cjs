'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const T=require('../web/transfer-lab.js'),L=require('../web/identity-backup.js');
const invalid=['no approval','implicit','wrong slot','wrong source','same target','old id','stale view','no receipt','wrong receipt','uncommitted','old packet','missing history','wrong digest','aborted','later edit','wrong code'];
for(const slot of ['A','B'])for(const mode of [...invalid,'ready','restored','wrong destination','damaged','cancel','replay']){
 test(slot+' portable second backup '+mode,async()=>{
   const first=T.seed(slot),dest=()=>slot+'-'+crypto.randomUUID(),receiver=dest(),target=dest();
   const victim=first.state.tasks[3];
   first.state=L.remove(first.state,victim.id);
   first.state=L.remove(first.state,first.state.tasks[2].id);
   first.state.history.push({action:'restore',revision:++first.state.revision,ids:[victim.id,victim.note.id,victim.reminder.id]});
   first.state.tasks.push(victim);
   const old=await T.receiveCopy(slot,receiver,{...await T.sendCopy(first,receiver,true),approved:true});
   let live={slot,state:first.state,receipt:old.used=old.pin.meta.id};
   const value={title:'Son görev',text:'Son not',label:'Son alarm',at:Date.UTC(2027,7,4,13),done:false};
   live=await T.edit(slot,live,old,{expected:JSON.stringify(live),approved:true,id:victim.id,value});
   const vault=await T.renew(slot,live,old,{expected:JSON.stringify(live),approved:true,receiver});
   const backupId=vault.pin.meta.id;
   if(mode!=='ready')live={slot,state:live.state,receipt:vault.used=backupId};
   const arg={backupId,receiver,target,approved:true};
   switch(mode){
     case 'no approval':arg.approved=false;break;
     case 'implicit':arg.approved='true';break;
     case 'wrong slot':arg.target=(slot==='A'?'B':'A')+target.slice(1);break;
     case 'wrong source':arg.receiver=dest();break;
     case 'same target':arg.target=receiver;break;
     case 'old id':arg.backupId=old.pin.meta.id;break;
     case 'no receipt':delete vault.used;break;
     case 'wrong receipt':live.receipt=crypto.randomUUID();break;
     case 'uncommitted':delete vault.head;break;
     case 'old packet':vault.packet=old.packet;break;
     case 'missing history':live.state.history=[];break;
     case 'wrong digest':vault.pin.meta.digest='0'.repeat(64);break;
     case 'aborted':arg.signal=AbortSignal.abort();break;
     case 'later edit':live=await T.edit(slot,live,vault,{expected:JSON.stringify(live),approved:true,id:victim.id,value:{...value,text:'Daha yeni'}});break;
     case 'wrong code':vault.pin.code=old.pin.code;break;
   }
   arg.expected=JSON.stringify(mode==='stale view'?first:live);
   const before=structuredClone([live,vault]);
   if(invalid.includes(mode)){
     await a.rejects(T.portableCopy(slot,live,vault,arg));
     a.deepEqual([live,vault],before);return;
   }
   const copy=await T.portableCopy(slot,live,vault,arg);
   a.deepEqual([live,vault],before);
   a.deepEqual(await T.portableCopy(slot,live,vault,arg),copy);
   a.notEqual(copy.code,vault.pin.code);
   a.deepEqual(JSON.parse(copy.text).packet,vault.packet);
   a.ok(!copy.text.includes(receiver));
   if(mode==='damaged')copy.text=copy.text.slice(0,-1);
   if(mode==='wrong destination'||mode==='damaged'){
     await a.rejects(T.receiveCopy(slot,mode==='damaged'?target:dest(),{...copy,approved:true}));return;
   }
   const {pin,packet}=await T.receiveCopy(slot,target,{...copy,approved:true});
   const session=T.session(),view=await session.preview(slot,pin,packet);
   a.deepEqual(view.state,live.state);a.deepEqual(view.state.history,first.state.history);
   a.equal(pin.meta.id,backupId);a.equal(view.state.tasks.at(-1).id,victim.id);
   if(mode==='cancel')session.cancel();
   a.equal(session.consume(slot,pin,packet,view.ticket,true),mode!=='cancel');
   a.equal(session.consume(slot,pin,packet,view.ticket,true),false);
 });
}
