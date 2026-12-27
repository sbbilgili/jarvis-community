const test=require('node:test'),a=require('node:assert/strict');
const {create,targets}=require('../web/client-lab.js');
const connect=(hub,id)=>hub.pair(hub.request(id),true);
for(const id of targets){
 test(id+' single-use confirmed pairing',()=>{
  const h=create(),old=h.request(id),q=h.request(id);
  a.equal(h.pair(old,true),null);
  a.equal(h.pair({...q},true),null);
  a.equal(h.pair(q,1),null);
  a.equal(h.pair(q,true),null);
  const p=h.request(id);h.advance(30);
  a.equal(h.pair(p,true),null);
  const r=h.request(id);h.revoke(id);a.equal(h.pair(r,true),null);
  const ok=h.request(id);a.ok(h.pair(ok,true));a.equal(h.pair(ok,true),null);
  a.equal(h.request(id),null);
 });
 test(id+' offline queue and missing acknowledgement',()=>{
  const c=connect(create(),id);
  c.disconnect();const packet=c.notify();
  for(let i=0;i<100;i++)a.equal(c.notify(),packet);
  a.equal(c.view().queued,1);a.equal(c.view().note,null);
  a.equal(c.receive(packet),'blocked');
  a.deepEqual(c.reconnect(),['shown']);
  for(let n=0;n<5;n++){
    c.disconnect();c.notify();a.deepEqual(c.reconnect(),['duplicate']);
    a.equal(c.retry(),'duplicate');a.deepEqual(c.reconnect(),[]);
  }
  a.equal(c.view().shown,1);a.equal(c.view().queued,0);
 });
 for(const delay of [0,9,10,11,10000])test(id+' delayed operation '+delay,()=>{
  const h=create(),c=connect(h,id);c.disconnect();
  const p=c.preview(),packet=c.authorize(p,true);
  a.equal(c.authorize(p,true),null);a.equal(c.preview(),null);
  c.notify();h.advance(delay);
  a.deepEqual(c.reconnect(),[delay>=10?'expired':'applied','shown']);
  a.equal(c.receive(packet),delay>=10?'expired':'duplicate');
  a.equal(c.view().actions,delay>=10?0:1);
  a.equal(c.view().shown,1);
 });
 test(id+' action consent separate and bounded',()=>{
  const h=create(),c=connect(h,id),p=c.preview();
  a.equal(c.authorize({...p},true),null);a.equal(c.authorize(p,false),null);
  a.equal(c.authorize(p,true),null);
  const late=c.preview();h.advance(10);a.equal(c.authorize(late,true),null);
  a.equal(c.view().actions,0);a.ok(c.authorize(c.preview(),true));a.equal(c.view().actions,1);
 });
 test(id+' revoke offline and explicitly pair again',()=>{
  const h=create(),c=connect(h,id);c.disconnect();
  const packet=c.notify(),op=c.authorize(c.preview(),true);
  h.revoke(id);
  a.equal(c.view(),null);a.equal(c.notify(),null);a.equal(c.reconnect(),null);
  const d=connect(h,id);
  for(const p of [packet,op])a.equal(d.receive(p),'blocked');
  a.deepEqual(d.reconnect(),[]);a.equal(d.view().note,null);a.equal(d.view().actions,0);
  d.notify();a.equal(d.view().shown,1);
  h.revoke(id);const e=connect(h,id);e.notify();a.equal(e.view().shown,0);
 });
 test(id+' user switch drops packets, plans and cached data',()=>{
  const h=create(),c=connect(h,id),packet=c.notify(),p=c.preview();
  c.disconnect();c.notify();h.switchUser();
  a.equal(c.view(),null);a.equal(c.authorize(p,true),null);
  const b=connect(h,id);a.equal(b.view().note,null);a.equal(b.receive(packet),'blocked');
  a.equal(b.authorize(p,true),null);b.notify();
  a.match(b.view().note.text,/Ankara/);a.doesNotMatch(JSON.stringify(b.view()),/İzmir/);
  h.switchUser();a.equal(b.view(),null);a.equal(c.view(),null);
  const back=connect(h,id);back.notify();a.equal(back.view().shown,0);
 });
 for(const other of targets.filter(t=>t!==id))test(id+' cannot route to '+other,()=>{
  const h=create(),c=connect(h,id),d=connect(h,other);
  const p=c.preview();a.equal(d.authorize(p,true),null);
  c.disconnect();
  for(const packet of [c.notify(),c.authorize(p,true),{},null])a.equal(d.receive(packet),'blocked');
  a.equal(d.view().note,null);a.equal(d.view().actions,0);
  d.notify();c.reconnect();a.equal(d.view().shown,1);a.equal(c.view().shown,1);
  h.revoke(id);a.ok(d.view());
 });
}
test('foreign hubs, profile change during pairing and clock rollback',()=>{
 const h=create(),g=create(),offer=h.request('desktop');
 a.equal(g.pair(offer,true),null);h.switchUser();a.equal(h.pair(offer,true),null);
 for(const t of [-1,Infinity,NaN,0.1,1000001])a.equal(h.advance(t),false);
 a.equal(h.state().time,0);a.equal(h.request('__proto__'),null);
 const x=connect(h,'device'),y=connect(g,'device');
 a.equal(x.receive(y.notify()),'blocked');
});
for(const id of targets)test(id+' new event survives retries of previous event',()=>{
 const h=create(),c=connect(h,id);
 const first=c.notify();c.disconnect();c.notify('01');c.notify('02');c.notify('02');
 a.equal(c.notify('03'),null);a.equal(c.view().queued,2);
 a.deepEqual(c.reconnect(),['duplicate','shown']);
 a.equal(c.receive(first),'duplicate');a.equal(c.view().shown,2);
 a.equal(c.view().note.event,'02');a.match(c.view().note.text,/Kontrol/);
});
test('one expiry per packet even after repeat delivery, fresh approval required',()=>{
 const h=create(),c=connect(h,'mobile');
 c.disconnect();const old=c.authorize(c.preview(),true);
 h.advance(10);c.reconnect();
 for(let i=0;i<10;i++)a.equal(c.retry(),'expired');
 a.equal(c.view().expired,1);a.equal(c.view().actions,0);
 const fresh=c.preview();a.ok(c.authorize(fresh,true));
 a.equal(c.receive(old),'duplicate');a.equal(c.view().actions,1);
});
