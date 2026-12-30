// Test page only. No live application store, user-supplied files or credentials.
(()=>{
  'use strict';
  if(location.origin!=='https://jarvis.invalid')throw Error('Isolated test origin required');
  const R=JarvisReceiptReview;
  const {current,file,incoming}=JarvisRestoreSession.fixture();
  const $=id=>document.getElementById(id);
  const panel=location.hash.slice(1);
  let backup;
  const open=indexedDB.open('synthetic-restore-205',1);
  open.onupgradeneeded=()=>{
    const store=open.result.createObjectStore('demo');
    // A fresh sample can look identical to a recovered one. Verify continuity independently.
    store.add(crypto.randomUUID(),'generation');
    store.add({state:current,receipt:null,writes:0},'work');
  };
  let db,plan=null,epoch=0,busy=false,active;
  const status=s=>{$('status').textContent=s};
  function clear(){
    epoch++;plan=null;$('save').textContent='Geri yükle';
    $('consent').checked=false;$('save').disabled=true;
    $('summary').textContent='';
  }
  function disable(value){
    busy=value;
    for(const key of ['inspect','edit','consent'])$(key).disabled=value;
  }
  function read(key='work'){
    return new Promise((ok,fail)=>{
      const request=db.transaction('demo').objectStore('demo').get(key);
      request.onsuccess=()=>ok(request.result);
      request.onerror=()=>fail(request.error);
    });
  }
  function load(store,callback){
    const row=store.get('work'),proof=store.get('journal'),generation=store.get('generation');
    generation.onsuccess=()=>callback(row.result,proof.result,{generation:generation.result,backup});
  }
  open.onsuccess=async()=>{
    db=open.result;window.snapshot=read;
    backup=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(file)))).join('.');
    load(db.transaction('demo').objectStore('demo'),(row,proof,scope)=>{
      const view=R.review(row,proof,scope,incoming);
      $('warning').textContent=view.lines.join(' • ');
      clear();disable(false);status('ready');
    });
  };
  $('inspect').onclick=()=>{
    if(busy)return;
    clear();const token=epoch;
    load(db.transaction('demo').objectStore('demo'),(row,proof,scope)=>{
    if(epoch!==token)return;
    const view=R.review(row,proof,scope,incoming);
    $('warning').textContent=view.lines.join(' • ');
    if(view.kind!=='new'){
      if(!view.repair)return status(view.kind);
      plan=view;
      $('save').textContent='Yalnız tamamlanma kaydını onar';
      $('summary').textContent=view.lines.join('\n');
      return status('repair');
    }
    const {state}=row;
    const diff=JarvisBackup.compare(state,file,'work');
    if(!diff.counts.add)return status('empty');
    const candidate=diff.counts.conflict?diff.reviewIndependent():diff.reviewSelected([]);
    const next=candidate.apply(state);
    if(next.revision===state.revision)return status('empty');
    plan=candidate;
    $('summary').textContent=JSON.stringify(next);
    status('preview');
    });
  };
  $('consent').onchange=()=>{$('save').disabled=busy||!plan||!$('consent').checked};
  function write(edit){
    if(busy||(!edit&&(!plan||!$('consent').checked)))return;
    const approved=plan;
    clear();disable(true);
    const token=epoch;
    const tx=db.transaction('demo','readwrite',{durability:'strict'}),store=tx.objectStore('demo');
    active=tx;

    status('queued');
    let result='failed';
    load(store,(row,proof,scope)=>{
      if(epoch!==token){tx.abort();return}
      if(edit){
        row.state.workNotes[0].text='Giriş güney kapısından';
        row.state.revision++;
        result='edited';
      }else if(approved.repair){
        const repaired=approved.repair(row,proof,scope,true);
        if(!repaired){result='stale';return}
        row.receipt=repaired.receipt;
        result='repaired';
      }else{
        const kind=R.inspect(row,proof,scope);
        if(kind!=='new'){result=kind==='already'?'already':'blocked';return}
        try{row.state=approved.apply(row.state)}catch{result='stale';return}
        row.writes++;
        row.receipt={panel,revision:row.state.revision};
        store.add(R.journal(scope,row.receipt),'journal');
        result='saved';
      }
      // A single database record binds completion to the exact data it describes.
      const put=store.put(row,'work');
      put.onsuccess=()=>{status('writing');window.pauseBeforeCommit?.(store)};
    });
    function done(message){
      active=null;
      if(epoch===token){if(message==='repaired')$('warning').textContent='Tamamlanma kaydı onarıldı.';disable(false);status(message)}
    }
    tx.onabort=()=>done('aborted');
    tx.oncomplete=()=>{
      if(result==='saved'&&window.pauseAfterCommit){status('committed');return}
      done(result);
    };
  }
  $('save').onclick=()=>write(false);
  $('edit').onclick=()=>write(true);
  $('cancel').onclick=()=>{clear();if(active){try{active.abort()}catch{}}disable(false);status('cancelled')};
  addEventListener('pagehide',()=>{clear();db?.close()});
  addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
})();
