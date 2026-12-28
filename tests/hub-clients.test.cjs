'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {create}=require('../web/hub-clients.js');
function start(first='desktop',profile='home'){
  const h=create(),a=h[first],b=first==='desktop'?h.mobile:h.desktop;
  assert.ok(a.select(profile));
  assert.deepEqual(b.view(),[]);
  assert.ok(b.acknowledge(b.notice()));
  return {h,a,b};
}
const quiet=h=>assert.deepEqual(h.diagnostics(),{sends:0,effects:0,pending:false});
for(const first of ['desktop','mobile']){
  for(const profile of ['home','work']){
    const n=profile==='home'?7:3;
    for(let i=0;i<n;i++){
      test(`${first}/${profile} device ${i} blocks old data before and after notice`,()=>{
        const {h,a,b}=start(first,profile);
        for(const r of a.view())assert.ok(a.grant(r.target,true));
        assert.ok(b.view().every(r=>!r.enabled&&r.value===null));
        for(const r of b.view())assert.ok(b.grant(r.target,true));
        const old=b.view(),peer=old[i],local=a.view()[i];
        assert.equal(local.value,peer.value);assert.ok(peer.value);
        assert.equal(a.revoke(peer.target),false);
        assert.ok(a.revoke(local.target));
        const notice=b.notice();
        assert.ok(notice);assert.deepEqual(Object.keys(notice),[]);
        assert.equal(peer.value,null);assert.equal(local.value,null);
        assert.equal(b.view()[i].value,null);assert.equal(b.refresh(peer.target),false);
        assert.equal(b.grant(b.view()[i].target,true),false);
        assert.ok(old.every((r,j)=>i===j?!r.enabled:!!r.value));
        assert.ok(a.grant(a.view()[i].target,true));
        assert.equal(b.view()[i].value,null);
        assert.equal(a.acknowledge(notice),false);
        assert.equal(b.acknowledge({...notice}),false);
        assert.ok(b.acknowledge(notice));
        assert.equal(b.view()[i].value,null);
        assert.equal(b.grant(peer.target,true),false);
        assert.ok(b.grant(b.view()[i].target,true));
        assert.equal(peer.value,null);
        assert.equal(b.acknowledge(notice),false);
        quiet(h);
      });
    }
    test(`${first}/${profile} delayed profile change and ABA`,()=>{
      const {h,a,b}=start(first,profile);
      for(const c of [a,b])for(const r of c.view())assert.ok(c.grant(r.target,true));
      const old=b.view();
      a.select(profile==='home'?'work':'home');
      const earlier=b.notice();
      assert.deepEqual(b.view(),[]);assert.equal(b.profile(),null);
      assert.ok(old.every(r=>r.value===null&&!r.enabled&&r.target.id===null&&r.target.name===null&&r.target.zone===null));
      assert.equal(b.select(profile),false);
      a.select(profile);
      const current=b.notice();
      assert.equal(b.acknowledge(earlier),false);assert.deepEqual(b.view(),[]);
      assert.ok(b.acknowledge(current));
      assert.ok(b.view().every(r=>!r.enabled&&r.value===null));
      for(const r of old)assert.equal(b.grant(r.target,true),false);
      quiet(h);
    });
  }
}
test('new profile invalidates queued revoke and restart retires all notices',()=>{
  const {h,a,b}=start();
  for(const c of [a,b])c.grant(c.view()[0].target,true);
  a.revoke(a.view()[0].target);
  const revoke=b.notice();a.select('work');
  assert.equal(b.acknowledge(revoke),false);
  const change=b.notice();h.restart();
  assert.equal(b.acknowledge(change),false);
  assert.deepEqual(a.view(),[]);assert.deepEqual(b.view(),[]);
  quiet(h);
});
test('reordered and 100 replayed notices cannot restore either permission',()=>{
  const {h,a,b}=start();
  for(const c of [a,b])for(const r of c.view())assert.ok(c.grant(r.target,true));
  a.revoke(a.view()[0].target);const old=b.notice();
  a.revoke(a.view()[1].target);const fresh=b.notice();
  h.advance(60000);
  for(let n=0;n<100;n++)assert.equal(b.acknowledge(old),false);
  assert.ok(b.acknowledge(fresh));
  assert.ok(b.view().every(r=>r.value===null));
  assert.ok(b.view().slice(0,2).every(r=>!r.enabled));
  quiet(h);
});
test('client handles, invalid consents and foreign hub notices cannot authorize reads',()=>{
  const {h,a,b}=start(),t=a.view()[0].target;
  for(const bad of [1,'yes',false,undefined])assert.equal(a.grant(t,bad),false);
  assert.equal(b.grant(t,true),false);
  assert.equal(a.grant({...t},true),false);
  assert.ok(a.select('work'));
  const foreign=start();foreign.a.select('work');
  assert.equal(b.acknowledge(foreign.b.notice()),false);
  assert.deepEqual(b.view(),[]);
  quiet(h);
});

function hidden(mobile){
  assert.equal(mobile.profile(),null);
  assert.deepEqual(mobile.view(),[]);
}
for(const [profile,count] of [['home',7],['work',3]]){
  for(let i=0;i<count;i++){
    test(`mobile offline ${profile} device ${i} cannot recover revoked data`,()=>{
      const {h,a,b}=start('desktop',profile);
      for(const c of [a,b])assert.ok(c.grant(c.view()[i].target,true));
      const row=b.view()[i],desktop=a.view()[i];
      assert.ok(row.value);
      assert.ok(h.linkMobile(false));
      assert.equal(b.online(),false);hidden(b);
      assert.equal(row.value,null);assert.equal(row.enabled,false);
      assert.deepEqual({...row.target},{id:null,serial:null,verified:false,name:null,zone:null});
      assert.ok(desktop.value);
      assert.equal(b.select('work'),false);
      assert.equal(b.grant(row.target,true),false);
      assert.equal(b.refresh(row.target),false);
      assert.equal(b.revoke(row.target),false);
      assert.ok(a.revoke(desktop.target));
      assert.equal(b.notice(),null);
      assert.ok(h.linkMobile(true));hidden(b);
      assert.equal(b.grant(row.target,true),false);
      const ticket=b.notice();
      assert.ok(b.acknowledge(ticket));
      assert.equal(b.acknowledge(ticket),false);
      assert.equal(b.view()[i].value,null);
      assert.equal(b.refresh(b.view()[i].target),false);
      assert.equal(b.grant(row.target,true),false);
      assert.equal(b.grant(b.view()[i].target,false),false);
      assert.ok(b.grant(b.view()[i].target,true));
      assert.ok(b.view()[i].value);assert.equal(row.value,null);
      quiet(h);
    });
  }
  test(profile+' offline profile change drops full inventory and active readings',()=>{
    const {h,a,b}=start('desktop',profile);
    for(const c of [a,b])for(const r of c.view())assert.ok(c.grant(r.target,true));
    const old=b.view(),next=profile==='home'?'work':'home';
    h.linkMobile(false);hidden(b);
    a.revoke(a.view()[0].target);a.select(next);
    assert.ok(a.grant(a.view()[0].target,true));
    assert.equal(b.notice(),null);hidden(b);
    h.linkMobile(true);hidden(b);assert.ok(b.acknowledge(b.notice()));
    assert.equal(b.profile(),next);
    assert.ok(b.view().every(r=>!r.enabled&&r.value===null));
    for(const r of old){
      assert.equal(r.target.id,null);assert.equal(r.value,null);
      assert.equal(b.grant(r.target,true),false);
    }
    quiet(h);
  });
}
test('mobile-only read is retired while desktop retains unrelated permission',()=>{
  const {h,a,b}=start();
  a.grant(a.view()[0].target,true);b.grant(b.view()[1].target,true);
  assert.equal(h.linkMobile(false),true);
  assert.ok(a.view()[0].value);assert.equal(a.view()[1].value,null);
  h.linkMobile(true);b.acknowledge(b.notice());
  assert.ok(b.view().every(r=>r.value===null&&!r.enabled));
  assert.ok(a.grant(a.view()[1].target,true));
  assert.equal(b.view()[1].value,null);
  quiet(h);
});
test('reconnect cannot revive a queued notice even after returning to the same profile',()=>{
  const {h,a,b}=start();
  a.select('work');const old=b.notice();
  h.linkMobile(false);
  assert.equal(b.acknowledge(old),false);
  a.select('home');a.select('work');
  h.linkMobile(true);const ticket=b.notice();
  assert.equal(b.acknowledge(old),false);
  a.select('home');
  assert.equal(b.acknowledge(ticket),false);hidden(b);
  assert.ok(b.acknowledge(b.notice()));assert.equal(b.profile(),'home');
  quiet(h);
});
test('offline across restart and 100 link cycles keeps all stale tickets invalid',()=>{
  const {h,a,b}=start();
  for(const bad of [0,1,null,'yes',true])assert.equal(h.linkMobile(bad),false);
  h.linkMobile(false);h.restart();assert.equal(b.online(),false);
  a.select('home');const tickets=[];
  for(let n=0;n<100;n++){
    assert.ok(h.linkMobile(true));tickets.push(b.notice());
    assert.ok(h.linkMobile(false));hidden(b);
    assert.equal(b.notice(),null);
  }
  h.linkMobile(true);
  for(const t of tickets)assert.equal(b.acknowledge(t),false);
  hidden(b);assert.ok(b.acknowledge(b.notice()));
  assert.ok(b.view().every(r=>!r.enabled&&r.value===null));
  quiet(h);
});

for(const [profile,count] of [['home',7],['work',3]]){
  for(let i=0;i<count;i++){
    test(`silent timeout ${profile} device ${i} at exactly 3000 ms`,()=>{
      const {h,a,b}=start('desktop',profile);
      for(const c of [a,b])assert.ok(c.grant(c.view()[i].target,true));
      const old=b.view()[i],original=old.value,held=h.silence();
      assert.ok(held&&original);assert.equal(h.silence(),null);
      assert.ok(b.online());assert.ok(h.waiting());
      h.advance(2999);
      assert.equal(old.value,original);assert.equal(b.refresh(old.target),false);
      assert.ok(a.refresh(a.view()[i].target));
      assert.equal(b.view()[i].value,original);
      assert.equal(h.reply(held),false);
      h.advance(1);hidden(b);
      assert.equal(b.online(),false);assert.ok(h.timedOut());
      assert.equal(old.value,null);assert.equal(old.target.id,null);
      assert.equal(old.enabled,false);
      assert.ok(a.view()[i].value);
      assert.equal(h.reply(held),false);
      assert.ok(h.linkMobile(true));hidden(b);
      assert.ok(b.acknowledge(b.notice()));
      assert.equal(b.view()[i].value,null);
      assert.equal(b.grant(old.target,true),false);
      assert.equal(b.refresh(old.target),false);
      assert.equal(h.reply(held),false);
      assert.equal(b.view()[i].enabled,false);
      assert.ok(b.grant(b.view()[i].target,true));
      assert.ok(b.view()[i].value);assert.equal(old.value,null);
      quiet(h);
    });
  }
}
test('delayed profile notice and liveness reply cannot cross silent timeout',()=>{
  const {h,a,b}=start();
  a.select('work');const notice=b.notice(),held=h.silence();
  assert.equal(b.acknowledge(notice),false);
  h.advance(60000);hidden(b);
  a.select('home');h.linkMobile(true);
  for(let n=0;n<100;n++){
    assert.equal(h.reply(held),false);assert.equal(b.acknowledge(notice),false);
  }
  hidden(b);assert.ok(b.acknowledge(b.notice()));
  assert.equal(b.profile(),'home');assert.ok(b.view().every(r=>!r.enabled));
  quiet(h);
});
test('revocation while silent clears cached values before timeout',()=>{
  const {h,a,b}=start();
  for(const c of [a,b])c.grant(c.view()[0].target,true);
  const row=b.view()[0],held=h.silence();h.advance(100);
  assert.ok(a.revoke(a.view()[0].target));assert.equal(row.value,null);
  assert.equal(b.view()[0].value,null);assert.equal(b.grant(b.view()[1].target,true),false);
  assert.equal(b.select('work'),false);
  assert.equal(h.reply(held),false);h.advance(2900);hidden(b);
  quiet(h);
});
test('explicit link flap during silence does not carry the previous deadline',()=>{
  const {h,b}=start();const held=h.silence();
  h.advance(2900);h.linkMobile(false);h.linkMobile(true);
  assert.ok(b.acknowledge(b.notice()));h.advance(10000);
  assert.equal(h.reply(held),false);
  assert.ok(b.online());assert.equal(h.timedOut(),false);
  assert.ok(b.view().every(r=>!r.enabled));
});
test('valid liveness reply is single use, scoped, time limited and cannot read',()=>{
  const {h,b}=start(),old=h.challenge(),current=h.challenge();
  assert.equal(h.reply(old),false);assert.equal(h.reply({...current}),false);
  assert.equal(h.reply(current),true);assert.equal(h.reply(current),false);
  const expired=h.challenge();h.advance(3000);assert.equal(h.reply(expired),false);
  assert.ok(h.timedOut());hidden(b);assert.ok(h.linkMobile(true));assert.ok(b.acknowledge(b.notice()));
  assert.ok(b.view().every(r=>!r.enabled&&r.value===null));
  const held=h.silence();assert.ok(held);h.restart();
  assert.equal(h.reply(held),false);hidden(b);assert.equal(b.online(),false);
  quiet(h);
});
test('invalid time does not extend a silent session; healthy idle keeps only grants',()=>{
  const {h,b}=start();
  b.grant(b.view()[0].target,true);h.advance(60000);
  assert.ok(b.online());assert.ok(b.view()[0].enabled);assert.equal(b.view()[0].value,null);
  assert.ok(b.refresh(b.view()[0].target));
  h.silence();h.advance(2999);
  for(const ms of [-1,NaN,Infinity,Number.MAX_SAFE_INTEGER])assert.equal(h.advance(ms),false);
  assert.ok(b.online());h.advance(1);hidden(b);quiet(h);
});
for(const [profile,count] of [['home',7],['work',3]]){
  for(let i=0;i<count;i++)test(profile+' mobile '+i+' timely reply preserves grant but not sample age',()=>{
    const {h,b}=start('desktop',profile),t=b.view()[i].target;
    assert.ok(b.grant(t,true));
    const row=b.view()[i],ticket=h.challenge();
    h.advance(2999);
    assert.equal(h.remaining(),1);
    assert.equal(b.refresh(t),false);
    assert.ok(h.reply(ticket));
    assert.equal(h.waiting(),false);
    assert.equal(b.view()[i].target,t);
    assert.notEqual(row.value,null);
    assert.equal(h.reply(ticket),false);
    h.advance(2001);
    assert.equal(row.value,null);
    assert.ok(row.enabled);
    assert.ok(b.refresh(t));
    quiet(h);
  });
}
for(const deliver of [true,false])test('replays cannot shift deadline, current delivered='+deliver,()=>{
  const {h,b}=start(),used=h.challenge();
  h.advance(2000);assert.ok(h.reply(used));
  const old=h.challenge();h.advance(2900);
  const current=h.challenge(),foreign=start().h.challenge();
  for(let i=0;i<100;i++){
    assert.equal(h.remaining(),100-i);
    for(const bad of [old,used,foreign,{...current},null])assert.equal(h.reply(bad),false);
    if(i<99)h.advance(1);
  }
  if(deliver)assert.ok(h.reply(current));
  h.advance(1);
  assert.equal(b.online(),deliver);
  assert.equal(h.timedOut(),!deliver);
  assert.equal(h.reply(current),false);
  if(!deliver){
    hidden(b);assert.ok(h.linkMobile(true));
    const fresh=h.challenge();
    assert.equal(h.reply(current),false);assert.ok(h.reply(fresh));hidden(b);
  }
  quiet(h);
});
for(const event of ['revoke','profile','restart'])test(event+' invalidates in-flight response',()=>{
  const {h,a,b}=start(),t=b.view()[0].target;
  assert.ok(b.grant(t,true));
  const ticket=h.challenge();h.advance(500);
  if(event==='revoke')assert.ok(b.revoke(t));
  if(event==='profile')assert.ok(a.select('work'));
  if(event==='restart')h.restart();
  assert.equal(h.reply(ticket),false);
  assert.equal(b.refresh(t),false);
  h.advance(2500);hidden(b);quiet(h);
});
function monitorHome(){
  const state=start();
  for(const c of [state.a,state.b]){
    assert.deepEqual(c.view().map(r=>r.target.id),['A','B','T1','M1','L1','P1','P2']);
    for(const r of c.view())assert.ok(c.grant(r.target,true));
  }
  return state;
}
for(const side of ['desktop','mobile']){
  for(const id of ['A','B','T1','M1','L1','P1','P2']){
    test(side+' revokes only '+id+' during mixed-device delay',()=>{
      const {h,a,b}=monitorHome(),old=h.challenge();
      const snapshots=[a,b].map(c=>c.view().map(r=>({r,id:r.target.id,value:r.value})));
      h.advance(2100);
      assert.ok(h[side].revoke(h[side].view().find(r=>r.target.id===id).target));
      const next=h.challenge();
      assert.equal(h.remaining(),900);
      assert.equal(h.reply(old),false);
      const check=()=>[a,b].forEach((c,i)=>{
        assert.equal(c.view().filter(r=>r.enabled).length,6);
        for(const {r,id:key,value} of snapshots[i]){
          assert.notEqual(value,null);
          if(key===id){
            assert.equal(r.target.id,null);assert.equal(r.enabled,false);assert.equal(r.value,null);
            assert.equal(c.refresh(r.target),false);assert.equal(c.grant(r.target,true),false);
            assert.equal(c.view().find(x=>x.target.id===id).value,null);
          }else{
            assert.equal(c.view().find(x=>x.target.id===key).target,r.target);
            assert.ok(r.enabled);assert.equal(r.value,value);
          }
        }
      });
      check();h.advance(899);assert.ok(h.reply(next));h.advance(1);check();
      const peer=side==='desktop'?b:a;
      assert.ok(peer.acknowledge(peer.notice()));check();
      assert.equal(h.reply(next),false);
      for(const c of [a,b])for(const r of c.view())assert.equal(c.refresh(r.target),r.enabled);
      assert.ok(h[side].select('work'));hidden(peer);
      for(const rows of snapshots)for(const {r} of rows){
        assert.equal(r.target.name,null);assert.equal(r.target.zone,null);assert.equal(r.value,null);
      }
      assert.ok(peer.acknowledge(peer.notice()));
      for(const c of [a,b]){
        assert.equal(c.view().length,3);
        assert.ok(c.view().every(r=>!r.enabled&&r.value===null));
      }
      quiet(h);
    });
  }
}
test('replacement cannot rescue an unanswered link or remove desktop grants',()=>{
  const {h,a,b}=monitorHome(),old=h.challenge();
  h.advance(2999);assert.ok(a.revoke(a.view()[2].target));
  const replacement=h.challenge();assert.ok(replacement);
  h.advance(1);assert.ok(h.timedOut());hidden(b);
  assert.equal(h.reply(old),false);assert.equal(h.reply(replacement),false);
  assert.equal(a.view().filter(r=>r.enabled).length,6);quiet(h);
});
test('switching profiles mid-delay cancels the replacement and supersedes the notice',()=>{
  const {h,a,b}=monitorHome();h.challenge();
  assert.ok(a.revoke(a.view()[5].target));
  const old=b.notice(),replacement=h.challenge(),rows=b.view();
  assert.ok(a.select('work'));hidden(b);
  assert.equal(h.reply(replacement),false);
  assert.ok(rows.every(r=>r.target.id===null&&r.value===null));
  assert.ok(h.reply(h.challenge()));assert.equal(b.acknowledge(old),false);hidden(b);
  assert.ok(b.acknowledge(b.notice()));assert.equal(b.view().length,3);
  assert.ok(b.view().every(r=>!r.enabled&&r.value===null));quiet(h);
});
test('camera unavailable before a profile and while profile delivery is pending',()=>{
  const h=create();
  assert.equal(h.desktop.camera.request(),null);
  h.desktop.select('home');
  assert.equal(h.mobile.camera.request(),null);quiet(h);
});
for(const side of ['desktop','mobile']){
  for(const profile of ['home','work']){
    test(side+' '+profile+' single frame requires explicit local consent',()=>{
      const {h,a,b}=start(side,profile),cam=a.camera;
      assert.equal(cam.state().phase,'closed');
      const key=cam.request();assert.ok(key);
      assert.equal(cam.request(),null);
      for(const consent of [false,undefined,'true',1,{}])assert.equal(cam.approve(key,consent),false);
      assert.equal(cam.approve({...key},true),false);
      const other=b.camera.request();
      assert.equal(b.camera.approve(key,true),false);
      assert.equal(cam.approve(other,true),false);
      h.advance(4999);assert.ok(cam.approve(key,true));
      assert.equal(cam.request(),null);
      h.advance(4999);
      assert.equal(cam.approve(key,true),false);
      assert.deepEqual(cam.state(),{source:profile,phase:'visible',remaining:1});
      assert.equal(b.camera.approve(other,true),false);
      h.advance(1);assert.equal(cam.state().phase,'closed');
      const fresh=cam.request();assert.ok(fresh);
      assert.equal(cam.approve(key,true),false);assert.ok(cam.approve(fresh,true));
      assert.ok(a.view().every(r=>!r.enabled));quiet(h);
    });
  }
  for(const phase of ['pending','visible']){
    for(const event of ['cancel','timeout','profile','restart']){
      test(side+' '+phase+' cleared by '+event,()=>{
        const {h,a,b}=start(side),cam=a.camera,key=cam.request();
        assert.ok(key);
        if(phase==='visible')assert.ok(cam.approve(key,true));
        if(event==='cancel')cam.clear();
        if(event==='timeout')h.advance(5000);
        if(event==='profile')assert.ok(b.select('work'));
        if(event==='restart')h.restart();
        assert.equal(cam.state().phase,'closed');
        assert.equal(cam.approve(key,true),false);
        if(event==='profile'){
          assert.equal(cam.request(),null);assert.ok(a.acknowledge(a.notice()));
          assert.equal(cam.state().source,null);assert.equal(cam.request(),null);
          assert.equal(a.camera.state().source,'work');
          assert.ok(a.select('home'));assert.equal(cam.state().phase,'closed');
        }
        quiet(h);
      });
    }
  }
}
for(const event of ['delay','disconnect','silence']){
  test(event+' clears mobile frame without touching desktop',()=>{
    const {h,a,b}=start();
    for(const c of [a,b])assert.ok(c.camera.approve(c.camera.request(),true));
    if(event==='disconnect')h.linkMobile(false);
    if(event==='silence')h.silence();
    if(event==='delay')assert.ok(h.reply(h.challenge()));
    assert.equal(a.camera.state().phase,'visible');
    assert.equal(b.camera.state().phase,'closed');
    if(event!=='delay')assert.equal(b.camera.request(),null);
    h.advance(5000);assert.equal(a.camera.state().phase,'closed');quiet(h);
  });
}
test('motion requires a confirmed profile and explicit consent',()=>{
  const h=create();
  assert.equal(h.desktop.motion.grant(true),false);
  h.desktop.select('home');
  assert.equal(h.mobile.motion.grant(true),false);
  for(const consent of [false,undefined,1,'true',{}])assert.equal(h.desktop.motion.grant(consent),false);
  assert.equal(h.desktop.motion.simulate(),null);quiet(h);
});
for(const side of ['desktop','mobile']){
  for(const profile of ['home','work']){
    test(side+' '+profile+' motion rejects stale, duplicate and foreign events without opening a frame',()=>{
      const {h,a,b}=start(side,profile),m=a.motion;
      assert.ok(m.grant(true));assert.equal(m.grant(true),false);
      assert.ok(b.motion.grant(true));
      const older=m.simulate(),fresh=m.simulate();
      assert.deepEqual(Object.keys(fresh),[]);
      assert.equal(b.motion.receive(fresh),false);
      assert.equal(m.receive({...fresh}),false);
      assert.equal(m.receive(m.simulate(true)),false);
      assert.equal(m.state().active,false);
      assert.ok(m.receive(fresh));
      h.advance(4999);
      for(const key of [older,fresh,m.simulate(true),null,b.motion.simulate()])assert.equal(m.receive(key),false);
      assert.deepEqual(m.state(),{enabled:true,active:true,remaining:1});
      h.advance(1);assert.equal(m.state().active,false);
      assert.ok(m.receive(m.simulate()));
      assert.equal(b.motion.state().active,false);
      for(const c of [a,b]){
        assert.equal(c.camera.state().phase,'closed');
        assert.ok(c.view().every(r=>!r.enabled));
      }
      quiet(h);
    });
    test(side+' '+profile+' motion lifetime starts at generation, not delivery',()=>{
      const {h,a}=start(side,profile),m=a.motion;
      assert.ok(m.grant(true));
      const last=m.simulate(),late=m.simulate();
      h.advance(4999);assert.ok(m.receive(last));assert.equal(m.state().remaining,1);
      h.advance(1);assert.equal(m.receive(late),false);assert.equal(m.state().active,false);quiet(h);
    });
  }
  test(side+' independent motion and frame revocation',()=>{
    const {a,h}=start(side),m=a.motion,c=a.camera;
    assert.ok(c.approve(c.request(),true));assert.equal(m.simulate(),null);
    assert.ok(m.grant(true));assert.ok(m.receive(m.simulate()));
    h.advance(1000);m.revoke();
    assert.equal(c.state().remaining,4000);
    assert.ok(m.grant(true));assert.ok(m.receive(m.simulate()));
    c.clear();assert.ok(m.state().active);quiet(h);
  });
  for(const event of ['cancel','profile','restart']){
    test(side+' '+event+' forgets active motion and invalidates delayed delivery after new grant',()=>{
      const {a,b,h}=start(side),m=a.motion;
      assert.ok(m.grant(true));assert.ok(b.motion.grant(true));
      assert.ok(m.receive(m.simulate()));const held=m.simulate();
      if(event==='cancel'){m.revoke();assert.ok(b.motion.state().enabled);}
      if(event==='profile'){assert.ok(b.select('work'));assert.equal(b.motion.state().enabled,false);}
      if(event==='restart')h.restart();
      assert.deepEqual(m.state(),{enabled:false,active:false,remaining:0});
      assert.equal(m.receive(held),false);
      if(event==='profile'){assert.ok(a.acknowledge(a.notice()));assert.ok(a.select('home'));}
      if(event==='restart')assert.ok(a.select('home'));
      if(event!=='cancel')assert.equal(m.grant(true),false);
      assert.ok(a.motion.grant(true));assert.equal(a.motion.receive(held),false);
      assert.equal(a.motion.state().active,false);quiet(h);
    });
  }
}
for(const event of ['delay','disconnect','silence']){
  test(event+' cannot restore mobile motion on reconnect',()=>{
    const {h,a,b}=start();
    for(const c of [a,b]){assert.ok(c.motion.grant(true));assert.ok(c.motion.receive(c.motion.simulate()));}
    const held=b.motion.simulate();
    if(event==='delay'){
      const key=h.challenge();assert.equal(b.motion.grant(true),false);assert.ok(h.reply(key));
    }else{
      if(event==='disconnect')h.linkMobile(false);
      else {h.silence();h.advance(3000);}
      assert.ok(h.linkMobile(true));assert.ok(b.acknowledge(b.notice()));
    }
    assert.ok(a.motion.state().active);assert.equal(b.motion.state().enabled,false);
    assert.ok(b.motion.grant(true));assert.equal(b.motion.receive(held),false);quiet(h);
  });
}
for(const [profile,ids] of [['home',['A','K1','B','T1','M1','L1','P1','P2']],['work',['W-A','K2','W-T','W-P']]]){
  for(const id of ids)test(profile+' '+id+' firmware gates both clients and never restores consent',()=>{
    const {h,a,b}=start('desktop',profile),entry=()=>h.inventory().find(d=>d.id===id);
    assert.deepEqual(h.inventory().map(d=>d.id),ids);
    const row=c=>c.view().find(r=>r.target.id===id);
    const camera=id.startsWith('K'),temperature=['T1','W-T'].includes(id);
    const previous=[];
    for(const c of [a,b]){
      if(camera){
        assert.ok(c.motion.grant(true));assert.ok(c.motion.receive(c.motion.simulate()));
        const key=c.camera.request();previous.push(key);
        if(c===a)assert.ok(c.camera.approve(key,true));
      }else{
        assert.ok(c.grant(row(c).target,true));previous.push(row(c));
      }
    }
    for(const v of ['1.0','3.0','unknown','2.0']){
      const old=entry();
      assert.ok(h.simulateVersion(old,v));
      assert.equal(old.id,null);assert.equal(old.name,null);
      assert.equal(h.simulateVersion(old,'2.0'),false);
      assert.equal(entry().version,v);
      assert.equal(entry().supports('write'),false);
      for(const [i,c] of [a,b].entries()){
        if(camera){
          assert.equal(c.camera.state().phase,'closed');
          assert.equal(c.camera.approve(previous[i],true),false);
          assert.equal(c.motion.state().enabled,false);
          const event=['1.0','2.0'].includes(v);
          assert.equal(entry().supports('event'),event);
          assert.equal(c.motion.grant(true),event);
          assert.equal(!!c.camera.request(),v==='2.0');
        }else{
          const allowed=v==='2.0'||(temperature&&v==='1.0');
          assert.equal(previous[i].value,null);assert.equal(previous[i].target.id,null);
          assert.equal(c.grant(previous[i].target,true),false);
          assert.equal(row(c).enabled,false);assert.equal(row(c).value,null);
          assert.equal(entry().supports('read'),allowed);
          assert.equal(row(c).supported,allowed);
          assert.equal(c.grant(row(c).target,true),allowed);
          assert.equal(c.refresh(row(c).target),allowed);
        }
      }
    }
    quiet(h);
  });
}
test('version fixture rejects stale profiles, invalid selectors and foreign handles',()=>{
  const {h,a,b}=start(),old=h.inventory(),other=start().h.inventory()[0];
  for(const key of [other,{id:'A'},null])assert.equal(h.simulateVersion(key,'1.0'),false);
  for(const v of [null,2,'','2.0 ','__proto__'])assert.equal(h.simulateVersion(old[0],v),false);
  assert.ok(h.simulateVersion(old[0],'3.0'));
  const stale=h.inventory();
  assert.ok(b.select('work'));assert.deepEqual(h.inventory(),[]);
  assert.ok(stale.every(e=>e.id===null&&!e.supports('read')));
  assert.ok(a.acknowledge(a.notice()));assert.ok(h.inventory()[0].supports('read'));
  assert.ok(a.select('home'));assert.equal(h.inventory()[0].version,'3.0');
  assert.equal(h.simulateVersion(stale[0],'2.0'),false);
  h.restart();assert.deepEqual(h.inventory(),[]);
  assert.ok(a.select('home'));assert.equal(a.view()[0].supported,false);quiet(h);
});
test('one version change during delay leaves other readings intact and blocks stale grants',()=>{
  const {h,a,b}=monitorHome(),ticket=h.challenge(),old=b.view()[5];
  assert.ok(h.simulateVersion(h.inventory().find(e=>e.id==='P1'),'unknown'));
  assert.equal(old.value,null);assert.ok(h.reply(ticket));
  for(const c of [a,b]){
    assert.equal(c.view().filter(r=>r.enabled).length,6);
    assert.equal(c.grant(c.view()[5].target,true),false);
    assert.notEqual(c.view()[6].value,null);
  }
  quiet(h);
});
for(const [profile,slots] of [['home',['A','B','K1','T1','M1','L1','P1','P2']],['work',['W-A','W-T','W-P','K2']]]){
  for(const slot of slots)test(profile+' '+slot+' replacement requires exact new serial then fresh client consent',()=>{
    const {h,a,b}=start('desktop',profile);
    const find=()=>h.inventory().find(x=>x.id===slot);
    const before=find(),serial=before.serial,name=before.name,isCamera=before.kind==='camera';
    const row=c=>c.view().find(r=>r.target.id===slot);
    const saved=[a,b].map(c=>{
      if(!isCamera){
        assert.ok(c.grant(row(c).target,true));return row(c);
      }
      assert.ok(c.motion.grant(true));
      assert.ok(c.motion.receive(c.motion.simulate()));
      const key=c.camera.request();
      if(c===a)assert.ok(c.camera.approve(key,true));
      return {frame:c.camera,motion:c.motion,key,event:c.motion.simulate()};
    });
    assert.ok(h.replaceDevice(before));
    const newer=find(),current=newer.serial;
    assert.equal(before.serial,null);assert.equal(newer.name,name);assert.notEqual(current,serial);
    assert.equal(h.replaceDevice(before),false);
    assert.equal(h.verifyDevice(before,current),false);
    for(const wrong of [serial,name,slot,null,undefined,current+' ',h.inventory().find(d=>d.id!==slot).serial]){
      assert.equal(h.verifyDevice(newer,wrong),false);
    }
    const locked=[a,b].map((c,i)=>{
      const old=saved[i];
      if(isCamera){
        assert.equal(old.frame.state().phase,'closed');assert.equal(old.motion.state().active,false);
        assert.equal(c.camera.request(),null);assert.equal(c.motion.grant(true),false);
        return c.motion;
      }
      assert.equal(old.value,null);assert.equal(old.target.id,null);assert.equal(old.target.serial,null);
      const r=row(c);assert.equal(r.target.serial,current);
      assert.equal(c.grant(r.target,true),false);return r.target;
    });
    assert.ok(h.verifyDevice(newer,current));assert.equal(h.verifyDevice(newer,current),false);
    assert.ok(find().verified);assert.equal(find().serial,current);
    for(const [i,c] of [a,b].entries()){
      const old=saved[i];
      if(isCamera){
        assert.equal(old.frame.request(),null);assert.equal(old.motion.grant(true),false);
        assert.equal(locked[i].grant(true),false);
        assert.equal(c.camera.state().phase,'closed');assert.equal(c.motion.state().enabled,false);
        assert.equal(c.motion.grant(false),false);assert.ok(c.motion.grant(true));
        assert.equal(c.motion.receive(old.event),false);assert.ok(c.motion.receive(c.motion.simulate()));
        const fresh=c.camera.request();assert.ok(fresh);
        assert.equal(c.camera.approve(old.key,true),false);assert.ok(c.camera.approve(fresh,true));
      }else{
        assert.equal(c.grant(locked[i],true),false);assert.equal(c.grant(old.target,true),false);
        const r=row(c);assert.equal(r.enabled,false);assert.equal(r.value,null);
        assert.equal(c.grant(r.target,false),false);assert.ok(c.grant(r.target,true));
        assert.notEqual(row(c).value,null);assert.equal(old.value,null);
      }
    }
    quiet(h);
  });
}
test('repeated replacement, profile switch, version change and restart cannot bypass verification',()=>{
  const {h,a,b}=start(),find=()=>h.inventory().find(x=>x.id==='P1');
  assert.equal(h.replaceDevice({id:'P1'}),false);
  assert.ok(h.replaceDevice(find()));const first=find(),serial=first.serial;
  assert.ok(h.replaceDevice(first));const second=find(),fresh=second.serial;
  assert.equal(h.verifyDevice(second,serial),false);
  assert.ok(h.simulateVersion(second,'3.0'));assert.equal(find().verified,false);
  const stale=find();assert.ok(b.select('work'));assert.equal(h.verifyDevice(stale,fresh),false);
  h.restart();assert.ok(a.select('home'));assert.equal(find().verified,false);
  assert.equal(h.verifyDevice(stale,fresh),false);assert.ok(h.verifyDevice(find(),fresh));
  assert.equal(find().supports('read'),false);
  assert.equal(a.grant(a.view()[5].target,true),false);quiet(h);
});
test('same-name peer and desktop grants survive replacement during mobile delay',()=>{
  const {h,a,b}=monitorHome(),probe=h.challenge();
  const entry=h.inventory().find(e=>e.id==='P1');
  assert.ok(h.replaceDevice(entry));assert.ok(h.reply(probe));
  for(const c of [a,b]){
    assert.equal(c.view().filter(r=>r.enabled).length,6);
    assert.equal(c.view()[5].value,null);assert.notEqual(c.view()[6].value,null);
  }
  quiet(h);
});

// One hub per journey. Never recreate the fixture between failure and recovery.
for(const profile of ['home','work']){
  for(const loss of ['disconnect','timeout','pending']){
    for(const restart of ['offline','before-notice']){
      test('acceptance '+profile+' / '+loss+' / restart '+restart,()=>{
        const {h,a,b}=start('desktop',profile);
        const [lamp,temp,plug]=profile==='home'?['A','T1','P1']:['W-A','W-T','W-P'];
        const row=(c,id)=>c.view().find(r=>r.target.id===id);
        const device=id=>h.inventory().find(d=>d.id===id);
        const clients=[a,b],previous=device(plug),serial=previous.serial;
        const saved=clients.map(c=>{
          for(const id of [lamp,temp,plug])assert.ok(c.grant(row(c,id).target,true));
          const rows=[lamp,temp,plug].map(id=>row(c,id));
          assert.ok(rows.every(r=>r.enabled&&r.value!==null));
          assert.ok(c.motion.grant(true));assert.ok(c.motion.receive(c.motion.simulate()));
          const key=c.camera.request();assert.ok(key);
          if(c===a)assert.ok(c.camera.approve(key,true));
          return {rows,key,frame:c.camera,motion:c.motion,event:c.motion.simulate()};
        });
        assert.ok(h.replaceDevice(previous));
        const replacement=device(plug),fresh=replacement.serial;
        assert.notEqual(fresh,serial);assert.equal(h.verifyDevice(replacement,serial),false);
        assert.ok(h.simulateVersion(device(lamp),'3.0'));
        for(const c of clients){
          for(const id of [lamp,plug]){
            assert.equal(row(c,id).value,null);assert.equal(c.grant(row(c,id).target,true),false);
          }
          assert.ok(row(c,temp).enabled);assert.ok(c.motion.state().active);
        }
        quiet(h);
        const probe=h.challenge();assert.ok(probe);
        if(loss==='disconnect')assert.ok(h.linkMobile(false));
        if(loss==='timeout'){h.advance(2999);assert.ok(b.online());h.advance(1);assert.ok(h.timedOut());}
        if(loss==='pending')h.advance(800);
        let priorNotice=null;
        if(restart==='before-notice'){
          if(b.online())assert.ok(h.linkMobile(false));
          assert.ok(h.linkMobile(true));priorNotice=b.notice();assert.ok(priorNotice);
        }
        h.restart();hidden(a);hidden(b);assert.deepEqual(h.inventory(),[]);
        assert.equal(h.reply(probe),false);quiet(h);
        assert.ok(a.select(profile));if(!b.online())assert.ok(h.linkMobile(true));
        if(priorNotice)assert.equal(b.acknowledge(priorNotice),false);
        hidden(b);assert.ok(b.acknowledge(b.notice()));
        assert.equal(h.reply(probe),false);
        assert.equal(device(plug).serial,fresh);assert.equal(device(plug).verified,false);
        assert.equal(device(lamp).version,'3.0');
        assert.equal(h.verifyDevice(replacement,fresh),false);
        const clean=()=>{
          for(const [i,c] of clients.entries()){
            const old=saved[i];
            assert.ok(c.view().every(r=>!r.enabled&&r.value===null));
            assert.equal(c.camera.state().phase,'closed');assert.equal(c.motion.state().enabled,false);
            assert.equal(old.frame.request(),null);assert.equal(old.motion.grant(true),false);
            assert.equal(c.camera.approve(old.key,true),false);assert.equal(c.motion.receive(old.event),false);
            for(const r of old.rows){
              assert.equal(r.value,null);assert.equal(r.target.serial,null);
              assert.equal(c.grant(r.target,true),false);assert.equal(c.refresh(r.target),false);
            }
          }
          quiet(h);
        };
        clean();
        assert.ok(h.verifyDevice(device(plug),fresh));assert.ok(h.simulateVersion(device(lamp),'2.0'));
        clean();
        assert.ok(a.grant(row(a,plug).target,true));assert.equal(row(b,plug).value,null);
        for(const [i,c] of clients.entries()){
          assert.ok(c.motion.grant(true));assert.equal(c.motion.receive(saved[i].event),false);
          assert.equal(c.motion.state().active,false);
          const key=c.camera.request();assert.ok(key);
          assert.equal(c.camera.approve(saved[i].key,true),false);
          assert.ok(c.camera.approve(key,true));
        }
        quiet(h);
      });
    }
  }
}
