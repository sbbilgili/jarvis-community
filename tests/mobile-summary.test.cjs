const test=require('node:test'),a=require('node:assert/strict');
const {create}=require('../web/client-lab.js');
const connect=(h,id='mobile')=>h.pair(h.request(id),true);
function setup(){
 const h=create(),c=connect(h),s=c.summary;
 return {h,c,s};
}
const prepare=(s,id='01')=>s.approve(s.select(id),true);
const show=(s,id)=>a.equal(s.receive(prepare(s,id)),true);
for(const profile of ['A','B'])for(const id of ['01','02'])test(profile+id+' exactly three approved fields',()=>{
 const h=create();if(profile==='B')h.switchUser();
 const c=connect(h),s=c.summary,p=s.select(id);
 a.equal(s.view().card,null);
 const t=s.approve(p,true);
 a.deepEqual(Object.keys(t),[]);
 a.equal(s.view().card,null);a.ok(s.receive(t));
 const {card}=s.view();
 a.deepEqual(Object.keys(card).sort(),['date','source','summary']);
 const i=(profile==='A'?0:2)+(id==='01'?0:1);
 a.equal(card.source,'Jarvis Masaüstü · '+profile);
 a.equal(card.date,'2026-12-'+(27-i));
 a.ok(card.summary.startsWith(['İzmir','Didim','Ankara','Bursa'][i]));
 a.ok(Object.isFrozen(card));a.equal(c.view().note,null);
 a.equal(s.receive(t),false);
 c.disconnect();a.equal(s.view().offline,true);a.deepEqual(s.view().card,card);
 a.doesNotMatch(c.snapshot(),/GİZLİ|İzmir|Didim|Ankara|Bursa|Jarvis/);
 c.reconnect();a.equal(s.view().offline,false);
});
for(const id of ['desktop','device'])test('no task channel for '+id,()=>{
 const {h,s}=setup(),other=connect(h,id);
 a.equal(other.summary,undefined);a.equal(other.receive(prepare(s)),'blocked');
 a.equal(other.view().note,null);
});
for(const value of [null,undefined,{},1,'','03','__proto__'])test('reject invalid selection '+String(value),()=>{
 const {s}=setup(),t=prepare(s);
 a.equal(s.select(value),null);a.equal(s.receive(t),false);a.equal(s.view().card,null);
});
for(const ev of ['revoke','unpair','profile','restart','offline','replace','timeout']){
 for(const stage of ['preview','delivery'])test(ev+' interrupts '+stage,()=>{
   const {h,c,s}=setup(),p=s.select('01'),t=stage==='delivery'?s.approve(p,true):null;
   let current=s;
   if(ev==='revoke')s.revoke();
   if(ev==='unpair'){h.revoke('mobile');current=connect(h).summary}
   if(ev==='profile'){h.switchUser();h.switchUser();current=connect(h).summary}
   if(ev==='restart'){const next=h.restart().get('mobile');next.reconnect();current=next.summary}
   if(ev==='offline'){c.disconnect();c.reconnect()}
   if(ev==='replace')s.select('02');
   if(ev==='timeout')h.advance(30);
   for(const endpoint of [s,current]){
     a.equal(endpoint.approve(p,true),null);a.equal(endpoint.receive(t),false);
   }
   a.equal(current.view().card,null);
   show(current,'02');a.equal(current.receive(t),false);a.match(current.view().card.summary,/Didim/);
 });
}
test('offline revoke cannot be rolled back by a queue or reconnect',()=>{
 const {h,c,s}=setup();show(s);c.notify();c.disconnect();c.notify();c.notify("02");const old=c.snapshot();
 s.revoke();a.equal(s.view().card,null);
 const next=h.restart().get('mobile');a.deepEqual(next.restore(old),{queued:1,duplicate:1,expired:0,needsApproval:0});
 a.deepEqual(next.reconnect(),['shown']);a.equal(next.summary.view().card,null);
});
test('profile switch clears displayed card even when offline, same task id',()=>{
 const {h,c,s}=setup();show(s);c.disconnect();h.switchUser();
 a.equal(s.view(),null);a.equal(c.reconnect(),null);
 const b=connect(h).summary;a.equal(b.view().card,null);show(b);
 a.match(b.view().card.summary,/Ankara/);a.doesNotMatch(JSON.stringify(b.view()),/İzmir|GİZLİ/);
});
test('old selection cleared on new preview, rejection and invalid input',()=>{
 const {s}=setup();show(s);const p=s.select('02');a.equal(s.view().card,null);
 a.equal(s.approve(p,false),null);a.equal(s.approve(p,true),null);
 show(s);s.select('bad');a.equal(s.view().card,null);
});
test('no summary consent through notification or operation tokens',()=>{
 const {c,s}=setup(),p=s.select('01');
 a.equal(s.approve(c.preview(),true),null);
 a.equal(s.approve({...p},true),null);a.equal(s.receive(c.notify()),false);
 a.equal(s.approve(p,1),null);a.equal(s.view().card,null);
});
test('foreign session, duplicate approval and stale response',()=>{
 const {s}=setup(),b=setup().s,p=s.select('01');
 a.equal(b.approve(p,true),null);const t=s.approve(p,true);
 a.equal(s.approve(p,true),null);a.equal(b.receive(t),false);
 const t2=prepare(s,'02');a.equal(s.receive(t),false);
 a.ok(s.receive(t2));a.match(s.view().card.summary,/Didim/);
});
test('offline selection cannot create a new delivery',()=>{
 const {c,s}=setup();c.disconnect();a.equal(s.select('01'),null);
 c.reconnect();a.equal(s.view().card,null);
});
test('restricted task list and immutable projection',()=>{
 const {h,s}=setup();
 for(const item of h.choices())a.deepEqual(Object.keys(item),['id','title']);
 h.choices()[0].title='injected';const p=s.select('01');
 a.ok(Object.isFrozen(p.preview));a.doesNotMatch(JSON.stringify(p),/injected|GİZLİ|Didim/);
});
test('offline summary revocation leaves pairing intact but clears the card permanently',()=>{
 const {c,s}=setup();show(s);c.disconnect();s.revoke();
 a.equal(s.view().card,null);a.deepEqual(c.reconnect(),[]);a.equal(s.view().card,null);
 a.equal(c.view().online,true);show(s,'02');a.match(s.view().card.summary,/Didim/);
});
test('profile switch with same ID cannot deliver previous response to new profile',()=>{
 const {h,s}=setup(),t=prepare(s);h.switchUser();
 const b=connect(h).summary;show(b,'01');
 a.equal(s.receive(t),false);a.equal(b.receive(t),false);
 a.match(b.view().card.summary,/Ankara/);
});
