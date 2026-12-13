const test=require('node:test');
const a=require('node:assert/strict');
const P=require('../web/profiles.js');
const B=require('../web/backup.js');
const C=require('../web/commands.js');
const store=require('../web/pack-store.js');
const R=require('../web/extensions.js');
const fs=require('node:fs');
const path=require('node:path');
const tasks='jarvis.community.v1.tasks',packs=store.key,mem='jarvis.community.v1.memory.practice.tr';
function db(){
  const data=new Map();
  return {data,getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
}
function selected(shared,id,mode='editor'){
  const tab=db();tab.setItem(P.key,id+':'+mode);
  return P.open(tab,shared);
}
test('A first visit opens the unchanged personal keys without migration or writes',()=>{
  const tab=db(),local=db();local.setItem(tasks,'old');
  const p=P.open(tab,local);
  a.equal(p.id,'personal');a.equal(p.mode,'editor');
  for(const k of [tasks,packs,mem])a.equal(p.storage.keyFor(k),k);
  a.equal(p.storage.getItem(tasks),'old');
  a.deepEqual([...local.data],[[tasks,'old']]);a.equal(tab.data.size,0);
});
test('The two profiles have disjoint keys for tasks, pack history and every memory slot',()=>{
  const shared=db(),x=selected(shared,'personal'),y=selected(shared,'work');
  const keys=[tasks,packs];
  for(const mode of ['live','practice'])for(const lang of ['en','tr'])
    keys.push('jarvis.community.v1.memory.'+mode+'.'+lang);
  for(const k of keys){
    x.storage.setItem(k,'personal value');a.equal(y.storage.getItem(k),null);
    y.storage.setItem(k,'work value');a.equal(x.storage.getItem(k),'personal value');
    a.notEqual(x.storage.keyFor(k),y.storage.keyFor(k));
  }
  a.equal(shared.data.size,2*keys.length);
  y.storage.removeItem(packs);a.equal(x.storage.getItem(packs),'personal value');
});
test('The adapter rejects unrecognized and already-prefixed storage keys',()=>{
  const shared=db(),p=selected(shared,'work');
  for(const k of ['jarvis.community.v1.work.tasks','../tasks','tasks','jarvis.community.v1.memory.sample.tr',
    P.key,'__proto__','',null,{},['jarvis.community.v1.tasks']]){
    a.throws(()=>p.storage.getItem(k));a.throws(()=>p.storage.setItem(k,'x'));a.throws(()=>p.storage.removeItem(k));
  }
  a.equal(shared.data.size,0);
});
test('Read only sessions reject writes and deletes even when the UI is bypassed',()=>{
  for(const id of ['work','personal']){
    const local=db(),p=selected(local,id),v=selected(local,id,'viewer');
    for(const k of [tasks,packs,mem,'jarvis.community.lang']){
      p.storage.setItem(k,'original');
      a.throws(()=>v.storage.setItem(k,'changed'),/readonly/);a.throws(()=>v.storage.removeItem(k),/readonly/);
      a.equal(v.storage.getItem(k),'original');
    }
    for(const op of ['edit','backup','extensions','chat','unknown'])a.ok(!v.can(op));
    a.ok(v.can('read'));a.ok(!p.can('unknown'));
  }
});
test('Switching requires explicit confirmation and rejects invalid choices',()=>{
  const tab=db(),p=P.open(tab,db());
  for(const args of [['work','editor'],['work','viewer','yes'],['admin','editor',true],
    ['work','admin',true],['work:viewer','editor',true],[['work'],'editor',true]]){
    a.throws(()=>p.choose(...args));
  }
  a.equal(tab.data.size,0);p.choose('work','viewer',true);
  a.equal(tab.getItem(P.key),'work:viewer');
  const again=P.open(tab,db());a.equal(again.id,'work');a.equal(again.mode,'viewer');
  a.throws(()=>again.choose('work','editor'));
});
test('A completed switch invalidates every handle, including pending writes to the former profile',()=>{
  const tab=db(),shared=db(),s=P.open(tab,shared);
  const old=store.open(s.storage);
  const pack=R.withPack(fs.readFileSync(path.join(__dirname,'../examples/workload.json'),'utf8'));
  const plan=old.plan({kind:'add',pack,save:true});
  s.choose('work','editor',true);
  a.ok(!s.current());a.ok(!s.can('edit'));a.throws(()=>s.storage.getItem(tasks));
  a.throws(()=>s.storage.setItem(tasks,'stale'));a.throws(()=>s.choose('personal','editor',true));
  a.throws(()=>plan.commit());a.equal(shared.data.size,0);
  const next=P.open(tab,shared);a.equal(next.id,'work');a.equal(next.storage.getItem(packs),null);
});
test('Switches in another tab have no effect on this tab',()=>{
  const local=db(),t1=db(),t2=db();const x=P.open(t1,local),y=P.open(t2,local);
  y.choose('work','viewer',true);a.ok(x.current());x.storage.setItem(tasks,'old');
  a.equal(P.open(t2,local).storage.getItem(tasks),null);a.equal(t1.data.size,0);
});
test('Invalid tab settings do not expose personal data and require explicit recovery',()=>{
  const tab=db(),shared=db();shared.setItem(tasks,'private');
  for(const value of ['','corrupt','work:admin','personal:editor:other','personal:editor\n']){
    tab.setItem(P.key,value);const p=P.open(tab,shared);
    a.ok(p.problem);a.ok(!p.can('read'));a.throws(()=>p.storage.getItem(tasks));
    a.throws(()=>p.storage.setItem(tasks,'overwritten'));a.throws(()=>p.choose('personal','editor'));
    p.choose('work','viewer',true);a.equal(tab.getItem(P.key),'work:viewer');
  }
  a.equal(shared.getItem(tasks),'private');
});
test('A failed or ignored session write cannot report a successful switch',()=>{
  for(const fn of [()=>{throw Error('quota')},()=>{}]){
    const tab=db();tab.setItem=fn;const p=P.open(tab,db());
    a.throws(()=>p.choose('work','editor',true),/storage/);a.ok(p.current());
  }
  const closed=P.open({getItem(){throw Error('denied')}},db());
  a.ok(closed.problem);a.ok(!closed.can('edit'));a.throws(()=>closed.storage.getItem(tasks));
  a.throws(()=>closed.choose('personal','editor',true));
});
test('Personal v1 and work v2 backups restore only to their matching destinations',()=>{
  const state=C.initial();
  const saved=C.apply(state,C.preview(state,{kind:'add',title:'Workshop'})).state;
  const personal=B.encode(saved,100),work=B.encode(saved,100,'work');
  a.equal(JSON.parse(personal).version,1);a.equal(JSON.parse(work).version,2);
  a.equal(JSON.parse(work).profile,'work');
  a.throws(()=>B.preview(state,work),/profile/);a.throws(()=>B.preview(state,personal,'work'),/profile/);
  a.equal(B.preview(state,work,'work').apply(state).tasks[0].title,'Workshop');
  a.equal(B.preview(state,personal,'personal').apply(state).tasks[0].title,'Workshop');
  a.throws(()=>B.preview(state,work,'other'));a.throws(()=>B.encode(state,100,'other'));
  a.throws(()=>B.preview(state,work.replace('"work"','"personal"'),'work'));
  a.throws(()=>B.preview(state,JSON.stringify({...JSON.parse(personal),profile:'work'}),'work'));
});
test('Encrypted records are bound to their workspace while legacy personal saves still open',async()=>{
  const M=require('../web/chat-memory.js');
  const shared=db(),personal=selected(shared,'personal'),work=selected(shared,'work');
  const options={language:'tr',mode:'practice',crypto:require('node:crypto').webcrypto};
  const password='isolated test example',turns=[{question:'Example',answer:'Sample'}];
  const legacy=M.create({...options,storage:shared});
  await legacy.save({password,turns,expected:null});
  const x=M.create({...options,storage:personal.storage}),y=M.create({...options,storage:work.storage});
  const expected=x.inspect();
  a.deepEqual(await x.open({password,expected}),turns);a.equal(y.inspect(),null);
  shared.setItem(work.storage.keyFor(mem),expected);
  await a.rejects(y.open({password,expected}),/unlock/);
  await y.save({password,turns,expected,replace:true});
  a.notEqual(y.inspect(),expected);a.equal(legacy.inspect(),expected);
  a.deepEqual(await y.open({password,expected:y.inspect()}),turns);
});
