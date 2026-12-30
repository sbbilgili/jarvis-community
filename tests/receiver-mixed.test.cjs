'use strict';
const test=require('node:test'),a=require('node:assert/strict'),T=require('../web/transfer-lab.js'),L=require('../web/identity-backup.js');
const modes=['missing','wrong choice','duplicate','no consent','extra','cancel','changed packet','stale','wrong profile','bad history','broken','plain','tamper','single add','single edit','single skip'];
for(const slot of ['A','B'])for(const mode of [...modes,0,1,2,3,4,5,6,7]){
 test(slot+' mixed '+mode,async()=>{
   const source=T.seed(slot),target=slot+'-'+crypto.randomUUID();
   const [edit,other,,victim]=source.state.tasks;
   const vault=await T.receiveCopy(slot,target,{...await T.sendCopy(source,target,true),approved:true});
   let live=structuredClone(source);
   live.receipt=vault.used=vault.pin.meta.id;
   const single=String(mode).startsWith('single');
   const value=(title,text)=>({title,text,label:text+' alarm',at:Date.UTC(2027,3,10,8,15),done:false});
   const change=(row,t,text)=>T.edit(slot,row,vault,{id:t.id,value:value(t.title,text),expected:JSON.stringify(row),approved:true});
   if(!single){
     live=await change(live,edit,'yerel');
     live=await change(live,other,'ayrı');
     if(mode!=='plain')live=await change(live,victim,'silinen');
     source.state=L.remove(source.state,victim.id);
   }
   if(!single||mode==='single edit'){
     source.state.tasks[0].note.text='kaynak';
     source.state.tasks[0].reminder.at+=60000;
     source.state.revision++;
   }
   const remote=mode==='single edit'?source:await T.edit(slot,source,{},{
     action:'add',expected:JSON.stringify(source),approved:true,value:value(victim.title,'yeni görev')});
   if(mode==='bad history')remote.state.history=[];
   if(mode==='wrong profile')remote.state.profile=crypto.randomUUID();
   const arg={...await T.sendCopy(remote,target,true),includePlain:true};
   if(mode==='broken')arg.text=arg.text.slice(0,-1);
   if(['wrong profile','broken','bad history'].includes(mode)){await a.rejects(T.review(slot,live,vault,arg));return}
   const initial=structuredClone([live,vault]);
   const {ticket,items}=await T.review(slot,live,vault,arg);
   if(!single)a.deepEqual(items.map(x=>x.kind),['delete','edit','add']);
   const actions={delete:mode&1?'archive':'keep',edit:mode&2?'local':'source',add:mode&4||mode==='single skip'?'skip':'add'};
   const rows=items.map(x=>({id:(x.local??x.incoming).id,choice:actions[x.kind],...(x.kind==="edit"?{noteFrom:actions.edit,reminderFrom:actions.edit}:{}),approved:true})).reverse();
   Object.assign(arg,{ticket,decisions:rows});
   switch(mode){
     case 'missing':rows.pop();break;
     case 'wrong choice':rows[0].choice='source';break;
     case 'duplicate':rows[1].id=rows[0].id;break;
     case 'no consent':rows[1].approved=false;break;
     case 'extra':rows.push({...rows[0],id:other.id});break;
     case 'cancel':T.discard(ticket);break;
     case 'changed packet':arg.text+=' ';break;
     case 'stale':await a.rejects(T.decide(slot,await change(live,edit,'son'),vault,arg));break;
   }
   if(modes.slice(0,8).includes(mode)){
     await a.rejects(T.decide(slot,live,vault,arg));a.deepEqual([live,vault],initial);return;
   }
   const out=await T.decide(slot,live,vault,arg);
   await T.validateDecision(slot,out,vault);
   await a.rejects(T.decide(slot,live,vault,arg));
   await a.rejects(T.review(slot,out,vault,arg));
   a.deepEqual([live,vault],initial);
   const expected=live.state.tasks.slice();
   if(!single&&actions.delete==='archive')expected.pop();
   if((!single||mode==='single edit')&&actions.edit==='source')expected[0]=remote.state.tasks[0];
   if(mode!=='single edit'&&actions.add==='add')expected.push(remote.state.tasks.at(-1));
   a.deepEqual(out.state.tasks,expected);
   if(actions.add==='skip')a.ok(!JSON.stringify(out).includes('yeni görev'));
   if(!single){
     a.deepEqual(out.state.history[0],remote.state.history[0]);
     a.equal(out.state.history.length,actions.delete==='keep'?2:1);
     a.deepEqual(out.resolution.entries[0].task,live.state.tasks.at(-1));
     if(actions.edit==='source')a.deepEqual(out.resolution.entries[1].previous,live.state.tasks[0]);
   }
   if(mode==='tamper'){out.resolution.entries[1].previous.note.text='x';await a.rejects(T.validateDecision(slot,out,vault))}
 });
}
