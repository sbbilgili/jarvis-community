const {test}=require('node:test');
const a=require('node:assert/strict');
const create=require('../web/reminder-alerts');

test('Only the first three titles enter the summary. All matching reminders count once',()=>{
  const items=[6,2,1,5,4,3].map(id=>Object.freeze({id,title:'Sample '+id,at:100}));
  const original=JSON.stringify(items);
  for(const lang of ['tr','en']){
    const alarms=create();
    a.equal(alarms.take([],500,lang),null);
    a.equal(alarms.take(items,99,lang),null);
    const batch=alarms.take(items,100,lang);
    a.equal(batch.count,6);
    a.equal(batch.info,'Sample 1 · Sample 2 · Sample 3 · '+(lang==='en'?'+3 more':'+3 tane daha'));
    a.equal(alarms.take(items,101,lang),null);
    a.equal(JSON.stringify(items),original);
  }
});
test('Remembering imported items, pruning removed IDs and isolating panels are independent',()=>{
  const alerts=create(),item={id:1,title:'One',at:2};
  alerts.remember(item);a.equal(alerts.take([item],10,'en'),null);
  a.equal(create().take([item],10,'en').info,'One');
  const moved={...item,at:20};
  a.equal(alerts.take([moved],19,'en'),null);
  a.equal(alerts.take([moved],20,'en').info,'One');
  alerts.prune([moved]);a.equal(alerts.take([moved],21,'en'),null);
  alerts.prune([]);a.equal(alerts.take([moved],21,'en').count,1);
});

test('A mixed summary keeps overdue titles off the readout, including the exact cutoff',()=>{
  for(const lang of ['tr','en']){
    const feed=create();
    const entries=[{id:2,at:3000,title:'New'},{id:1,at:2000,title:'Old'},{id:3,at:3001,title:'Later'}];
    const batch=feed.take(entries,3000,lang,2000);
    a.equal(batch.count,2);a.equal(batch.firstAt,2000);a.equal(batch.info,'Old · New');
    a.equal(batch.readout,(lang==='en'?'Reminder due':'Hatırlatma zamanı')+'. New');
    a.equal(feed.take(entries,3000,lang,2000),null);
    a.ok(feed.take(entries,3001,lang,3000).readout.endsWith('. Later'));
  }
});
test('Readout has its own bounded, sorted summary even if every visible title is old',()=>{
  const items=[9,1,4,7,6,2,5,3,8].map(id=>Object.freeze({id,title:'R'+id,at:id<=4?100:101}));
  const raw=JSON.stringify(items);
  for(const lang of ['tr','en']){
    const batch=create().take(items,101,lang,100);
    a.equal(batch.info,lang==='en'?'R1 · R2 · R3 · +6 more':'R1 · R2 · R3 · +6 tane daha');
    a.equal(batch.readout,lang==='en'?'5 reminders due. R5 · R6 · R7 · +2 more':
      '5 hatırlatıcının zamanı geldi. R5 · R6 · R7 · +2 tane daha');
  }
  a.equal(JSON.stringify(items),raw);
});
test('Without a valid earlier cutoff the visual summary stays compatible and silent',()=>{
  const items=[{id:1,title:'A',at:10}];
  const original={count:1,heading:'Reminder due',info:'A',firstAt:10};
  for(const cutoff of [undefined,null,false,NaN,Infinity,-Infinity,10,11,'9']){
    a.deepEqual(create().take(items,10,'en',cutoff),original);
  }
  a.equal(create().take(items,10,'en',9).readout,'Reminder due. A');
});
test('Remembered imports do not reappear in mixed speech and a new instant stays eligible',()=>{
  const old={id:1,title:'Old',at:100},seen={id:2,title:'Seen',at:200},fresh={id:3,title:'Fresh',at:201};
  const feed=create();feed.remember(seen);
  const batch=feed.take([old,seen,fresh],202,'en',150);
  a.equal(batch.info,'Old · Fresh');a.equal(batch.readout,'Reminder due. Fresh');
  a.equal(feed.take([old,seen,fresh],202,'en',150),null);
  a.equal(feed.take([{...seen,at:300},fresh],300,'en',202).readout,'Reminder due. Seen');
});

test('Double quota keeps the reopened list visible and only reserves fresh occurrences',()=>{
  const storage=new Map(),key='jarvis.community.v1.reminder.receipts';
  storage.set(key,'[[1,2000]]');
  let full=true;
  const ledger={openedAt:15000,editable:()=>true,storage:{
    getItem:k=>storage.get(k)??null,
    setItem(k,v){if(full)throw Error('quota');storage.set(k,v)}
  }};
  const create=require('../web/reminder-alerts.js');
  const tabs=[create(ledger),create(ledger)];
  const items=[2000,12000,22000].map((at,i)=>({id:i+1,at,title:'item'+i}));
  for(const tab of tabs){
    a.equal(tab.reserveLocal(items,15000),false);
    a.equal(tab.reserveLocal(items,23000),false);
    a.equal(tab.pending(items[1],23000),false);
    a.equal(tab.pending(items[2],23000),true);
  }
  a.equal(storage.get(key),'[[1,2000]]');
  full=false;
  const results=tabs.map(tab=>{
    a.ok(tab.reserveLocal(items,24000));
    return tab.take(items,24000,'en');
  });
  a.equal(results[0].info,'item2');
  a.equal(results[1],null);
  a.equal(storage.get(key),'[[1,2000],[2,12000],[3,22000]]');
});

test('An aborted secondary write cannot publish after request success',async t=>{
  const create=require('../web/reminder-alerts.js');
  const items=[{id:5,title:'fixture',at:5000}];
  const feed=create({storage:{getItem:()=>null},editable:()=>true,openedAt:1,warn(){}});
  const open={},get={},put={},tx={objectStore:()=>({get:()=>get,put:()=>put}),error:Error('abort')};
  const original=globalThis.indexedDB;
  globalThis.indexedDB={open:()=>open};
  t.after(()=>{if(original===undefined)delete globalThis.indexedDB;else globalThis.indexedDB=original});
  let count=0;
  const result=feed.serialWake('test',items,()=>true,()=>count++,5100);
  open.result={transaction:()=>tx,close(){}};
  open.onsuccess();get.onsuccess();put.onsuccess();
  a.equal(count,0);
  tx.onabort();
  await a.rejects(result,/abort/);
  a.equal(count,0);
  a.ok(feed.pending(items[0],5100));
});

test('Dismissal recovery matches the exact previous workspace and does not copy titles',async t=>{
  const original=globalThis.indexedDB,rows=new Map();
  globalThis.indexedDB={open(){
    const req={result:{transaction(){
      const tx={objectStore:()=>({
        put(value,key){rows.set(key,value);return {result:key}},
        get(key){const r={result:rows.get(key)};queueMicrotask(()=>r.onsuccess?.());return r}
      })};
      queueMicrotask(()=>queueMicrotask(()=>tx.oncomplete()));
      return tx;
    },close(){}}};
    queueMicrotask(()=>req.onsuccess());
    return req;
  }};
  t.after(()=>{if(original===undefined)delete globalThis.indexedDB;else globalThis.indexedDB=original});
  const feed=create(),C=require('../web/commands.js');
  const prior={revision:7,nextId:4,tasks:[{id:2,title:'PRIVATE TASK',done:false}],
    reminders:[{id:1,at:8000,title:'PRIVATE TITLE'},{id:3,at:21000,title:'Future'}]};
  const apply=(s,id)=>C.apply(s,C.preview(s,{kind:'dismiss',id})).state;
  const after=apply(prior,1);
  await feed.recordDismiss('personal.main',prior,after,1);
  a.doesNotMatch(JSON.stringify([...rows]),/PRIVATE|Future/);
  a.deepEqual(await feed.recoverDismiss('personal.main',prior,apply),after);
  a.equal(await feed.recoverDismiss('personal.main',after,apply),null);
  a.equal(await feed.recoverDismiss('work.main',prior,apply),null);
  for(const modify of [
    x=>x.revision++,x=>x.tasks[0].title+=' edit',x=>x.reminders[0].at++,
    x=>x.reminders[0].title+=' edit',x=>x.reminders[0].id=4
  ]){
    const changed=structuredClone(prior);modify(changed);
    a.equal(await feed.recoverDismiss('personal.main',changed,apply),null);
  }
  const moved=feed.postpone(after,3,31000);
  a.equal(feed.postpone(after,1,31000),null);
  a.equal(feed.postpone(after,3,21000),null);
  await feed.recordDismiss('personal.main',after,moved,3);
  a.deepEqual(await feed.recoverDismiss('personal.main',prior,apply),moved);
  a.deepEqual(await feed.recoverDismiss('personal.main',after,apply),moved);
  a.equal(await feed.recoverDismiss('personal.main',moved,apply),null);
  a.doesNotMatch(JSON.stringify([...rows]),/PRIVATE|Future/);
  rows.get('dismiss:personal.main').to='broken';
  a.equal(await feed.recoverDismiss('personal.main',prior,apply),null);
});

test('Clock rollback keeps verified future receipts while a changed due time remains eligible',()=>{
  const key='jarvis.community.v1.reminder.receipts';
  const store=new Map([[key,'[[1,2000],[2,22000]]']]);
  const feed=create({openedAt:15000,editable:()=>true,storage:{
    getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)
  }});
  const items=[{id:1,at:2000,title:'A'},{id:2,at:22000,title:'B'}];
  a.ok(feed.reserveLocal(items,15000));
  a.equal(store.get(key),'[[1,2000],[2,22000]]');
  a.equal(feed.take(items,23000,'tr'),null);
  items[1].at=24000;
  a.equal(feed.take(items,24000,'tr').info,'B');
  a.equal(feed.take(items,24001,'en'),null);
});

for(const lang of ['tr','en'])for(const missing of ['local','idb']){
  test('Interrupted receipt repair / '+lang+' / '+missing,async t=>{
    // Restart with the committed side and an older version on the interrupted side.
    const key='jarvis.community.v1.reminder.receipts',old=[[1,2000]],done=[...old,[3,12000]];
    const original=globalThis.indexedDB;
    let shadow=missing==='idb'?old:done,primary=JSON.stringify(missing==='local'?old:done);
    const writes={local:0,idb:0};
    const storage={getItem:k=>k===key?primary:null,setItem(k,v){a.equal(k,key);primary=v;writes.local++}};
    globalThis.indexedDB={open(){
      const req={result:{close(){},transaction(){
        let change;
        const tx={objectStore:()=>({
          get(){const q={};queueMicrotask(()=>{
            q.result=shadow;q.onsuccess();
            if(change){change.onsuccess();shadow=change.next;writes.idb++}
            tx.oncomplete();
          });return q},
          put(next){return change={next}}
        })};
        return tx;
      }}};
      queueMicrotask(()=>req.onsuccess());return req;
    }};
    t.after(()=>{if(original===undefined)delete globalThis.indexedDB;else globalThis.indexedDB=original});
    const items=[{id:1,at:2000,title:'Old'},{id:3,at:12000,title:'Sync'},{id:4,at:22000,title:'Next'}];
    const boot=()=>create({openedAt:15000,editable:()=>true,storage,warn(){}});
    const outputs=[];
    const tick=(tab,time)=>tab.serialWake('personal.main',items,()=>true,()=>{
      const msg=tab.take(items,time,lang);
      if(msg)outputs.push([msg.heading,msg.info]);
    },time);
    const tab=boot();
    await tick(tab,15000);
    a.deepEqual(outputs,[]);a.deepEqual(writes,{local:0,idb:0,[missing]:1});
    a.deepEqual(shadow,done);a.deepEqual(JSON.parse(primary),done);
    await tick(tab,21999);a.deepEqual(outputs,[]);
    await tick(tab,22000);await tick(tab,23000);
    const reopened=boot();await tick(reopened,15000);await tick(reopened,23000);
    a.deepEqual(outputs,[[lang==='tr'?'Hatırlatma zamanı':'Reminder due','Next']]);
    a.deepEqual(shadow,[...done,[4,22000]]);a.deepEqual(JSON.parse(primary),shadow);
    a.deepEqual(writes,{local:1,idb:1,[missing]:2});
  });
}
