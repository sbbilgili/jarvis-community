'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {createDisplays}=require('../web/displays-lab.js');
const trio=['desk','pocket','watch'];
for(const ids of [trio,[...trio,'field']]){
  const last=ids.at(-1);
  function pair(h,id){
    assert.ok(h.begin(id));
    assert.ok(h.pair(id,h.state(id).code,true));
  }
  function setup(){
    const h=createDisplays('shared');
    for(const id of ids)pair(h,id);
    return h;
  }
  function check(h,target=null,task='walk'){
    const text=task==='walk'?'08.00 · Parkta yürüyüş':'20.00 · Kitap oku';
    for(const id of ids)assert.equal(h.summary(id),id===target?text:null);
  }
  for(const from of ids)for(const to of ids.filter(id=>id!==from)){
    for(const visible of [false,true])for(const event of ['switch','lock','disconnect','sleep']){
      test(`${ids.length} displays ${from} to ${to} after ${event}, visible=${visible}`,()=>{
        const h=setup(),{mobile,desktop}=h.clients;
        const old=h.select(from,'walk'),packet=mobile.prepare(from,old,true);
        assert.ok(packet);
        assert.equal(h.approve(to,old,true),false);
        check(h);
        if(visible)assert.ok(desktop.receive(desktop.prepare(from,old,true)));
        check(h,visible?from:null);
        if(event!=='switch'){
          assert.ok(h.interrupt(from,event));
          check(h);
          assert.equal(h.status().target,null);
          assert.equal(h.select(from,'walk'),null);
          assert.ok(h.resume(from,true));
          if(event==='sleep')assert.ok(h.resume(from,true));
          if(event==='disconnect')pair(h,from);
          check(h);
        }
        const next=h.select(to,'walk');
        assert.ok(next&&next!==old);
        check(h);
        assert.equal(mobile.receive(packet),false);
        assert.equal(h.approve(from,old,true),false);
        assert.equal(h.approve(to,old,true),false);
        assert.equal(h.approve(from,next,true),false);
        assert.equal(mobile.prepare(to,next,false),null);
        assert.equal(h.displayCount(),Number(visible));
        check(h);
        const one=mobile.prepare(to,next,true),two=desktop.prepare(to,next,true);
        assert.ok(one&&two);
        assert.ok(mobile.receive(one));
        assert.equal(desktop.receive(two),false);
        assert.equal(mobile.receive(one),false);
        assert.equal(h.displayCount(),Number(visible)+1);
        check(h,to);
        h.advance(5000);check(h);
        const back=h.select(from,'walk');
        assert.ok(back);
        assert.equal(h.approve(from,old,true),false);
        check(h);
      });
    }
  }
  for(const id of ids)for(const event of ['lock','disconnect']){
    test(`${ids.length} displays unrelated ${event} preserves ${id} only`,()=>{
      const h=setup(),other=ids.find(x=>x!==id);
      const grant=h.select(id,'read');
      assert.ok(h.interrupt(other,event));
      check(h);
      assert.ok(h.approve(id,grant,true));
      check(h,id,'read');
      h.restartCenter();check(h);
      for(const device of ids)assert.equal(h.state(device).paired,false);
      pair(h,id);
      assert.equal(h.approve(id,grant,true),false);check(h);
    });
  }
  test(`${last} respects its owner and forgets the shared pairing`,()=>{
    const h=setup(),g=h.select(last,'walk');
    assert.ok(h.approve(last,g,true));check(h,last);
    for(const profile of ['home','work']){
      h.switchProfile(profile);check(h);
      const mine=profile===(last==='watch'?'home':'work');
      if(mine)assert.equal(h.state(last).paired,false);
      else assert.equal(h.state(last),null);
      assert.equal(h.begin(last),mine);
    }
    h.switchProfile('shared');check(h);
    assert.equal(h.state(last).paired,false);
    pair(h,last);assert.equal(h.approve(last,g,true),false);check(h);
  });

  for(const id of ids)for(const sender of ['desktop','mobile'])
  for(const elapsed of [0,4999,5000,60000])for(const task of ['walk','read']){
    test(`${ids.length} paired screens, lost ${sender} reply on ${id} ${task}, restart at ${elapsed}ms`,()=>{
      const h=createDisplays('shared'),old=h.clients,codes={};
      for(const device of ids){
        assert.ok(h.begin(device));
        codes[device]=h.state(device).code;
        assert.ok(h.pair(device,codes[device],true));
      }
      const recipient=sender==='mobile'?'desktop':'mobile';
      const grant=h.select(id,task);
      const packet=old[sender].prepare(id,grant,true);
      const queued=old[recipient].prepare(id,grant,true);
      assert.ok(packet&&queued);
      old[sender].loseReply(packet);
      const handoff=h.recovery();
      assert.equal(handoff.next,recipient);
      check(h,id,task);
      assert.equal(h.displayCount(),1);
      assert.equal(h.select(id,task),null);
      h.advance(elapsed);check(h,elapsed<5000?id:null,task);
      assert.equal(h.restartCenter(),2);
      check(h);
      assert.equal(h.recovery(),null);
      for(const c of Object.values(old))assert.equal(c.view(),null);
      const now=h.clients;
      for(const c of Object.values(now)){
        assert.deepEqual(c.view(),{profile:'shared',target:null,task:null,pending:false,takeover:null});
      }
      for(const device of ids){
        assert.equal(h.state(device).paired,false);
        assert.equal(h.select(device,task),null);
        assert.ok(h.begin(device));
        assert.notEqual(h.state(device).code,codes[device]);
        assert.equal(h.pair(device,codes[device],true),false);
        assert.equal(h.select(device,task),null);
        pair(h,device);
        check(h);
      }
      h.advance(60000);check(h);
      assert.equal(h.status().target,null);
      const fresh=h.select(id,task);
      assert.ok(fresh&&fresh!==grant);
      for(const group of [old,now]){
        assert.equal(group[recipient].takeOver(handoff,true),false);
        assert.equal(group[recipient].receive(queued),false);
        assert.equal(group[sender].receive(packet),false);
        group[sender].loseReply(packet);
      }
      assert.equal(h.select(id,task==='walk'?'read':'walk',old.mobile),null);
      assert.equal(h.approve(id,grant,true),false);
      assert.equal(now[sender].prepare(id,fresh,false),null);
      assert.equal(h.status().pending,true);
      assert.equal(h.displayCount(),1);check(h);
      const confirmed=now[sender].prepare(id,fresh,true);
      assert.ok(confirmed);
      now[sender].loseReply(confirmed);
      const next=h.recovery();
      assert.ok(next&&next!==handoff);
      assert.equal(now[recipient].takeOver(handoff,true),false);
      assert.equal(old[recipient].takeOver(next,true),false);
      assert.equal(h.recovery(),next);check(h,id,task);
      assert.equal(h.displayCount(),2);
      assert.ok(now[recipient].takeOver(next,true));check(h);
      assert.equal(h.displayCount(),2);
      assert.equal(h.restartCenter(),3);check(h);
      assert.equal(h.recovery(),null);
    });
  }
}

test('Shared Field cannot use the standalone team catalogue or reuse a terminal grant',()=>{
  const {createField}=require('../web/pocket-lab.js');
  const terminal=createField(),hub=createDisplays('shared');
  const key=terminal.pair(terminal.begin(),true),ticket=terminal.choose(key,'tripod');
  assert.ok(ticket);
  assert.ok(hub.begin('field'));
  assert.ok(hub.pair('field',hub.state('field').code,true));
  for(const id of ['tripod','battery','mark','sheet'])assert.equal(hub.select('field',id),null);
  const grant=hub.select('field','walk');
  assert.ok(grant);
  assert.equal(hub.approve('field',ticket,true),false);
  assert.equal(terminal.show(key,grant,true),false);
  assert.equal(hub.summary('field'),null);
  assert.equal(terminal.screen.summary,null);
  assert.equal(hub.approve('field',grant,false),false);
  assert.equal(hub.approve('field',grant,true),false);
  assert.equal(hub.displayCount(),0);
});
