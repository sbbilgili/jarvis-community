const test=require('node:test');
const a=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const R=require('../web/extensions.js');
const {open,key}=require('../web/pack-store.js');
const read=name=>readFileSync(join(__dirname,'../examples',name+'.json'),'utf8');
const raw=read('workload'),work=R.withPack(raw),day=R.withPack(read('day-review'));
const revision=n=>R.withPack(raw.replace('My workload','Trend '+n));
function memory(start=null){
  const m=new Map([['tasks','private']]);
  if(start!==null)m.set(key,start);
  return {m,getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};
}
const install=(pack=work,save=true)=>({kind:'add',pack,save});
const change=(s,...actions)=>actions.forEach(x=>s.plan(x).commit());
const action=(kind,id='workload')=>({kind,id});
const replace=pack=>({kind:'replace',pack});
const active=s=>s.current.packs().map(x=>x.id);

test('Nothing is stored until an explicit choice, even during preview',()=>{
  const db=memory(),s=open(db);s.plan(install());
  a.equal(db.getItem(key),null);a.deepEqual(active(s),[]);
  change(s,{kind:'add',pack:work},install(day,true));
  a.deepEqual(active(s),['workload','day-review']);
  const raw=db.getItem(key);a.doesNotMatch(raw,/workload|private/);
  a.deepEqual(active(open(db)),['day-review']);
  change(s,action('pin'));a.deepEqual(active(open(db)),['workload','day-review']);
  a.equal(db.getItem('tasks'),'private');
});
test('A saved pack can sleep through reload, resume and be forgotten independently',()=>{
  const db=memory(),s=open(db);change(s,install(),install(day),action('disable'));
  const after=open(db);a.deepEqual(active(after),['day-review']);
  a.equal(after.items[0].enabled,false);change(after,action('resume'));
  a.deepEqual(active(open(db)),['workload','day-review']);
  change(after,action('forget'));a.deepEqual(active(open(db)),['day-review']);
  a.doesNotMatch(db.getItem(key),/workload/);
  change(after,action('forget','day-review'));a.equal(db.getItem(key),null);
  a.deepEqual([...db.m],[['tasks','private']]);
});
test('One previous version survives restart and rollback can be reversed',()=>{
  const db=memory(),s=open(db);change(s,install(),replace(revision(1)),replace(revision(2)),replace(revision(2)));
  a.doesNotMatch(db.getItem(key),/My workload/);
  const after=open(db);a.equal(after.current.matchId('Trend 2'),'workload');
  change(after,action('rollback'));a.equal(open(db).current.matchId('Trend 1'),'workload');
  change(after,action('rollback'));a.equal(open(db).current.matchId('Trend 2'),'workload');
  change(after,action('forget'));a.equal(db.getItem(key),null);
});
test('Disabled versions never come back through a replacement or rollback',()=>{
  const db=memory(),s=open(db);change(s,install(),action('disable'),replace(revision(3)));
  a.deepEqual(active(open(db)),[]);change(s,action('rollback'));
  const again=open(db);a.deepEqual(active(again),[]);change(again,action('resume'));
  a.equal(again.current.matchId('My workload'),'workload');
});
test('Reactivating or rolling back to a colliding phrase fails without partial edits',()=>{
  for(const kind of ['resume','rollback']){
    const db=memory(),s=open(db),alt=R.withPack(read('day-review').replace('Daily review','My workload'));
    change(s,install(),kind==='resume'?action('disable'):replace(revision(1)),install(alt));
    const before=db.getItem(key);a.throws(()=>s.plan(action(kind)),/conflict/);
    a.equal(s.current.matchId('My workload'),'day-review');a.equal(db.getItem(key),before);
  }
});
test('A temporary trial never silently puts an older version on disk',()=>{
  const db=memory(),s=open(db);change(s,install(work,false),{...replace(revision(2)),save:true});
  a.doesNotMatch(db.getItem(key),/My workload/);a.throws(()=>s.plan(action('rollback')));
  a.equal(open(db).current.matchId('Trend 2'),'workload');
});
test('Reject malformed, oversized and incompatible records without overwriting them',()=>{
  const db=memory();change(open(db),install(),install(day));
  const good=JSON.parse(db.getItem(key));
  const damaged=[null,{...good,version:2},{...good,extra:true}, {...good,items:[...good.items,...good.items]},
    {...good,items:[{...good.items[0],enabled:'true'}]},
    {...good,items:[{...good.items[0],previous:good.items[1].pack}]},
    {...good,items:[good.items[0],{...good.items[1],pack:{}}]}];
  for(const str of ['{',' '.repeat(900000)+JSON.stringify(good),...damaged.map(x=>JSON.stringify(x))]){
    const bad=memory(str),s=open(bad);
    a.equal(s.problem,'corrupt');a.deepEqual(active(s),[]);a.throws(()=>s.plan(install()));
    change(s,install(day,false));a.equal(bad.getItem(key),str);
    change(s,action('reset'));a.equal(bad.getItem(key),null);a.deepEqual(active(s),['day-review']);
    a.equal(bad.getItem('tasks'),'private');a.throws(()=>s.plan(action('reset')));
  }
});
test('Stale previews and edits from another tab cannot overwrite newer pack data',()=>{
  const db=memory(),a1=open(db),a2=open(db);
  const old=a1.plan(install()),remote=a2.plan(install(day));
  remote.commit();const keep=db.getItem(key);a.throws(()=>old.commit(),/stale/);
  a.equal(db.getItem(key),keep);a.deepEqual(active(a1),[]);
  a.throws(()=>remote.commit(),/stale/);
  const current=open(db);change(current,install(work,false));
  a.equal(current.invalidate(),false);
  change(a2,action('disable','day-review'));
  a.equal(current.invalidate(),true);a.equal(current.problem,'stale');
  a.deepEqual(active(current),['workload']);
});
test('A closed preview in the same session cannot replace a newer plan',()=>{
  const db=memory(),s=open(db);const old=s.plan(install());change(s,install(day,false));
  a.throws(()=>old.commit(),/stale/);a.equal(db.getItem(key),null);
});
test('Blocked access and quota failures leave tab-only use available',()=>{
  const fail=()=>{throw Error('blocked')};
  const denied=open({getItem:fail});a.equal(denied.problem,'unavailable');
  a.throws(()=>denied.plan(install()));change(denied,install(work,false));a.deepEqual(active(denied),['workload']);
  const db=memory(),s=open(db);change(s,install());const before=db.getItem(key);
  for(const write of [fail,()=>{}]){
    db.setItem=write;a.throws(()=>change(s,replace(revision(2))),/storage/);
    a.equal(s.current.matchId('My workload'),'workload');a.equal(db.getItem(key),before);
  }
  db.removeItem=fail;a.throws(()=>change(s,action('forget')),/storage/);
  a.equal(s.items.length,1);
});
test('Registry limits apply to saved records and active records separately',()=>{
  const db=memory(),s=open(db);
  const sample=n=>R.withPack(JSON.stringify({format:'jarvis-community-replies',version:1,
    commands:[{id:'item-'+n,tr:{title:'a',detail:'b',phrases:['Başlık '+n]},en:{title:'a',detail:'b',phrases:['Phrase '+n]}}]}));
  for(let n=0;n<6;n++)change(s,install(sample(n)));
  change(s,action('disable','item-1'));
  a.throws(()=>s.plan(install(sample(6))),/capacity/);
  change(s,install(sample(6),false));a.throws(()=>s.plan(action('resume','item-1')),/limit/);
  a.throws(()=>s.plan(install(sample(1),false)),/conflict/);
  a.equal(open(db).items.length,6);
});
test('Snapshots do not expose mutable persistent settings or accept untrusted pack objects',()=>{
  const db=memory(),s=open(db);change(s,install());
  const before=db.getItem(key);
  a.ok(Object.isFrozen(s.items));a.ok(Object.isFrozen(s.items[0]));
  for(const invalid of [install({packs(){return []}}),install(R),replace(day),action('bogus'),action('resume'),action('pin'),action('rollback')]){
    a.throws(()=>s.plan(invalid));
  }
  a.equal(db.getItem(key),before);
});
