// Isolated v7 trial. No live storage or file access. One note and one reminder per sample task.
(function(root,build){
 if(typeof module==='object'&&module.exports)module.exports=build(require('./backup.js'),require('./commands.js'));
 else root.JarvisIdentity=build(root.JarvisBackup,root.JarvisCommands);
})(globalThis,(B,C)=>{
 'use strict';
 const format='jarvis-synthetic-identity',uuid=()=>globalThis.crypto.randomUUID();
 const id=x=>typeof x==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(x);
 const check=ok=>{if(!ok)throw Error('invalid identity backup')};
 const shape=(x,keys)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
 const group=g=>[g.id,g.note.id,g.reminder.id];
 function validate(s){
   check(shape(s,['format','version','profile','revision','tasks','history'])&&s.format===format&&s.version===7&&id(s.profile));
   check(Number.isSafeInteger(s.revision)&&s.revision>0&&Array.isArray(s.tasks)&&Array.isArray(s.history)&&s.tasks.length+s.history.length<=5000);
   const owners=new Map(),last=new Map(),active=new Set();
   function register(ids){
     check(Array.isArray(ids)&&ids.length===3&&new Set(ids).size===3);
     const key=ids.join('/');
     for(const x of ids){
       check(id(x)&&x!==s.profile&&(!owners.has(x)||owners.get(x)===key));
       owners.set(x,key);
     }
   }
   let previous=0;
   for(const e of s.history){
     check(shape(e,['revision','action','ids'])&&Number.isSafeInteger(e.revision)&&e.revision>previous&&e.revision<=s.revision);
     previous=e.revision;register(e.ids);
     const k=e.ids[0];
     check(e.action===(last.get(k)==='delete'?'restore':'delete'));
     last.set(k,e.action);
   }
   for(const t of s.tasks){
     check(shape(t,['id','title','done','note','reminder'])&&shape(t.note,['id','taskId','text'])&&shape(t.reminder,['id','taskId','title','at']));
     register(group(t));
     check(!active.has(t.id)&&last.get(t.id)!=='delete'&&t.note.taskId===t.id&&t.reminder.taskId===t.id);
     active.add(t.id);
     check(C.valid({revision:0,nextId:3,tasks:[{id:1,title:t.title,done:t.done}],
       workNotes:[{id:1,text:t.note.text,priority:'normal',requires:null}],
       reminders:[{id:2,title:t.reminder.title,at:t.reminder.at}]}));
   }
   for(const [k,v] of last)check(active.has(k)===(v==='restore'));
   return s;
 }
 function encode(s){
   const raw=JSON.stringify(validate(s));
   check(new TextEncoder().encode(raw).length<=B.maxBytes);
   return raw;
 }
 function read(raw,profile){
   check(typeof raw==='string'&&raw.length<=B.maxBytes&&new TextEncoder().encode(raw).length<=B.maxBytes);
   const obj=JSON.parse(raw);
   if(obj?.version===7){
     check(obj.profile===profile);
     return {kind:'identified',state:validate(obj)};
   }
   // Validate legacy structure with the original parser but never pass a real target.
   check(Number.isInteger(obj?.version)&&obj.version>=1&&obj.version<=6);
   const v=B.compare(C.initial(),raw,obj.version===1?'personal':'work',obj.space??null);
   return {kind:'legacy',version:obj.version,unresolved:v.rows.length};
 }
 function generate(title,text,hour){
   const key=uuid();
   return {id:key,title,done:false,note:{id:uuid(),taskId:key,text},
     reminder:{id:uuid(),taskId:key,title:'Kontrol',at:Date.UTC(2026,11,31,hour)}};
 }
 function event(state,task,action){
   state.history.push({revision:++state.revision,action,ids:group(task)});
   return validate(state);
 }
 function remove(current,key){
   const s=structuredClone(validate(current)),index=s.tasks.findIndex(t=>t.id===key);
   check(index!==-1);
   return event(s,s.tasks.splice(index,1)[0],'delete');
 }
 function fixture(){
   const first=generate('Saha kontrolü','Kuzey girişi',8),second=generate('Saha kontrolü','Batı girişi',10);
   const past={format,version:7,profile:uuid(),revision:1,tasks:[first,second],history:[]};
   const current=remove(past,second.id);
   current.tasks[0].done=true;current.tasks[0].note.text='Güney girişi';current.tasks[0].reminder.at=Date.UTC(2026,11,31,11);
   current.tasks.unshift(generate('Saha kontrolü','Yeni ekip',14));current.revision++;
   const legacy=B.encode({revision:1,nextId:4,tasks:[{id:1,title:first.title,done:false},{id:2,title:second.title,done:false}],
     reminders:[{id:3,title:'Kontrol',at:first.reminder.at}]},Date.UTC(2026,11,12),'work');
   return {past:encode(past),current,legacy};
 }
 function compare(current,raw){
   validate(current);
   const source=read(raw,current.profile);
   if(source.kind==='legacy')return source;
   const live=new Map(current.tasks.map(t=>[t.id,t])),deleted=new Map(),owners=new Map();
   for(const t of current.tasks)for(const k of group(t))owners.set(k,group(t).join('/'));
   for(const e of current.history){
     for(const k of e.ids)owners.set(k,e.ids.join('/'));
     if(e.action==='delete')deleted.set(e.ids[0],e);else deleted.delete(e.ids[0]);
   }
   const rows=source.state.tasks.map(t=>{
     const ids=group(t),same=live.get(t.id),gone=deleted.get(t.id);
     check(ids.every(k=>!owners.has(k)||owners.get(k)===ids.join('/')));
     const kind=same?(JSON.stringify(t)===JSON.stringify(same)?'same':'edited'):
       gone&&source.state.revision<gone.revision?'deleted':'unknown';
     return {kind,task:t};
   });
   return {kind:'identified',rows};
 }
 function session(){
   let pending;
   function cancel(){pending=null}
   function preview(current,raw,key){
     cancel();
     const match=compare(current,raw).rows?.find(r=>r.task.id===key);
     if(match?.kind!=='deleted')return null;
     const ticket=Object.freeze({});
     pending={ticket,base:encode(current),raw,task:match.task};
     return {ticket,task:structuredClone(match.task)};
   }
   function commit(current,raw,ticket,explicit){
     if(!pending||ticket!==pending.ticket)return null;
     const p=pending;cancel();
     if(explicit!==true||raw!==p.raw||encode(current)!==p.base)return null;
     const next=structuredClone(current);
     next.tasks.push(p.task);
     event(next,p.task,'restore');
     encode(next);
     return next;
   }
   return Object.freeze({preview,commit,cancel});
 }
 return Object.freeze({fixture,encode,read,compare,remove,session});
});
