(function(root,build){
 if(typeof module==='object'&&module.exports)module.exports=build(require('./chat-memory.js'));
 else root.JarvisPersistent=build(root.JarvisChatMemory);
})(globalThis,Memory=>{
 const fail=m=>{throw Error(m)};
 const keys={task:100,note:500,at:40,rem:160,text:1000};
 function clean(row){
  const out={};
  for(const [k,n] of Object.entries(keys)){
   if(typeof row?.[k]!=='string'||row[k].length>n)fail('invalid');
   out[k]=row[k];
  }
  if(!Object.values(out).some(x=>x.trim()))fail('empty');
  return Object.freeze(out);
 }
 const checkpoint=Symbol(),linkMode=Symbol();
 function create({prefix='jarvis.lab.draft.v1.',local,crypto,locks,fresh,liveKey=()=>null,clock=()=>performance.now()}){
  let epoch=0,pending;
  const bases=new Map(),copies=new Map();
  const primary=p=>prefix+p;
  const live=p=>liveKey(p)?local.getItem(liveKey(p)):null;
  function observe(p){
   if(!bases.has(p))bases.set(p,{raw:local.getItem(primary(p)),live:live(p)});
  }
  function cancel(){epoch++;pending=null}
  function guard(x){
   const age=clock()-x.time;
   if(x.id!==epoch||!fresh(x.profile)||!Number.isFinite(age)||age<0||age>=60000)fail('expired');
   if(local.getItem(x.main)!==x.base||live(x.profile)!==x.live||local.getItem(x.key)!==x.before)fail('changed');
  }
  async function preview(profile,action,password,row,copy=false,mode){
   cancel();
   if(!['personal','work'].includes(profile)||!['save','load','delete'].includes(action)||!locks?.request)fail('scope');
   const main=primary(profile),base=local.getItem(main),history=bases.get(profile),current=live(profile);
   const stale=history&&(history.raw!==base||history.deleted||history.copy);
   if(!copy&&action==='delete'&&stale)fail('stale-delete');
   const reason=action!=='save'?'':stale?(base===null?'deleted':'changed'):
    history&&history.live!==current?'live':!history&&base!==null?'unloaded':'';
   const branch=copy||!!reason;
   const key=main+(branch==='third'?'.third':branch?'.conflict':''),before=local.getItem(key);
   if(branch&&action==='delete'&&copies.has(key)&&copies.get(key)!==before)fail('stale-delete');
   if(branch&&action==='save'&&before!==null)fail('occupied');
   const x={id:epoch,key,before,profile,time:clock(),main,base,live:current,branch};guard(x);
   const codec=raw=>Memory.create({crypto,language:'tr',mode:'practice',storage:{keyFor:()=>key,getItem:()=>raw,setItem:(_,value)=>raw=x.value=value}});
   async function decode(raw){
    const chunks=await codec(raw).open({password,expected:raw});
    if(!chunks.length||chunks.some((v,i)=>v.question!==(i?'draft-cont-'+i:'draft-v1')))fail('schema');
    const decoded=JSON.parse(chunks.map(v=>v.answer).join(""));
    x.link=decoded.link;
    const point=u=>({before:clean(u.before),after:clean(u.after),edited:Object.keys(keys).filter(k=>u.edited?.includes(k))});
    x.history=decoded.undo&&point(decoded.undo);
    if(decoded.undo?.previous)x.history.previous=point(decoded.undo.previous);
    return clean(decoded);
   }
   const data=action==='save'?clean(row):null;
   const prior=before===null?null:await decode(before);guard(x);
   const drops=mode===checkpoint&&!!x.history?.previous;
   if(data){
    let undo=x.history;
    if(mode===checkpoint){
     const previous=undo&&{...undo,previous:undefined};
     undo={before:prior,after:data,previous};
    }else if(mode==='undo')undo=undo?.previous;
    else if(undo){
     for(const u of [undo,undo.previous])if(u)for(const k of Object.keys(keys))
      if(prior[k]!==data[k]&&!u.edited.includes(k))u.edited.push(k);
    }
    const payload=JSON.stringify({...data,undo,link:mode===linkMode?crypto.randomUUID():undefined});
    const turns=[];
    for(let i=0;i<payload.length;){
     let end=i===0&&(undo?.previous||undo?.edited?.length)?1:i+4000;
     if(/[\uD800-\uDBFF]/.test(payload[end-1]||''))end--;
     turns.push({question:i?'draft-cont-'+turns.length:'draft-v1',answer:payload.slice(i,end)});
     i=end;
    }
    await codec(null).save({password,expected:null,turns});
    if(JSON.stringify(await decode(x.value))!==JSON.stringify(data))fail('verify');
   }else if(!prior)fail('missing');
   guard(x);const ticket=Object.freeze({profile,action,branch,reason,drops,replace:!!prior&&!!data});
   pending={x,ticket,prior,withLink:mode===linkMode,historyRequest:mode==='history'};return ticket;
  }
  async function confirm(ticket,yes){
   const job=pending;pending=null;
   if(!job||ticket!==job.ticket||yes!==true)fail('denied');
   const {x,prior}=job;guard(x);
   return locks.request(x.key,()=>{
    guard(x);
    if(ticket.action==='load'){
     if(x.branch)copies.set(x.key,x.before);
     bases.set(x.profile,{raw:x.base,live:x.live,copy:x.branch});
     if(job.withLink)return {row:prior,link:x.link};
     return yes===true&&job.historyRequest?{prior,undo:x.history}:prior;
    }
    const next=x.value??null;
    try{if(next===null)local.removeItem(x.key);else local.setItem(x.key,next)}
    catch(e){if(local.getItem(x.key)!==next)throw e}
    if(local.getItem(x.key)!==next)fail('uncertain');
    if(x.branch)copies.set(x.key,next);
    if(!x.branch)bases.set(x.profile,{raw:next,live:x.live,deleted:next===null});
    else if(next)bases.set(x.profile,{raw:x.base,live:x.live,copy:true});
   });
  }
  return {preview,confirm,cancel,observe};
 }
 function merger(cfg){
  const {local,locks,fresh,clock=()=>performance.now(),liveKey=()=>null}=cfg;
  let active;
  function cancel(){active?.store.cancel();active?.sender?.cancel();active=null}
  function check(x){
   const age=clock()-x.start;
   if(x!==active||!fresh(x.p)||!(age>=0&&age<60000)||x.keys.some((k,i)=>local.getItem(k)!==x.raw[i]))fail('changed');
  }
  async function compare(p,password,peer,third,undoOnly=false){
   cancel();
   if(!['personal','work'].includes(p)||!locks?.request)fail('scope');
   const k='jarvis.lab.draft.v1.'+p;
   const linked=undoOnly==='sendLinked'||undoOnly==='readLinked';
   const exchange=create({...cfg,prefix:'jarvis.lab.exchange.v1.',fresh:()=>{check(x);return true}});
   const names=[k,k+'.conflict',k+'.third',liveKey(p),'jarvis.lab.exchange.v1.'+p+'.conflict','jarvis.lab.exchange.v1.'+p+'.third'].filter(Boolean);
   const x=active={p,password,keys:names,raw:names.map(n=>local.getItem(n)),start:clock(),store:create({...cfg,fresh:()=>{check(x);return true}})};
   check(x);
   async function read(store,pw,branch){
    const ticket=await store.preview(p,'load',pw,null,branch);
    check(x);return store.confirm(ticket,true);
   }
   if(linked){
    if(!third||third===password)fail('password');
    const main=await read(x.store,password,false);
    if(undoOnly==='sendLinked'){
     if(x.raw.slice(-2).some(v=>v!==null))fail('occupied');
     if(JSON.stringify(main).length>3900)fail('size');
     x.ticket=await exchange.preview(p,'save',third,main,'third',linkMode);
     x.sender=exchange;check(x);return x.result=main;
    }
    async function linkedRead(pass,slot){
     const ticket=await exchange.preview(p,'load',pass,null,slot,linkMode);
     return exchange.confirm(ticket,true);
    }
    const origin=await linkedRead(third,'third'),edit=await linkedRead(peer,true);
    check(x);
    if(!/^[a-f0-9-]{36}$/.test(origin.link)||origin.link!==edit.link)fail('mismatch');
    x.returning=true;
    return x.pair=Object.freeze({main,copy:edit.row,third:origin.row});
   }
   if(undoOnly==='legacy'){
    if(!third||third===password||x.raw[2]!==null)fail('destination');
    const row=await read(x.store,password,false);
    if(JSON.stringify(row).length>4000)fail('size');
    x.ticket=await x.store.preview(p,'save',third,row,'third');
    check(x);return x.result=row;
   }
   x.returning=undoOnly==='return';
   if(x.returning&&!third)fail('missing');
   if(undoOnly&&!x.returning){
    const source=await x.store.preview(p,'load',password,null,false,'history');
    const {prior,undo}=await x.store.confirm(source,true);
    check(x);if(!undo)fail('missing');
    const row={...prior};
    for(const group of [['task'],['note'],['text'],['rem','at']]){
     if(group.every(k=>!undo.edited.includes(k)&&prior[k]===undo.after[k]))for(const k of group)row[k]=undo.before[k];
    }
    x.ticket=await x.store.preview(p,'save',password,row,false,'undo');
    check(x);if(x.ticket.branch)fail('changed');
    return x.result=clean(row);
   }
   const main=await read(x.store,password,false),copy=await read(create(cfg),peer,true);
   const pair={main,copy};
   if(third)pair.third=await read(create(cfg),third,'third');
   check(x);return x.pair=Object.freeze(pair);
  }
  async function preview(pair,choice){
   const x=active;
   if(!pair||pair!==x?.pair)fail('invalid');
   check(x);x.result=null;
   const row={};
   for(const name of Object.keys(keys)){
    const side=choice[name];
    if(x.returning&&side==='third')fail('baseline');
    if(!Object.hasOwn(pair,side))fail('selection');
    row[name]=pair[side][name];
   }
   if(!!row.rem.trim()!==!!row.at.trim())fail('date');
   if(x.returning){
    if(choice.at!==choice.rem)fail('schedule');
    if(Object.keys(keys).every(k=>row[k]===pair.main[k]))fail('unchanged');
   }
   const ticket=await x.store.preview(x.p,'save',x.password,row,false,x.returning?undefined:checkpoint);
   check(x);if(ticket.branch||!ticket.replace)fail('changed');
   x.ticket=ticket;return x.result=clean(row);
  }
  async function confirm(result,yes,acceptLoss=false){
   const x=active;
   if(!result||x?.result!==result||yes!==true||(x.ticket.drops&&acceptLoss!==true)){cancel();fail('denied')}
   x.result=null;
   try{return await locks.request(x.keys[1],()=>{
    check(x);
    return (x.sender||x.store).confirm(x.ticket,true);
   })}finally{if(active===x)cancel()}
  }
  return {compare,preview,confirm,cancel,
   sendLinked:(p,pw,target)=>compare(p,pw,null,target,'sendLinked'),
   readLinked:(p,pw,peer,third)=>compare(p,pw,peer,third,'readLinked'),
   returnCopy:(p,pw,peer,third)=>compare(p,pw,peer,third,"return"),
   drops:r=>!!r&&active?.result===r&&active.ticket.drops===true,
   transfer:(p,pw,target)=>compare(p,pw,null,target,'legacy'),undo:(p,pw)=>compare(p,pw,null,null,true)};
 }
 // The archive holds the two original authenticated envelopes, under their
 // original slot identities. It never stores cleartext or credentials.
 function vault(cfg){
  const {local,locks,clock=()=>performance.now(),fresh}=cfg;
  let active,batch;
  // Single cleared scratch slot per vault. In-flight audits never share it.
  let spare=null;
  const prefix='jarvis.lab.exchange.v1.';
  const valid=id=>typeof id==='string'&&/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(id);
  function cancel(){active=null;batch=null}
  function list(p){
   if(!['personal','work'].includes(p)||!fresh(p))return [];
   const start=prefix+p+'.archive.',ids=[];
   for(let i=0;i<local.length;i++){
    const k=local.key(i);
    if(k?.startsWith(start)&&valid(k.slice(start.length)))ids.push(k.slice(start.length));
   }
   return ids;
  }
  function check(x){
   const age=clock()-x.time;
   if(active!==x||!fresh(x.p)||!(age>=0&&age<60000))fail('expired');
   for(const [key,v] of x.snapshot)if(local.getItem(key)!==v)fail('changed');
  }
  async function read(x,key,raw,pass,slot){
   if(!raw)fail('missing');
   const reader=create({...cfg,prefix:slot?prefix:'jarvis.lab.draft.v1.',
    liveKey:()=>null,local:{getItem:n=>n===key?raw:null},
    locks:{request:(_,fn)=>fn()},fresh:()=>{check(x);return true}});
   const ticket=await reader.preview(x.p,'load',pass,null,slot,linkMode);
   return reader.confirm(ticket,true);
  }
  async function verify(x,raw,paired=false){
   const record=JSON.parse(raw);
   if(!record||record.version!==1||record.profile!==x.p||record.id!==x.id)fail('archive');
   let origin,edited;
   if(paired){
    // Keep both reads bound to the same snapshot until both have settled.
    const results=await Promise.allSettled([
     read(x,x.src,record.source,x.third,'third'),
     read(x,x.dst,record.edit,x.peer,true)
    ]);
    check(x);
    for(const r of results)if(r.status==='rejected')throw r.reason;
    origin=results[0].value;edited=results[1].value;
   }else{
    origin=await read(x,x.src,record.source,x.third,'third');
    edited=await read(x,x.dst,record.edit,x.peer,true);
   }
   if(origin.link!==x.id||edited.link!==x.id)fail('mismatch');
   check(x);
   return Object.freeze({id:x.id,source:origin.row,edit:edited.row});
  }
  async function preview(p,pw,peer,third,id=null,restore=false){
   cancel();
   if(!['personal','work'].includes(p)||!locks?.request||!fresh(p))fail('scope');
   const main='jarvis.lab.draft.v1.'+p,src=prefix+p+'.third',dst=prefix+p+'.conflict';
   const keys=[main,main+'.third',main+'.conflict',src,dst,cfg.liveKey?.(p)].filter(Boolean);
   const snapshot=new Map(keys.map(k=>[k,local.getItem(k)]));
   const x=active={p,src,dst,peer,third,snapshot,time:clock()};
   await read(x,main,snapshot.get(main),pw,false);
   const source=snapshot.get(src);
   x.id=id===null?(await read(x,src,source,third,'third')).link:id;
   if(!valid(x.id))fail('identifier');
   x.key=prefix+p+'.archive.'+x.id;
   const old=local.getItem(x.key);snapshot.set(x.key,old);
   if(restore){
    if(id===null)fail('identifier');
    const pair=await verify(x,old);
    const record=JSON.parse(old),edit=snapshot.get(dst);
    // Only a byte-identical first write can be resumed. Never replace a slot.
    if(source!==null||(edit!==null&&edit!==record.edit))fail('occupied');
    x.restore=record;
    return x.ticket=Object.freeze({...pair,restore:true,resume:edit!==null});
   }
   if(id!==null){
    try{return await verify(x,old)}finally{if(active===x)cancel()}
   }
   // After interruption the original is removed last. Only the verified
   // envelope belonging to that very original can supply a missing edit.
   const edit=snapshot.get(dst)??JSON.parse(old)?.edit;
   if(!edit)fail('missing');
   x.value=JSON.stringify({version:1,profile:p,id:x.id,source,edit});
   if(old!==null&&old!==x.value)fail('collision');
   return x.ticket=await verify(x,x.value);
  }
  async function confirm(ticket,yes){
   const x=active;
   if(!ticket||ticket!==x?.ticket||yes!==true){cancel();fail('denied')}
   x.ticket=null;
   try{
    return await locks.request(x.dst,()=>locks.request(x.src,async()=>{
     check(x);
     if(x.restore){
      await verify(x,local.getItem(x.key));
      // Publish the source last so the old editor cannot open a partial pair.
      for(const [key,raw] of [[x.dst,x.restore.edit],[x.src,x.restore.source]]){
       check(x);
       if(x.snapshot.get(key)===raw)continue;
       if(local.getItem(key)!==null)fail('occupied');
       local.setItem(key,raw);
       x.snapshot.set(key,raw);
       check(x);
      }
      check(x);
      return x.id;
     }
     if(x.snapshot.get(x.key)===null){
      local.setItem(x.key,x.value);
      x.snapshot.set(x.key,x.value);
     }
     check(x);
     await verify(x,local.getItem(x.key));
     for(const key of [x.dst,x.src]){
      check(x);
      if(x.snapshot.get(key)!==null)local.removeItem(key);
      x.snapshot.set(key,null);
      check(x);
     }
     return x.id;
    }));
   }finally{if(active===x)cancel()}
  }
  // Never call the writing path. Include malformed keys omitted by list().
  async function audit(p,pw,peer,third,request=null){
   const prior=batch;
   cancel();
   const paged=request!==null;
   if(paged&&request.action!=='start'){
    if(!prior||request.token!==prior.token||prior.p!==p||!['next','retry'].includes(request.action))fail('stale');
    const age=clock()-prior.time;
    if(!(age>=0&&age<60000))fail('expired');
   }
   if(!['personal','work'].includes(p)||!fresh(p)||!locks?.request)fail('scope');
   const root=prefix+p+'.archive.',main='jarvis.lab.draft.v1.'+p;
   function inventory(){
    const keys=[];
    for(let i=0,count=local.length;i<count;i++){
     const key=local.key(i);
     if(key?.startsWith(root))keys.push(key);
    }
    return keys.sort();
   }
   const keys=inventory(),previous=paged&&request.action!=='start'?prior:null;
   const cursor=previous?.cursor||0,retry=request?.action==='retry';
   if(retry&&!previous.rows.some(r=>r.index===request.index&&r.status==='unverified'))fail('selection');
   if(request?.action==='next'&&cursor>=keys.length)fail('end');
   const end=retry?cursor:paged?Math.min(cursor+5,keys.length):keys.length;
   const snapshot=new Map([main,prefix+p+'.third',prefix+p+'.conflict',cfg.liveKey?.(p)].filter(Boolean).map(k=>[k,local.getItem(k)]));
   const x=active={p,peer,third,src:prefix+p+'.third',dst:prefix+p+'.conflict',snapshot,time:clock()};
   // Only yield where the final exact comparison still covers all input.
   // No async boundary is allowed between the last comparison and publication.
   async function checkpoint(phase,done,total){
    check(x);
    await cfg.yieldTask(phase,done,total);
    check(x);
   }
   const envelope=s=>{
    try{
     if(typeof s!=='string'||s.length>128000||!s.startsWith('v1.'))return false;
     const data=atob(s.slice(3));
     return data.length>44&&btoa(data)===s.slice(3);
    }catch{return false}
   };
   try{
    // Pin this step's exact bytes. The continuation retains only SHA-256
    // commitments, immutable status rows and duplicate indices.
    const raw=keys.map(k=>local.getItem(k));
    if(cfg.yieldTask)await checkpoint('snapshot',0,keys.length);
    const hashes=[];
    // Reuse the verified commitments. Do not retain raw values across actions.
    let compared=0;
    if(paged){
     // Length-prefixed ASCII for normal envelopes. Non-ASCII values use
     // exact UTF-16 units, including unpaired surrogates. No text normalization.
     const encoder=new TextEncoder();
     const digestLimit=keys.length>256?65536:98304;
     const capacity=digestLimit+8192;
     const scratch=spare?.length===capacity?spare:new Uint8Array(capacity);
     spare=null;
     try{
     const block=[],wideFlags=[];
     const scratchView=new DataView(scratch.buffer);
     let size=0,lastPause=clock();
     async function flush(){
      let length=0;
      for(const v of block){
       const wide=v!==null&&/[^\x00-\x7f]/.test(v);
       wideFlags.push(wide);
       length+=4+(v?.length||0)*(wide?2:1);
      }
      const buffer=length<=scratch.length?scratch:new Uint8Array(length);
      const view=buffer===scratch?scratchView:new DataView(buffer.buffer);
      let index=0;
      let pos=0;
      for(const v of block){
       const wide=wideFlags[index++];
       const n=v===null?0xffffffff:v.length;
       view.setUint32(pos,wide?n+0x80000000:n);pos+=4;
       if(v===null)continue;
       if(wide){for(let j=0;j<n;j++){view.setUint16(pos,v.charCodeAt(j));pos+=2}}
       else if(n<=128){for(let j=0;j<n;j++)buffer[pos++]=v.charCodeAt(j)}
       else{encoder.encodeInto(v,buffer.subarray(pos,pos+n));pos+=n}
      }
      const bytes=buffer.subarray(0,pos);
      block.length=wideFlags.length=0;size=0;
      let digest;
      try{digest=new Uint8Array(await cfg.crypto.subtle.digest('SHA-256',bytes))}
      finally{if(buffer!==scratch)buffer.fill(0)}
      check(x);
      const tag=btoa(String.fromCharCode(...digest));
      if(previous){
       if(previous.hashes[compared]!==tag)fail('changed');
      }else hashes.push(tag);
      compared++;
      if(cfg.yieldTask&&(compared%8===0||clock()-lastPause>=4)){
       await checkpoint('digest',compared,0);
       lastPause=clock();
      }
     }
     for(const [k,v] of snapshot)block.push(k,v);
     await flush();
     for(let i=0;i<keys.length;i++){
      block.push(keys[i],raw[i]);
      size+=keys[i].length+(raw[i]?.length||0);
      if(size>=digestLimit||block.length>=256)await flush();
     }
     if(block.length)await flush();
     if(previous&&previous.hashes.length!==compared)fail('changed');
     }finally{
      scratch.fill(0);
      if(!spare)spare=scratch;
     }
    }
    if(cfg.yieldTask)await checkpoint('main',0,0);
    await read(x,main,snapshot.get(main),pw,false);
    let rows,duplicates;
    if(previous){
     // Reuse immutable results until a pending row actually changes.
     rows=previous.rows;
     duplicates=previous.duplicates;
    }else{
     rows=[];duplicates=[];
     const pairs=new Map();
     let since=clock();
     for(const [i,key] of keys.entries()){
      if(cfg.yieldTask&&i&&(i%32===0||clock()-since>=4)){
       await checkpoint('scan',i,keys.length);
       since=clock();
      }
      const id=key.slice(root.length),value=raw[i];
      const row={index:i+1,id:valid(id)?id:null,status:'broken'};
      rows.push(row);
      if(!value){row.status='missing';continue}
      let r;
      try{r=JSON.parse(value)}catch{continue}
      if(!r||r.profile!==p||r.version!==1)continue;
      if(!r.source||!r.edit||!r.id){row.status='missing';continue}
      if(!envelope(r.source)||!envelope(r.edit))continue;
      const signature=r.source+'|'+r.edit;
      const group=pairs.get(signature);
      if(group){if(group.length===1)duplicates.push(group);group.push(i)}
      else pairs.set(signature,[i]);
      if(row.id&&r.id===id&&value===JSON.stringify({version:1,profile:p,id,source:r.source,edit:r.edit}))row.status='pending';
     }
     pairs.clear();
    }
    const start=retry?request.index-1:cursor;
    for(let i=start;i<(retry?start+1:end);i++){
     if(!retry&&rows[i].status!=='pending')continue;
     if(cfg.yieldTask)await checkpoint('pair',i+1,keys.length);
     if(rows===previous?.rows)rows=rows.slice();
     const row=rows[i]={...rows[i]};
     x.id=row.id;
     // Bind the active pair while decrypting. Other rows are compared
     // byte-for-byte at the end, before publishing any result.
     snapshot.set(keys[i],raw[i]);check(x);
     try{
      await verify(x,raw[i],cfg.serialAudit!==true);row.status='ok';
      if(snapshot.get(x.src)===null&&snapshot.get(x.dst)===JSON.parse(raw[i]).edit)row.resume=true;
     }catch(err){check(x);row.status=err.message==='mismatch'?'broken':'unverified'}
     snapshot.delete(keys[i]);
    }
    if(rows!==previous?.rows)for(const indices of duplicates){
     if(previous&&!indices.some(i=>rows[i]!==previous.rows[i]))continue;
     const group=indices.map(i=>rows[i]);
     const first=group.find(r=>r.status==='ok')||group.find(r=>r.status==='unverified')||group.find(r=>r.status==='pending')||group[0];
     for(const item of group){
      if(item===first?item.duplicateOf===undefined:item.duplicateOf===first.index)continue;
      const row=rows[item.index-1]={...item};
      if(item===first)delete row.duplicateOf;
      else row.duplicateOf=first.index;
     }
    }
    if(cfg.yieldTask)await checkpoint('final',end,keys.length);
    const finalKeys=inventory();
    if(finalKeys.length!==keys.length)fail('changed');
    for(let i=0;i<keys.length;i++)if(keys[i]!==finalKeys[i]||local.getItem(keys[i])!==raw[i])fail('changed');
    check(x);
    if(paged){
     const token=Object.freeze({});
     if(rows!==previous?.rows){
      rows.forEach((row,i)=>{if(row!==previous?.rows[i])Object.freeze(row)});
      Object.freeze(rows);
     }
     batch={p,token,hashes:previous?.hashes??hashes,duplicates,cursor:end,rows,time:x.time};
     return Object.freeze({token,rows,cursor:end,total:keys.length});
    }
    return rows;
   }finally{if(active===x)active=null}
  }
  return {audit,preview,confirm,cancel,list,
   restore:(p,pw,peer,third,id)=>preview(p,pw,peer,third,id,true)};

 }
 return {create,merger,vault};
});
