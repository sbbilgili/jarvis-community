const {test}=require('node:test');
const a=require('node:assert/strict');
const {createHash,webcrypto}=require('node:crypto');
const P=require('../web/profiles.js'),S=require('../web/spaces.js'),B=require('../web/backup.js');
const C=require('../web/commands.js'),W=require('../web/work.js'),H=require('../web/task-history.js');
const M=require('../web/chat-memory.js'),R=require('../web/project-report.js'),K=require('../web/calendar.js');
const first=Object.freeze({id:'106fae66-0bb2-4a3e-a9d3-4ffcdac03831',name:'Tasarım'});
const second=Object.freeze({id:'206fae66-0bb2-4a3e-a9d3-4ffcdac03831',name:'Ofis'});
const base='jarvis.community.v1.',key=base+'tasks';
function db(){
  const m=new Map();
  return {m,keys:()=>[...m.keys()],getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};
}
function fixture(local=db()){
  const tab=db();tab.setItem(P.key,'work:editor');
  const open=()=>P.open(tab,local);
  const create=(area,state=C.initial())=>open().prepareSpace(area,state).apply(true);
  function go(area,mode='editor'){
    open().choose('work',mode,true,area?.id||'');
    return open();
  }
  return {open,create,go,local,tab};
}
function state(title='Brief'){
  let s=C.initial();
  s=H.configure(s,true).apply(s);
  s=W.plan(s,{title,status:'doing',project:'Team',due:'2026-12-15'}).apply(s);
  s.reminders.push({id:s.nextId++,title:'Review',at:1810000000000});
  return s;
}
test('Name validation accepts Turkish, normalizes whitespace and rejects ambiguous or unsafe keys',async()=>{
  const info=S.create('  I\u0307ş   1  ');a.ok(S.valid(info));a.equal(info.name,'İş 1');
  for(const name of ['','a.b','../a',' a','1\n','\u202eabc','🌏','a:b','A'.repeat(33),'a  b','<label>'])
    a.equal(S.valid({...first,name}),false,name);
  for(const id of ['','bad',first.id.toUpperCase(),first.id+'\n',{},[first.id],null])
    a.equal(S.valid({...first,id}),false);
  a.ok(!S.valid({...first,extra:true}));
  a.throws(()=>S.scope({...first,id:'work'}),/workspace$/);
  const f=fixture();await f.create(first);
  for(const name of ['TASARIM','Ana alan','Default workspace'])
    a.throws(()=>f.create({...second,name}),/duplicate/);
  a.equal(f.local.m.size,1);
});
test('Legacy keys survive multiple named Work areas, switching, reloading and clearing',async()=>{
  const f=fixture();
  f.local.setItem(key,'personal');f.local.setItem(base+'work.tasks','original');
  await f.create(first,state());await f.create(second);
  const x=f.go(first);
  a.equal(x.id,'work');a.equal(x.space.name,first.name);
  const data=JSON.parse(x.storage.getItem(key));
  a.equal(data.workHistory.length,1);a.equal(data.reminders.length,1);
  a.equal(R.build(data,'2026-12-15').summary.today,1);
  a.equal(K.agenda(data,'2026-12-15').today[0].title,'Brief');
  const y=f.go(second);
  a.throws(()=>x.storage.getItem(key),/stale/);
  const other=JSON.parse(y.storage.getItem(key));
  a.deepEqual(other,C.initial());a.equal(K.agenda(other,'2026-12-15').today.length,0);
  y.storage.setItem(key,JSON.stringify(state('Other task')));
  a.throws(()=>y.storage.removeItem(key),/scope/);
  a.deepEqual(f.go(first).space,first);
  a.deepEqual(JSON.parse(f.open().storage.getItem(key)),data);
  a.equal(f.go(null).storage.getItem(key),'original');
  a.equal(f.tab.getItem(P.key),'work:editor');
  f.open().choose('personal','editor',true);
  a.equal(f.open().storage.getItem(key),'personal');
  a.throws(()=>f.open().areas());a.throws(()=>f.open().choose('personal','editor',true,first.id));
});
test('One approved write creates a reviewed copy. Cancelled, stale and repeated requests have no effect',async()=>{
  const f=fixture(),original=state(),info={...first};
  const draft=f.open().prepareSpace(info,original);
  original.tasks.length=0;info.name='Other';
  for(const bad of [false,1,{},'true'])await a.rejects(async()=>draft.apply(bad),/approval/);
  a.equal(f.local.m.size,0);await draft.apply(true);a.equal(f.local.m.size,1);
  await a.rejects(async()=>draft.apply(true),/stale/);
  a.equal(JSON.parse(f.go(first).storage.getItem(key)).tasks[0].title,'Brief');
  const cancel=f.open().prepareSpace(second,state());
  await a.rejects(async()=>cancel.apply(true,()=>false),/stale/);
  const pending=f.open().prepareSpace(second,state());
  f.go(null);await a.rejects(async()=>pending.apply(true),/stale/);
  a.equal(f.local.m.size,1);
});
test('Concurrent recovery rejects an existing UUID, a late matching name and leftover data',async()=>{
  const x=fixture(),y=fixture(x.local);
  const pending=x.open().prepareSpace(first,state());
  await y.create(first,state('Saved'));
  await a.rejects(async()=>pending.apply(true),/exists/);
  const snapshot=[...x.local.m];
  a.throws(()=>x.create({...first,name:'Other'}),/exists/);
  a.throws(()=>x.create({...second,name:first.name}),/duplicate/);
  a.deepEqual([...x.local.m],snapshot);
  const later=x.open().prepareSpace(second,state());
  await y.create(S.create('Ofis'));
  await a.rejects(async()=>later.apply(true),/duplicate/);
  const leftover=fixture();
  leftover.local.setItem(S.scope(first)+'packs','old');
  a.throws(()=>leftover.create(first),/exists/);
  a.equal(leftover.local.m.size,1);
});
test('Quota and dropped writes do not switch the tab, hide existing data or leave a phantom workspace',async()=>{
  for(const fail of [()=>{},()=>{throw Error('quota')}]){
    const f=fixture();await f.create(first,state());
    const live=f.go(first);const before=[...f.local.m];
    f.local.setItem=fail;
    await a.rejects(async()=>f.create(second),/storage|quota/);
    a.ok(live.current());a.deepEqual([...f.local.m],before);a.deepEqual(live.areas(),[first]);
  }
});
test('Unknown, corrupt or removed area selection never falls through to the default Work list',async()=>{
  const f=fixture();f.local.setItem(base+'work.tasks','secret');
  for(const raw of ['work:editor:'+first.id,'work:admin:'+first.id,'work:viewer:','personal:editor:'+second.id,
    'work:editor:constructor','work:editor:'+first.id+':extra']){
    f.tab.setItem(P.key,raw);
    const p=f.open();a.ok(p.problem);a.ok(!p.can('read'));
    a.throws(()=>p.storage.getItem(key));a.throws(()=>p.storage.setItem(key,'changed'));
    p.choose('work','editor',true);
  }
  a.throws(()=>f.go(second),/workspace$/);
  await f.create(first);const p=f.go(first);
  f.local.removeItem(S.scope(first)+'tasks');
  a.ok(!p.current());a.throws(()=>p.storage.setItem(key,'stale'));
  a.equal(f.open().problem,'invalid');a.equal(f.local.getItem(base+'work.tasks'),'secret');
});
test('Read-only keeps the selected area, blocks creation and edits and allows switching for inspection',async()=>{
  const f=fixture();await f.create(first);await f.create(second);
  f.go(first).choose('work','viewer',true);
  const v=f.open();
  a.deepEqual(v.space,first);a.equal(v.areas().length,2);
  a.ok(v.can('read'));a.ok(!v.can('backup'));a.ok(!v.can('edit'));
  a.throws(()=>v.storage.setItem(key,'bad'),/readonly/);
  a.throws(()=>v.prepareSpace(S.create('Extra'),C.initial()),/readonly/);
  a.deepEqual(f.go(second,'viewer').space,second);
});
test('Per-tab choices isolate optional actions, packs, memory, and task locks without changing language sharing',async()=>{
  const f=fixture();await f.create(first);await f.create(second);
  f.open().modules.plan(['csv']).apply(true);
  const other=fixture(f.local);const x=f.go(first),y=other.go(second);
  for(const action of ['csv','alerts','chat','extensions'])a.ok(!x.can(action));
  x.modules.plan(['extensions','chat']).apply(true);
  const active=f.open();
  a.ok(active.can('chat'));a.ok(!y.can('chat'));a.ok(!active.can('csv'));
  for(const suffix of ['tasks','packs','memory.live.en','memory.live.tr','memory.practice.en','memory.practice.tr']){
    const slot=base+suffix;a.notEqual(active.storage.keyFor(slot),y.storage.keyFor(slot));
    if(suffix!=='tasks'){
      active.storage.setItem(slot,'first');a.equal(y.storage.getItem(slot),null);
      a.throws(()=>y.storage.setItem(slot,'bad'));
    }
  }
  active.storage.setItem('jarvis.community.lang','en');a.equal(y.storage.getItem('jarvis.community.lang'),'en');
  a.ok(!other.go(first).can('chat'));a.ok(f.go(null).can('csv'));
  a.ok(f.go(first).can('chat'));
  const k=base+'modules.work.';
  f.tab.setItem(k+second.id,f.tab.getItem(k+first.id));
  const mixed=f.go(second);a.equal(mixed.modules.problem,'invalid');a.ok(!mixed.can('chat'));
});
test('Copied encrypted memory cannot be opened using a different workspace key',async()=>{
  const f=fixture();await f.create(first);await f.create(second);
  f.go(first).modules.plan(['chat']).apply(true);
  const cfg={language:'tr',mode:'practice',crypto:webcrypto};
  const x=M.create({...cfg,storage:f.open().storage});
  const password='long synthetic example';
  await x.save({password,turns:[{question:'Example',answer:'Test'}],expected:null});
  const expected=x.inspect();
  f.go(second).modules.plan(['chat']).apply(true);
  const storage=f.open().storage;
  storage.setItem(base+'memory.practice.tr',expected);
  const y=M.create({...cfg,storage});a.equal(y.inspect(),expected);
  await a.rejects(y.open({password,expected}),/unlock/);
});
test('v4 backup binds name and ID. No legacy or cross-workspace imports. Same area merge is repeatable',async()=>{
  const s=state(),raw=B.encode(s,1000,'work',first),obj=JSON.parse(raw);
  a.equal(obj.version,4);a.deepEqual(obj.space,first);a.ok(!raw.includes('workHistory'));
  const restored=B.preview(C.initial(),raw,'work',first).apply(C.initial());
  a.deepEqual(restored.tasks,s.tasks);a.deepEqual(restored.reminders,s.reminders);
  a.equal(B.preview(restored,raw,'work',first).apply(restored),restored);
  for(const area of [null,second,{...first,name:'Renamed'},{...second,name:first.name}])
    a.throws(()=>B.preview(s,raw,'work',area),/workspace$/);
  a.throws(()=>B.preview(s,raw,'personal'),/profile/);
  a.throws(()=>B.encode(C.initial(),1000,'personal',first));
  for(const text of [B.encode(C.initial()),B.encode(C.initial(),1000,'work'),B.encode(s,1000,'work')]){
    a.throws(()=>B.preview(C.initial(),text,'work',first));a.throws(()=>B.recover(text));
  }
});
test('Recovering into a fresh browser restores tasks, repeated reminder times and project dates without history',async()=>{
  const source=state();source.reminders.push({...source.reminders[0],id:source.nextId++});
  const file=B.encode(source,1000,'work',first),data=B.recover(file),f=fixture();
  f.local.setItem(base+'work.tasks','untouched');await f.create(data.space,data.state);
  const next=JSON.parse(f.go(first).storage.getItem(key));
  a.equal(B.encode(next,1000,'work',first),file);
  a.ok(!Object.hasOwn(next,'workHistory'));a.equal(next.reminders.length,2);
  a.equal(f.local.getItem(base+'work.tasks'),'untouched');
});
test('Malformed workspace files reject duplicate tasks, extra fields, invalid dates, wrong headers and overly large payloads',async()=>{
  const obj=JSON.parse(B.encode(state(),1000,'work',first));
  for(const patch of [{space:null},{space:{...first,extra:1}},{space:{...first,id:'../../'}},{space:{...first,name:'<script>'}},
    {version:3},{profile:'personal'},{workHistory:[]},{tasks:[...obj.tasks,...obj.tasks]},
    {tasks:[{...obj.tasks[0],work:{project:'Demo',started:false,due:'2026-02-29'}}]}])
    a.throws(()=>B.recover(JSON.stringify({...obj,...patch})));
  a.throws(()=>B.recover(' '.repeat(B.maxBytes+1)),/large/);
});
test('The offline workspace exercise has no browser storage, microphone or API access and valid source hashes',async()=>{
  const {buildSpaces}=await import('../checks/build-pilot.mjs');
  const html=await buildSpaces();
  a.equal(html,await buildSpaces());a.match(html,/MIT License/);a.match(html,/connect-src 'none'/);
  a.doesNotMatch(html,/localStorage|sessionStorage|requestPermission|fetch\(|getUserMedia|<script src=|<link rel="stylesheet"/);
  const tags=[...html.matchAll(/<(script|style)>([\s\S]*?)<\/\1>/g)];
  a.equal(tags.length,9);
  for(const [,,text] of tags)a.ok(html.includes("'sha256-"+createHash('sha256').update(text).digest('base64')+"'"));
});
