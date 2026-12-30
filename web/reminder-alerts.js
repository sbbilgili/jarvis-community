// In-memory by default. A stable local origin can retain only delivered [id, time] pairs.
// Never put titles, note text or the delivery list in the workspace or its exports.
(function(root,build){
  if(typeof module==='object'&&module.exports)module.exports=build;
  else root.JarvisReminderAlerts=build;
})(globalThis,(ledger)=>{
  'use strict';
  const shown=new Map(),claims=new Map();
  const key='jarvis.community.v1.reminder.receipts';
  // Ignore damaged data rather than losing an alert. A read-only profile cannot write.
  function receipts(){
    const raw=ledger.storage.getItem(key);
    if(raw===null)return new Map();
    return validate(JSON.parse(raw));
  }
  function validate(rows){
    if(!Array.isArray(rows)||!rows.every(pair=>Array.isArray(pair)&&pair.length===2&&
        pair.every(n=>Number.isSafeInteger(n)&&n>0))||new Map(rows).size!==rows.length)
      throw Error('Invalid delivery history');
    return new Map(rows);
  }
  function restore(items){
    if(!ledger)return;
    if(ledger.tabKey)try{
      const rows=globalThis.sessionStorage.getItem(ledger.tabKey);
      if(rows){
        const cached=validate(JSON.parse(rows));
        for(const r of items)if(cached.get(r.id)===r.at)remember(r);
      }
    }catch{ledger.warn()}
    try{
      const past=receipts();
      for(const item of items)if(past.get(item.id)===item.at)remember(item);
      // A separate work board may have removed or rescheduled entries while closed.
      if(past.size!==shown.size)persist(items);
    }catch{ledger.warn()}
  }
  function persist(items){
    if(!ledger||!ledger.editable(items))return;
    try{
      let past;
      try{past=receipts()}catch{past=new Map();ledger.warn()}
      // Merge with another panel's deliveries. A new scheduled time is a new occurrence.
      const keep=items.filter(r=>shown.get(r.id)===r.at||past.get(r.id)===r.at)
        .map(r=>[r.id,r.at]);
      const encoded=keep.length?JSON.stringify(keep):null;
      if(ledger.storage.getItem(key)===encoded)return;
      if(encoded===null)ledger.storage.removeItem(key);
      else ledger.storage.setItem(key,encoded);
      if(ledger.storage.getItem(key)!==encoded)throw Error('Unverified delivery history');
    }catch{
      ledger.warn();
      if(ledger.tabKey)try{
        const pairs=items.filter(r=>shown.get(r.id)===r.at).map(r=>[r.id,r.at]);
        globalThis.sessionStorage.setItem(ledger.tabKey,JSON.stringify(pairs));
      }catch{/* The visible uncertainty warning remains. */}
    }
  }
  // Recovery witness for up to 32 confirmed reminder changes in this workspace.
  // Only replay the exact transition. Never store a title or a task document.
  async function fingerprint(state){
    const bytes=new TextEncoder().encode(JSON.stringify(state));
    const hash=await crypto.subtle.digest('SHA-256',bytes);
    return Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('');
  }
  function witness(scope,value){
    return new Promise((resolve,reject)=>{
      const open=indexedDB.open('jarvis.reminders.selection',1);
      open.onupgradeneeded=()=>open.result.createObjectStore('gate');
      open.onerror=()=>reject(open.error);
      open.onsuccess=()=>{
        const db=open.result;
        try{
          const tx=db.transaction('gate',value?'readwrite':'readonly');
          const store=tx.objectStore('gate'),key='dismiss:'+scope;
          const req=store.get(key);
          if(value)req.onsuccess=()=>{
            const previous=req.result;
            const entries=previous?[...(Array.isArray(previous.history)?previous.history:[]),
              {...previous,history:undefined}]:[];
            // Hashing can finish out of order across tabs. Match by revision and digest.
            const ordered=entries.filter(x=>x.revision!==value.revision).concat(value)
              .sort((a,b)=>a.revision-b.revision).slice(-32);
            const last=ordered.pop();
            store.put({...last,history:ordered},key);
          };
          tx.oncomplete=()=>resolve(req.result);
          tx.onabort=()=>reject(tx.error);
        }catch(e){reject(e)}finally{db.close()}
      };
    });
  }
  async function recordDismiss(scope,before,after,id){
    const r=before.reminders.find(x=>x.id===id);
    const [from,to]=await Promise.all([fingerprint(before),fingerprint(after)]);
    const updated=after.reminders.find(x=>x.id===id);
    return witness(scope,{from,to,id,at:r.at,revision:before.revision,nextAt:updated?.at});
  }
  function postpone(state,id,at){
    const item=state.reminders.find(r=>r.id===id);
    if(!item||!Number.isSafeInteger(at)||at<=item.at||at>=8640000000000000)return null;
    return {...state,revision:state.revision+1,
      reminders:state.reminders.map(r=>r===item?{...r,at}:r)};
  }
  async function recoverDismiss(scope,state,apply){
    const entry=await witness(scope);
    if(!entry||entry.revision<state.revision)return null;
    const chain=[...(Array.isArray(entry.history)?entry.history:[]),entry];
    let current=state,hash=await fingerprint(state);
    const start=chain.findIndex(e=>e.revision===state.revision&&e.from===hash);
    if(start<0)return null;
    for(const e of chain.slice(start)){
      if(e.revision!==current.revision||hash!==e.from||
        !current.reminders.some(r=>r.id===e.id&&r.at===e.at))return null;
      const next=e.nextAt===undefined?apply(current,e.id):postpone(current,e.id,e.nextAt);
      if(!next||next.revision!==current.revision+1)return null;
      hash=await fingerprint(next);
      if(hash!==e.to)return null;
      current=next;
    }
    return current;
  }
  // Same transaction for both tabs. Keep only occurrence keys, never titles.
  function serialWake(scope,items,valid,deliver,now){
    return new Promise((resolve,reject)=>{
      const open=globalThis.indexedDB.open('jarvis.reminders.selection',1);
      open.onupgradeneeded=()=>open.result.createObjectStore('gate');
      open.onerror=()=>reject(open.error);
      open.onsuccess=()=>{
        const db=open.result;
        try{
          const tx=db.transaction('gate','readwrite');
          tx.onabort=()=>reject(tx.error);
          // Request success is provisional. Quota can abort the entire
          // transaction afterwards. Never publish from the put callback.
          let prepared=false;
          tx.oncomplete=()=>{
            try{
              if(prepared&&valid()){deliver();persist(items)}
              resolve();
            }catch(error){reject(error)}
          };
          const store=tx.objectStore('gate'),request=store.get(scope);
          request.onsuccess=()=>{
            if(!valid()||!ledger.editable(items))return;
            let local,mirror;
            try{local=receipts()}catch{ledger.warn()}
            try{if(request.result!==undefined)mirror=validate(request.result)}catch{ledger.warn()}
            for(const r of items){
              // A clock rollback must not discard a matching receipt.
              const left=local?.get(r.id)===r.at,right=mirror?.get(r.id)===r.at;
              if(left!==right&&mirror)ledger.warn();
              // Without any usable history leave ambiguous overdue rows visible
              // in the list, without announcing them again.
              if(left||right||(!local&&!mirror&&r.at<=now&&r.at<ledger.openedAt))remember(r);
            }
            const pairs=items.filter(r=>r.at<=now||shown.get(r.id)===r.at).map(r=>[r.id,r.at]);
            const prepare=()=>{
              if(!valid()){tx.abort();return}
              prepared=true;
            };
            if(mirror&&JSON.stringify(pairs)===JSON.stringify(request.result))prepare();
            else store.put(pairs,scope).onsuccess=prepare;
          };
        }catch(error){reject(error)}
        finally{db.close()}
      };
    });
  }
  // Secondary store unavailable. Require a verified primary write before
  // publishing. Leave newly due occurrences pending if both writes fail.
  function reserveLocal(items,now){
    if(!ledger||!ledger.editable(items))return false;
    try{
      const past=receipts(),due=items.filter(r=>r.at<=now||past.get(r.id)===r.at||shown.get(r.id)===r.at);
      for(const r of due)if(past.get(r.id)===r.at)remember(r);
      const encoded=JSON.stringify(due.map(r=>[r.id,r.at]));
      if(ledger.storage.getItem(key)!==encoded)ledger.storage.setItem(key,encoded);
      if(ledger.storage.getItem(key)===encoded)return true;
    }catch{/* No durable acknowledgement. Keep the due list available. */}
    // Older occurrences remain visible in the due list after reopening.
    // Avoid turning them into a fresh notification on space recovery.
    for(const r of items)if(r.at<ledger.openedAt&&r.at<=now)remember(r);
    return false;
  }
  // Coordinate only catch-up summaries. Hold no task write lock and never
  // include titles in lock names. The browser releases claims on tab close.
  function claim(locks,name){
    return new Promise(resolve=>{
      Promise.resolve().then(()=>locks.request(name,{ifAvailable:true},lock=>{
        if(!lock){resolve(null);return}
        return new Promise(release=>resolve(release));
      })).catch(()=>resolve(false));
    });
  }
  async function catchUp(locks,scope,items,valid,deliver){
    // Serialize selection so overlapping batches don't split a single summary.
    const group='jarvis.reminders.'+scope;
    await locks.request(group,async()=>{
      if(!valid())return;
      const acquired=await Promise.all(items.map(r=>claim(locks,group+'.'+r.id+'.'+r.at)));
      if(!valid()){
        for(const release of acquired)if(release)release();
        return;
      }
      items.forEach((r,i)=>{
        const release=acquired[i];
        if(release)claims.set(r.id,{at:r.at,release});
        else if(release===null)remember(r); // Another panel already delivered it.
        // On API failure retain per-panel delivery.
      });
      try{await deliver()}finally{
        // A failed reservation is not a delivery. Do not leave a lock
        // that makes the other tab mistake an uncommitted alert for one.
        items.forEach((r,i)=>{
          if(acquired[i]&&shown.get(r.id)!==r.at){
            acquired[i]();claims.delete(r.id);
          }
        });
      }
    });
  }
  const pending=(r,now)=>r.at<=now&&shown.get(r.id)!==r.at;
  function remember(r){shown.set(r.id,r.at)}
  function prune(reminders){
    if(!shown.size&&!claims.size)return;
    const ids=new Map(reminders.map(r=>[r.id,r.at]));
    for(const [id,held] of claims){
      if(ids.get(id)!==held.at){held.release();claims.delete(id)}
    }
    let removed=false;
    for(const [id,at] of shown)if(ids.get(id)!==at){shown.delete(id);removed=true}
    if(removed)persist(reminders);
  }
  function summary(batch,lang,start=0){
    const count=batch.length-start;
    const titles=batch.slice(start,start+3).map(r=>r.title).join(' · ');
    const more=count>3?(lang==='en'?' · +'+(count-3)+' more':' · +'+(count-3)+' tane daha'):'';
    const heading=count===1?(lang==='en'?'Reminder due':'Hatırlatma zamanı'):
      lang==='en'?count+' reminders due':count+' hatırlatıcının zamanı geldi';
    return {count,heading,info:titles+more,firstAt:batch[start].at};
  }
  function take(reminders,now,lang,speakAfter){
    const batch=reminders.filter(r=>pending(r,now)).sort((a,b)=>a.at-b.at||a.id-b.id);
    if(!batch.length)return null;
    batch.forEach(remember);
    const visible=summary(batch,lang);
    // Catch-up entries belong on screen. Only the newly due suffix may be read aloud.
    if(Number.isFinite(speakAfter)&&speakAfter<now){
      const start=batch.findIndex(r=>r.at>speakAfter);
      if(start!==-1){
        const spoken=start===0?visible:summary(batch,lang,start);
        visible.readout=spoken.heading+'. '+spoken.info;
      }
    }
    return visible;
  }
  return Object.freeze({pending,remember,prune,take,catchUp,postpone,recordDismiss,recoverDismiss,serialWake,reserveLocal,restore,persist});
});
