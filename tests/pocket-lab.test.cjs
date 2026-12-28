'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {createPocket}=require('../web/pocket-lab.js');
const events={
  cancel:p=>p.revoke(),
  link:p=>{p.link(false);assert.equal(p.begin(),null);p.link(true);},
  profile:p=>p.change(p.state().profile==='home'?'work':'home')
};
for(const [profile,tasks] of Object.entries({
  home:[['walk','08.00 · Parkta yürüyüş'],['read','20.00 · Kitap oku']],
  work:[['team','09.30 · Toplantıya katıl'],['plan','14.00 · Planı incele']]
})){
  for(const [id,summary] of tasks){
    for(const [name,stop] of Object.entries(events))for(const phase of ['code','pending','shown']){
      test([profile,id,name,phase].join(' '),()=>{
        const p=createPocket(),screen=p.screen;
        p.change(profile);assert.deepEqual(p.list(null),[]);
        const code=p.begin();assert.match(code,/^\d{6}$/);
        let key,ticket;
        if(phase!=='code'){
          key=p.pair(code,true);assert.ok(key);
          assert.deepEqual(p.list(key).map(t=>t.id),tasks.map(t=>t[0]));assert.ok(p.list(key).every(t=>!("summary" in t)));
          assert.equal(p.choose(key,profile==='home'?'team':'walk'),null);
          ticket=p.choose(key,id);assert.ok(ticket);assert.equal(screen.summary,null);
          if(phase==='shown'){
            assert.equal(p.show(key,ticket,true),true);
            assert.equal(screen.summary,summary);
            assert.equal(p.show(key,ticket,true),false);
          }
        }
        stop(p);
        assert.equal(screen.summary,null);assert.equal(p.state().code,null);
        assert.equal(p.state().paired,false);assert.equal(p.state().pending,false);
        assert.deepEqual(p.list(key),[]);assert.equal(p.show(key,ticket,true),false);
        assert.equal(p.pair(code,true),null);
        if(name==='profile')p.change(profile);
        const next=p.begin();assert.notEqual(next,code);
        const fresh=p.pair(next,true);assert.ok(fresh);
        assert.equal(p.choose(key,id),null);
        const grant=p.choose(fresh,id);
        assert.equal(p.show(fresh,ticket,true),false);
        assert.equal(screen.summary,null);
        assert.ok(p.show(fresh,grant,true));assert.equal(screen.summary,summary);
      });
    }
  }
}
test('Pairing code expires and wrong, cancelled and replayed confirmations fail',()=>{
  const p=createPocket();
  const first=p.begin();p.advance(30000);assert.equal(p.pair(first,true),null);
  const next=p.begin();assert.equal(p.pair(first,true),null);assert.equal(p.pair(next,true),null);
  const denied=p.begin();assert.equal(p.pair(denied,1),null);assert.equal(p.pair(denied,true),null);
  const final=p.begin();p.advance(29999);assert.ok(p.pair(final,true));assert.equal(p.pair(final,true),null);
});
test('Selection replacement, cancellation, consent expiry and summary lifetime',()=>{
  const p=createPocket(),k=p.pair(p.begin(),true);
  const a=p.choose(k,'walk'),b=p.choose(k,'read');
  assert.equal(p.show(k,a,true),false);assert.equal(p.show(k,b,false),false);
  assert.equal(p.show(k,b,true),false);
  const c=p.choose(k,'walk');p.advance(15000);assert.equal(p.show(k,c,true),false);
  const d=p.choose(k,'read');p.advance(14999);assert.ok(p.show(k,d,true));
  p.advance(4999);assert.equal(p.screen.summary,'20.00 · Kitap oku');
  p.advance(1);assert.equal(p.screen.summary,null);assert.equal(p.show(k,d,true),false);
});
test('Session and grant cannot be exchanged between two simulations',()=>{
  const a=createPocket(),b=createPocket(),k=a.pair(a.begin(),true),j=b.pair(b.begin(),true);
  const t=a.choose(k,'walk'),u=b.choose(j,'read');
  assert.deepEqual(a.list(j),[]);assert.equal(a.show(j,t,true),false);
  assert.equal(a.show(k,u,true),false);assert.equal(a.screen.summary,null);
  assert.ok(a.show(k,t,true));assert.equal(b.screen.summary,null);
});

for(const [profile,ids] of [['home',['walk','read']],['work',['team','plan']]]){
  for(const id of ids)for(const visible of [false,true])for(const mode of ['lock','sleep','lock-sleep']){
    test(['Pocket privacy',profile,id,visible,mode].join(' '),()=>{
      const p=createPocket(),screen=p.screen;
      p.change(profile);
      const k=p.pair(p.begin(),true),old=p.choose(k,id);
      assert.ok(old);
      if(visible){assert.ok(p.show(k,old,true));assert.ok(screen.summary);}
      const sealed=()=>{
        assert.ok(p.state().paired&&p.state().locked);
        assert.equal(screen.summary,null);
        assert.equal(p.state().remaining,0);
        assert.equal(p.state().pending,false);
        assert.deepEqual(p.list(k),[]);
        assert.equal(p.choose(k,id),null);
        assert.equal(p.show(k,old,true),false);
      };
      if(mode!=='sleep'){assert.ok(p.lock(k));sealed();}
      if(mode!=='lock'){
        const before=p.beginUnlock(k),cycle=p.sleep(k);
        assert.ok(cycle);sealed();
        assert.equal(p.beginUnlock(k),null);
        assert.equal(p.wake(k,{}),false);
        assert.equal(p.sleep(k),null);
        p.advance(60000);sealed();
        assert.ok(p.wake(k,cycle));sealed();
        assert.equal(p.unlock(k,before,true),false);
        assert.equal(p.wake(k,cycle),false);
        const again=p.sleep(k);
        assert.equal(p.wake(k,cycle),false);
        assert.ok(p.state().sleeping);assert.ok(p.wake(k,again));sealed();
      }
      const denied=p.beginUnlock(k);
      assert.equal(p.unlock(k,denied,false),false);
      assert.equal(p.unlock(k,denied,true),false);sealed();
      const input=p.beginUnlock(k);
      assert.ok(p.unlock(k,input,true));
      assert.equal(p.unlock(k,input,true),false);
      assert.equal(screen.summary,null);
      assert.equal(p.show(k,old,true),false);
      const fresh=p.choose(k,id);
      assert.ok(fresh);assert.notEqual(fresh,old);
      assert.equal(p.show(k,old,true),false);assert.equal(screen.summary,null);
      assert.equal(p.show(k,fresh,true),true);assert.ok(screen.summary);
      assert.equal(p.show(k,fresh,true),false);
    });
  }
  for(const [name,stop] of Object.entries(events))for(const asleep of [false,true]){
    test(['Pocket privacy reset',profile,name,asleep].join(' '),()=>{
      const p=createPocket();p.change(profile);
      const k=p.pair(p.begin(),true),old=p.choose(k,ids[0]);
      assert.ok(p.lock(k));
      const input=p.beginUnlock(k),cycle=asleep?p.sleep(k):null;
      stop(p);assert.equal(p.state().paired,false);
      p.change(profile);
      const next=p.pair(p.begin(),true);assert.ok(next);
      assert.equal(p.lock(k),false);assert.equal(p.sleep(k),null);
      const fresh=p.sleep(next);
      assert.equal(p.wake(next,cycle),false);
      assert.equal(p.wake(k,fresh),false);
      assert.ok(p.wake(next,fresh));assert.equal(p.unlock(next,input,true),false);
      assert.ok(p.state().locked);assert.ok(p.unlock(next,p.beginUnlock(next),true));
      assert.equal(p.show(next,old,true),false);assert.equal(p.screen.summary,null);
    });
  }
}
