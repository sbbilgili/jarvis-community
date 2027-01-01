// A transition archive is never applied wholesale over newer profile data.
(function(root,build){
 if(typeof module==='object'&&module.exports)module.exports=build(require('./versions.js'),require('./collection.js'));
 else root.JarvisRecovery=build(root.JarvisVersions,root.JarvisCollection);
})(globalThis,(V,C)=>{
 'use strict';
 const fail=msg=>{throw Error(msg)};
 function malformed(r){
  function envelope(s){
   if(typeof s!=='string'||!s.startsWith('v1.')||s.length>128000)return false;
   const b=s.slice(3),bytes=atob(b);
   return bytes.length>44&&btoa(bytes)===b;
  }
  try{
   if(V.format(r.raw)!==r.kind)return true;
   if(r.kind==='single')return !envelope(r.raw);
   if(r.kind==='list')return !envelope(r.raw.slice(3));
   if(r.kind==='undo'){
    const parts=r.raw.slice(3).split('|');
    return parts.length!==2||(parts[0]!=='-'&&!envelope(parts[0]))||!envelope(parts[1]);
   }
   return false;
  }catch{return true}
 }
 function journal(raw){
  if(!raw||raw.length>600000)fail('journal');
  const j=JSON.parse(raw);
  if(j.schema!==1||!V.supports(j.active,'empty')||!V.supports(j.previous,'empty')||
    !Array.isArray(j.backup)||j.backup.length!==2)fail('journal');
  if(j.integrity!==undefined&&(!Array.isArray(j.integrity)||j.integrity.length!==2||
    j.integrity.some(d=>typeof d!=='string'||!/^[0-9a-f]{64}$/.test(d))))fail('journal');
  for(const [i,r] of j.backup.entries()){
   if(r.profile!==V.profiles[i]||!['empty','single','list','undo'].includes(r.kind)||(r.kind==='empty')!==(r.raw===null)||typeof (r.raw??'')!=='string'||Object.keys(r).sort().join()!=='kind,profile,raw,seen')fail('journal');
   if(r.seen!==null){
    if(typeof r.seen!=='string'||r.seen.length>20000)fail('receipt');
    const ids=r.seen.startsWith('[')?JSON.parse(r.seen):[r.seen];
    if(!Array.isArray(ids)||ids.some(x=>typeof x!=='string'||!/^[a-zA-Z0-9+./=-]{1,80}$/.test(x)))fail('receipt');
   }
  }
  return j;
 }
 function metadata(raw){
  if(raw===null)return null;
  const j=journal(raw);
  return {from:j.previous,to:j.active,profiles:j.backup.map(r=>({profile:r.profile,kind:r.kind,damaged:malformed(r),compatible:!malformed(r)&&V.supports(j.active,r.kind)}))};
 }
 function create({local,locks,crypto,clock=()=>performance.now(),fresh=()=>true}){
  let epoch=0,job=null;
  function cancel(){epoch++;job=null}
  function guard(x){
   if(x.id!==epoch||!fresh()||!locks?.request)fail('cancelled');
   if(local.getItem(V.slot)!==x.source||local.getItem(x.key)!==x.live||local.getItem(x.key+'.seen')!==x.seen)fail('changed');
   const age=clock()-x.time;if(!Number.isFinite(age)||age<0||age>=60000)fail('expired');
  }
  async function preview(profile,password,kind='recover',currentPassword=password){
   cancel();
   if(!V.profiles.includes(profile)||!['recover','erase','clean'].includes(kind))fail('scope');
   const key=V.key(profile),source=local.getItem(V.slot),j=journal(source),row=j.backup.find(r=>r.profile===profile);
   if(!row.raw)fail('empty');
   const x={key,source,j,row,id:epoch,time:clock(),live:local.getItem(key),seen:local.getItem(key+'.seen')};guard(x);
   function reader(raw,seen){
    return C.create({profile,local:{getItem:k=>k===key?raw:k===key+'.seen'?seen:null},crypto,locks:null,fresh:()=>epoch===x.id&&fresh()});
   }
   const archived=reader(row.raw,row.seen),live=reader(x.live,x.seen);
   try{
    const reason=malformed(row)?'format':j.integrity&&j.integrity[V.profiles.indexOf(profile)]!==await V.fingerprint(row)?'checksum':null;
    guard(x);
    if(kind==='clean'){
     // Never infer damage from a failed password. Require an independently unlocked destination.
     if(!reason||!x.live)fail('unconfirmed');
     await live.recall(currentPassword);guard(x);
     const ticket=Object.freeze({profile,kind,reason,from:j.previous,to:j.active,changes:Object.freeze([])});
     x.time=clock();job={...x,ticket};return ticket;
    }
    if(reason)fail('damaged');
    await archived.recall(password);guard(x);
    const saved=archived.recoverySnapshot();
    if(kind==='recover'&&x.live){await live.recall(currentPassword);guard(x)}
    const current=kind==='recover'&&x.live?live.recoverySnapshot():{rows:[],prior:null};
    const root=r=>r.origin||r.id;
    // Stable, profile-bound address for each conflicting copy from this exact archive.
    const mark=(await V.fingerprint(row)).slice(0,40);guard(x);
    const copyId=i=>'restore.'+mark+'.'+i;
    const used=new Set();
    const changes=saved.rows.map((r,i)=>{
     const related=current.rows.filter(v=>root(v)===root(r)||v.id===r.id);
     const same=related.find(v=>!used.has(v.id)&&JSON.stringify(v.data)===JSON.stringify(r.data));
     if(same)used.add(same.id);
     const kept=related.find(v=>v.id===copyId(i)||v.id.startsWith(copyId(i)+'.'));
     const other=same||kept||related[0]||current.rows.find(v=>v.data.task&&v.data.task===r.data.task);
     const type=kind==='erase'?'erase':same?'same':kept?'retained':other?'conflict':'missing';
     return Object.freeze({i,type,data:r.data,local:other?.data,fired:!!r.fired,liveFired:!!other?.fired});
    });
    const ticket=Object.freeze({profile,kind,from:j.previous,to:j.active,changes:Object.freeze(changes),liveCount:current.rows.length,
     liveUndo:current.prior!==null,savedUndo:saved.prior!==null});
    x.time=clock();job={...x,ticket,saved,current,copyId};return ticket;
   }finally{archived.close();live.close()}
  }
  async function confirm(ticket,approved,choices,password,currentPassword=password){
   const x=job;job=null;
   if(!x||ticket!==x.ticket||approved!==true)fail('denied');
   guard(x);
   const {key,source,row,j,current,saved}=x;
   let value,name;
   if(ticket.kind==='erase'||ticket.kind==='clean'){
    if(!Array.isArray(choices)||choices.length)fail('choice');
    row.raw=null;row.seen=null;row.kind='empty';
    if(j.integrity)j.integrity[V.profiles.indexOf(ticket.profile)]=await V.fingerprint(row);
    name=V.slot;value=JSON.stringify(j);
   }else{
    if(!Array.isArray(choices)||!choices.length||new Set(choices).size!==choices.length||
       choices.some(i=>!Number.isInteger(i)||!['missing','conflict'].includes(ticket.changes[i]?.type)))fail('choice');
    const list=current.rows.map(({imported,...r})=>imported?{...r,imported:true}:r),copyPoint=!list.length&&choices.length===saved.rows.length&&saved.prior!==null;
    const prior=copyPoint?saved.prior:current.prior;
    const adapter=C.create({profile:ticket.profile,crypto,locks:null,fresh:()=>x.id===epoch&&fresh(),
      local:{getItem:k=>k===key?x.live:k===key+'.seen'?x.seen:null}});
    const savedReader=C.create({profile:ticket.profile,crypto,locks:null,fresh:()=>x.id===epoch&&fresh(),
      local:{getItem:k=>k===key?row.raw:k===key+'.seen'?row.seen:null}});
    try{
     await savedReader.recall(password);guard(x);
     if(x.live){await adapter.recall(currentPassword);guard(x)}
     for(const i of [...choices].sort((a,b)=>a-b)){
      const r=saved.rows[i],collision=list.some(v=>v.id===r.id);
      const id=collision?x.copyId(i):r.id;
      if(list.some(v=>v.id===id))fail('duplicate');
      const origin=r.origin||(collision?r.id:null);
      const receipts=!x.seen?[]:x.seen.startsWith('[')?JSON.parse(x.seen):[x.seen];
      const fired=r.fired||(r.data.at&&receipts.includes(id))||list.some(v=>v.fired&&(v.origin||v.id)===(r.origin||r.id)&&v.data.at===r.data.at&&v.data.reminder===r.data.reminder);
      if(j.active<275&&r.data.at&&!fired&&list.some(v=>(v.origin||v.id)===(r.origin||r.id)&&v.data.at===r.data.at&&v.data.reminder===r.data.reminder))fail('incompatible');
      list.push({id,data:r.data,...(origin?{origin}:{}),...(fired?{fired:true}:{}),...(copyPoint&&r.imported?{imported:true}:{})});
     }
     V.checkAlarms(j.active,list);
     name=key;
     if(j.active===269){
      if(x.live||row.kind!=='single'||row.seen!==x.seen)fail('incompatible');
      value=row.raw;
     }else{
      if((prior!==null&&j.active<272)||(j.active===270&&list.some(r=>r.origin||r.fired)))fail('incompatible');
      value=await adapter.stageRecovery(list,x.live?currentPassword:password,prior);
      // Reopen the actual future destination, including its authenticated undo point.
      const audit=C.create({profile:ticket.profile,crypto,locks:null,fresh:()=>x.id===epoch&&fresh(),
       local:{getItem:k=>k===key?value:k===key+'.seen'?x.seen:null}});
      try{
       await audit.recall(x.live?currentPassword:password);
       const result=audit.recoverySnapshot();
       const shape=r=>[r.id,r.origin,r.data,!!r.imported,!!r.fired];
       if(result.prior!==prior||JSON.stringify(result.rows.map(shape))!==JSON.stringify(list.map(shape)))fail('integrity');
      }finally{audit.close()}
     }
    }finally{adapter.close();savedReader.close()}
   }
   guard(x);
   return locks.request(V.slot,()=>locks.request(key.slice('jarvis.lab.conversation.'.length),()=>{
    guard(x);
    try{local.setItem(name,value)}catch(e){if(local.getItem(name)!==value)throw e}
    if(local.getItem(name)!==value)fail('uncertain');
    return ticket.kind;
   }));
  }
  return Object.freeze({cancel,preview,confirm});
 }
 return Object.freeze({create,metadata});
});
