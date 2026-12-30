'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const T=require('../web/transfer-lab.js'),L=require('../web/identity-backup.js');
const invalid=['missing approval','implicit','old view','wrong receiver','unmarked','wrong receipt','lost history','stale note','bad envelope'];
const badCopy=['old packet','old pin','wrong code','wrong target','bad head','incomplete','wrong mark','truncated'];
for(const slot of ['A','B'])for(const mode of [...invalid,...badCopy,'ok','cancel','no consent','replayed','wrong ticket','duplicate backup']){
 test(slot+' second cycle '+mode,async()=>{
   const first=T.seed(slot),dest=()=>slot+'-'+crypto.randomUUID(),receiver=dest();
   const victim=first.state.tasks[3];
   first.state=L.remove(first.state,victim.id);
   first.state=L.remove(first.state,first.state.tasks[2].id);
   first.state.history.push({action:'restore',revision:++first.state.revision,ids:[victim.id,victim.note.id,victim.reminder.id]});
   first.state.tasks.push(victim);
   const vault=await T.receiveCopy(slot,receiver,{...await T.sendCopy(first,receiver,true),approved:true});
   const session=T.session(),prior=await session.preview(slot,vault.pin,vault.packet);
   let live={slot,state:prior.state,receipt:vault.used=vault.pin.meta.id};
   for(const [i,t] of prior.state.tasks.entries()){
     const value={title:'Yeni '+i,text:'Not '+i,label:'Alarm '+i,at:Date.UTC(2027,7,4,13,i),done:true};
     live=await T.edit(slot,live,vault,{expected:JSON.stringify(live),approved:true,id:t.id,value});
   }
   const arg={receiver,approved:true,expected:JSON.stringify(live)};
   switch(mode){
     case 'missing approval':delete arg.approved;break;
     case 'implicit':arg.approved=1;break;
     case 'old view':arg.expected=JSON.stringify(first);break;
     case 'wrong receiver':arg.receiver=dest();break;
     case 'unmarked':delete vault.used;break;
     case 'wrong receipt':vault.used=crypto.randomUUID();break;
     case 'lost history':live.state.history=[];arg.expected=JSON.stringify(live);break;
     case 'stale note':live.state.tasks[0].note.text='x';arg.expected=JSON.stringify(live);break;
     case 'bad envelope':vault.pin.code='x';break;
   }
   const before=structuredClone([vault,live]);
   if(invalid.includes(mode)){
     await a.rejects(T.renew(slot,live,vault,arg));a.deepEqual([vault,live],before);return;
   }
   const next=await T.renew(slot,live,vault,arg);
   a.deepEqual([vault,live],before);
   a.equal(next.pin.target,receiver);a.notEqual(next.pin.meta.id,vault.pin.meta.id);
   a.deepEqual(next.head.previous,vault.pin.meta);
   a.equal(session.consume(slot,next.pin,next.packet,prior.ticket,true),false);
   switch(mode){
     case 'old packet':next.packet=vault.packet;break;
     case 'old pin':next.pin=vault.pin;break;
     case 'wrong code':next.pin.code=vault.pin.code;break;
     case 'wrong target':next.pin.target=dest();break;
     case 'bad head':next.head.previous.revision=next.head.current.revision;break;
     case 'incomplete':delete next.head;break;
     case 'wrong mark':next.used=vault.used;break;
     case 'truncated':next.packet.raw=next.packet.raw.slice(0,-2);break;
     case 'duplicate backup':return a.rejects(T.renew(slot,live,next,arg));
   }
   if(badCopy.includes(mode))return a.rejects(T.verifyLatest(slot,next));
   a.deepEqual(await T.verifyLatest(slot,next),live.state);
   const view=await session.preview(slot,next.pin,next.packet);
   if(mode==='cancel')session.cancel();
   const token=mode==='wrong ticket'?prior.ticket:view.ticket;
   a.equal(session.consume(slot,next.pin,next.packet,token,mode!=='no consent'),['ok','replayed'].includes(mode));
   a.equal(session.consume(slot,next.pin,next.packet,token,true),false);
   a.deepEqual(view.state,live.state);
   a.deepEqual(view.state.history,first.state.history);
   a.equal(view.state.tasks.length,3);
   for(const [i,t] of view.state.tasks.entries()){
     a.equal(t.note.taskId,t.id);a.equal(t.reminder.taskId,t.id);
     a.equal(t.title,'Yeni '+i);a.equal(t.note.text,'Not '+i);a.equal(t.reminder.title,'Alarm '+i);
   }
 });
}
