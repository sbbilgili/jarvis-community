const test=require('node:test'),a=require('node:assert/strict');
const {create}=require('../web/scene-hub.js');
const row=(g,id)=>g.view().rows.find(b=>b.id===id);
const sends=g=>g.view().rows.map(b=>b.sends);
const tick=(g,n=4)=>{for(let i=0;i<n;i++)g.tick()};
const run=g=>{const p=g.preview();a.ok(p);a.ok(g.approve(p,true));return p};
for(const scene of ['reading','cinema']){
 test(scene+' only supported actions and stable scope',()=>{
  const g=create(scene),p=g.preview();
  a.deepEqual(p.items.map(x=>x.id+'/'+x.action),['A/color','B/brightness','A/transition']);
  a.equal(new Set(p.items.map(x=>x.key)).size,3);
  for(const x of p.items){a.ok(row(g,x.id).product.capabilities.includes(x.action));a.ok(Object.isFrozen(x))}
  a.ok(Object.isFrozen(p.items));a.ok(Object.isFrozen(p));
  a.equal(g.approve({...p},true),false);a.equal(g.approve(p,true),true);
  a.equal(g.view().outcome,'running');a.equal(g.view().complete,1);
  tick(g);a.equal(g.view().outcome,'complete');a.equal(g.view().physicalVerified,false);
  a.deepEqual(g.view().rows.map(x=>x.level),scene==='reading'?[70,70]:[20,20]);
  a.equal(row(g,'B').color,null);a.equal(row(g,'A').color,scene==='reading'?'#FFE1AB':'#8899FF');
  a.deepEqual(sends(g),[2,1]);a.equal(g.preview(),null);
 });
 for(const id of ['A','B']){
  const other=id==='A'?'B':'A';
  test(scene+' offline '+id+' recovers missing actions only',()=>{
   const g=create(scene);g.online(id,false);
   const p=run(g);a.ok(p.items.every(x=>x.id===other));tick(g);
   a.equal(g.view().outcome,'partial');a.equal(g.view().complete,1);
   a.equal(row(g,id).sends,0);a.equal(row(g,id).status,'offline');
   const done=row(g,other);
   for(let n=0;n<100;n++)a.equal(g.approve(p,true),false);
   a.equal(g.view().duplicates,100);a.equal(g.preview(),null);
   g.online(id,true);tick(g);a.equal(row(g,id).sends,0);a.equal(g.approve(p,true),false);
   const q=g.preview();a.ok(q.items.every(x=>x.id===id));
   a.ok(g.approve(q,true));tick(g);a.deepEqual(row(g,other),done);
   a.equal(g.view().outcome,'complete');a.deepEqual(sends(g),[2,1]);
  });
  test(scene+' takeover of '+id+' survives reconnect and recovery',()=>{
   const g=create(scene);g.online(other,false);const p=run(g);tick(g);
   g.takeover(id);g.online(id,false);g.online(id,true);g.online(other,true);
   const before=row(g,id),q=run(g);
   a.ok(q.items.every(x=>x.id===other));tick(g);
   a.equal(g.approve(p,true),false);a.equal(g.approve(q,true),false);
   a.deepEqual(before,row(g,id));a.equal(before.level,75);
   a.equal(before.status,'manual');a.equal(g.view().outcome,'partial');
   a.equal(g.preview(),null);
  });
  for(const reason of ['manual','revoke','offline'])test(scene+' '+id+' '+reason+' during preview invalidates permission',()=>{
    const g=create(scene),old=g.preview();
    if(reason==='manual')g.takeover(id);
    if(reason==='revoke')g.revoke(id);
    if(reason==='offline')g.online(id,false);
    a.equal(g.approve(old,true),false);a.deepEqual(sends(g),[0,0]);
    const q=run(g);a.ok(q.items.every(x=>x.id===other));tick(g);
    a.equal(row(g,id).sends,0);a.equal(g.view().complete,1);
  });
 }
}
for(const cause of ['manual','offline','stop','revoke'])for(const n of [0,1,2,3]){
 test(cause+' during transition step '+n,()=>{
  const g=create('cinema'),p=run(g);tick(g,n);
  const before=row(g,'A').level,done=row(g,'B');
  if(cause==='manual')g.takeover('A');
  if(cause==='offline'){g.online('A',false);g.online('A',true)}
  if(cause==='stop')g.stop();
  if(cause==='revoke')g.revoke('A');
  tick(g,15);a.equal(g.approve(p,true),false);
  a.equal(row(g,'A').level,cause==='manual'?75:before);a.equal(g.view().outcome,'partial');
  if(['manual','revoke'].includes(cause))a.equal(g.preview(),null);
  else{
   const q=run(g);a.deepEqual(q.items.map(x=>x.key),['cinema/A/transition']);tick(g);
   a.equal(g.view().outcome,'complete');
   a.equal(g.view().tasks.find(x=>x.action==='color').sends,1);
  }
  a.deepEqual(row(g,'B'),done);
 });
}
test('other target reconnect cannot join previously approved scope',()=>{
 const g=create();g.online('B',false);const p=g.preview();g.online('B',true);
 g.approve(p,true);tick(g);a.equal(row(g,'B').sends,0);
 a.deepEqual(g.preview().items.map(x=>x.id),['B']);
});
test('only user-controlled device is excluded while other transition finishes',()=>{
 const g=create(),p=run(g);tick(g,2);g.takeover('B',47);tick(g);
 a.equal(row(g,'A').status,'confirmed');a.equal(row(g,'B').level,47);
 a.equal(g.view().complete,1);a.equal(g.approve(p,true),false);a.equal(g.preview(),null);
});
test('both offline gives no approval or effect',()=>{
 const g=create();g.online('A',false);g.online('B',false);
 a.equal(g.preview(),null);a.equal(g.view().outcome,'none');a.deepEqual(sends(g),[0,0]);
});
test('refused, expired, stopped or foreign plan cannot execute',()=>{
 const g=create();a.equal(g.approve(create().preview(),true),false);
 const p=g.preview();a.equal(g.approve(p,1),false);a.equal(g.approve(p,true),false);
 const q=g.preview();tick(g,10);a.equal(g.approve(q,true),false);
 const z=g.preview();g.stop();a.equal(g.approve(z,true),false);a.deepEqual(sends(g),[0,0]);
});
test('duplicate in flight and after completion never reaches receivers',()=>{
 const g=create(),p=run(g);
 for(let i=0;i<5;i++){
  for(let k=0;k<100;k++)a.equal(g.approve(p,true),false);
  a.equal(g.preview(),null);g.tick();
 }
 a.equal(g.view().duplicates,500);a.deepEqual(sends(g),[2,1]);
 a.deepEqual(g.view().rows.map(x=>x.effects),[2,1]);
});
test('unknown inputs do not add targets or commands',()=>{
 a.throws(()=>create('__proto__'));const g=create();
 a.equal(g.takeover('B',101),false);a.equal(g.online('unknown',false),false);
 a.equal(g.revoke('C'),false);a.equal(g.takeover('A',0),false);
 const v=g.view();v.rows[0].level=25;v.tasks[0].state='confirmed';
 a.equal(g.preview().items.length,3);a.equal(row(g,'A').level,60);
});
