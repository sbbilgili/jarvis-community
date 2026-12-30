(function(root,build){
 if(typeof module==='object'&&module.exports)module.exports=build(require('./backup-flow.js'),require('./identity-backup.js'));
 else root.JarvisTransfer=build(root.JarvisBackupFlow,root.JarvisIdentity);
})(globalThis,(F,L)=>{
 'use strict';
 const pack=JSON.stringify;
 const check=ok=>{if(!ok)throw Error('invalid or stale transfer')};
 const validSlot=k=>check(k==='A'||k==='B');
 function names(k){
   validSlot(k);
   const base='jarvis-lab-222-'+k;
   return {primary:base+'-primary',vault:base+'-vault',lock:base};
 }
 function seed(slot){
   validSlot(slot);
   return {slot,state:F.seed(slot),receipt:null};
 }
 function source(row){
   validSlot(row.slot);L.encode(row.state);
   return {head:{slot:row.slot,epoch:0,[row.slot]:row.state.profile},current:row.state,catalog:[]};
 }
 async function backup(row){
   check(row.receipt===null);
   const packet=await F.create(source(row));
   return {pin:{slot:row.slot,meta:structuredClone(packet.meta)},packet};
 }
 async function verify(slot,pin,packet){
   validSlot(slot);
   check(pin.slot===slot&&pack(pin.meta)===pack(packet.meta));
   const parsed=L.read(packet.raw,pin.meta.profile);
   check(parsed.kind==='identified'&&parsed.state.tasks.length>0);
   const x=source({slot,state:parsed.state});
   x.catalog.push(pin.meta);
   const rows=await F.compare(x,pin.meta.id,packet.raw);
   check(rows.every(r=>r.kind==='same'));
   return x.current;
 }
 function session(){
   let plan,serial=0;
   function cancel(){serial++;plan=null}
   async function preview(slot,pin,packet){
     cancel();const id=serial,base=pack([slot,pin,packet]);
     const state=await verify(slot,pin,packet);
     check(id===serial&&base===pack([slot,pin,packet]));
     const ticket=Object.freeze({});
     plan={base,ticket};
     return {ticket,state};
   }
   function consume(slot,pin,packet,ticket,approved){
     if(!plan||ticket!==plan.ticket)return false;
     const p=plan;cancel();
     return approved===true&&p.base===pack([slot,pin,packet]);
   }
   return {preview,cancel,consume};
 }
 // Reads never recreate a lost primary. A new database is created only for
 // an explicit seed, transfer or approved restore.
 async function store(name,write,fn){
   const db=await new Promise((resolve,reject)=>{
     const q=indexedDB.open(name,1);
     let absent=false;
     q.onupgradeneeded=()=>{
       if(!write){absent=true;q.transaction.abort();return}
       q.result.createObjectStore('trial');
     };
     q.onsuccess=()=>resolve(q.result);
     q.onerror=()=>absent?resolve(null):reject(q.error);
   });
   if(!db)return {};
   try{
     check(db.objectStoreNames.length===1&&db.objectStoreNames.contains('trial'));
     return await new Promise((resolve,reject)=>{
       const tx=db.transaction('trial',write?'readwrite':'readonly',{durability:'strict'});
       let out,problem;
       tx.oncomplete=()=>resolve(out);tx.onabort=()=>reject(problem||tx.error||Error('abort'));
       try{fn(tx.objectStore('trial'),value=>{out=value})}catch(e){problem=e;tx.abort()}
     });
   }finally{db.close()}
 }
 function read(name){
   return store(name,false,(t,done)=>{
     const a=t.getAllKeys(),b=t.getAll();
     b.onsuccess=()=>done(Object.fromEntries(a.result.map((k,i)=>[k,b.result[i]])));
   });
 }
 function add(name,records,signal){
   return store(name,true,t=>{
     check(!signal?.aborted);
     for(const [key,value] of Object.entries(records))t.add(value,key);
   });
 }
 function drop(name){
   return new Promise((resolve,reject)=>{
     const q=indexedDB.deleteDatabase(name);
     q.onsuccess=()=>resolve();q.onerror=()=>reject(q.error);
   });
 }
 // Keep the rc.222 database names so an interrupted trial survives an upgrade.
 // A local edit is bound to the exact verified backup, not just a title.
 async function checksum(receipt,base,state){
   const bytes=new TextEncoder().encode(pack([receipt,base,L.encode(state)]));
   return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))).join('.');
 }
 function fields(t){
   return {title:t.title,done:t.done,text:t.note.text,label:t.reminder.title,at:t.reminder.at};
 }
 function applyFields(t,value){
   const {title,done,text,label,at}=value;
   check([title,text,label].every(x=>typeof x==='string'&&x.trim().length>0));
   check(typeof done==='boolean'&&Number.isSafeInteger(at));
   t.title=title;t.done=done;t.note.text=text;t.reminder.title=label;t.reminder.at=at;
 }
 async function edit(slot,live,vault,arg){
   if(live.receipt===null)check(live.slot===slot&&!Object.keys(vault).length);
   else {
     const status=await audit(slot,live,vault);
     check(!live.resolution&&(status==='missing'||!!vault.pin.target));
   }
   check(arg.approved===true && arg.expected===pack(live));
   const next=structuredClone(live);
   if(arg.action==='add'||arg.action==='remove'){
     check(live.receipt===null);
     if(arg.action==='remove'){
       check(arg.deleteApproved===true&&live.state.tasks.length>1);
       next.state=L.remove(next.state,arg.id);
     }else{
       const id=crypto.randomUUID(),t={id,note:{id:crypto.randomUUID(),taskId:id},reminder:{id:crypto.randomUUID(),taskId:id}};
       applyFields(t,arg.value);
       next.state.tasks.push(t);next.state.revision++;
     }
     L.encode(next.state);
     return next;
   }
   check(!arg.action||arg.action==='edit');
   const t=next.state.tasks.find(x=>x.id===arg.id);
   check(t&&pack(fields(t))!==pack(arg.value));
   const old=pack(fields(t));
   applyFields(t,arg.value);
   check(pack(fields(t))!==old);
   next.state.revision++;
   L.encode(next.state);
   if(live.receipt!==null)next.editHash=await checksum(live.receipt,vault.pin.meta.digest,next.state);
   return next;
 }
 async function audit(slot,live,vault){
   validSlot(slot);
   const {pin,packet,used}=vault;
   const marked=Object.hasOwn(vault,'used');
   check(live.slot===slot && typeof live.receipt==='string' && live.receipt===pin.meta.id);
   check(!marked || used===live.receipt);
   const original=await verify(slot,pin,packet);
   if(Object.hasOwn(live,'editHash')){
     const current=live.state;
     check(current.revision>original.revision);
     check(live.editHash===await checksum(live.receipt,pin.meta.digest,current));
     // Only the editable values and the revision may differ. IDs, links,
     // order, profile and deletion history must still match the source.
     original.revision=current.revision;
     original.tasks.forEach((t,i)=>applyFields(t,fields(current.tasks[i])));
   }
   check(pack(original)===pack(live.state));
   return marked?'verified':'missing';
 }
 // Only a quota failure on the isolated acknowledgement is recoverable here.
 async function acknowledge(write){
   try{await write();return true}
   catch(error){
     if(error?.name!=='QuotaExceededError')throw error;
     return false;
   }
 }
 function mark(name,id,arg){
   return acknowledge(()=>store(name,true,t=>{
     check(!arg.signal?.aborted);
     t.add(id,'used');
     // Abort the actual IndexedDB transaction, without filling a physical disk.
     if(arg.full?.())throw new DOMException('Simulated vault capacity','QuotaExceededError');
   }));
 }
 function checkHead(slot,vault){
   const {head,pin,packet}=vault;
   check(head.slot===slot&&pin.slot===slot&&pin.generation===head.current.id);
   check(pack(head.current)===pack(pin.meta)&&pack(pin.meta)===pack(packet.meta));
   check(head.previous.id!==pin.meta.id&&head.previous.profile===pin.meta.profile);
   check(head.previous.revision<pin.meta.revision);
   if(head.target||pin.target||pin.code){
     validTarget(slot,head.target);
     check(pin.target===head.target&&!!pin.code);
   }
 }
 async function renew(slot,live,vault,arg){
   check(arg.approved===true&&arg.expected===pack(live)&&!!live.editHash);
   if(Object.hasOwn(vault,'head'))checkHead(slot,vault);
   check(await audit(slot,live,vault)==='verified');
   const packet=await F.create(source(live));
   const pin={slot,generation:packet.meta.id,meta:structuredClone(packet.meta)};
   const head={slot,previous:vault.pin.meta,current:packet.meta};
   if(vault.pin.target){
     // Keep the restored profile binding across local backup generations.
     const target=vault.pin.target;
     check(arg.receiver===target&&!live.resolution);
     await validateEnvelope(slot,vault);
     head.target=pin.target=target;
     pin.code=await fingerprint(pack({format:'jarvis-transfer-1',target,slot,packet}));
   }
   const copy={pin,packet,head};
   // Validate the exact stored representation against reopening limits before replacing the old copy.
   check(pack(await verifyLatest(slot,copy))===pack(live.state));
   return copy;
 }
 // Exercise a real uncommitted transaction. Only the pin is staged.
 // Keep a read outstanding until the tab closes, or abort on timeout.
 function holdPartial(t,next,arg,key='pin'){
   const end=performance.now()+30000;
   const staged=t.put(next[key],key);
   staged.onsuccess=()=>{
     const probe=t.get(key);
     probe.onsuccess=()=>{
       if(pack(probe.result)!==pack(next[key]))return t.transaction.abort();
       arg.onStaged();
       const hold=()=>{
         if(arg.signal?.aborted||performance.now()>=end)return t.transaction.abort();
         t.getKey('packet').onsuccess=hold;
       };
       hold();
     };
   };
 }
 async function validateEnvelope(slot,{pin,packet}){
   const text=pack({format:'jarvis-transfer-1',target:pin.target,slot,packet});
   await receiveCopy(slot,pin.target,{text,code:pin.code,approved:true});
 }
 async function verifyLatest(slot,vault){
   checkHead(slot,vault);
   if(vault.pin.target)await validateEnvelope(slot,vault);
   if(Object.hasOwn(vault,'used'))check(vault.used===vault.pin.meta.id);
   return verify(slot,vault.pin,vault.packet);
 }
 // Manual, synthetic transfer. No file, network or clipboard API.
 function validTarget(slot,target){
   validSlot(slot);
   check(typeof target==='string'&&target.startsWith(slot+'-')&&
     /^[AB]-[a-f0-9]{8}-[a-f0-9]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[a-f0-9]{12}$/.test(target));
 }
 async function fingerprint(text){
   const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text));
   return Array.from(new Uint8Array(bytes),x=>x.toString(16).padStart(2,'0')).join('');
 }
 async function sendCopy(live,target,approved){
   check(approved===true);
   validTarget(live.slot,target);
   const packet=await F.create(source(live));
   const text=pack({format:'jarvis-transfer-1',target,slot:live.slot,packet});
   return {text,code:await fingerprint(text)};
 }
 async function receiveCopy(slot,target,{text,code,approved}){
   validTarget(slot,target);
   check(approved===true&&typeof text==='string'&&text.length<=500000&&await fingerprint(text)===code);
   const data=JSON.parse(text);
   check(data.format==='jarvis-transfer-1'&&data.target===target&&data.slot===slot);
   const {packet}=data;
   const pin={slot,meta:structuredClone(packet.meta),target,code};
   check(pack({format:data.format,target,slot,packet})===text);
   await verify(slot,pin,packet);
   return {pin,packet};
 }
 async function replacement(slot,target,vault,arg){
   const {pin,packet}=vault;
   check(!Object.hasOwn(vault,'used')&&pin.target===target&&arg.base===pin.code);
   const old=await verify(slot,pin,packet);
   const next=await receiveCopy(slot,target,{text:arg.text,code:arg.code,approved:true});
   const newer=await verify(slot,next.pin,next.packet);
   check(newer.profile===old.profile&&newer.revision>old.revision&&next.pin.meta.id!==pin.meta.id);
   return {old,next,diff:changes(old,newer)};
 }
 function changes(old,newer){
   L.encode(old);L.encode(newer);
   check(old.profile===newer.profile&&newer.revision>old.revision&&newer.tasks.length>0);
   check(pack(newer.history.slice(0,old.history.length))===pack(old.history));
   const extra=newer.history.slice(old.history.length);
   const ids=t=>[t.id,t.note.id,t.reminder.id];
   const before=new Map(old.tasks.map(t=>[t.id,t]));
   const after=new Map(newer.tasks.map(t=>[t.id,t]));
   const removed=[],added=[],edited=[];
   for(const event of extra){
     const t=before.get(event.ids[0]);
     check(event.action==='delete'&&event.revision>old.revision&&t&&
       pack(event.ids)===pack(ids(t))&&!after.has(t.id));
     removed.push(t);
   }
   const deleted=new Set(removed.map(t=>t.id));
   for(const t of old.tasks){
     const now=after.get(t.id);
     if(!now){check(deleted.has(t.id));continue}
     check(pack(ids(now))===pack(ids(t)));
     if(pack(fields(t))!==pack(fields(now)))edited.push({before:t,after:now});
   }
   const reserved=new Set([...old.tasks.flatMap(ids),...old.history.flatMap(e=>e.ids)]);
   for(const t of newer.tasks)if(!before.has(t.id)){
     check(ids(t).every(x=>!reserved.has(x)));
     added.push(t);
   }
   const count=removed.length+added.length+edited.length;
   check(count>0&&count<=newer.revision-old.revision);
   return {added,removed,edited};
 }
 // A restored receiver retains its consumed packet as the common ancestor.
 // A decision is bound to both versions and never persisted as an approval.
 const tickets=new WeakMap();
 function discard(ticket){tickets.delete(ticket)}
 async function conflict(slot,live,vault,arg){
   check(!live.resolution&&vault.pin.target&&vault.used===live.receipt);
   check(await audit(slot,live,vault)==='verified');
   const {old,next,diff}=await replacement(slot,vault.pin.target,
     {pin:vault.pin,packet:vault.packet},{...arg,base:vault.pin.code});
   const remote=await verify(slot,next.pin,next.packet);
   const locals=new Map(live.state.tasks.map(t=>[t.id,t]));
   const items=diff.removed.map((original,i)=>{
     const local=locals.get(original.id),deletion=remote.history[old.history.length+i];
     check(local&&deletion.ids[0]===local.id);
     const changed=pack(fields(local))!==pack(fields(original));
     check(changed||arg.includePlain===true);
     return {kind:"delete",changed,original,local,deletion};
   });
   for(const {before:original,after:incoming} of diff.edited){
     const local=locals.get(original.id);
     check(local);
     items.push({kind:'edit',original,local,incoming});
   }
   for(const incoming of diff.added)items.push({kind:'add',incoming});
   return {items,...(items.length===1?items[0]:{}),sourceId:next.pin.meta.id,revision:remote.revision};
 }
 async function review(slot,live,vault,arg){
   const result=await conflict(slot,live,vault,arg),ticket=Object.freeze({});
   tickets.set(ticket,pack([slot,live,vault.pin,arg.text,arg.code,arg.includePlain===true]));
   return {...result,ticket};
 }
 async function decide(slot,live,vault,arg){
   const identity=tickets.get(arg.ticket);
   discard(arg.ticket);
   check(identity===pack([slot,live,vault.pin,arg.text,arg.code,arg.includePlain===true]));
   const {items,sourceId,revision}=await conflict(slot,live,vault,arg);
   // Legacy single-task requests cannot approve a batch.
   const rows=items.length===1&&items[0].changed&&arg.decisions===undefined?
     [{id:items[0].local.id,choice:arg.choice,approved:arg.approved}]:arg.decisions;
   check(Array.isArray(rows)&&rows.length===items.length);
   const byId=new Map(rows.map(x=>[x.id,x]));
   check(byId.size===items.length);
   const entries=items.map(({kind,local,incoming,deletion})=>{
     const id=(local??incoming).id,row=byId.get(id);
     check(row?.approved===true);
     const choice=row.choice;
     if(kind!=='edit')check(!Object.hasOwn(row,'noteFrom')&&!Object.hasOwn(row,'reminderFrom'));
     if(kind==='add'){
       check(choice==='add'||choice==='skip');
       return choice==='add'?{kind,choice,task:incoming}:{kind,choice,id};
     }
     if(kind==='edit'){
       const {noteFrom,reminderFrom}=row;
       check([choice,noteFrom,reminderFrom].every(x=>x==='source'||x==='local'));
       // Values come only from the two verified versions of this identity.
       const versions={source:incoming,local};
       const task=structuredClone({...versions[choice],note:versions[noteFrom].note,
         reminder:versions[reminderFrom].reminder});
       return {kind,choice,noteFrom,reminderFrom,task,previous:structuredClone(local)};
     }
     check(choice==='keep'||choice==='archive');
     return {kind,choice,task:local,deletion};
   });
   const state=structuredClone(live.state);
   state.revision=Math.max(state.revision,revision);
   const active=new Map(state.tasks.map(t=>[t.id,t]));
   for(const e of entries)if(e.kind==='delete')state.history.push(e.deletion);
   let restored=false;
   for(const {choice,task,deletion} of entries){
     if(choice==='keep'){
       state.history.push({action:'restore',revision:++state.revision,ids:deletion.ids.slice()});
       restored=true;
     }else if(choice==='archive')active.delete(task.id);
     else if(choice==='source'||choice==='local'||choice==='add')active.set(task.id,structuredClone(task));
   }
   if(!restored)state.revision++;
   state.tasks=[...active.values()];
   L.encode(state);
   const resolution={sourceId,code:arg.code,...(entries.length===1?entries[0]:{entries})};
   const out={slot,state,receipt:live.receipt,resolution};
   out.integrity=await fingerprint(pack([vault.pin,out]));
   // Refuse a mismatch between the decision and the active snapshot before staging.
   await validateDecision(slot,out,vault);
   return out;
 }
 async function validateDecision(slot,live,vault){
   const {integrity,...data}=live;
   check(slot===live.slot&&vault.pin.target&&vault.used===live.receipt&&live.receipt===vault.pin.meta.id);
   check(integrity===await fingerprint(pack([vault.pin,data])));
   L.encode(live.state);
   const entries=live.resolution.entries??[live.resolution];
   check(Array.isArray(entries)&&entries.length&&new Set(entries.map(e=>e.task?.id??e.id)).size===entries.length);
   const tasks=new Map(live.state.tasks.map(t=>[t.id,t]));
   const events=new Set(live.state.history.map(e=>pack(e)));
   for(const r of entries){
     if(r.kind==='add'&&r.choice==='skip'){
       check(typeof r.id==='string'&&!tasks.has(r.id)&&!r.task);
       continue;
     }
     const active=tasks.get(r.task.id);
     if(r.kind==='add'||r.kind==='edit'){
       check(r.kind==='add'?r.choice==='add':['source','local'].includes(r.choice));
       check(pack(active)===pack(r.task));
       if(Object.hasOwn(r,'noteFrom')||Object.hasOwn(r,'reminderFrom')){
         check(r.kind==='edit'&&[r.noteFrom,r.reminderFrom].every(x=>x==='source'||x==='local'));
         if(r.choice==='local')check(active.title===r.previous.title&&active.done===r.previous.done);
         if(r.noteFrom==='local')check(pack(active.note)===pack(r.previous.note));
         if(r.reminderFrom==='local')check(pack(active.reminder)===pack(r.previous.reminder));
       }
       if(r.choice==='source'||r.noteFrom)check(r.previous.id===active.id&&r.previous.note.id===active.note.id&&r.previous.reminder.id===active.reminder.id);
       continue;
     }
     check(!r.kind||r.kind==='delete');
     check(pack(r.deletion.ids)===pack([r.task.id,r.task.note.id,r.task.reminder.id]));
     check(r.deletion.action==='delete'&&events.has(pack(r.deletion)));
     check(r.choice==='keep'?pack(active)===pack(r.task):r.choice==='archive'&&!active);
   }
 }
 // Only active records and identity history leave the decision archive.
 async function mergedCopy(slot,live,vault,arg){
   const {target,expected,approved}=arg;
   check(approved===true&&expected===pack(live)&&target!==vault.pin.target);
   validTarget(slot,target);
   await validateDecision(slot,live,vault);
   const copy=Object.hasOwn(vault,'merged')?vault.merged:await sendCopy(live,target,true);
   const {pin,packet}=await receiveCopy(slot,target,{...copy,approved:true});
   check(pin.meta.id!==live.receipt&&pack(await verify(slot,pin,packet))===pack(live.state));
   check(!arg.signal?.aborted);
   return {text:copy.text,code:copy.code};
 }
 // Rebind only the transport envelope. Never mint a second backup ID.
 async function portableCopy(slot,live,vault,arg){
   const {target,receiver,approved,expected,backupId}=arg;
   const {pin,packet,head}=vault;
   validTarget(slot,target);
   check(approved===true&&live.slot===slot&&!live.resolution&&expected===pack(live));
   check(receiver&&receiver===head.target&&receiver!==target&&backupId===pin.meta.id);
   const current=await verifyLatest(slot,vault);
   check(pack(current)===pack(live.state));
   if(live.receipt===head.previous.id){
     check(!Object.hasOwn(vault,'used')&&!!live.editHash);
     check(live.editHash===await checksum(live.receipt,head.previous.digest,current));
   }else{
     check(!live.editHash&&await audit(slot,live,vault)==='verified');
   }
   const text=pack({format:'jarvis-transfer-1',target,slot,packet});
   const code=await fingerprint(text);
   await receiveCopy(slot,target,{text,code,approved:true});
   check(!arg.signal?.aborted);
   return {text,code};
 }
 async function access(slot,op='read',arg={}){
   const n=names(slot);
   return navigator.locks.request(n.lock,async()=>{
     check(!arg.signal?.aborted);
     const primary=await read(n.primary),vault=await read(n.vault);
     const {live}=primary,{pin,packet,used}=vault;
     check(Object.keys(primary).length===(live?1:0));
     if(live){check(live.slot===slot);source(live)}
     const exists=Object.keys(vault).length>0;
     const key=n.lock+'-receiver',receiver=localStorage.getItem(key);
     if(op==='pair'){
       check(!live&&!exists&&arg.approved===true);
       if(!receiver)localStorage.setItem(key,slot+'-'+crypto.randomUUID());
       return localStorage.getItem(key);
     }
     if(op==='receive'){
       check(!live&&!exists);
       const copy=await receiveCopy(slot,receiver,arg);
       check(localStorage.getItem(key)===receiver);
       if(arg.onStaged)await store(n.vault,true,t=>holdPartial(t,copy,arg));
       else await add(n.vault,copy,arg.signal);
       if(arg.beforeReply)await arg.beforeReply();
       return;
     }
     if(pin?.target||pin?.code){
       check(pin.target===receiver&&pin.code&&(!Object.hasOwn(vault,'used')||used===pin.meta.id));
       const text=pack({format:'jarvis-transfer-1',target:receiver,slot,packet});
       await receiveCopy(slot,receiver,{text,code:pin.code,approved:true});
     }
     if(op==='exportLatest'){
       const result=await portableCopy(slot,live,vault,{...arg,receiver});
       check(localStorage.getItem(key)===receiver);
       return result;
     }
     if(live?.resolution){
       if(op==='exportMerged'){
         const merged=await mergedCopy(slot,live,vault,arg);
         check(receiver===localStorage.getItem(key));
         if(!Object.hasOwn(vault,'merged')){
           await store(n.vault,true,t=>{
             check(!arg.signal?.aborted);
             if(arg.onStaged)return holdPartial(t,{merged},arg,'merged');
             t.add(merged,'merged');
           });
           if(arg.beforeReply)await arg.beforeReply();
         }
         return merged;
       }
       check(op==='read'||op==='reconcile');
       await validateDecision(slot,live,vault);
       return {live,exists,used:true,imported:true,receiver,hasMerged:Object.hasOwn(vault,'merged')};
     }
     if(op==='reviewConflict'||op==='resolveConflict'){
       check(live&&receiver&&pin?.target===receiver);
       if(op==='reviewConflict')return review(slot,live,vault,arg);
       const next=await decide(slot,live,vault,arg);
       await store(n.primary,true,t=>{
         const r=t.get('live');
         r.onsuccess=()=>{
           if(arg.signal?.aborted||pack(r.result)!==pack(live))return t.transaction.abort();
           if(arg.onStaged)return holdPartial(t,{live:next},arg,'live');
           t.put(next,'live');
         };
       });
       if(arg.beforeReply)await arg.beforeReply();
       return;
     }
     if(op==='compareCopy'||op==='replaceCopy'){
       check(!live&&!vault.head&&!pin?.generation&&pin?.target&&receiver===pin.target);
       const {old,next,diff}=await replacement(slot,receiver,vault,arg);
       if(op==='compareCopy'){
         const view=await arg.session.preview(slot,next.pin,next.packet);
         return {old,diff,...view};
       }
       check(arg.session.consume(slot,next.pin,next.packet,arg.ticket,arg.approved===true&&(!diff.removed.length||arg.deleteApproved===true)));
       check(receiver===localStorage.getItem(key));
       return store(n.vault,true,t=>{
         const r=t.get('pin');
         r.onsuccess=()=>{
           if(arg.signal?.aborted||pack(r.result)!==pack(pin))return t.transaction.abort();
           if(arg.onStaged)return holdPartial(t,next,arg);
           t.put(next.pin,'pin');
           t.put(next.packet,'packet');
         };
       });
     }
       if(op==='edit'){
         const next=await edit(slot,live,vault,arg);
         return store(n.primary,true,t=>{
           check(!arg.signal?.aborted);
           const r=t.get('live');
           r.onsuccess=()=>{
             if(arg.signal?.aborted||pack(r.result)!==pack(live))return t.transaction.abort();
             t.put(next,'live');
           };
         });
       }
     if(op==='send'){
       check(live&&arg.expected===pack(live)&&arg.target!==receiver&&!pin?.target);
       if(live.receipt!==null){
         if(vault.head?.previous?.id===live.receipt){
           check(pack(await verifyLatest(slot,vault))===pack(live.state));
         }else check(await audit(slot,live,vault)==='verified');
       }
       return sendCopy(live,arg.target,arg.approved);
     }
     if(Object.hasOwn(vault,'head')||pin?.generation){
       if(vault.head?.target)check(pin.target===receiver);
       const current=await verifyLatest(slot,vault);
       if(live&&live.receipt===vault.head.previous.id){
         check(!Object.hasOwn(vault,'used')&&live.editHash);
         check(live.editHash===await checksum(live.receipt,vault.head.previous.digest,live.state));
         check(pack(current)===pack(live.state));
         if(op==='loss'){
           check(arg.approved===true&&arg.latest===pin.meta.id&&!arg.signal?.aborted);
           return drop(n.primary);
         }
         check(op==='read'||op==='reconcile');
         return {live,exists,used:false,latest:pin.meta.id,portable:pin.target?pin.meta.id:null,imported:!!pin.target,receiver};
       }
     }
     if(live && live.receipt!==null){
       if(op==='renew'){
         const next=await renew(slot,live,vault,{...arg,receiver});
         check(!receiver||localStorage.getItem(key)===receiver);
         await store(n.vault,true,t=>{
           check(!arg.signal?.aborted);
           if(arg.onStaged)return holdPartial(t,next,arg);
           for(const [key,value] of Object.entries(next))t.put(value,key);
           t.delete('used');
           if(arg.full?.())throw new DOMException('Simulated vault capacity','QuotaExceededError');
         });
         // store resolves only from the strict transaction's complete event.
         if(arg.beforeReply)await arg.beforeReply();
         return;
       }
       check(op==='read'||op==='reconcile');
       const status=await audit(slot,live,vault);
       const portable=vault.head?.target&&!live.editHash?pin.meta.id:null;
       if(status==='missing'&&op==='reconcile'){
         const committed=await mark(n.vault,live.receipt,arg);
         return {live,exists,used:committed,portable:committed?portable:null,imported:!!pin.target,receiver};
       }
       return {live,exists,used:status==='verified',portable:status==='verified'?portable:null,imported:!!pin?.target,receiver};
     }
     if(op==='read'||op==='reconcile')return {live,exists,used:Object.hasOwn(vault,'used'),receiver,renewed:!!vault.head,base:pin?.code,revision:pin?.meta?.revision,imported:!!pin?.target};
     if(op==='seed'){
       check(!live&&!exists);return add(n.primary,{live:seed(slot)},arg.signal);
     }
     if(op==='transfer'){
       check(live&&!exists&&arg.approved===true);
       const copy=await backup(live);
       await verify(slot,copy.pin,copy.packet);
       return add(n.vault,copy,arg.signal);
     }
     check(pin&&packet&&!Object.hasOwn(vault,'used'));
     if(op==='loss'){
       check(arg.approved===true&&live&&live.receipt===null);
       const state=await verify(slot,pin,packet);
       check(pack(state)===pack(live.state)&&!arg.signal?.aborted);
       return drop(n.primary);
     }
     check(!live);
     if(op==='preview')return arg.session.preview(slot,pin,packet);
     check(op==='restore'&&arg.session.consume(slot,pin,packet,arg.ticket,arg.approved));
     const state=await verify(slot,pin,packet);
     // Receipt and all linked records are inserted as one indivisible row.
     // An existing row prevents replay even if the vault acknowledgement is lost.
     const records={live:{slot,state,receipt:pin.meta.id}};
     if(arg.onStaged)await store(n.primary,true,t=>holdPartial(t,records,arg,'live'));
     else await add(n.primary,records,arg.signal);
     if(arg.pauseBeforeAck)await arg.pauseBeforeAck();
     await mark(n.vault,pin.meta.id,arg);
   });
 }
 return {names,seed,portableCopy,mergedCopy,backup,verify,session,review,decide,discard,validateDecision,changes,replacement,sendCopy,receiveCopy,renew,verifyLatest,checkHead,edit,audit,acknowledge,access};
});
