// Offline release selection. No write capability for the profile data is used.
(function(root,build){
 if(typeof module==='object'&&module.exports)module.exports=build(require("./collection.js"));
 else root.JarvisVersions=build(root.JarvisCollection);
})(globalThis,(Collection)=>{
 'use strict';
 const slot='jarvis.lab.release.v1',prefix='jarvis.lab.conversation.';
 const profiles=['personal','work'],versions=[269,270,271,272,273,274,275,276,277,278,279,280,281,282,283,284,285,286,287,288,289,290,291,292,293,294,295,296,297,298,299,300];
 const key=p=>prefix+'jarvis.community.v1.'+(p==='work'?'work.':'')+'memory.task-context';
 const fail=msg=>{throw Error(msg)};
 function format(raw){
  if(raw===null)return 'empty';
  if(typeof raw!=='string'||raw.length>256010)fail('corrupt');
  if(raw.startsWith('v1.'))return 'single';
  if(raw.startsWith('m2.v1.'))return 'list';
  if(raw.startsWith('m3.'))return 'undo';
  fail('corrupt');
 }
 function supports(target,kind){
  return versions.includes(target)&&({empty:269,single:269,list:270,undo:272}[kind]<=target);
 }
 function capture(local){
  return profiles.map(profile=>{
   const raw=local.getItem(key(profile)),seen=local.getItem(key(profile)+'.seen');
   const kind=format(raw);
   if(seen!==null){
    if(seen.length>20000)fail('corrupt');
    let ids;try{ids=seen.startsWith('[')?JSON.parse(seen):[seen]}catch{fail('corrupt')}
    if(!Array.isArray(ids)||ids.some(id=>typeof id!=='string'||!/^[a-zA-Z0-9+./=-]{1,80}$/.test(id)))fail('corrupt');
   }
   return {profile,kind,raw,seen};
  });
 }
 function selected(value,latest){
  if(value===null)return latest;
  try{const v=JSON.parse(value);if(v.schema===1&&versions.includes(v.active)&&versions.includes(v.previous))return v.active}catch{}
  fail('journal');
 }
 // An old reader schedules by row ID. A delivered sibling also makes a pending copy unsafe.
 function checkAlarms(target,rows){
  if(target>=275)return;
  const groups=new Map();
  for(const r of rows){
   if(!r.data.at)continue;
   const group=JSON.stringify([r.origin||r.id,r.data.at,r.data.reminder]);
   if(groups.has(group)&&(!groups.get(group)||!r.fired))fail('duplicate-alarm');
   groups.set(group,!!r.fired);
  }
 }
 // Probe the actual target reader with only one isolated, read-only profile.
 async function probe(frame,target,row,password){
  const {profile,raw,seen,kind}=row;
  if(kind==='empty')return 0;
  const k=key(profile),local={getItem:name=>name===k?raw:name===k+'.seen'?seen:null};
  const api=target===269?frame.JarvisTransfer:frame.JarvisCollection;
  const reader=api.create({profile,local,crypto:frame.crypto,locks:null,fresh:()=>true});
  try{
   if(reader.key!==k)fail('scope');
   await reader.recall(password);
   if(target<275&&kind!=='single'){
    const audit=Collection.create({profile,local,crypto:frame.crypto,locks:null,fresh:()=>true});
    try{
     await audit.recall(password);
     const rows=audit.recoverySnapshot().rows;
     if(rows.length!==reader.state().items.length)fail('incompatible');
     checkAlarms(target,rows);
    }finally{audit.close()}
   }
   if(target===270&&kind==='list'){
    // rc.270 drops lineage metadata added in rc.271 even when it can read the text.
    const expected=raw.slice(3);
    const codec=frame.JarvisChatMemory.create({language:'tr',mode:'practice',crypto:frame.crypto,storage:{keyFor:()=>k+'.v2',getItem:()=>expected}});
    const chunks=await codec.open({expected,password});
    if(JSON.parse(chunks.map(c=>c.answer.slice(1)).join('')).some(r=>Object.hasOwn(r,'origin')))fail('incompatible');
   }
   return target===269?1:reader.state().items.length;
  }finally{reader.close()}
 }
 async function fingerprint(row){
  const bytes=new TextEncoder().encode(JSON.stringify([row.profile,row.kind,row.raw,row.seen]));
  return Array.from(new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('');
 }
 function create({local,locks,latest=273,clock=()=>performance.now(),fresh=()=>true}){
  let epoch=0,pending=null;
  const cancel=()=>{epoch++;pending=null};
  const active=()=>selected(local.getItem(slot),latest);
  function check(id,prior,snapshot){
   if(id!==epoch||!fresh())fail('cancelled');
   if(prior!==local.getItem(slot)||JSON.stringify(snapshot)!==JSON.stringify(capture(local)))fail('changed');
  }
  async function preview(target,verify,reopen=false){
   cancel();const id=epoch,prior=local.getItem(slot),from=selected(prior,latest);
   if(target>latest||!versions.includes(target)||(reopen===true?target!==from||latest<277:target===from)||typeof verify!=='function')fail('target');
   if(!locks?.request)fail('locks');
   const snapshot=capture(local),items=[];
   check(id,prior,snapshot);
   for(const row of snapshot){
    if(!supports(target,row.kind))fail('incompatible');
    const count=await verify(Object.freeze({...row}));
    check(id,prior,snapshot);
    if(!Number.isInteger(count)||(row.raw===null?count!==0:count<1))fail('invalid');
    items.push(Object.freeze({profile:row.profile,kind:row.kind,count}));
   }
   const ticket=Object.freeze({from,target,items:Object.freeze(items)});
   pending={ticket,id,prior,snapshot,reopen:reopen===true,start:clock()};return ticket;
  }
  async function commit(ticket,approve,ready){
   const job=pending;pending=null;
   if(!job||ticket!==job.ticket||approve!==true||typeof ready!=='function')fail('denied');
   const {id,prior,snapshot,start}=job;
   function guard(){
    check(id,prior,snapshot);const delta=clock()-start;
    if(!Number.isFinite(delta)||delta<0||delta>=60000)fail('expired');
    if(!ready(ticket.target))fail('load');
   }
   guard();
   // Use the same lock names and order as the C03 writers.
   const integrity=latest>=275?await Promise.all(snapshot.map(fingerprint)):undefined;
   const names=[slot,...profiles.map(p=>key(p).slice(prefix.length))];
   function apply(i){
    if(i<names.length)return locks.request(names[i],()=>apply(i+1));
    guard();
    if(job.reopen)return ticket.target;
    // A single atomic replacement couples the selected version and the prior encrypted
    // profiles. No plaintext, password or change to the actual list is required.
    const value=JSON.stringify({schema:1,active:ticket.target,previous:ticket.from,backup:snapshot,integrity});
    try{local.setItem(slot,value)}catch(e){if(local.getItem(slot)!==value)throw e}
    if(local.getItem(slot)!==value)fail('uncertain');
    return ticket.target;
   }
   return apply(0);
  }
  return Object.freeze({active,preview,commit,cancel});
 }
 return Object.freeze({slot,checkAlarms,fingerprint,format,supports,create,probe,key,profiles:Object.freeze(profiles)});
});
