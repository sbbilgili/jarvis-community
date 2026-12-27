const test=require('node:test'),a=require('node:assert/strict');
const {create,targets}=require('../web/client-lab.js');
const connect=(h,id)=>h.pair(h.request(id),true);
function fixture(id){
 const h=create(),c=connect(h,id);
 c.disconnect();
 const packet=c.notify();
 c.notify('02');
 const plan=c.preview(),action=c.authorize(plan,true);
 return {h,c,packet,action,bytes:c.snapshot()};
}
for(const id of targets){
 test(id+' mixed history retains only unseen notification and preserves creation time',()=>{
   const h=create(),c=connect(h,id);
   c.notify();h.advance(3);c.disconnect();c.notify();c.notify('02');c.authorize(c.preview(),true);
   const bytes=c.snapshot();h.advance(10);
   const d=h.restart().get(id);
   a.deepEqual(d.restore(bytes),{queued:1,duplicate:1,expired:1,needsApproval:0});
   a.equal(d.view().note,null);a.equal(d.view().actions,0);
   a.equal(d.restore(bytes).queued,0);
   a.deepEqual(d.reconnect(),['shown']);
   a.equal(d.view().note.event,'02');a.equal(d.view().note.created,3);
   a.equal(d.view().shown,1);a.equal(d.view().actions,0);
   for(let i=0;i<5;i++){
     const e=h.restart().get(id);
     a.equal(e.restore(bytes).queued,0);a.deepEqual(e.reconnect(),[]);
     a.equal(e.view().shown,0);a.equal(e.view().actions,0);
   }
 });
 test(id+' queue saved before delivery, replay after all effects',()=>{
   const {h,c,bytes,packet,action}=fixture(id);
   a.deepEqual(c.reconnect(),['shown','shown','applied']);
   const d=h.restart().get(id);
   a.equal(d.restore(bytes).duplicate,3);
   a.deepEqual(d.reconnect(),[]);a.equal(d.preview(),null);
   for(const p of [packet,action])a.equal(d.receive(p),'blocked');
   a.equal(c.view(),null);a.equal(c.reconnect(),null);a.equal(c.snapshot(),null);
   a.equal(c.restore(bytes),null);a.equal(c.notify(),null);
 });
 for(const seconds of [0,9,10,11,10000])test(id+' operation age '+seconds,()=>{
   const {h,bytes}=fixture(id);h.advance(seconds);
   const d=h.restart().get(id),r=d.restore(bytes);
   a.equal(r.expired,Number(seconds>=10));a.equal(r.needsApproval,Number(seconds<10));
   a.deepEqual(d.reconnect(),['shown','shown']);a.equal(d.view().actions,0);
   if(seconds<10){a.ok(d.authorize(d.preview(),true));a.equal(d.view().actions,1)}
 });
 test(id+' revoked grant cannot reappear even after new pairing',()=>{
   const {h,bytes,c}=fixture(id);h.revoke(id);
   a.equal(h.restart().has(id),false);a.equal(c.reconnect(),null);
   const d=connect(h,id);d.disconnect();a.equal(d.restore(bytes),null);
   const e=h.restart().get(id);a.equal(e.restore(bytes),null);a.deepEqual(e.reconnect(),[]);
 });
 test(id+' revocation after recovery before delivery clears queue',()=>{
   const {h,bytes}=fixture(id);
   const d=h.restart().get(id);a.equal(d.restore(bytes).queued,2);
   h.revoke(id);a.equal(d.reconnect(),null);a.equal(h.restart().has(id),false);
 });
 test(id+' new profile and return to same name do not revive old snapshot',()=>{
   const {h,bytes}=fixture(id);
   for(let i=0;i<2;i++){
     h.switchUser();connect(h,id);const d=h.restart().get(id);
     a.equal(d.restore(bytes),null);a.deepEqual(d.reconnect(),[]);a.equal(d.view().note,null);
   }
 });
 test(id+' session approvals and incomplete pairings are discarded',()=>{
   const h=create(),c=connect(h,id),p=c.preview(),offer=h.request(targets.find(t=>t!==id));
   const d=h.restart().get(id);
   a.equal(h.pair(offer,true),null);a.equal(c.authorize(p,true),null);
   a.equal(d.authorize(p,true),null);a.equal(d.view().queued,0);
 });
 test(id+' rejects damaged or edited bytes without disturbing fresh queue',()=>{
   const {h,c,bytes}=fixture(id);
   a.equal(c.restore(bytes),null);
   const d=h.restart().get(id);d.notify('02');
   for(const bad of [null,{},'',bytes.slice(1),bytes+' ',bytes.replace('"expires":10','"expires":200'),bytes.replace('02','01')]){
     a.equal(d.restore(bad),null);a.equal(d.view().queued,1);
   }
   a.equal(d.restore(bytes).queued,1);a.deepEqual(d.reconnect(),['shown','shown']);
   a.equal(d.restore(bytes),null);
 });
 test(id+' new backup supersedes prior bytes without replacing pending items',()=>{
   const {h,c,bytes}=fixture(id),next=c.snapshot();
   const d=h.restart().get(id);a.equal(d.restore(bytes),null);a.equal(d.restore(next).queued,2);
 });
}
test('three concurrent pairings isolate recovery and revocation',()=>{
 const h=create(),saved=new Map();
 for(const id of targets){
   const c=connect(h,id);c.disconnect();c.notify();saved.set(id,c.snapshot());
 }
 const live=h.restart();
 for(const [id,d] of live){
   for(const [other,bytes] of saved)if(other!==id)a.equal(d.restore(bytes),null);
   a.equal(d.restore(saved.get(id)).queued,1);
 }
 h.revoke('mobile');
 for(const [id,d] of live)a.deepEqual(d.reconnect(),id==='mobile'?null:['shown']);
});
test('identical events in separate hubs cannot be interchanged',()=>{
 const x=fixture('mobile'),y=fixture('mobile');
 const d=y.h.restart().get('mobile');
 a.equal(d.restore(x.bytes),null);a.equal(d.view().queued,0);
 a.equal(d.restore(y.bytes).queued,2);
});
