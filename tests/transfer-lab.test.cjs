'use strict';
const test=require('node:test'),a=require('node:assert/strict'),T=require('../web/transfer-lab.js');
for(const k of ['A','B']){
 test(k+' exact round trip and single consent',async()=>{
   const row=T.seed(k),{pin,packet}=await T.backup(row),s=T.session();
   const {state,ticket}=await s.preview(k,pin,packet);
   a.deepEqual(state,row.state);
   state.tasks[0].note.text='edited preview';
   a.deepEqual(await T.verify(k,pin,packet),row.state);
   a.equal(s.consume(k,pin,packet,ticket,true),true);
   a.equal(s.consume(k,pin,packet,ticket,true),false);
 });
 test(k+' rejects wrong slot and another backup from same profile',async()=>{
   const row=T.seed(k),{pin,packet}=await T.backup(row);
   await a.rejects(T.verify(k==='A'?'B':'A',pin,packet));
   await a.rejects(T.verify(k,pin,(await T.backup(row)).packet));
   await a.rejects(T.backup({...row,receipt:pin.meta.id}));
 });
}
for(const fault of ['syntax','duplicate','wrong profile','orphan note','changed reminder','changed title','digest']){
 test('reject '+fault,async()=>{
   const {pin,packet}=await T.backup(T.seed('A')),state=JSON.parse(packet.raw);
   if(fault==='duplicate')state.tasks.push(state.tasks[0]);
   if(fault==='wrong profile')state.profile=crypto.randomUUID();
   if(fault==='orphan note')state.tasks[1].note.taskId=state.tasks[2].id;
   if(fault==='changed reminder')state.tasks[2].reminder.at++;
   if(fault==='changed title')state.tasks[2].title='different';
   if(fault==='digest')packet.meta.digest='0'.repeat(64);
   packet.raw=fault==='syntax'?packet.raw.slice(1):JSON.stringify(state);
   await a.rejects(T.verify('A',pin,packet));
 });
}
for(const cause of ['cancel','no consent','restart','swapped bytes','profile change','new preview']){
 test('old permission blocked on '+cause,async()=>{
   const {pin,packet}=await T.backup(T.seed('A')),s=T.session(),p=await s.preview('A',pin,packet);
   if(cause==='cancel')s.cancel();
   if(cause==='swapped bytes')packet.raw+=' ';
   if(cause==='new preview')await s.preview('A',pin,packet);
   const target=cause==='restart'?T.session():s;
   a.equal(target.consume(cause==='profile change'?'B':'A',pin,packet,p.ticket,cause!=='no consent'),false);
 });
}
for(const slot of ['A','B']){
 for(const fault of ['missing','verified','wrong id','foreign slot','bad marker','empty marker','changed note','changed time','truncated']){
   test(slot+' reopen audit '+fault,async()=>{
     const row=T.seed(slot),v=await T.backup(row);
     row.receipt=v.pin.meta.id;
     if(fault==='verified')v.used=row.receipt;
     if(fault==='wrong id')row.receipt=crypto.randomUUID();
     if(fault==='foreign slot')row.slot=slot==='A'?'B':'A';
     if(fault==='bad marker')v.used=crypto.randomUUID();
     if(fault==='empty marker')v.used=null;
     if(fault==='changed note')row.state.tasks[0].note.text+='x';
     if(fault==='changed time')row.state.tasks[1].reminder.at++;
     if(fault==='truncated')v.packet.raw=v.packet.raw.slice(1);
     const before=structuredClone([row,v]);
     if(['missing','verified'].includes(fault))a.equal(await T.audit(slot,row,v),fault);
     else await a.rejects(T.audit(slot,row,v));
     a.deepEqual([row,v],before);
   });
 }
}
for(const name of ['QuotaExceededError','AbortError','ConstraintError','UnknownError','InvalidStateError','success']){
 test('isolated marker write '+name,async()=>{
   let attempts=0;
   const error=new DOMException('test',name);
   const op=T.acknowledge(async()=>{attempts++;if(name!=='success')throw error});
   if(name==='success'||name==='QuotaExceededError')a.equal(await op,name==='success');
   else await a.rejects(op,e=>e===error);
   a.equal(attempts,1);
 });
}
for(const slot of ['A','B']){
 for(const scenario of ['roundtrip','stale','wrong task','denied','repaired','invalid date','changed note','broken link','changed hash','repeat']){
   test(slot+' pending edit '+scenario,async()=>{
     const row=T.seed(slot),vault=await T.backup(row);
     row.receipt=vault.pin.meta.id;
     const base=structuredClone(row),source=structuredClone(vault);
     const value={title:'Yeni görev',text:'Yeni not',label:'Kontrol et',done:true,at:Date.UTC(2027,0,2,14)};
     const arg={approved:true,expected:JSON.stringify(row),id:row.state.tasks[3].id,value};
     if(scenario==='stale')arg.expected='';
     if(scenario==='wrong task')arg.id=crypto.randomUUID();
     if(scenario==='denied')arg.approved=false;
     if(scenario==='repaired')vault.used=row.receipt;
     if(scenario==='invalid date')value.at=NaN;
     if(['stale','wrong task','denied','repaired','invalid date'].includes(scenario)){
       await a.rejects(T.edit(slot,row,vault,arg));a.deepEqual(row,base);return;
     }
     const edited=await T.edit(slot,row,vault,arg);
     a.deepEqual(row,base);a.deepEqual(vault,source);
     a.deepEqual(edited.state.tasks.slice(0,3),base.state.tasks.slice(0,3));
     a.equal(edited.state.tasks[3].note.text,value.text);
     a.equal(await T.audit(slot,edited,vault),'missing');
     if(scenario==='repeat'){
       await a.rejects(T.edit(slot,edited,vault,arg));
       await a.rejects(T.edit(slot,edited,vault,{...arg,expected:JSON.stringify(edited)}));return;
     }
     if(scenario==='changed note')edited.state.tasks[3].note.text='x';
     if(scenario==='broken link')edited.state.tasks[3].note.taskId=edited.state.tasks[2].id;
     if(scenario==='changed hash')edited.editHash='x';
     vault.used=row.receipt;
     if(scenario==='roundtrip')a.equal(await T.audit(slot,edited,vault),'verified');
     else await a.rejects(T.audit(slot,edited,vault));
   });
 }
}
for(const slot of ['A','B']){
 for(const fault of ['success','no consent','stale','pending','swapped packet','old pair','wrong profile','old revision','corrupt','duplicate']){
   test(slot+' latest backup '+fault,async()=>{
     const row=T.seed(slot),v=await T.backup(row);
     row.receipt=v.pin.meta.id;
     const live=await T.edit(slot,row,v,{approved:true,expected:JSON.stringify(row),id:row.state.tasks[3].id,
       value:{title:'Yeni',text:'Son not',label:'Son tur',done:true,at:Date.UTC(2027,0,3)}});
     if(fault!=='pending')v.used=row.receipt;
     const arg={approved:fault!=='no consent',expected:fault==='stale'?JSON.stringify(row):JSON.stringify(live)};
     const before=structuredClone([v,live]);
     if(['no consent','stale','pending'].includes(fault)){
       await a.rejects(T.renew(slot,live,v,arg));a.deepEqual([v,live],before);return;
     }
     const next=await T.renew(slot,live,v,arg);
     a.deepEqual([v,live],before);
     a.deepEqual(await T.verify(slot,next.pin,next.packet),live.state);
     if(fault==='success')return T.checkHead(slot,next);
     if(fault==='duplicate')return a.rejects(T.renew(slot,live,next,arg));
     if(fault==='corrupt'){
       next.packet.raw=next.packet.raw.slice(1);return a.rejects(T.verify(slot,next.pin,next.packet));
     }
     if(fault==='old pair')next.pin=v.pin;
     if(['old pair','swapped packet'].includes(fault))next.packet=v.packet;
     if(fault==='wrong profile')next.head.slot=slot==='A'?'B':'A';
     if(fault==='old revision')next.head.previous.revision=live.state.revision;
     a.throws(()=>T.checkHead(slot,next));
   });
 }
}
for(const slot of ['A','B']){
 for(const fault of ['complete','consumed','wrong receipt','old pin','old packet','old head','truncated','missing packet','missing pin','missing head']){
   test(slot+' opening renewal '+fault,async()=>{
     const row=T.seed(slot),v=await T.backup(row);
     row.receipt=v.pin.meta.id;
     const live=await T.edit(slot,row,v,{approved:true,expected:JSON.stringify(row),id:row.state.tasks[2].id,
       value:{title:'Güncel',text:'Test',label:'Son',done:false,at:Date.UTC(2027,0,2)}});
     v.used=row.receipt;
     const next=await T.renew(slot,live,v,{approved:true,expected:JSON.stringify(live)});
     if(fault==='consumed')next.used=next.pin.meta.id;
     if(fault==='wrong receipt')next.used=v.used;
     if(fault==='old pin')next.pin=v.pin;
     if(fault==='old packet')next.packet=v.packet;
     if(fault==='old head')next.head.current=v.pin.meta;
     if(fault==='truncated')next.packet.raw=next.packet.raw.slice(0,-1);
     if(fault.startsWith('missing'))delete next[fault.split(' ')[1]];
     const before=structuredClone(next);
     if(['complete','consumed'].includes(fault))a.deepEqual(await T.verifyLatest(slot,next),live.state);
     else await a.rejects(T.verifyLatest(slot,next));
     a.deepEqual(next,before);
   });
 }
}
for(const slot of ['A','B']){
 for(const fault of ['valid','no send','no receipt','same slot foreign','other slot','bad code','truncated','other source','altered data','bad target']){
   test(slot+' portable synthetic copy '+fault,async()=>{
     const row=T.seed(slot),target=slot+'-'+crypto.randomUUID();
     if(fault==='no send')return a.rejects(T.sendCopy(row,target,false));
     if(fault==='bad target')return a.rejects(T.sendCopy(row,'x',true));
     const arg={...await T.sendCopy(row,target,true),approved:fault!=='no receipt'};
     if(fault==='valid'){
       const v=await T.receiveCopy(slot,target,arg);
       a.deepEqual(await T.verify(slot,v.pin,v.packet),row.state);return;
     }
     if(fault==='truncated')arg.text=arg.text.slice(0,-2);
     if(fault==='bad code')arg.code='';
     if(fault==='other source')arg.text=(await T.sendCopy(T.seed(slot),target,true)).text;
     if(fault==='altered data')arg.text=arg.text.replace('Doğu','Batı');
     await a.rejects(T.receiveCopy(fault==='other slot'?(slot==='A'?'B':'A'):slot,
       fault==='same slot foreign'?slot+'-'+crypto.randomUUID():target,arg));
   });
 }
}
for(const slot of ['A','B']){
 for(const name of ['new','old','duplicate','unchanged','foreign','wrong slot','tampered','used','stale','removed','broken link']){
   test(slot+' receiver renewal '+name,async()=>{
     const target=slot+'-'+crypto.randomUUID(),row=T.seed(slot);
     row.state.revision=3;
     const first=await T.sendCopy(row,target,true);
     const old=await T.receiveCopy(slot,target,{...first,approved:true});
     const current=name==='foreign'?T.seed(slot):structuredClone(row);
     current.state.revision=name==='old'?2:name==='duplicate'?3:4;
     if(name!=='unchanged')current.state.tasks[3].note.text='Güncel not';
     if(name==='removed')current.state.tasks.pop();
     if(name==='broken link')current.state.tasks[3].note.id=crypto.randomUUID();
     const arg={...await T.sendCopy(current,target,true),base:first.code};
     if(name==='tampered')arg.text+='x';
     if(name==='stale')arg.base='x';
     if(name==='used')old.used=old.pin.meta.id;
     const before=structuredClone(old);
     const result=T.replacement(name==='wrong slot'?(slot==='A'?'B':'A'):slot,target,old,arg);
     if(name!=='new')await a.rejects(result);
     else{
       const {next}=await result;
       a.deepEqual(JSON.parse(next.packet.raw),current.state);
       const session=T.session(),{ticket}=await session.preview(slot,next.pin,next.packet);
       a.equal(session.consume(slot,next.pin,next.packet,ticket,false),false);
       a.equal(session.consume(slot,next.pin,next.packet,ticket,true),false);
     }
     a.deepEqual(old,before);
   });
 }
}
for(const slot of ['A','B']){
 const edit=(row,action,id,allowed=true)=>T.edit(slot,row,{},{
   action,id,approved:true,deleteApproved:allowed,expected:JSON.stringify(row),
   value:{title:row.state.tasks[2].title,text:'Yeni not',label:'Yeni tur',done:false,at:Date.UTC(2027,0,2)}});
 for(const fault of ['valid','same title','missing','missing second','backdated','wrong ids','reused child','orphan history','no approval','resurrection','lost history','rewritten history','truncated','no change','only deletion','only addition']){
   test(slot+' structural comparison '+fault,async()=>{
     const row=T.seed(slot),victim=row.state.tasks[3],snapshot=structuredClone(row);
     if(fault==='no approval'){
       await a.rejects(edit(row,'remove',victim.id,false));a.deepEqual(snapshot,row);return;
     }
     const base=await edit(row,'remove',victim.id);
     const next=await edit(base,'add');
     const deleted=base.state.history[0];
     a.deepEqual(deleted.ids,[victim.id,victim.note.id,victim.reminder.id]);
     a.deepEqual(snapshot,row);
     if(fault==='only deletion')return a.equal(T.changes(row.state,base.state).removed.length,1);
     if(fault==='only addition')return a.equal(T.changes(base.state,next.state).added.length,1);
     if(['valid','same title'].includes(fault)){
       if(fault==='same title')next.state.tasks.reverse();
       const d=T.changes(row.state,next.state);
       a.deepEqual(d.removed,[victim]);a.equal(d.added.length,1);a.equal(d.edited.length,0);
       a.equal(d.added[0].title,victim.title);a.notEqual(d.added[0].id,victim.id);return;
     }
     const s=next.state;
     let old=row.state;
     if(fault==='missing')s.history=[];
     if(fault==='missing second')s.tasks.shift();
     if(fault==='backdated')s.history[0].revision=old.revision;
     if(fault==='wrong ids')s.history[0].ids[1]=crypto.randomUUID();
     if(fault==='reused child')s.tasks[3].note.id=victim.note.id;
     if(fault==='orphan history')s.history.push({action:'delete',revision:3,ids:[1,2,3].map(()=>crypto.randomUUID())});
     if(fault==='resurrection'){
       old=base.state;s.tasks.push(victim);s.history.push({action:'restore',ids:deleted.ids,revision:3});
     }
     if(fault==='lost history'){old=base.state;s.history=[]}
     if(fault==='rewritten history'){old=base.state;s.history[0].ids[2]=crypto.randomUUID()}
     if(fault==='truncated')s.tasks[1].reminder=null;
     if(fault==='no change'){s.history=[];s.tasks=structuredClone(row.state.tasks)}
     a.throws(()=>T.changes(old,s));a.deepEqual(snapshot,row);
   });
 }
}
