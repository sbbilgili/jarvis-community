const test=require('node:test'),a=require('node:assert/strict');
const {create}=require('../web/bulb-lab.js');
const request=(g,n=30)=>g.approve(g.preview(n),true);
const levels=g=>g.view().bulbs.map(b=>b.level);
const effects=g=>g.view().bulbs.map(b=>b.effects);
function setup(id='A'){const g=create();g.select(id);return g}
test('same room label never selects a device',()=>{
 const g=create();a.equal(g.view().bulbs[0].room,g.view().bulbs[1].room);
 for(const id of ['Çalışma odası','a',null,'','Giriş katı','C']){
  a.equal(g.select(id),false);a.equal(g.preview(30),null);
 }
 a.deepEqual(effects(g),[0,0]);
});
for(const id of ['A','B']){
 const other=id==='A'?'B':'A';
 test(id+' one grant, one receiver, distinct result stages',()=>{
  const g=setup(id),p=g.preview(30);
  a.ok(Object.isFrozen(p));a.equal(g.approve({...p},true),null);
  const t=g.approve(p,true);
  a.equal(g.approve(p,true),null);a.equal(g.apply(t),false);
  a.equal(g.deliver(t,other),'blocked');
  a.equal(g.deliver(t,id),'accepted');
  a.deepEqual(effects(g),[0,0]);a.equal(g.view().command.reported,null);
  a.equal(g.report(t,id,30),false);
  a.ok(g.apply(t));a.equal(g.view().command.phase,'applied');
  a.deepEqual(levels(g),id==='A'?[30,80]:[60,30]);
  a.equal(g.report(t,other,30),false);a.ok(g.report(t,id,30));
  a.equal(g.view().command.phase,'matched');a.equal(g.view().command.physicalVerified,false);
 });
 for(const delay of [0,9,10,11,600])test(id+' offline reconnect after '+delay,()=>{
  const g=setup(id);g.online(id,false);const t=request(g);
  a.equal(g.deliver(t,id),'queued');g.advance(delay);
  g.online(other,true);a.deepEqual(effects(g),[0,0]);g.online(id,true);
  a.equal(g.view().command.phase,delay<10?'accepted':'expired');
  a.equal(g.apply(t),delay<10);
  for(let i=0;i<5;i++){g.online(id,false);g.online(id,true);a.equal(g.apply(t),false)}
  a.equal(effects(g).reduce((x,y)=>x+y),delay<10?1:0);
 });
 test(id+' repeats before and after effect, including reconstructed envelope',()=>{
  const g=setup(id),t=request(g);a.equal(g.deliver({...t},id),'accepted');
  for(let n=0;n<100;n++)a.equal(g.deliver({...t},id),'duplicate');
  a.ok(g.apply(t));
  for(let n=0;n<100;n++){a.equal(g.deliver(t,id),'duplicate');a.equal(g.apply(t),false)}
  a.ok(g.report(t,id,30));a.equal(g.report(t,id,40),false);
  a.equal(g.view().bulbs.find(b=>b.id===id).effects,1);
 });
 test(id+' conflicting telemetry is final for this request',()=>{
  const g=setup(id),t=request(g);g.deliver(t,id);g.apply(t);
  a.ok(g.report(t,id,65));const c=g.view().command;
  a.equal(c.level,30);a.equal(c.reported,65);a.equal(c.phase,'mismatch');
  a.equal(g.report(t,id,30),false);a.equal(g.apply(t),false);
  const next=request(g,45);a.equal(g.deliver(t,id),'blocked');g.deliver(next,id);g.apply(next);
  a.equal(g.report(t,id,45),false);a.ok(g.report(next,id,45));
 });
 for(const phase of ['preview','queued','accepted','applied'])test(id+' revoke at '+phase,()=>{
  const g=setup(id),p=g.preview(30);let t;
  if(phase!=='preview')t=g.approve(p,true);
  if(['accepted','applied'].includes(phase))g.deliver(t,id);
  if(phase==='applied')g.apply(t);
  const before=effects(g);g.revoke(id);a.equal(g.online(id,true),false);
  a.equal(g.approve(p,true),null);a.equal(g.deliver(t,id),'blocked');a.equal(g.apply(t),false);
  a.equal(g.report(t,id,30),false);a.equal(g.preview(30),null);a.deepEqual(effects(g),before);
  g.select(other);a.ok(request(g));
 });
}
for(const level of [0,-1,101,30.5,NaN,Infinity,'30',null,true])test('invalid brightness '+level,()=>{
 const g=setup();a.equal(g.preview(level),null);const t=request(g);g.deliver(t,'A');g.apply(t);
 a.equal(g.report(t,'A',level),false);a.equal(g.view().command.reported,null);
});
test('strict consent and preview expiry',()=>{
 const g=setup();for(const v of [false,1,'yes',undefined]){
  const p=g.preview(1);a.equal(g.approve(p,v),null);a.equal(g.approve(p,true),null);
 }
 const p=g.preview(100);g.advance(10);a.equal(g.approve(p,true),null);a.deepEqual(effects(g),[0,0]);
});
test('changed target invalidates preview and queued command',()=>{
 const g=setup(),p=g.preview(30);g.select('B');g.select('A');a.equal(g.approve(p,true),null);
 g.online('A',false);const t=request(g);g.select('B');g.online('A',true);
 a.equal(g.deliver(t,'A'),'blocked');a.deepEqual(effects(g),[0,0]);
});
test('altered packet and other hub cannot reuse a permit',()=>{
 const g=setup(),t=request(g),h=setup();request(h);
 for(const change of [{id:5},{level:90},{bulb:'B'},{actor:'other'},{action:'power'},{protocol:2},{expires:90},{permit:{}},{extra:1}]){
  a.equal(g.deliver({...t,...change},'A'),'blocked');
 }
 a.equal(h.deliver(t,'A'),'blocked');a.deepEqual(effects(g),[0,0]);
});
for(const cause of ['stop','expiry','disconnect'])test(cause+' between acceptance and application',()=>{
 const g=setup(),t=request(g);g.deliver(t,'A');
 if(cause==='stop')g.stop();else if(cause==='expiry')g.advance(10);else g.online('A',false);
 g.online('A',true);a.equal(g.apply(t),false);a.deepEqual(effects(g),[0,0]);
});
test('lost telemetry never becomes a verified effect or a second execution',()=>{
 const g=setup(),t=request(g);g.deliver(t,'A');g.apply(t);
 a.equal(g.advance(-2),false);g.advance(10);
 a.equal(g.view().command.phase,'uncertain');a.equal(g.report(t,'A',30),false);
 a.equal(g.deliver(t,'A'),'duplicate');a.deepEqual(effects(g),[1,0]);
});
