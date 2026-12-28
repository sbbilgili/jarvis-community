const test=require('node:test');
const assert=require('node:assert/strict');
const {create}=require('../web/pair-race.js');
const verify=c=>c.confirm(c.begin(),'SIM-1','ground',true);
function setup(mode){
  const h=create(mode),d=h.desktop,m=h.mobile,late=m.begin(),s=verify(d);
  const l=d.grant(s,'L1'),r=d.grant(s,'M1');
  l.deliver(l.capture(10));r.deliver(r.capture(true));
  return {h,d,m,s,l,r,late,p:d.preview(s)};
}
function lost(mode){
  const ctx=setup(mode),{h,d,s,p}=ctx;
  assert.equal(d.sendWithoutReply(s,p,true),'disconnected');
  const v=h.view();
  assert.equal(v.owner,null);assert.equal(v.outcome,null);
  assert.ok(v.awaitingRead);
  assert.deepEqual([v.level,v.effects,v.sends],[70,1,1]);
  return ctx;
}
test('desktop approval must precede an applied command',()=>{
  for(const value of [false,undefined,1,'yes']){
    const {h,d,s,p}=setup();
    assert.equal(d.sendWithoutReply(s,p,value),false);
    assert.equal(h.view().sends,0);
    assert.equal(h.view().awaitingRead,false);
  }
});
test('expired desktop preview never enters recovery',()=>{
  const {h,d,s,p}=setup();h.advance(5000);
  assert.equal(d.sendWithoutReply(s,p,true),false);
  assert.equal(h.view().effects,0);
});
test('lost reply retires old readers, pairing, approval and late mobile challenge',()=>{
  const {h,d,m,s,l,r,p,late}=lost();
  assert.equal(d.begin(),null);
  assert.equal(l.capture(1),null);assert.equal(r.capture(true),null);
  assert.equal(d.decide(s,p,true),false);
  assert.equal(m.confirm(late,'SIM-1','ground',true),null);
  assert.equal(m.readReceipt(s,true),null);
  assert.equal(h.view().sends,1);
});
test('fresh serial, room, pairing consent and separate read consent are mandatory',()=>{
  const {h,m}=lost();
  for(const args of [['SIM-2','ground',true],['SIM-1','upper',true],['SIM-1','ground',1]]){
    assert.equal(m.confirm(m.begin(),...args),null);
  }
  for(const consent of [1,undefined,false,'yes']){
    const s=verify(m);
    assert.ok(s);
    assert.equal(m.readReceipt(s,consent),null);
    assert.equal(m.readReceipt(s,true),null);
    assert.equal(h.view().outcome,null);
  }
  assert.equal(m.readReceipt(verify(m),true).result,'confirmed');
});
test('mobile cannot write, inherit grants, or read with a copied session',()=>{
  const {h,m,d,p}=lost(),s=verify(m);
  assert.equal(m.grant(s,'M1'),null);assert.equal(m.grant(s,'L1'),null);
  assert.equal(m.decide(s,p,true),false);
  assert.equal(m.sendWithoutReply(s,p,true),false);
  assert.equal(m.readReceipt({...s},true),null);
  assert.equal(d.readReceipt(s,true),null);
  assert.equal(h.view().sends,1);
});
test('one successful read, no replay over 100 concurrent retries',async()=>{
  const {h,d,m,s,p}=lost(),fresh=verify(m);
  const reads=await Promise.all(Array.from({length:100},async()=>{
    assert.equal(d.sendWithoutReply(s,p,true),false);
    return m.readReceipt(fresh,true);
  }));
  assert.equal(reads.filter(Boolean).length,1);
  assert.deepEqual(reads[0],{id:1,bulb:'SIM-1',applied:70,current:70,result:'confirmed'});
  assert.equal(h.view().effects,1);assert.equal(h.view().sends,1);
});
for(const level of [35,70]){
  test('manual change to '+level+' invalidates even a verified mobile session',()=>{
    const {h,m}=lost(),s=verify(m);
    h.takeover(level);
    assert.equal(m.readReceipt(s,true),null);
    h.restart();
    const read=m.readReceipt(verify(m),true);
    assert.deepEqual([read.applied,read.current,read.result],[70,level,'manual']);
    assert.equal(h.view().manual,true);
    assert.equal(h.view().level,level);
    assert.equal(h.view().sends,1);
  });
}
test('manual brightness after readback is never rolled back',()=>{
  const {h,m}=lost(),s=verify(m);
  assert.ok(m.readReceipt(s,true));h.takeover(25);h.restart();
  assert.equal(m.readReceipt(s,true),null);
  assert.equal(h.view().level,25);assert.equal(h.view().effects,1);
});
test('mobile proof and read grants expire independently',()=>{
  const {h,m}=lost(),q=m.begin();h.advance(15000);
  assert.equal(m.confirm(q,'SIM-1','ground',true),null);
  const s=verify(m);h.advance(15000);
  assert.equal(m.readReceipt(s,true),null);
  const n=verify(m);h.advance(14999);
  assert.equal(m.readReceipt(n,true).result,'confirmed');
});
test('restart retains only the unresolved operation and receiver facts',()=>{
  const {h,m}=lost();
  for(let i=0;i<10;i++){
    const s=verify(m);h.restart();
    assert.equal(m.readReceipt(s,true),null);
    assert.ok(h.view().awaitingRead);
  }
  assert.equal(m.readReceipt(verify(m),true).current,70);
  assert.equal(h.view().sends,1);
  assert.equal(h.view().effects,1);
});
for(const mode of ['missing','corrupt','foreign','truncated','wrong-id','wrong-boot',
  'wrong-action','wrong-revision','wrong-time','wrong-type']){
  const reason=['missing','foreign'].includes(mode)?mode:'corrupt';
  for(const manual of [null,35,70]){
    test(`mobile uncertainty: ${mode} / manual ${manual}`,()=>{
      const {h,d,m,s,p}=lost(mode);
      const first=verify(m);
      if(manual!==null)assert.ok(h.takeover(manual));
      h.restart();
      assert.equal(m.readReceipt(first,true),null);
      assert.equal(m.readReceipt(verify(m),false),null);
      assert.equal(h.view().outcome,null);
      const reader=verify(m),result=m.readReceipt(reader,true);
      assert.deepEqual(result,{result:'uncertain',reason});
      assert.ok(Object.isFrozen(result));
      assert.equal(m.readReceipt(reader,true),null);
      for(let i=0;i<100;i++)assert.equal(d.sendWithoutReply(s,p,true),false);
      h.restart();assert.equal(m.begin(),null);assert.equal(d.begin(),null);
      const v=h.view();
      assert.deepEqual([v.level,v.manual,v.sends,v.effects,v.outcome,v.awaitingRead],
        [manual??70,manual!==null,1,1,result,false]);
      assert.ok(h.takeover(45));h.restart();
      assert.equal(h.view().level,45);
      assert.equal(h.view().outcome,result);
      assert.equal(h.view().sends,1);
    });
  }
}

function uncertain(mode='missing'){
  const ctx=lost(mode),{h,m}=ctx;
  assert.equal(h.arrive('valid'),false);
  const old=verify(m),before=m.readReceipt(old,true);
  assert.equal(before.result,'uncertain');
  assert.equal(m.begin(),null);
  return {...ctx,old,before};
}
for(const mode of ['missing','foreign','corrupt']){
  for(const manual of [null,35,70]){
    test(`late receipt after ${mode} / manual ${manual} requires fresh identity and consent`,()=>{
      const {h,d,m,s,p,old,before}=uncertain(mode);
      h.restart();
      assert.ok(h.arrive('valid'));
      assert.equal(m.readReceipt(old,true),null);
      assert.equal(d.begin(),null);
      assert.equal(m.confirm(m.begin(),'SIM-2','ground',true),null);
      assert.equal(m.confirm(m.begin(),'SIM-1','upper',true),null);
      assert.equal(m.confirm(m.begin(),'SIM-1','ground',false),null);
      const interrupted=verify(m);
      if(manual!==null)assert.ok(h.takeover(manual));
      else h.restart();
      assert.equal(m.readReceipt(interrupted,true),null);
      for(const denied of [false,1,'yes',undefined]){
        const deniedSession=verify(m);
        assert.equal(m.readReceipt(deniedSession,denied),null);
        assert.equal(m.readReceipt(deniedSession,true),null);
      }
      const fresh=verify(m);
      assert.ok(fresh);
      assert.equal(m.grant(fresh,'M1'),null);
      assert.equal(m.decide(fresh,p,true),false);
      assert.equal(m.readReceipt({...fresh},true),null);
      assert.equal(h.view().outcome,before);
      const r=m.readReceipt(fresh,true);
      assert.equal(r.result,manual===null?'confirmed':'manual');
      assert.deepEqual([r.bulb,r.applied,r.current],['SIM-1',70,manual??70]);
      assert.equal(m.readReceipt(fresh,true),null);
      for(let i=0;i<100;i++){
        assert.equal(h.arrive('valid'),false);
        assert.equal(d.sendWithoutReply(s,p,true),false);
      }
      h.restart();
      assert.equal(m.begin(),null);
      const v=h.view();
      assert.deepEqual([v.sends,v.effects,v.level,v.outcome],[1,1,manual??70,r]);
    });
  }
}
for(const bad of ['wrong-id','wrong-boot','wrong-revision','wrong-action','wrong-time',
                   'wrong-type','truncated','corrupt','foreign']){
  test('late mismatch never confirms or replaces pending operation: '+bad,()=>{
    const {h,m}=uncertain();
    assert.equal(h.arrive('untrusted'),false);
    assert.ok(h.arrive(bad));
    const reader=verify(m);
    assert.equal(h.arrive('valid'),false);
    assert.equal(m.readReceipt(reader,true).result,'uncertain');
    assert.equal(h.arrive(bad),false);
    assert.equal(m.begin(),null);
    assert.ok(h.arrive('valid'));
    assert.equal(m.readReceipt(reader,true),null);
    assert.equal(m.readReceipt(verify(m),true).result,'confirmed');
    assert.equal(h.view().sends,1);
  });
}
test('late receipt survives cancellation, expiry and hub restart without restoring authority',()=>{
  const {h,m,before}=uncertain();
  assert.ok(h.arrive('valid'));
  const q=m.begin();h.advance(15000);
  assert.equal(m.confirm(q,'SIM-1','ground',true),null);
  for(const stop of [s=>m.release(s),()=>h.advance(15000),()=>h.restart()]){
    const s=verify(m);assert.ok(s);stop(s);
    assert.equal(m.readReceipt(s,true),null);
    assert.equal(h.view().outcome,before);
  }
  assert.equal(m.readReceipt(verify(m),true).result,'confirmed');
  assert.equal(h.view().effects,1);
});

function twoPhones(first){
  const ctx=uncertain(),{h}=ctx;
  assert.equal(h.mobileB.begin(),null);
  assert.ok(h.arrive('valid'));
  const a=h[first],b=first==='mobile'?h.mobileB:h.mobile;
  const qa=a.begin(),qb=b.begin();
  assert.equal(a.confirm(qb,'SIM-1','ground',true),null);
  const sa=a.confirm(qa,'SIM-1','ground',true),sb=b.confirm(qb,'SIM-1','ground',true);
  assert.ok(sa&&sb);
  assert.equal(h.view().lateReads,0);
  return {...ctx,a,b,sa,sb};
}
for(const first of ['mobile','mobileB']){
  for(const reverse of [false,true]){
    test(`race ${first} verifies first, reverse read order ${reverse}`,async()=>{
      const {h,a,b,sa,sb,d,s,p}=twoPhones(first);
      assert.equal(a.readReceipt(sb,true),null);
      assert.equal(b.readReceipt({...sb},true),null);
      assert.equal(b.release(sa),false);
      assert.equal(b.grant(sb,'M1'),null);
      assert.equal(a.decide(sa,p,true),false);
      const calls=[()=>a.readReceipt(sa,true),()=>b.readReceipt(sb,true)];
      if(reverse)calls.reverse();
      const results=await Promise.all(Array.from({length:100},(_,i)=>Promise.resolve().then(calls[i%2])));
      assert.equal(results[0].result,'confirmed');
      assert.ok(results.slice(1).every(x=>x===null));
      assert.equal(h.view().lastReader,(reverse?sb:sa).name);
      assert.equal(d.sendWithoutReply(s,p,true),false);
      h.restart();
      const v=h.view();
      assert.deepEqual([v.lateReads,v.sends,v.effects,v.verified],[1,1,1,[]]);
      assert.equal(a.begin(),null);assert.equal(b.begin(),null);
    });
  }
  for(const stop of ['cancel','deny','expiry','restart','manual','same-level']){
    test(`${first} / ${stop} invalidates both mobile proofs before next read`,()=>{
      const {h,a,b,sa,sb,before}=twoPhones(first);
      if(stop==='cancel')assert.ok(a.release(sa));
      if(stop==='deny')assert.equal(a.readReceipt(sa,1),null);
      if(stop==='expiry')h.advance(15000);
      if(stop==='restart')h.restart();
      if(stop==='manual'||stop==='same-level')h.takeover(stop==='manual'?35:70);
      assert.equal(a.readReceipt(sa,true),null);
      assert.equal(b.readReceipt(sb,true),null);
      assert.equal(h.view().outcome,before);
      assert.equal(h.view().lateReads,0);
      assert.equal(b.readReceipt(verify(b),false),null);
      const fresh=verify(b);
      assert.equal(a.readReceipt(fresh,true),null);
      const result=b.readReceipt(fresh,true);
      assert.equal(result.result,['manual','same-level'].includes(stop)?'manual':'confirmed');
      assert.equal(result.current,stop==='manual'?35:70);
      const v=h.view();
      assert.deepEqual([v.level,v.lateReads,v.sends,v.effects],[result.current,1,1,1]);
    });
  }
}
test('cancelling a pending phone invalidates the peer proof, no queued read',()=>{
  const {h,m}=uncertain();h.arrive('valid');
  const q=h.mobileB.begin(),s=verify(m);
  h.mobileB.confirm(q,'','ground',false);
  assert.equal(m.readReceipt(s,true),null);
  assert.equal(h.view().lateReads,0);
});
test('neither phone can use a prior proof on the next delivery',()=>{
  const {h,m}=uncertain(),b=h.mobileB;
  h.arrive('wrong-id');
  const a1=verify(m),b1=verify(b);
  assert.equal(b.readReceipt(b1,true).result,'uncertain');
  assert.ok(h.arrive('valid'));
  assert.equal(m.readReceipt(a1,true),null);
  assert.equal(b.readReceipt(b1,true),null);
  assert.equal(m.readReceipt(verify(m),true).result,'confirmed');
  assert.equal(h.view().lateReads,2);
  assert.equal(h.view().effects,1);
});

for(const first of ['mobile','mobileB']){
  for(const level of [null,35,70]){
    test(`lost late reply on ${first}, manual ${level}, restart cannot restore either proof`,async()=>{
      const {h,a,b,sa,sb,d,s,p}=twoPhones(first);
      if(level!==null)assert.ok(h.takeover(level));
      const left=level===null?sa:verify(a),right=level===null?sb:verify(b);
      const boot=h.view().boot;
      const replies=await Promise.all([
        Promise.resolve().then(()=>a.readWithoutReply(left,true)),
        Promise.resolve().then(()=>b.readReceipt(right,true))
      ]);
      assert.deepEqual(replies,[null,null]);
      const v=h.view();
      assert.equal(v.boot,boot+1);
      assert.deepEqual(v.outcome,{result:'uncertain',reason:'reply-lost'});
      assert.ok(Object.isFrozen(v.outcome));
      assert.deepEqual([v.owner,v.lastReader,v.verified,v.pending,v.awaitingRead,v.lateReady],
        [null,null,[],[],false,false]);
      assert.deepEqual([v.manual,v.level],[level!==null,level??70]);
      for(let i=0;i<100;i++){
        if(i%10===0)h.restart();
        assert.equal(a.readReceipt(left,true),null);
        assert.equal(b.readReceipt(right,true),null);
        assert.equal(b.readWithoutReply(right,true),null);
        assert.equal(d.sendWithoutReply(s,p,true),false);
        assert.equal(h.arrive('valid'),false);
        assert.equal(h.arrive('foreign'),false);
      }
      assert.equal(a.begin(),null);assert.equal(b.begin(),null);assert.equal(d.begin(),null);
      assert.equal(h.view().level,level??70);
      assert.ok(h.takeover(45));h.restart();
      const end=h.view();
      assert.deepEqual([end.outcome,end.level,end.sends,end.effects,end.lateReads],[v.outcome,45,1,1,1]);
    });
  }
  for(const stop of ['cancel','expire','deny','manual']){
    test(`lost reply fixture requires current proof and explicit consent: ${first} / ${stop}`,()=>{
      const {h,a,b,sa,sb,before}=twoPhones(first);
      const boot=h.view().boot;
      assert.equal(a.readWithoutReply(sb,true),null);
      assert.equal(a.readWithoutReply({...sa},true),null);
      if(stop==='cancel')a.release(sa);
      if(stop==='expire')h.advance(15000);
      if(stop==='manual')h.takeover(35);
      assert.equal(a.readWithoutReply(sa,stop==='deny'?1:true),null);
      assert.equal(b.readReceipt(sb,true),null);
      const v=h.view();
      assert.deepEqual([v.boot,v.lateReads,v.outcome,v.sends],[boot,0,before,1]);
      assert.equal(b.readReceipt(verify(b),true).result,stop==='manual'?'manual':'confirmed');
    });
  }
}
test('a pending peer challenge cannot cross lost reply restart',()=>{
  const {h,m}=uncertain('foreign'),b=h.mobileB;
  h.arrive('wrong-id');
  const q=b.begin();
  assert.equal(m.readWithoutReply(verify(m),true),null);
  assert.equal(b.confirm(q,'SIM-1','ground',true),null);
  assert.equal(h.arrive('valid'),false);
  assert.deepEqual(h.view().outcome,{result:'uncertain',reason:'reply-lost'});
});
test('late loss fixture cannot consume the initial read',()=>{
  const {h,m}=lost(),s=verify(m);
  assert.equal(m.readWithoutReply(s,true),null);
  assert.equal(h.view().lateReads,0);
  assert.equal(m.readReceipt(s,true).result,'confirmed');
});
