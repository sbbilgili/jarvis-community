// One encrypted, versioned snapshot. Stage and read back before the only persistent write.
(function(root,build){
 if(typeof module==='object'&&module.exports)module.exports=build(require('./transfer.js'),require('./chat-memory.js'));
 else root.JarvisCollection=build(root.JarvisTransfer,root.JarvisChatMemory);
})(globalThis,(Transfer,Memory)=>{
 'use strict';
 const fail=s=>{throw Error(s)},schema='c03-list-2';
 function validate(d){
  for(const [k,n] of [['task',100],['note',500],['reminder',200]]){
   if(typeof d[k]!=='string'||d[k].length>n||/[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/.test(d[k]))fail('invalid');
  }
  if(!(d.task.trim()||d.note.trim()||d.reminder.trim()))fail('empty');
  if(d.reminder.trim()?(!Number.isSafeInteger(d.at)||d.at<1||!Number.isFinite(+new Date(d.at))):d.at!==null)fail('time');
  return Object.freeze({task:d.task,note:d.note,reminder:d.reminder,at:d.at});
 }
 // Keep the existing C03 codec and its size limits. Prefix chunks to preserve whitespace.
 function encode(rows,tracked=false){
  const s=JSON.stringify(rows.map(({fired,imported,...r})=>r)),parts=[];
  const label=(tracked||rows.some(r=>r.fired))?schema+'|'+rows.map(r=>(r.fired?1:0)+(tracked&&r.imported?2:0)).join(''):schema;
  if(s.length>11997)fail('full');
  for(let i=0;i<s.length;i+=3999)parts.push({question:label,answer:'+'+s.slice(i,i+3999)});
  return parts;
 }
 function decode(parts,tracked=false){
  const label=parts[0]?.question;
  if(!label||parts.some(p=>p.question!==label||!p.answer.startsWith('+')))fail('schema');
  const rows=JSON.parse(parts.map(p=>p.answer.slice(1)).join(''));
  if(!Array.isArray(rows)||!rows.length||new Set(rows.map(r=>r.id)).size!==rows.length)fail('invalid');
  const flags=label===schema?'0'.repeat(rows.length):label.slice(schema.length+1);
  if((label!==schema&&label!==schema+'|'+flags)||flags.length!==rows.length||(tracked?/[^0123]/:/[^01]/).test(flags))fail('schema');
  const good=id=>typeof id==='string'&&/^[a-zA-Z0-9+./=-]{1,80}$/.test(id);
  return rows.map((entry,i)=>{
   const {id,data,origin}=entry;
   if(!good(id)||(origin!==undefined&&!good(origin))||Object.keys(entry).some(k=>!['id','data','origin'].includes(k))||
      Object.keys(data).length!==4||((+flags[i]&1)&&!data.at))fail('invalid');
   return {id,data:validate(data),...(origin?{origin}:{}),...((+flags[i]&1)?{fired:true}:{}),...(+flags[i]&2?{imported:true}:{})};
  });
 }
 function create(options){
  const {profile,local,locks,crypto,fresh,clock=()=>Date.now()}=options;
  const legacy=Transfer.create(options),key=legacy.key,seen=key+'.seen';
  const mutex=key.slice('jarvis.lab.conversation.'.length);
  let checkpoint=null,rows=[],index=-1,raw=null,old=false,pending=null,closed=false,serial=0,busy=false;
  const current=()=>local.getItem(key);
  const valid=()=>!closed&&fresh();
  function check(n=serial){if(!valid()||n!==serial)fail('stale')}
  function cancel(){serial++;pending=null;legacy.cancel()}
  function clear(){checkpoint=null;rows=[];index=-1;raw=null;old=false}
  function close(){cancel();closed=true;clear();legacy.close()}
  function select(i){
   check();if(busy||old||!Number.isInteger(i)||i< -1||i>=rows.length||current()!==raw)fail('locked');
   cancel();index=i;return rows[i]?.data||null;
  }
  function stage(value,portable=false,prior=null){
   const tracked=prior!==null;
   const codec=Memory.create({language:'tr',mode:'practice',crypto,storage:{
    keyFor:()=>key+(tracked?'.undo.1.'+prior:portable?'.portable.1':'.v2'),getItem:()=>value,setItem:(_,v)=>value=v
   }});
   return {read:async password=>decode(await codec.open({expected:value,password}),tracked),
    async build(list,password){
     await codec.save({expected:null,password,turns:encode(list,tracked)});
     if(JSON.stringify(await this.read(password))!==JSON.stringify(list))fail('verify');
     return (tracked?'m3.'+prior+'|':portable?'jc1.':'m2.')+value;
    }};
  }
  // The current authenticated scope binds the exact encrypted pre-merge snapshot.
  // Both halves change in one storage operation, without a separate undo journal.
  async function readList(src,password,loadPrior=false){
   if(src.startsWith('m2.'))return {list:await stage(src.slice(3)).read(password),point:null};
   if(!src.startsWith('m3.')||src.length>256010)fail('schema');
   const parts=src.slice(3).split('|');
   if(parts.length!==2)fail('schema');
   const [prior,body]=parts;
   const list=await stage(body,false,prior).read(password);
   const before=loadPrior&&prior!=='-'?await stage(prior).read(password):[];
   return {list,point:{prior,before}};
  }
  async function recall(password){
   check();if(busy)fail('busy');cancel();clear();
   const n=serial,src=current();if(!src)fail('empty');
   const single=src.startsWith('v1.');
   const {list,point}=single?{list:[{id:src.slice(0,27),data:validate(await legacy.recall(password))}],point:null}:await readList(src,password,true);
   check(n);if(src!==current())fail('changed');
   checkpoint=point;rows=list;index=0;raw=src;old=single;return rows[0].data;
  }
  function preview(kind,input){
   check();if(busy)fail('busy');cancel();
   if(current()!==raw||old!==(kind==='migrate')||!['migrate','save','forget'].includes(kind))fail('locked');
   const prev=rows[index],data=kind==='save'?validate(input):prev?.data;
   if(!data)fail('empty');
   const same=prev&&data.at===prev.data.at&&data.reminder===prev.data.reminder;
   if(!same&&data.at&&data.at<=clock())fail('time');
   const next=rows.slice();
   if(kind==='forget')next.splice(index,1);
   if(kind==='save'){
    const row={id:same?prev.id:crypto.randomUUID(),data};
    // Retain the archive address, but rotate the delivery ID for a rescheduled copy.
    const address=prev?.id.match(/^(restore[.][a-f0-9]{40}[.][0-9]{1,5})(?:[.][a-f0-9]{24})?$/);
    if(!same&&address)row.id=address[1]+'.'+row.id.replaceAll('-','').slice(0,24);
    if(prev&&(!same||prev.origin))row.origin=prev.origin||prev.id;
    if(same&&prev.fired)row.fired=true;
    if(prev?.imported&&JSON.stringify(prev.data)===JSON.stringify(data))row.imported=true;
    if(prev)next[index]=row;else next.push(row);
   }
   encode(next);
   const review=Object.freeze({kind,profile,data,replace:!!prev});
   pending={review,next,start:performance.now(),same};return review;
  }
  function receipts(saved){
   const ids=!saved?[]:saved.startsWith('[')?JSON.parse(saved):[saved];
   if(!Array.isArray(ids)||ids.some(id=>typeof id!=='string'))fail('invalid');
   return new Set(ids);
  }
  function snapshot(stamp){
   const ids=receipts(stamp);
   return rows.map(({imported,...r})=>r.data.at&&ids.has(r.id)?{...r,fired:true}:r);
  }
  function begin(){
   check();if(busy||old||!locks?.request||current()!==raw)fail('locked');
   cancel();busy=true;return serial;
  }
  async function backup(password,secret){
   if(!rows.length||!raw)fail('empty');
   const n=begin(),src=raw;
   try{
    await readList(src,password);check(n);
    const stamp=local.getItem(seen);
    const file=await stage(null,true).build(snapshot(stamp),secret);
    check(n);if(current()!==src||local.getItem(seen)!==stamp)fail('changed');
    return file;
   }finally{busy=false}
  }
  async function restore(file,secret){
   const n=begin(),src=raw;
   try{
    if(typeof file!=='string'||file.length>128004||!file.startsWith('jc1.v1.'))fail('format');
    const incoming=await stage(file.slice(4),true).read(secret);
    check(n);if(current()!==src)fail('changed');
    const stamp=local.getItem(seen),next=snapshot(stamp),changes=[];
    const root=r=>r.origin||r.id;
    const same=(a,b)=>JSON.stringify(a.data)===JSON.stringify(b.data);
    let changed=false;const used=new Set();
    for(const item of incoming){
     const related=next.filter(r=>root(r)===root(item)||r.id===item.id);
     const match=related.find(r=>!used.has(r.id)&&r.id===item.id&&same(r,item))||related.find(r=>!used.has(r.id)&&same(r,item));
     const localRow=match||related[0]||next.find(r=>r.data.task&&r.data.task===item.data.task);
     const type=match?'duplicate':localRow?'conflict':'add';
     const delivered=!!item.fired||related.some(r=>r.fired&&r.data.at===item.data.at&&r.data.reminder===item.data.reminder);
     changes.push(Object.freeze({type,data:item.data,local:localRow?.data,fired:delivered}));
     if(match){used.add(match.id);
      if(delivered&&!match.fired){match.fired=true;changed=true}
      continue;
     }
     const id=next.some(r=>r.id===item.id)?crypto.randomUUID():item.id;
     used.add(id);next.push({id,data:item.data,...(id===root(item)?{}:{origin:root(item)}),...(delivered?{fired:true}:{})});
     changed=true;
    }
    for(const row of next.slice(rows.length))row.imported=true;
    encode(next,true);
    const review=Object.freeze({kind:'restore',profile,changes:Object.freeze(changes),changed});
    pending={review,next,start:performance.now(),same:true,stamp};
    return review;
   }finally{busy=false}
  }
  function undo(){
   check();if(!checkpoint||busy||current()!==raw||!locks?.request)fail('locked');
   cancel();
   const stamp=local.getItem(seen),delivered=receipts(stamp);
   const before=new Map(checkpoint.before.map(r=>[r.id,r]));
   const changes=[],next=[];
   for(const row of rows){
    const original=before.get(row.id);
    const fired=!!(row.fired||delivered.has(row.id));
    if(row.imported){
     changes.push(Object.freeze({type:'remove',data:row.data,fired}));continue;
    }
    // Rows missing from the live list were intentionally deleted. Never resurrect them.
    const {imported,...keep}=row;
    const reset=original&&row.fired&&!original.fired&&!delivered.has(row.id);
    if(reset)delete keep.fired;
    changes.push(Object.freeze({type:reset?'pending':'keep',data:keep.data,fired:fired&&!reset}));
    next.push(keep);
   }
   const review=Object.freeze({kind:'undo',profile,changes:Object.freeze(changes)});
   pending={review,next,start:performance.now(),same:true,stamp};
   return review;
  }
  async function confirm(review,approved,password){
   check();if(busy||!pending||pending.review!==review)fail('stale');
   const {next,start,same,stamp}=pending;pending=null;
   if(approved!==true||!locks?.request)fail('denied');
   const n=serial,src=raw;
   function guard(){
    check(n);if(src!==current()||(stamp!==undefined&&local.getItem(seen)!==stamp))fail('changed');
    if(performance.now()-start>=60000||(!same&&review.data.at&&review.data.at<=clock()))fail('expired');
   }
   busy=true;
   try{
    guard();
    if(src&&(next.length||review.kind==='undo')){
     if(old)await legacy.recall(password);
     else await readList(src,password);
     guard();
    }
    if(review.kind==='restore'&&!review.changed){if(index<0)index=0;return rows[index].data}
    let point=checkpoint;
    if(review.kind==='restore'){
     const before=snapshot(stamp);
     const prior=before.length?(await stage(null).build(before,password)).slice(3):'-';
     point={prior,before};guard();
    }
    if(review.kind==='undo'||!next.length)point=null;
    const value=next.length?await stage(null,false,point?.prior??null).build(next,password):null;
    return await locks.request(mutex,()=>{
     guard();
     try{
      if(value===null){local.removeItem(key);local.removeItem(seen)}
      else local.setItem(key,value);
      if(current()!==value)fail('verify');
     }catch(e){clear();throw e}
     raw=value;old=false;rows=next;checkpoint=point;
     index=!rows.length?-1:index<0?rows.length-1:Math.min(index,rows.length-1);
     return rows[index]?.data||null;
    });
   }finally{busy=false}
  }
  async function due(){
   if(!valid()||busy||!locks?.request||!rows.some(r=>r.data.at&&r.data.at<=clock()))return null;
   const src=raw;
   return locks.request(mutex,()=>{
    if(!valid()||busy||raw!==src||current()!==src)return null;
    const saved=local.getItem(seen);
    const ids=receipts(saved);
    // Copies of one alarm share a delivery. Unrelated rows at the same time do not.
    const group=r=>JSON.stringify([r.origin||r.id,r.data.at,r.data.reminder]);
    const delivered=new Set(rows.filter(r=>r.fired||ids.has(r.id)).map(group));
    const alerts=rows.filter(r=>r.data.at&&r.data.at<=clock()&&!delivered.has(group(r))).sort((a,b)=>a.data.at-b.data.at);
    if(!alerts.length)return null;
    for(const r of alerts)ids.add(r.id);
    const tag=old?rows[0].id:JSON.stringify(rows.map(r=>r.id).filter(id=>ids.has(id)));
    local.setItem(seen,tag);
    if(local.getItem(seen)!==tag||current()!==src)return null;
    return [...new Map(alerts.map(r=>[group(r),r.data.reminder])).values()].join('\n');
   });
  }
  // Read only an unlocked snapshot. Preserve receipt state without exposing credentials.
  function recoverySnapshot(){
   check();if(busy||!raw||raw!==current())fail('locked');
   const delivered=receipts(local.getItem(seen));
   return {rows:rows.map(r=>({...r,...(r.data.at&&delivered.has(r.id)?{fired:true}:{})})),
    prior:checkpoint?.prior??null};
  }
  async function stageRecovery(items,password,prior){
   check();if(busy||!items.length)fail('locked');
   const id=serial,value=await stage(null,false,prior).build(items,password);
   check(id);return value;
  }
  return Object.freeze({key,recoverySnapshot,stageRecovery,backup,restore,undo,recall,preview,confirm,cancel,close,select,due,
   state(){check();return {canUndo:!!checkpoint,old,index,items:rows.map(r=>r.data)}},exists(){check();return current()!==null}});
 }
 return Object.freeze({create});
});
