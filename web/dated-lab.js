// The ordinary backup format has no durable record IDs. Only these fixed synthetic
// snapshots have a known lineage. Never infer a deletion from an absent title.
(function(root,build){
  if(typeof module==='object'&&module.exports)module.exports=build(require('./backup.js'),require('./commands.js'));
  else root.JarvisDatedLab=build(root.JarvisBackup,root.JarvisCommands);
})(globalThis,(B,C)=>{
 'use strict';
 const space={id:'11111111-1111-4111-8111-111111111111',name:'Atlas'};
 const dates=Object.freeze({old:'15 Ara',recent:'27 Ara'});
 const task=(title,text,done=false)=>({title,text,done});
 const alarm=(title,h)=>({title,at:Date.UTC(2026,11,31,h)});
 const old={plan:task('Saha planı','Kuzey kapısı'),map:task('Kroki','Ölçek 1/500'),
   meeting:alarm('Buluşma',8),call:alarm('Ekibi ara',10)};
 const recent={plan:task('Saha planı','Batı kapısı'),map:task('Kroki','Ölçek 1/1000'),
   report:task('Rapor','Ekleri kontrol et'),meeting:alarm('Buluşma',9),call:alarm('Ekibi ara',10)};
 const live={plan:task('Saha planı','Güney kapısı',true),local:task('Ekip listesi','Son liste'),meeting:alarm('Buluşma',11)};
 const removed=new Set(['map','report','call']);
 const keys=['plan','meeting','map','report','call','local'];
 function append(state,item){
   const id=state.nextId++;
   if(item.at)state.reminders.push({id,title:item.title,at:item.at});
   else{
     state.tasks.push({id,title:item.title,done:item.done});
     state.workNotes.push({id,text:item.text,priority:'normal',requires:null});
   }
   return id;
 }
 function encode(items,day){
   const state={revision:day,nextId:1,tasks:[],workNotes:[],reminders:[]},manifest={};
   for(const [k,item] of Object.entries(items))manifest[k]=append(state,item);
   return {file:B.encode(state,Date.UTC(2026,11,day,9),'work',space),manifest};
 }
 // Verify the serialized input against the fixed sample and profile before display.
 function load(items,day){
   const {file,manifest}=encode(items,day);
   const {state,space:area}=B.recover(file);
   if(area.id!==space.id||area.name!==space.name)throw Error('workspace');
   return Object.fromEntries(Object.keys(items).map(k=>[k,lookup(state,manifest[k])]));
 }
 function lookup(s,id){
   const t=s.tasks.find(x=>x.id===id);
   if(t)return task(t.title,s.workNotes.find(n=>n.id===id).text,t.done);
   const r=s.reminders.find(x=>x.id===id);
   if(!r)throw Error('identity');
   return {title:r.title,at:r.at};
 }
 const snapshots={old:load(old,15),recent:load(recent,27)};
 function initial(){
   const {file,manifest}=encode(live,29),state=B.recover(file).state;
   state.revision=29;
   return {state,manifest,used:{},writes:0};
 }
 function describe(item){
   if(!item)return '—';
   return item.title+' · '+(item.at?new Date(item.at).toISOString().slice(11,16):item.text+(item.done?' · Tamamlandı':' · Açık'));
 }
 function compare(row){
   if(!C.valid(row.state))throw Error('invalid');
   return keys.map(k=>{
     const current=row.manifest[k]?lookup(row.state,row.manifest[k]):null;
     const status=row.used[k]?'restored':removed.has(k)?'deleted':k==='local'?'local':'conflict';
     const sources={};
     for(const name of Object.keys(dates))sources[name]=describe(snapshots[name][k]);
     return {key:k,status,current:describe(current),...sources};
   });
 }
 function session(){
   let pending;
   function cancel(){pending=null}
   function preview(row,choices){
     cancel();
     if(!Array.isArray(choices)||!choices.length)return null;
     const table=compare(row),seen=new Set(),lines=[];
     const next=structuredClone(row);
     let deleted=false;
     for(const {key,source} of choices){
       const r=table.find(x=>x.key===key);
       if(!r||!['deleted','conflict'].includes(r.status)||seen.has(key)||!Object.hasOwn(dates,source))return null;
       const item=snapshots[source][key];
       if(!item)return null;
       seen.add(key);
       const copy=r.status==='conflict';
       const value={...item,title:item.title+(copy?' ('+dates[source]+' kopyası)':'')};
       const list=value.at?next.state.reminders:next.state.tasks;
       if(list.some(x=>C.titleKey(x.title)===C.titleKey(value.title)))return null;
       const id=append(next.state,value);
       if(!copy){next.manifest[key]=id;deleted=true}
       next.used[key]={source,id};
       lines.push(dates[source]+' · '+(copy?'Ayrı kopya':'Silineni geri getir')+' · '+describe(value));
     }
     next.state.revision++;next.writes++;
     B.encode(next.state,Date.now(),'work',space);
     const ticket=Object.freeze({});
     pending={ticket,base:JSON.stringify(row),next,deleted};
     return {ticket,lines,deleted};
   }
   function commit(row,ticket,explicit,allowDeleted=false){
     if(!pending||ticket!==pending.ticket)return null;
     const p=pending;cancel();
     if(explicit!==true||(p.deleted&&allowDeleted!==true)||JSON.stringify(row)!==p.base)return null;
     return p.next;
   }
   return Object.freeze({preview,commit,cancel});
 }
 return Object.freeze({initial,compare,session,describe,dates});
});
