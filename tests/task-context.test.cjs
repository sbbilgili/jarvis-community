const test=require('node:test'),assert=require('node:assert/strict');
const {webcrypto:crypto}=require('node:crypto');
const profiles=require('../web/profiles.js'),context=require('../web/task-context.js');
const password='synthetic-example-110';
const sample={task:'Alan planı',note:'Ölçüm · 12',reminder:'Kontrol · 10:30'};
const locks={request:(_key,_options,write)=>write()};
function db(){
  const map=new Map(),events=[];
  return {events,map,getItem:k=>map.get(k)??null,
    setItem(k,v){events.push('set');map.set(k,v)},removeItem(k){events.push('remove');map.delete(k)}};
}
function open(local=db(),id='personal:editor',opts={}){
  const tab=db();tab.map.set(profiles.key,id);
  const session=profiles.open(tab,local);
  return {local,session,ctrl:context.create({session,locks,crypto,...opts})};
}
test('File permission, invented tickets, unapproved, edited and cancelled previews do not write',async()=>{
  const {ctrl,local}=open();
  assert.throws(()=>ctrl.preview('file',sample));
  const ticket=ctrl.preview('save',sample);
  for(const t of [null,{...ticket},{read:true}])await assert.rejects(ctrl.confirm(t,true,password));
  await assert.rejects(ctrl.confirm(ticket,false,password));
  await assert.rejects(ctrl.confirm(ticket,true,password));
  const old=ctrl.preview('save',sample),next=ctrl.preview('save',{...sample,note:'yeni'});
  await assert.rejects(ctrl.confirm(old,true,password));
  ctrl.cancel();await assert.rejects(ctrl.confirm(next,true,password));
  assert.equal(local.events.length,0);
});
test('Simultaneous approvals commit once, encrypted recall, correction, forget once and original records unchanged',async()=>{
  const {ctrl,local}=open();
  local.map.set('jarvis.community.v1.tasks','original');
  const ticket=ctrl.preview('save',sample);
  const pair=await Promise.allSettled([ctrl.confirm(ticket,true,password),ctrl.confirm(ticket,true,password)]);
  assert.deepEqual(pair.map(r=>r.status),['fulfilled','rejected']);
  assert.deepEqual(local.events,['set']);
  const raw=local.map.get(context.slot);assert.match(raw,/^v1\./);assert.ok(!raw.includes(sample.task));
  const other=open(local).ctrl;
  assert.throws(()=>other.preview('forget'),/changed/);
  assert.throws(()=>other.preview('save',sample),/changed/);
  await assert.rejects(other.recall('wrong-password-110'));
  assert.deepEqual(await other.recall(password),sample);
  const fixed={...sample,task:'Yeni plan',note:'Yeni not',reminder:'Cuma'};
  const change=other.preview('save',fixed);
  await other.confirm(change,true,password);
  await assert.rejects(other.confirm(change,true,password));
  assert.deepEqual(await other.recall(password),fixed);
  const erase=other.preview('forget');
  await other.confirm(erase,true);
  await assert.rejects(other.confirm(erase,true));
  await assert.rejects(open(local).ctrl.recall(password),/empty/);
  assert.deepEqual(local.events,['set','set','remove']);
  assert.deepEqual([...local.map],[['jarvis.community.v1.tasks','original']]);
});
test('Personal and work use distinct authenticated slots even with the same passphrase',async()=>{
  const {ctrl,local}=open(),work=open(local,'work:editor').ctrl;
  await ctrl.confirm(ctrl.preview('save',sample),true,password);
  assert.notEqual(ctrl.key,work.key);assert.equal(work.exists(),false);
  local.map.set(work.key,local.map.get(ctrl.key));
  await assert.rejects(work.recall(password),/unlock/);
  assert.deepEqual(await ctrl.recall(password),sample);
});
test('Viewer, module revocation and retired profile fail closed',async()=>{
  const {ctrl,session,local}=open();
  assert.throws(()=>open(local,'personal:viewer').ctrl.preview('save',sample));
  const t=ctrl.preview('save',sample);
  session.modules.plan(['extensions']).apply(true);
  await assert.rejects(ctrl.confirm(t,true,password));
  const p=open(local),next=p.ctrl.preview('save',sample);
  p.session.choose('work','editor',true);
  await assert.rejects(p.ctrl.confirm(next,true,password));
  assert.deepEqual(local.events,[]);
});
test('Queued write rechecks cancellation, profile, content, permission, age and concurrent storage',async()=>{
  for(const kind of ['close','profile','content','module','time','other']){
    let now=0,fresh=true;
    const {ctrl,local,session}=open(db(),'personal:editor',{clock:()=>now,fresh:()=>fresh,locks:{
      request(key,opts,write){
        if(kind==='close')ctrl.close();
        if(kind==='profile')session.choose('work','editor',true);
        if(kind==='content')fresh=false;
        if(kind==='module')session.modules.plan([]).apply(true);
        if(kind==='time')now=60000;
        if(kind==='other')local.map.set(key,'newer');
        return write();
      }
    }});
    await assert.rejects(ctrl.confirm(ctrl.preview('save',sample),true,password));
    assert.deepEqual(local.events,[]);
    if(kind==='other')assert.equal(local.map.get(ctrl.key),'newer');
  }
});
test('No lock manager or invalid input never falls back to unprotected writes',async()=>{
  const {ctrl,local}=open(db(),'personal:editor',{locks:null});
  for(const data of [{...sample,path:'a.txt'},{...sample,note:'x'.repeat(501)},{task:'',note:'',reminder:''}])
    assert.throws(()=>ctrl.preview('save',data));
  await assert.rejects(ctrl.confirm(ctrl.preview('save',sample),true,password));
  assert.deepEqual(local.events,[]);
});
test('Stale correction and erase cannot overwrite a newer copy from another tab',async()=>{
  const {ctrl,local}=open();
  await ctrl.confirm(ctrl.preview('save',sample),true,password);
  const second=open(local).ctrl;
  await ctrl.recall(password);await second.recall(password);
  const deletion=ctrl.preview('forget');
  const updated={...sample,note:'Yeni kayıt'};
  await second.confirm(second.preview('save',updated),true,password);
  await assert.rejects(ctrl.confirm(deletion,true));
  assert.throws(()=>ctrl.preview('save',{...sample,note:'Eski kayıt'}));
  assert.deepEqual(await ctrl.recall(password),updated);
  assert.deepEqual(local.events,['set','set']);
});
