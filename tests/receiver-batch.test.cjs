'use strict';
const test=require('node:test'),a=require('node:assert/strict'),T=require('../web/transfer-lab.js'),L=require('../web/identity-backup.js');
for(const k of ['A','B'])for(const mode of ['mixed','all keep','all archive','three','reverse','missing','duplicate','wrong id','no choice','no approval','implicit','extra','cancel','stale','corrupt','unmodified','changed packet','tamper archive']){
 test(k+' batch '+mode,async()=>{
   const row=T.seed(k),target=k+'-'+crypto.randomUUID();
   const vault=await T.receiveCopy(k,target,{...await T.sendCopy(row,target,true),approved:true});
   row.receipt=vault.used=vault.pin.meta.id;
   let live=row;
   const remote=structuredClone(row);remote.receipt=null;
   const tasks=row.state.tasks.slice(mode==='three'?1:2).reverse();
   const decisions=[];
   for(const [i,t] of tasks.entries()){
     remote.state=L.remove(remote.state,t.id);
     if(mode==='unmodified'&&i===1)continue;
     const value={title:t.title,text:'Not '+i,label:'Saat '+i,at:Date.UTC(2027,0,8,16,i),done:false};
     live=await T.edit(k,live,vault,{approved:true,expected:JSON.stringify(live),id:t.id,value});
     decisions.push({id:t.id,approved:true,choice:mode==='all keep'||(mode!=='all archive'&&i%2===0)?'keep':'archive'});
   }
   const arg={...await T.sendCopy(remote,target,true),decisions};
   const before=structuredClone([live,vault]);
   if(mode==='corrupt')arg.text=arg.text.slice(0,-4);
   if(['unmodified','corrupt'].includes(mode)){await a.rejects(T.review(k,live,vault,arg));return}
   const view=await T.review(k,live,vault,arg);
   a.deepEqual(view.items.map(x=>x.local.id),tasks.map(x=>x.id));
   arg.ticket=view.ticket;
   switch(mode){
     case 'missing':decisions.pop();break;
     case 'duplicate':decisions[1]=decisions[0];break;
     case 'wrong id':decisions[1].id=row.state.tasks[0].id;break;
     case 'no choice':decisions[1].choice=null;break;
     case 'no approval':decisions[1].approved=1;break;
     case 'implicit':delete arg.decisions;arg.approved=true;arg.choice='keep';break;
     case 'extra':decisions.push({...decisions[0],id:crypto.randomUUID()});break;
     case 'cancel':T.discard(arg.ticket);break;
     case 'changed packet':arg.code+='x';break;
     case 'stale':{
       const newer=await T.edit(k,live,vault,{id:tasks[1].id,approved:true,expected:JSON.stringify(live),value:{title:'Son',text:'Son',label:'Son',at:Date.UTC(2027,0,8),done:false}});
       await a.rejects(T.decide(k,newer,vault,arg));await a.rejects(T.decide(k,live,vault,arg));return;
     }
     case 'reverse':decisions.reverse();break;
   }
   if(!['mixed','all keep','all archive','three','reverse','tamper archive'].includes(mode)){
     await a.rejects(T.decide(k,live,vault,arg));a.deepEqual([live,vault],before);return;
   }
   const out=await T.decide(k,live,vault,arg);
   await T.validateDecision(k,out,vault);
   await a.rejects(T.decide(k,live,vault,arg));
   a.deepEqual([live,vault],before);
   a.deepEqual(out.state.history.slice(0,tasks.length),remote.state.history);
   a.deepEqual(out.state.tasks,live.state.tasks.filter(t=>!decisions.some(d=>d.id===t.id&&d.choice==='archive')));
   a.equal(out.resolution.entries.length,tasks.length);
   for(const e of out.resolution.entries){
     a.deepEqual(e.task,live.state.tasks.find(x=>x.id===e.task.id));
     a.equal(e.choice,decisions.find(x=>x.id===e.task.id).choice);
     a.equal(out.state.history.filter(h=>h.action==='restore'&&h.ids[0]===e.task.id).length,Number(e.choice==='keep'));
   }
   if(mode==='tamper archive'){out.resolution.entries[1].task.note.text='xde';await a.rejects(T.validateDecision(k,out,vault))}
 });
}
test('transfer panel startup script parses before packaging',()=>{
 const source=require('node:fs').readFileSync(require.resolve('../web/transfer-ui.js'),'utf8');
 new (require('node:vm').Script)(source,{filename:'transfer-ui.js'});
});
