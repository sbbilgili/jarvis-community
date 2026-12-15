const {test}=require('node:test');
const a=require('node:assert/strict');
const {once}=require('node:events');
const {createHash}=require('node:crypto');
const Profiles=require('../web/profiles.js');
const options=['chat','extensions','csv','alerts'];
const prefix='jarvis.community.v1.';
const work=prefix+'modules.work';
function store(){
  const data=new Map();
  return {data,getItem:key=>data.get(key)??null,setItem:(key,v)=>data.set(key,v),removeItem:key=>data.delete(key)};
}
function setup(id='work',mode='editor'){
  const tab=store(),disk=store();
  tab.setItem(Profiles.key,id+':'+mode);
  const open=()=>Profiles.open(tab,disk);
  return {open,tab,disk,s:open()};
}
test('Legacy profiles start unchanged. Work-only operations and unknown keys stay scoped',()=>{
  for(const id of ['work','personal']){
    const {s,tab,disk}=setup(id);
    a.deepEqual(s.modules.ids,id==='work'?options:options.slice(0,2));
    for(const op of options)a.equal(s.can(op),s.modules.ids.includes(op));
    for(const op of ['read','edit','backup'])a.ok(s.can(op));
    for(const op of [null,'toString','__proto__','',{},['chat'],'upload'])a.equal(s.can(op),false);
    a.equal(tab.data.size,1);a.equal(disk.data.size,0);
  }
});
test('Every combination of module choices preserves normal editing, backups and the viewer ceiling',()=>{
  for(const id of ['personal','work']){
    const {open,tab,disk,s}=setup(id);
    const ids=s.modules.ids;
    for(let n=0;n<2**ids.length;n++){
      const allowed=ids.filter((op,i)=>n&(1<<i));
      const editor=open();
      editor.modules.plan(allowed).apply(true);
      a.ok(!editor.modules.current());
      const live=open();
      for(const op of options)a.equal(live.can(op),allowed.includes(op));
      a.ok(live.can('edit'));a.ok(live.can('backup'));
      live.choose(id,'viewer',true);
      const viewer=open();
      for(const op of [...options,'edit','backup'])a.equal(viewer.can(op),false);
      a.throws(()=>viewer.modules.plan([]),/readonly/);
      a.ok(viewer.can('read'));
      viewer.choose(id,'editor',true);
      a.deepEqual(open().modules.enabled,allowed);
    }
    a.equal(tab.data.size,2);a.equal(disk.data.size,0);
  }
});
test('Reject extra, duplicate, out of scope and non-string options without changing preferences',()=>{
  const {s,tab}=setup('personal');
  for(const bad of [null,{},'chat',['chat','chat'],['chat','csv'],['alerts'],[['chat']],['__proto__'],[{}],Array(1)])
    a.throws(()=>s.modules.plan(bad),/selection/);
  a.throws(()=>s.modules.plan(['extensions','chat']),/unchanged/);
  a.equal(tab.data.size,1);
});
test('Reviewed values are immutable. A one-time explicit approval is bound to the original profile',()=>{
  const {open,s,tab}=setup();
  const input=['chat','alerts'],plan=s.modules.plan(input);
  input.push('csv');
  a.deepEqual(plan.changes,['extensions','csv']);
  a.throws(()=>plan.enabled.push('csv'));
  a.throws(()=>plan.changes.pop());
  for(const bad of [undefined,1,'true',false,{}])a.throws(()=>plan.apply(bad),/approval/);
  a.equal(tab.data.size,1);
  plan.apply(true);
  a.throws(()=>plan.apply(true),/stale/);a.ok(!s.can('chat'));
  const fresh=open();
  a.ok(!fresh.can('csv'));a.ok(fresh.can('chat'));
  const pending=fresh.modules.plan([]);
  fresh.choose('personal','editor',true);
  a.throws(()=>pending.apply(true),/stale/);
  a.ok(open().can('chat'));a.ok(!open().can('alerts'));
});
test('Old reviews cannot overwrite a later choice or restore an old permission',()=>{
  const {s,open,tab}=setup();
  const pending=s.modules.plan(['alerts']);
  const other=open();
  other.modules.plan(['chat']).apply(true);
  a.ok(!s.can('csv'));
  a.throws(()=>pending.apply(true),/stale/);
  a.ok(open().can('chat'));
  const current=open();
  tab.removeItem(work);
  a.ok(!current.can('chat'));a.ok(!current.modules.current());
});
test('Preferences stay in this tab and profile. Switching and restoring leaves stored data intact',()=>{
  const {open,s,tab,disk}=setup();
  s.storage.setItem(prefix+'tasks','sample');
  const original=[...disk.data];
  s.modules.plan([]).apply(true);
  open().choose('personal','editor',true);
  a.ok(open().can('chat'));open().modules.plan(['chat']).apply(true);
  open().choose('work','editor',true);
  a.ok(!open().can('chat'));a.ok(!open().can('csv'));
  const newTab=store();newTab.setItem(Profiles.key,'work:editor');
  a.ok(Profiles.open(newTab,disk).can('csv'));
  a.equal(tab.data.size,3);a.deepEqual([...disk.data],original);
});
test('Broken preferences close each optional action without touching tasks and need confirmed recovery',()=>{
  for(const raw of ['','{}','null','x'.repeat(257),'{"version":1,"profile":"personal","enabled":["chat"]}',
    '{"version":2,"profile":"work","enabled":["chat"]}','{"version":1,"profile":"work","enabled":["chat"],"other":true}',
    '{"version":1,"profile":"work","enabled":["alerts","alerts"]}','{"version":1,"profile":"work","enabled":["edit"]}']){
    const {open,tab}=setup();
    tab.setItem(work,raw);
    const p=open();a.equal(p.modules.problem,'invalid');
    for(const op of options)a.ok(!p.can(op));
    a.ok(p.can('backup'));p.storage.setItem(prefix+'tasks','test');
    a.equal(tab.getItem(work),raw);
    p.modules.plan([]).apply(true);
    const next=open();
    a.equal(next.modules.problem,'');a.equal(next.storage.getItem(prefix+'tasks'),'test');
    a.ok(!next.can('chat'));
  }
});
test('Blocked preference reads, quota errors and discarded writes never report successful changes',()=>{
  const {tab,s,open}=setup();
  const fn=tab.getItem;
  tab.getItem=k=>{if(k===work)throw Error('blocked');return fn(k)};
  const blocked=open();
  a.ok(!s.can('chat'));a.ok(!blocked.can('chat'));
  a.equal(blocked.modules.problem,'unavailable');
  a.ok(blocked.can('edit'));a.throws(()=>blocked.modules.plan([]));
  tab.getItem=fn;
  for(const fail of [()=>{},()=>{throw Error('quota')}]){
    tab.setItem=fail;
    a.throws(()=>open().modules.plan([]).apply(true),/storage/);
    a.ok(open().can('chat'));a.equal(tab.getItem(work),null);
  }
});
test('The storage adapter rechecks pack and memory writes when controls are disabled or stale',()=>{
  const {s,open}=setup();
  const slots=['packs','memory.live.tr','memory.practice.en'].map(x=>prefix+x);
  for(const k of slots)s.storage.setItem(k,'keep');
  s.modules.plan(['csv']).apply(true);
  for(const ctx of [s,open()])for(const k of slots){
    a.throws(()=>ctx.storage.setItem(k,'replace'),/readonly/);
    a.throws(()=>ctx.storage.removeItem(k),/readonly/);
    a.equal(ctx.storage.getItem(k),'keep');
  }
  open().modules.plan(['extensions']).apply(true);
  open().storage.removeItem(slots[0]);a.equal(open().storage.getItem(slots[0]),null);
  a.throws(()=>open().storage.setItem(slots[1],'change'));
});
test('Module demo is self-contained, has valid content hashes and cannot contact the API',async t=>{
  const {buildModules}=await import('../checks/build-pilot.mjs');
  const html=await buildModules();
  a.equal(html,await buildModules());a.match(html,/MIT License/);a.match(html,/connect-src 'none'/);
  a.doesNotMatch(html,/localStorage|sessionStorage|getUserMedia|requestPermission|fetch\(|<script src=|<link rel="stylesheet"/);
  const fields=[...html.matchAll(/<(script|style)>([\s\S]*?)<\/\1>/g)];
  a.equal(fields.length,4);
  for(const [,,text] of fields)a.ok(html.includes("'sha256-"+createHash('sha256').update(text).digest('base64')+"'"));
  const {makeServer}=await import('../server.mjs');
  const srv=makeServer();srv.listen(0,'127.0.0.1');await once(srv,'listening');t.after(()=>srv.close());
  for(const name of ['modules-demo.html','modules-demo.js','modules-demo.css','module-panel.js','modules.js','modules.css']){
    const r=await fetch('http://127.0.0.1:'+srv.address().port+'/'+name);
    a.equal(r.status,200,name);
    await r.text();
    if(name.endsWith('.html')){
      a.match(r.headers.get('content-security-policy'),/connect-src 'none'/);
      a.match(r.headers.get('permissions-policy'),/microphone=\(\)/);
    }
  }
});
