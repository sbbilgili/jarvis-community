'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {createDisplays}=require('../web/displays-lab.js');
const names=['desk','pocket'];
function connect(h,id){
  assert.ok(h.begin(id));assert.ok(h.pair(id,h.state(id).code,true));
}
function setup(){
  const h=createDisplays();
  for(const id of names)connect(h,id);
  return h;
}
function screens(h,id,task){
  const text=task==='walk'?'08.00 · Parkta yürüyüş':'20.00 · Kitap oku';
  for(const screen of names)assert.equal(h.summary(screen),id===screen?text:null);
}
function recover(h,id,event){
  assert.equal(h.resume(id,false),false);
  assert.ok(h.resume(id,true));
  if(event==='sleep'){assert.ok(h.state(id).locked);assert.ok(h.resume(id,true));}
  if(event==='disconnect'){assert.equal(h.state(id).paired,false);connect(h,id);}
  assert.ok(h.active(id));
}
for(const id of names){
  const other=names.find(x=>x!==id);
  for(const task of ['walk','read'])for(const event of ['lock','sleep','disconnect'])
  for(const shown of [false,true])for(const affected of [id,other]){
    test(['Shared display',id,task,event,shown,affected].join(' '),()=>{
      const h=setup(),grant=h.select(id,task);
      assert.ok(grant);screens(h);
      assert.equal(h.approve(other,grant,true),false);
      if(shown)assert.ok(h.approve(id,grant,true));
      screens(h,shown?id:null,task);
      assert.ok(h.interrupt(affected,event));
      if(affected===id){
        screens(h);assert.equal(h.status().target,null);
        assert.equal(h.approve(id,grant,true),false);
        assert.equal(h.approve(other,grant,true),false);
        assert.ok(h.active(other));
        recover(h,id,event);screens(h);
        assert.equal(h.approve(id,grant,true),false);
        const fresh=h.select(other,task);screens(h);
        assert.equal(h.approve(other,grant,true),false);
        assert.equal(h.approve(other,fresh,false),false);
        assert.equal(h.approve(other,fresh,true),false);screens(h);
        const next=h.select(other,task);screens(h);
        assert.ok(h.approve(other,next,true));screens(h,other,task);
        assert.equal(h.approve(other,next,true),false);
      }else{
        screens(h,shown?id:null,task);recover(h,other,event);
        assert.equal(h.approve(id,grant,true),!shown);
        screens(h,id,task);
      }
      h.stop();screens(h);assert.ok(names.every(x=>!h.state(x).paired));
    });
  }
  test('Replace target and reject late approvals '+id,()=>{
    const h=setup(),a=h.select(id,'read'),b=h.select(other,'walk');
    assert.equal(h.approve(id,a,true),false);
    assert.ok(h.approve(other,b,true));screens(h,other,'walk');
    const c=h.select(id,'read');screens(h);h.advance(15000);
    assert.equal(h.approve(id,c,true),false);
    assert.ok(h.approve(id,h.select(id,'walk'),true));h.advance(4999);screens(h,id,'walk');
    h.advance(1);screens(h);assert.equal(h.status().target,null);
    assert.equal(h.select(id,'foreign'),null);
    assert.equal(h.select('unknown','walk'),null);
  });
}
test('Pairing codes and authorizations are scoped to the simulated device',()=>{
  const h=createDisplays();
  names.forEach(id=>h.begin(id));
  const codes=names.map(id=>h.state(id).code);
  assert.equal(h.pair('desk',codes[1],true),false);
  assert.equal(h.pair('pocket',codes[0],true),false);
  names.forEach(id=>assert.equal(h.select(id,'walk'),null));
  screens(h);
});

// Hold both messages at the same simulated instant. Cover every ordering of
// the two deliveries and one duplicate of each, checking after each event.
for(const latest of names)for(const task of ['walk','read'])for(const owner of ['desktop','mobile']){
  const older=names.find(n=>n!==latest),prior=owner==='desktop'?'mobile':'desktop';
  for(const order of ['0011','0101','0110','1001','1010','1100']){
    test(['Display race',latest,task,owner,order].join(' '),()=>{
      const h=setup(),a=h.clients[prior],b=h.clients[owner];
      const old=a.prepare(older,h.select(older,task),true);
      const grant=h.select(latest,task),current=b.prepare(latest,grant,true);
      assert.ok(old&&current);
      assert.equal(b.prepare(latest,grant,true),null);
      assert.equal(a.receive(current),false);assert.equal(b.receive(old),false);
      screens(h);
      let shown=false;
      for(const step of order){
        const expected=step==='1'&&!shown;
        const result=step==='1'?b.receive(current):a.receive(old);
        assert.equal(result,expected);
        shown=shown||expected;
        assert.equal(h.displayCount(),Number(shown));
        screens(h,shown?latest:null,task);
      }
      h.advance(4999);
      assert.equal(b.receive(current),false);
      assert.equal(h.approve(latest,grant,true),false);
      assert.equal(h.status().remaining,1);
      h.advance(1);screens(h);
      assert.equal(b.receive(current),false);assert.equal(a.receive(old),false);
      assert.equal(h.displayCount(),1);
    });
  }
}
for(const id of names){
  for(const action of ['lock','sleep','disconnect','cancel','stop','expiry','reselect']){
    test('Queued approval invalidation '+id+' '+action,()=>{
      const h=setup(),{desktop,mobile}=h.clients;
      const g=h.select(id,'walk');
      assert.equal(desktop.prepare(id,g,false),null);
      assert.equal(desktop.prepare(id==='desk'?'pocket':'desk',g,true),null);
      const x=desktop.prepare(id,g,true),y=mobile.prepare(id,g,true);
      assert.ok(x&&y);
      if(action==='stop'){h.stop();names.forEach(n=>connect(h,n));}
      else if(action==='expiry')h.advance(15000);
      else if(action==='cancel')h.clear();
      else if(action!=='reselect'){assert.ok(h.interrupt(id,action));recover(h,id,action);}
      const fresh=h.select(id,'walk');
      assert.equal(desktop.receive(x),false);assert.equal(mobile.receive(y),false);
      screens(h);assert.equal(h.displayCount(),0);
      if(action==='stop')assert.equal(mobile.prepare(id,fresh,true),null);
      const current=h.clients.mobile;
      assert.ok(current.receive(current.prepare(id,fresh,true)));
      screens(h,id,'walk');assert.equal(h.displayCount(),1);
    });
  }
  for(const first of ['mobile','desktop'])test('Same grant '+id+' '+first,async()=>{
    const h=setup(),g=h.select(id,'read');
    const clients=[h.clients[first],h.clients[first==='desktop'?'mobile':'desktop']];
    const packets=clients.map(c=>c.prepare(id,g,true));
    const results=await Promise.all(clients.map((c,i)=>Promise.resolve().then(()=>c.receive(packets[i]))));
    assert.deepEqual(results,[true,false]);screens(h,id,'read');assert.equal(h.displayCount(),1);
  });
}

for(const id of names)for(const from of ['desktop','mobile']){
  const to=from==='desktop'?'mobile':'desktop';
  const other=names.find(x=>x!==id);
  for(const task of ['walk','read'])for(const when of [0,4999,5000,60000,'lock','sleep','disconnect','cancel']){
    test(['Lost display response',id,from,task,when].join(' '),()=>{
      const h=setup(),a=h.clients[from],b=h.clients[to],g=h.select(id,task);
      const packet=a.prepare(id,g,true),waiting=b.prepare(id,g,true);
      assert.equal(a.loseReply(packet),null);
      screens(h,id,task);
      const handle=h.recovery();
      assert.deepEqual(handle,{next:to});
      assert.ok(Object.isFrozen(handle));
      assert.equal(h.displayCount(),1);
      assert.equal(a.takeOver(handle,true),false);
      assert.equal(b.takeOver({...handle},true),false);
      assert.equal(b.takeOver(handle,false),false);
      assert.equal(h.select(other,task),null);
      assert.equal(a.receive(packet),false);
      assert.equal(b.receive(waiting),false);
      assert.equal(b.loseReply(waiting),null);
      assert.equal(h.recovery(),handle);
      if(typeof when==='number')h.advance(when);
      else if(when==='cancel')h.clear();
      else {assert.ok(h.interrupt(id,when));recover(h,id,when);}
      screens(h,typeof when==='number'&&when<5000?id:null,task);
      assert.ok(b.takeOver(handle,true));
      assert.equal(h.recovery(),null);
      screens(h);
      assert.equal(h.displayCount(),1);
      assert.equal(h.status().target,null);
      assert.equal(h.status().task,null);
      assert.equal(h.approve(id,g,true),false);
      assert.equal(b.receive(waiting),false);
      assert.equal(h.select('',task),null);
      assert.equal(h.select(other,''),null);
      h.advance(60000);screens(h);
      const fresh=h.select(other,task);
      assert.ok(fresh);screens(h);
      assert.equal(b.takeOver(handle,true),false);
      assert.equal(a.receive(packet),false);
      assert.equal(b.prepare(other,fresh,false),null);
      assert.equal(h.displayCount(),1);
      assert.ok(b.receive(b.prepare(other,fresh,true)));
      screens(h,other,task);assert.equal(h.displayCount(),2);
    });
  }
  test('Retired recovery cannot affect next loss '+id+from,()=>{
    const h=setup(),a=h.clients[from],b=h.clients[to];
    function lose(){
      const sender=h.clients[from];
      sender.loseReply(sender.prepare(id,h.select(id,'walk'),true));return h.recovery();
    }
    const old=lose();h.stop();names.forEach(n=>connect(h,n));
    assert.equal(b.takeOver(old,true),false);
    const current=lose();assert.notEqual(old,current);
    assert.equal(b.takeOver(old,true),false);screens(h,id,'walk');
    assert.equal(b.takeOver(current,true),false);
    assert.equal(h.clients[to].takeOver(old,true),false);
    assert.ok(h.clients[to].takeOver(current,true));screens(h);assert.equal(h.displayCount(),2);
  });
}

for(const id of names)for(const from of ['desktop','mobile']){
  const to=from==='desktop'?'mobile':'desktop';
  for(const task of ['walk','read'])for(const delay of [0,4999,5000,60000])for(const next of names){
    test(['Restart after display',id,from,task,delay,next].join(' '),()=>{
      const h=createDisplays(),codes={};
      for(const n of names){
        h.begin(n);codes[n]=h.state(n).code;
        assert.ok(h.pair(n,codes[n],true));
      }
      const old=h.clients,g=h.select(id,task);
      const sent=old[from].prepare(id,g,true),waiting=old[to].prepare(id,g,true);
      old[from].loseReply(sent);
      const lost=h.recovery();
      assert.equal(lost.next,to);screens(h,id,task);
      h.advance(delay);screens(h,delay<5000?id:null,task);
      assert.equal(h.restartCenter(),2);
      const fresh=h.clients;
      function noReplay(){
        assert.equal(old[to].takeOver(lost,true),false);
        assert.equal(fresh[to].takeOver(lost,true),false);
        for(const clients of [old,fresh]){
          assert.equal(clients[from].receive(sent),false);
          assert.equal(clients[to].receive(waiting),false);
          clients[from].loseReply(sent);
          assert.equal(clients[from].prepare(id,g,true),null);
        }
        assert.equal(h.approve(id,g,true),false);
        assert.equal(h.recovery(),null);screens(h);
        assert.equal(h.displayCount(),1);
      }
      noReplay();h.advance(60000);noReplay();
      for(const n of names){
        assert.equal(h.state(n).paired,false);assert.equal(h.state(n).code,null);
        assert.equal(h.select(n,task),null);
        assert.ok(h.begin(n));assert.notEqual(h.state(n).code,codes[n]);
        assert.equal(h.pair(n,codes[n],true),false);
      }
      connect(h,next);noReplay();
      assert.equal(h.status().target,null);assert.equal(h.status().task,null);
      assert.equal(h.select('',task),null);assert.equal(h.select(next,''),null);
      const newGrant=h.select(next,task);assert.ok(newGrant);noReplay();
      assert.equal(old[to].prepare(next,newGrant,true),null);
      assert.equal(fresh[to].prepare(next,newGrant,false),null);
      const packet=fresh[to].prepare(next,newGrant,true);
      assert.ok(packet);assert.equal(old[to].receive(packet),false);noReplay();
      assert.ok(fresh[to].receive(packet));screens(h,next,task);
      assert.equal(fresh[to].receive(packet),false);assert.equal(h.displayCount(),2);
    });
  }
  test('Repeated restart retires pairing challenges and takeover '+id+from,()=>{
    const h=setup(),a=h.clients;
    a[from].loseReply(a[from].prepare(id,h.select(id,'read'),true));
    const handle=h.recovery();
    h.restartCenter();assert.ok(h.begin(id));const code=h.state(id).code;
    assert.equal(h.restartCenter(),3);assert.equal(h.pair(id,code,true),false);
    connect(h,id);const b=h.clients;
    b[from].loseReply(b[from].prepare(id,h.select(id,'read'),true));
    const active=h.recovery();
    assert.equal(b[to].takeOver(handle,true),false);
    assert.equal(a[to].takeOver(active,true),false);
    assert.ok(b[to].takeOver(active,true));screens(h);assert.equal(h.displayCount(),2);
  });
}

for(const profile of ['home','work']){
  const home=profile==='home',other=home?'work':'home';
  const id=home?'desk':'pocket',peer=home?'pocket':'desk';
  const ids=home?['walk','read']:['team','plan'],foreign=home?['team','plan']:['walk','read'];
  const summaries=home?['08.00 · Parkta yürüyüş','20.00 · Kitap oku']:['09.30 · Toplantıya katıl','14.00 · Planı incele'];
  for(const task of ids)for(const from of ['desktop','mobile'])for(const phase of ['pending','shown','loss','expired']){
    test(['Profile round trip',profile,task,from,phase].join(' '),()=>{
      const h=createDisplays(profile),to=from==='desktop'?'mobile':'desktop';
      connect(h,id);
      const old=h.clients,g=h.select(id,task),packet=old[from].prepare(id,g,true);
      const delayed=old[to].prepare(id,g,true);
      assert.ok(packet&&delayed);
      if(phase==='shown')assert.ok(old[from].receive(packet));
      if(['loss','expired'].includes(phase))old[from].loseReply(packet);
      const handle=h.recovery();
      if(phase==='expired')h.advance(5000);
      if(phase==='loss'||phase==='shown')assert.equal(h.summary(id),summaries[ids.indexOf(task)]);
      if(phase==='loss'||phase==='expired')assert.ok(handle);
      function retired(){
        assert.equal(h.recovery(),null);
        assert.equal(h.approve(id,g,true),false);
        for(const c of [old,h.clients]){
          assert.equal(c[from].receive(packet),false);
          assert.equal(c[to].receive(delayed),false);
          assert.equal(c[to].takeOver(handle,true),false);
          c[from].loseReply(packet);
        }
        assert.equal(h.recovery(),null);screens(h);
      }
      assert.ok(h.switchProfile(other));retired();
      assert.equal(h.state(id),null);assert.equal(h.active(id),false);
      assert.equal(h.begin(id),false);assert.equal(h.interrupt(id,'disconnect'),false);
      assert.equal(h.resume(id,true),false);
      assert.deepEqual(h.tasks().map(t=>t[0]),foreign);
      assert.equal(h.status().target,null);assert.equal(h.status().task,null);
      connect(h,peer);
      assert.equal(h.select(peer,task),null);
      assert.equal(h.select(id,foreign[0]),null);
      const otherGrant=h.select(peer,foreign[0]);assert.ok(otherGrant);
      assert.equal(old[from].prepare(peer,otherGrant,true),null);retired();
      assert.ok(h.approve(peer,otherGrant,true));
      assert.equal(h.summary(peer),home?'09.30 · Toplantıya katıl':'08.00 · Parkta yürüyüş');
      assert.ok(h.switchProfile(profile));retired();
      assert.ok(h.state(id).paired);assert.equal(h.state(peer),null);
      assert.deepEqual(h.tasks().map(t=>t[0]),ids);
      assert.equal(h.status().pending,false);assert.equal(h.status().target,null);
      assert.equal(h.select(id,foreign[0]),null);assert.equal(h.select('',task),null);
      assert.equal(h.select(id,''),null);
      const fresh=h.select(id,task);retired();
      assert.equal(old[to].prepare(id,fresh,true),null);
      const token=h.clients[to].prepare(id,fresh,true);
      assert.equal(old[to].receive(token),false);screens(h);
      assert.ok(h.clients[to].receive(token));assert.equal(h.summary(id),summaries[ids.indexOf(task)]);
      assert.equal(h.displayCount(),1);
    });
  }
  test('Retire pending pairing and isolate shared mode '+profile,()=>{
    const h=createDisplays(profile);assert.ok(h.begin(id));
    const code=h.state(id).code;
    assert.ok(h.switchProfile(other));assert.ok(h.switchProfile(profile));
    assert.equal(h.state(id).code,null);
    assert.ok(h.begin(id));assert.notEqual(h.state(id).code,code);
    assert.equal(h.pair(id,code,true),false);connect(h,id);
    const grant=h.select(id,ids[0]);
    assert.ok(h.switchProfile('shared'));
    assert.equal(h.state(id).paired,false);assert.equal(h.approve(id,grant,true),false);
    connect(h,id);assert.ok(h.approve(id,h.select(id,'walk'),true));
    assert.ok(h.switchProfile(profile));screens(h);assert.equal(h.state(id).paired,false);
    assert.equal(h.switchProfile('unknown'),false);
  });
}

for(const start of ['home','work'])for(const roundTrip of [false,true]){
  for(const phase of ['queued','visible','desktopLoss','mobileLoss','expired'])for(const reboot of [false,true]){
    test(['Offline mobile',start,roundTrip,phase,reboot].join(' '),()=>{
      const h=createDisplays(start),id=start==='home'?'desk':'pocket',task=id==='desk'?'walk':'team';
      connect(h,id);
      const original=h.clients,g=h.select(id,task);
      const a=original.desktop.prepare(id,g,true),b=original.mobile.prepare(id,g,true);
      if(phase==='visible')assert.ok(original.mobile.receive(b));
      if(phase==='desktopLoss'||phase==='expired')original.desktop.loseReply(a);
      if(phase==='mobileLoss')original.mobile.loseReply(b);
      if(phase==='expired')h.advance(5000);
      const old=h.recovery();
      if(phase.includes('Loss')||phase==='expired')assert.ok(old);
      assert.ok(h.mobileLink(false));screens(h);
      assert.ok(h.state(id).paired);
      assert.equal(original.mobile.view(),null);
      assert.ok(h.switchProfile(start==='home'?'work':'home'));
      if(roundTrip)assert.ok(h.switchProfile(start));
      if(reboot)h.restartCenter();
      const target=h.profile()==='home'?'desk':'pocket',job=target==='desk'?'read':'plan';
      if(!h.state(target).paired)connect(h,target);
      const offline=h.clients.mobile;
      assert.equal(offline.view(),null);
      const pending=h.select(target,job);
      const desktopPacket=h.clients.desktop.prepare(target,pending,true);
      assert.ok(desktopPacket);
      assert.equal(offline.prepare(target,pending,true),null);
      assert.ok(h.mobileLink(true));assert.equal(h.mobileLink(true),false);
      const fresh=h.clients.mobile;
      const empty={profile:h.profile(),target:null,task:null,pending:false,takeover:null};
      assert.deepEqual(fresh.view(),empty);
      assert.equal(fresh.prepare(target,pending,true),null);
      h.clients.desktop.loseReply(desktopPacket);
      assert.equal(h.recovery(),null);screens(h);
      assert.equal(h.select(target,job,offline),null);
      assert.ok(h.select(target,job,h.clients.desktop));
      assert.deepEqual(fresh.view(),empty);
      for(const m of [offline,original.mobile,fresh]){
        assert.equal(m.receive(b),false);assert.equal(m.takeOver(old,true),false);
        assert.equal(m.prepare(id,g,true),null);
      }
      assert.equal(original.desktop.receive(a),false);
      assert.equal(h.clients.desktop.takeOver(old,true),false);
      assert.equal(h.approve(id,g,true),false);screens(h);
      const choice=h.select(target,job);
      assert.equal(fresh.prepare(target,choice,false),null);
      const token=fresh.prepare(target,choice,true);assert.ok(token);
      for(const m of [original.mobile,offline]){
        assert.equal(m.view(),null);assert.equal(m.receive(token),false);
      }
      screens(h);assert.ok(fresh.receive(token));
      assert.equal(h.summary(target),target==='desk'?'20.00 · Kitap oku':'14.00 · Planı incele');
      assert.equal(fresh.receive(token),false);assert.equal(h.displayCount(),1);
    });
  }
}
for(const initial of ['home','work'])test('Desktop remains usable during mobile outage '+initial,()=>{
  const h=createDisplays(initial),id=initial==='home'?'desk':'pocket',job=id==='desk'?'walk':'team';
  connect(h,id);h.mobileLink(false);
  const g=h.select(id,job),c=h.clients.desktop;
  assert.ok(c.receive(c.prepare(id,g,true)));
  const text=h.summary(id);assert.ok(text);assert.equal(h.clients.mobile.view(),null);
  h.mobileLink(true);assert.equal(h.clients.mobile.view().task,null);
  assert.equal(h.summary(id),text);assert.equal(h.displayCount(),1);
  h.advance(5000);screens(h);
});

for(const start of ['home','work'])for(const trip of [false,true]){
  for(const phase of ['queued','shown','desktopLoss','mobileLoss'])
  for(const first of ['profile','link'])for(const reboot of [false,true]){
    test(['Delayed notices',start,trip,phase,first,reboot].join(' '),()=>{
      const h=createDisplays(start),id=start==='home'?'desk':'pocket',job=id==='desk'?'walk':'team';
      connect(h,id);
      const old=h.clients,g=h.select(id,job),a=old.desktop.prepare(id,g,true),b=old.mobile.prepare(id,g,true);
      if(phase==='shown')assert.ok(old.mobile.receive(b));
      if(phase==='desktopLoss')old.desktop.loseReply(a);
      if(phase==='mobileLoss')old.mobile.loseReply(b);
      const handoff=h.recovery();
      const online=h.notice('link');
      h.mobileLink(false);
      const offline=h.notice('link'),profile=h.notice('profile');
      const stale=first==='profile'?[profile,offline,online]:[offline,profile,online];
      const other=start==='home'?'work':'home';
      h.switchProfile(other);
      if(trip)h.switchProfile(start);
      if(reboot)h.restartCenter();
      assert.ok(h.mobileLink(true));
      const current=h.clients.mobile;
      const device=h.profile()==='home'?'desk':'pocket',task=device==='desk'?'read':'plan';
      if(!h.state(device).paired)connect(h,device);
      function rejectOld(){
        const view=current.view(),counter=h.displayCount(),status=h.status(),summary=h.summary(device);
        for(const n of [...stale,...stale]){
          assert.equal(h.deliverNotice(n),false);
          assert.equal(h.clients.mobile,current);
          assert.equal(h.mobileOnline(),true);
          assert.equal(h.profile(),trip?start:other);
          assert.deepEqual(current.view(),view);
          assert.deepEqual(h.status(),status);
          assert.equal(h.summary(device),summary);
          assert.equal(h.displayCount(),counter);
        }
        assert.equal(old.mobile.view(),null);
        assert.equal(current.receive(b),false);assert.equal(h.clients.desktop.receive(a),false);
        assert.equal(h.approve(id,g,true),false);
        assert.equal(current.takeOver(handoff,true),false);
        assert.equal(h.clients.desktop.takeOver(handoff,true),false);
        assert.equal(h.recovery(),null);
      }
      rejectOld();screens(h);
      assert.deepEqual(current.view(),{profile:trip?start:other,target:null,task:null,pending:false,takeover:null});
      const grant=h.select(device,task);
      const valid=current.prepare(device,grant,true);assert.ok(valid);
      rejectOld();screens(h);assert.ok(current.receive(valid));
      h.advance(4999);rejectOld();assert.equal(h.status().remaining,1);
      assert.equal(h.summary(device),device==='desk'?'20.00 · Kitap oku':'14.00 · Planı incele');
      h.advance(1);rejectOld();screens(h);assert.equal(h.displayCount(),1);
    });
  }
}
for(const kind of ['profile','link']){
  test('Ordered independent observations '+kind,()=>{
    const h=setup(),other=kind==='link'?'profile':'link';
    const first=h.notice(kind),second=h.notice(other),latest=h.notice(kind);
    assert.ok(h.deliverNotice(latest));assert.ok(h.deliverNotice(second));
    assert.equal(h.deliverNotice(first),false);assert.equal(h.deliverNotice(latest),false);
    assert.equal(h.deliverNotice({...latest}),false);
    assert.equal(h.deliverNotice(setup().notice(kind)),false);
    assert.equal(h.deliverNotice(null),false);
    const same=h.notice(kind);
    h.mobileLink(false);h.mobileLink(true);
    assert.equal(h.deliverNotice(same),false);
    const before=h.notice(kind);
    h.restartCenter();assert.equal(h.deliverNotice(before),false);
    assert.ok(h.deliverNotice(h.notice(kind)));
  });
  test('Old observation cannot displace a current handoff '+kind,()=>{
    const h=setup(),old=h.notice(kind);
    h.mobileLink(false);h.mobileLink(true);
    const {desktop,mobile}=h.clients;
    desktop.loseReply(desktop.prepare('desk',h.select('desk','walk'),true));
    const current=h.recovery();assert.ok(current);
    assert.equal(h.deliverNotice(old),false);assert.equal(mobile.view().takeover,current);
    assert.ok(mobile.takeOver(current,true));screens(h);
    assert.equal(h.displayCount(),1);
  });
}

for(const first of names)for(const from of ['desktop','mobile'])
for(const delay of [0,4999,5000,60000])for(const phase of ['pending','handoff']){
  test(`continuous recovery from ${first} ${phase}, lost ${from} reply, restart at ${delay}ms`,()=>{
    const second=first==='desk'?'pocket':'desk';
    const task={desk:'walk',pocket:'team'},profile={desk:'home',pocket:'work'};
    const h=createDisplays(profile[first]),before=h.clients;
    const to=from==='desktop'?'mobile':'desktop';
    connect(h,first);
    const original=h.select(first,task[first]),old=before.mobile.prepare(first,original,true);
    assert.ok(old);
    if(phase==='handoff')before.desktop.loseReply(before.desktop.prepare(first,original,true));
    const handle=h.recovery();
    assert.equal(!!handle,phase==='handoff');
    assert.ok(h.mobileLink(false));
    const link=h.notice('link'),previous=h.notice('profile');
    assert.ok(h.switchProfile(profile[second]));
    connect(h,second);
    assert.ok(h.mobileLink(true));
    const cur=h.clients;
    function reverse(){
      const view=cur.mobile.view();
      assert.equal(view.profile,profile[second]);
      for(const n of [previous,link,previous,link])assert.equal(h.deliverNotice(n),false);
      assert.deepEqual(cur.mobile.view(),view);
    }
    reverse();
    assert.equal(before.mobile.view(),null);
    assert.equal(cur.mobile.receive(old),false);
    assert.equal(cur.mobile.takeOver(handle,true),false);
    screens(h);
    const grant=h.select(second,task[second]);
    const sent=cur[from].prepare(second,grant,true),queued=cur[to].prepare(second,grant,true);
    assert.ok(sent&&queued);
    reverse();
    cur[from].loseReply(sent);
    const lost=h.recovery(),notice=h.notice('link');
    assert.equal(lost.next,to);
    reverse();
    assert.equal(h.summary(first),null);
    assert.equal(h.summary(second),second==='desk'?'08.00 · Parkta yürüyüş':'09.30 · Toplantıya katıl');
    assert.equal(cur[to].receive(queued),false);
    assert.equal(cur[from].receive(sent),false);
    assert.ok(h.advance(delay));
    assert.equal(!!h.summary(second),delay<5000);
    assert.equal(h.restartCenter(),2);
    screens(h);
    assert.equal(h.recovery(),null);
    assert.equal(h.select(second,task[second]),null);
    connect(h,second);
    const fresh=h.select(second,task[second]);
    assert.ok(fresh&&fresh!==grant);
    assert.equal(h.deliverNotice(notice),false);
    assert.equal(h.approve(second,grant,true),false);
    for(const c of [cur,h.clients]){
      assert.equal(c[to].takeOver(lost,true),false);
      assert.equal(c[from].receive(sent),false);
      assert.equal(c[to].receive(queued),false);
    }
    assert.equal(cur.mobile.prepare(second,fresh,true),null);
    assert.equal(h.clients.mobile.prepare(second,fresh,false),null);
    assert.equal(h.status().pending,true);
    screens(h);
    const last=h.clients,late=h.notice('profile');
    h.stop();
    connect(h,second);
    const finalGrant=h.select(second,task[second]);
    assert.ok(finalGrant);
    assert.equal(h.deliverNotice(late),false);
    for(const c of Object.values(last)){
      assert.equal(c.view(),null);
      assert.equal(c.prepare(second,finalGrant,true),null);
    }
    h.stop();screens(h);
    assert.equal(h.displayCount(),1);
  });
}
