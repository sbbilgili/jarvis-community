'use strict';
const test=require('node:test'),a=require('node:assert/strict'),T=require('../web/transfer-lab.js'),L=require('../web/identity-backup.js');
for(const k of ['A','B']){
 for(const mode of ['keep','archive','cancel','no approval','empty','invalid','changed after review','wrong profile','wrong target','no tombstone','damaged','unchanged receiver','different task','stale edit','replayed','damaged decision','foreign slot','prior history']){
   test(k+' receiver conflict '+mode,async()=>{
     const row=T.seed(k),target=k+'-'+crypto.randomUUID();
     if(mode==='prior history')row.state=L.remove(row.state,row.state.tasks[0].id);
     const victim=row.state.tasks.at(-1),sibling=row.state.tasks.at(-2);
     const vault=await T.receiveCopy(k,target,{...await T.sendCopy(row,target,true),approved:true});
     row.receipt=vault.used=vault.pin.meta.id;
     const value={title:victim.title,text:'Güncel not',label:'Yeni saat',at:Date.UTC(2027,0,8,16,30),done:false};
     const live=await T.edit(k,row,vault,{approved:true,expected:JSON.stringify(row),id:victim.id,value});
     const remote=T.seed(k);
     remote.state=L.remove(row.state,mode==='different task'?sibling.id:victim.id);
     if(mode==='no tombstone')remote.state.history=[];
     if(mode==='wrong profile')remote.state.profile=crypto.randomUUID();
     const arg={...await T.sendCopy(remote,mode==='wrong target'?k+'-'+crypto.randomUUID():target,true),approved:true,choice:'keep'};
     if(mode==='damaged')arg.text=arg.text.slice(0,-1);
     if(['unchanged receiver','damaged','foreign slot','no tombstone','wrong profile','wrong target','different task'].includes(mode)){
       await a.rejects(T.review(mode==='foreign slot'?(k==='A'?'B':'A'):k,mode==='unchanged receiver'?row:live,vault,arg));return;
     }
     const before=structuredClone([live,vault]);
     const view=await T.review(k,live,vault,arg);arg.ticket=view.ticket;
     a.equal(view.local.note.text,value.text);
     a.deepEqual(view.deletion.ids,[victim.id,victim.note.id,victim.reminder.id]);
     if(mode==='cancel')T.discard(arg.ticket);
     if(mode==='no approval')arg.approved=false;
     if(mode==='empty')arg.choice=null;
     if(mode==='invalid')arg.choice='automatic';
     if(mode==='changed after review')arg.text+=' ';
     if(mode==='stale edit'){
       const next=await T.edit(k,live,vault,{id:victim.id,approved:true,expected:JSON.stringify(live),value:{...value,text:'son'}});
       await a.rejects(T.decide(k,next,vault,arg));return;
     }
     if(['empty','invalid','no approval','cancel','changed after review'].includes(mode)){
       await a.rejects(T.decide(k,live,vault,arg));
       await a.rejects(T.decide(k,live,vault,{...arg,approved:true,choice:'keep'}));
       a.deepEqual([live,vault],before);return;
     }
     if(mode==='archive')arg.choice='archive';
     const out=await T.decide(k,live,vault,arg);
     await T.validateDecision(k,out,vault);
     a.deepEqual([live,vault],before);
     a.deepEqual(out.state.tasks.find(x=>x.id===sibling.id),sibling);
     a.deepEqual(out.state.history.slice(0,remote.state.history.length),remote.state.history);
     a.deepEqual(out.resolution.task,live.state.tasks.at(-1));
     a.equal(out.state.tasks.some(x=>x.id===victim.id),mode!=='archive');
     a.equal(out.state.history.at(-1).action,mode==='archive'?'delete':'restore');
     await a.rejects(T.decide(k,live,vault,arg));await a.rejects(T.review(k,out,vault,arg));
     if(mode==='damaged decision'){out.resolution.task.note.text='x';await a.rejects(T.validateDecision(k,out,vault))}
   });
 }
}
