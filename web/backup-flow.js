(function(root,build){
 if(typeof module==='object'&&module.exports)module.exports=build(require('./identity-backup.js'));
 else root.JarvisBackupFlow=build(root.JarvisIdentity);
})(globalThis,L=>{
 'use strict';
 const database='jarvis-synthetic-flow-220',pack=JSON.stringify,uuid=()=>crypto.randomUUID();
 const check=ok=>{if(!ok)throw Error('invalid or stale backup')};
 function seed(slot){
   check(['A','B'].includes(slot));
   const label=slot==='A'?'Atölye':'Bahçe';
   const tasks=['Planı gözden geçir','Malzeme sayımı','Saha kontrolü','Saha kontrolü'].map((name,i)=>{
     const id=uuid();
     return {id,title:label+' · '+name,done:i===1,
       note:{id:uuid(),taskId:id,text:label+' · '+['İlk taslak','Liste hazır','Doğu kapısı','Batı kapısı'][i]},
       reminder:{id:uuid(),taskId:id,title:label+' turu',at:Date.UTC(2026,11,31,9+2*i+(slot==='B'?1:0))}};
   });
   return {format:'jarvis-synthetic-identity',version:7,profile:uuid(),revision:1,tasks,history:[]};
 }
 function validate(x){
   const {head,current,catalog}=x;
   check(['A','B'].includes(head.slot)&&Number.isSafeInteger(head.epoch)&&head.epoch>=0);
   check(head.A!==head.B&&current.profile===head[head.slot]);
   L.encode(current);
   check(Array.isArray(catalog)&&new Set(catalog.map(m=>m.id)).size===catalog.length);
   for(const m of catalog)check(m.profile===current.profile&&typeof m.id==='string'&&/^[a-f0-9]{64}$/.test(m.digest));
   return x;
 }
 function simulate(x){
   const {current,catalog}=validate(x);
   check(current.revision===1&&catalog.some(m=>m.revision===1)&&current.tasks.length===4);
   const next=L.remove(L.remove(current,current.tasks[2].id),current.tasks[3].id);
   next.tasks[0].note.text+=' · Düzenlendi';
   next.tasks[0].reminder.at+=1800000;next.revision++;
   L.encode(next);return next;
 }
 async function digest(id,raw){
   const bytes=new TextEncoder().encode(pack([id,raw]));
   return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('');
 }
 async function create(x){
   const {current}=validate(x),id=uuid(),raw=L.encode(current);
   const meta={id,profile:current.profile,revision:current.revision,digest:await digest(id,raw)};
   return {meta,raw};
 }
 async function compare(x,id,raw){
   const {current,catalog}=validate(x),meta=catalog.find(m=>m.id===id);
   check(meta&&typeof raw==='string');
   const saved=L.read(raw,current.profile);
   check(saved.kind==='identified'&&saved.state.revision===meta.revision&&meta.revision<=current.revision);
   check(await digest(id,raw)===meta.digest);
   const rows=L.compare(current,raw).rows;
   check(rows.every(r=>r.kind!=='unknown'));
   const live=new Map(current.tasks.map(t=>[t.id,t]));
   return rows.map(r=>({...r,now:live.get(r.task.id)}));
 }
 // The artificial budget fits every selected task except the final one.
 // Build the entire candidate in memory. Never persist individual tasks.
 function byteSize(state){return new TextEncoder().encode(L.encode(state)).byteLength}
 function batch(current,next,raw,keys,budget=Infinity){
   const additions=L.compare(current,raw).rows
     .filter(r=>r.kind==='deleted'&&keys.includes(r.task.id)).map(r=>r.task);
   check(additions.length>0&&additions.length===keys.length);
   const history=additions.map((t,i)=>({revision:current.revision+i+1,action:'restore',ids:[t.id,t.note.id,t.reminder.id]}));
   const expected={...current,revision:current.revision+keys.length,
     tasks:[...current.tasks,...additions],history:[...current.history,...history]};
   check(L.encode(expected)===L.encode(next));
   if(byteSize(next)>budget)throw new DOMException('Insufficient quota','QuotaExceededError');
   return next;
 }
 function session(){
   let pending,serial=0;
   function cancel(){serial++;pending=null}
   async function preview(x,id,raw,keys,mode="normal"){
     cancel();const n=serial,base=pack(x),chosen=[...keys];
     check(['normal','quota','interrupt'].includes(mode));
     const rows=await compare(x,id,raw);
     check(serial===n&&base===pack(x)&&chosen.length&&new Set(chosen).size===chosen.length);
     const allowed=rows.filter(r=>r.kind==='deleted'&&chosen.includes(r.task.id));
     check(allowed.length===chosen.length);
     let next=x.current,limit=Infinity;
     for(const {task} of allowed){
       if(mode==='quota')limit=byteSize(next);
       const restore=L.session(),p=restore.preview(next,raw,task.id);
       check(p);next=restore.commit(next,raw,p.ticket,true);check(next);
     }
     const ticket=Object.freeze({});
     pending={ticket,base,id,raw,next,keys:pack(chosen),mode,limit};
     return {ticket,tasks:structuredClone(allowed.map(r=>r.task))};
   }
   function commit(x,id,raw,keys,ticket,approved,mode="normal"){
     const p=pending;
     if(!p||p.ticket!==ticket)return null;
     cancel();
     if(approved!==true||p.mode!==mode||pack(x)!==p.base||p.id!==id||p.raw!==raw||pack(keys)!==p.keys)return null;
     return batch(x.current,p.next,raw,keys,p.limit);
   }
   return {preview,commit,cancel};
 }
 // Read only the active profile. Compare the exact snapshot and bytes again
 // inside the transaction, including after asynchronous digest verification.
 async function access(op='read',expected,arg={},signal){
   const db=await new Promise((resolve,reject)=>{
     const req=indexedDB.open(database,1);
     req.onupgradeneeded=()=>{
       const t=req.result.createObjectStore('rows'),head={slot:'A',epoch:0};
       for(const slot of ['A','B']){
         const state=seed(slot);head[slot]=state.profile;
         t.add(state,'live'+slot);t.add([],'catalog'+slot);
       }
       t.add(head,'head');
     };
     req.onerror=()=>reject(req.error);req.onsuccess=()=>resolve(req.result);
   });
   try{
     return await new Promise((resolve,reject)=>{
       check(!signal?.aborted);
       const tx=db.transaction('rows',['read','open'].includes(op)?'readonly':'readwrite',{durability:'strict'});
       const t=tx.objectStore('rows');
       let result,problem;
       function stop(){try{tx.abort()}catch{}}
       signal?.addEventListener('abort',stop,{once:true});
       function finish(){signal?.removeEventListener('abort',stop)}
       tx.oncomplete=()=>{finish();resolve(result)};
       tx.onabort=()=>{finish();reject(problem||tx.error||Error('aborted'))};
       function get(key,fn){
         const q=t.get(key);
         q.onsuccess=()=>{try{check(q.result!==undefined);fn(q.result)}catch(e){problem=e;stop()}};
       }
       get('head',head=>{
         const slot=head.slot;
         get('live'+slot,current=>get('catalog'+slot,catalog=>{
           const x=validate({head,current,catalog});
           if(op==='read'){result=x;return}
           if(op==='switch'){
             check(pack(head)===pack(expected.head)&&['A','B'].includes(arg.slot)&&arg.slot!==slot&&Number.isSafeInteger(head.epoch+1));
             const next={...head,slot:arg.slot,epoch:head.epoch+1};
             get('live'+arg.slot,state=>get('catalog'+arg.slot,items=>{
               validate({head:next,current:state,catalog:items});t.put(next,'head');
             }));
             return;
           }
           check(pack(x)===pack(expected));
           if(op==='create'){
             check(arg.raw===L.encode(current)&&arg.meta.profile===current.profile&&arg.meta.revision===current.revision);
             const items=[...catalog,arg.meta];validate({...x,catalog:items});
             t.add(arg.raw,'backup'+arg.meta.id);t.put(items,'catalog'+slot);return;
           }
           check(catalog.some(m=>m.id===arg.id));
           get('backup'+arg.id,raw=>{
             if(op==='open'){result=raw;return}
             if(op==='simulate'){
               check(raw===L.encode(current)&&raw===arg.raw);
               t.put(simulate(x),'live'+slot);return;
             }
             check(op==='restore');
             const next=arg.session.commit(x,arg.id,raw,arg.keys,arg.ticket,arg.approved,arg.mode);
             check(next);
             const write=t.put(next,'live'+slot);
             if(arg.mode==='interrupt')write.onsuccess=()=>{
               problem=new DOMException('Interrupted before commit','AbortError');
               stop();
             };
           });
         }));
       });
     });
   }finally{db.close()}
 }
 return {seed,simulate,validate,create,compare,session,access,database,batch,byteSize};
});
