'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {createWatch,createPocket}=require('../web/pocket-lab.js');
function pair(w){
  const code=w.begin();
  assert.match(code,/^7\d{5}$/);
  const key=w.pair(code,true);
  assert.ok(key);
  return key;
}
test('Watch pairing requires current code and explicit consent',()=>{
  const w=createWatch();
  assert.deepEqual(w.list(null),[]);
  assert.equal(w.choose(null,'walk'),null);
  for(const reason of ['wrong','late','declined','offline','profile']){
    const code=w.begin();
    if(reason==='late')w.advance(30000);
    if(reason==='offline'){w.link(false);w.link(true);}
    if(reason==='profile')w.change('work');
    assert.equal(w.pair(reason==='wrong'?'000000':code,reason!=='declined'),null);
    assert.equal(w.pair(code,true),null);
    assert.equal(w.state().paired,false);
  }
});
test('Watch and Pocket cannot exchange codes, sessions or permissions',()=>{
  const w=createWatch(),p=createPocket(),a=w.begin(),b=p.begin();
  assert.equal(w.pair(b,true),null);
  assert.equal(p.pair(a,true),null);
  const k=pair(w),j=p.pair(p.begin(),true);
  const x=w.choose(k,'walk'),y=p.choose(j,'walk');
  assert.ok(x&&y);
  assert.equal(w.show(j,x,true),false);
  assert.equal(w.show(k,y,true),false);
  assert.equal(p.show(j,x,true),false);
  assert.equal(w.show(k,x,true),true);
  assert.equal(p.screen.summary,null);
});
for(const [profile,id,other,expected] of [
  ['home','walk','team','08.00 · Parkta yürüyüş'],['home','read','plan','20.00 · Kitap oku'],
  ['work','team','walk','09.30 · Toplantıya katıl'],['work','plan','read','14.00 · Planı incele']
]){
  test('Watch single use and deadlines for '+id,()=>{
    const w=createWatch();w.change(profile);
    const k=pair(w);
    assert.equal(w.choose(k,other),null);
    const cancelled=w.choose(k,id);
    assert.equal(w.show(k,cancelled,1),false);
    assert.equal(w.show(k,cancelled,true),false);
    const expired=w.choose(k,id);w.advance(15000);
    assert.equal(w.show(k,expired,true),false);
    const old=w.choose(k,id),fresh=w.choose(k,id);
    assert.equal(w.show(k,old,true),false);
    assert.equal(w.screen.summary,null);
    w.advance(14999);
    assert.ok(w.show(k,fresh,true));
    w.advance(4999);
    assert.equal(w.show(k,fresh,true),false);
    assert.equal(w.screen.summary,expected);
    w.advance(1);assert.equal(w.screen.summary,null);
  });
  for(const event of ['lock','link','profile'])for(const visible of [false,true]){
    test(`Watch ${id} ${event} while ${visible?'visible':'pending'}`,()=>{
      const w=createWatch();w.change(profile);
      const k=pair(w),t=w.choose(k,id);
      assert.ok(t);
      if(visible)assert.ok(w.show(k,t,true));
      assert.equal(w.screen.summary,visible?expected:null);
      if(event==='lock')assert.ok(w.lock(k));
      if(event==='link')assert.ok(w.link(false));
      if(event==='profile')assert.ok(w.change(profile==='home'?'work':'home'));
      assert.equal(w.screen.summary,null);
      assert.deepEqual(w.list(k),[]);
      assert.equal(w.state().pending,false);
      assert.equal(w.show(k,t,true),false);
      let current=k;
      if(event==='lock')assert.ok(w.unlock(k,w.beginUnlock(k),true));
      else{
        if(event==='link')w.link(true);else w.change(profile);
        current=pair(w);
        assert.equal(w.choose(k,id),null);
      }
      assert.equal(w.screen.summary,null);
      const next=w.choose(current,id);
      assert.equal(w.show(current,t,true),false);
      assert.equal(w.screen.summary,null);
      assert.ok(w.show(current,next,true));
      assert.equal(w.screen.summary,expected);
      w.revoke();assert.equal(w.screen.summary,null);
    });
  }
}
