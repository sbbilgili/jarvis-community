const test=require('node:test'),a=require('node:assert/strict');
const {create}=require('../web/action-session.js');
const ready=(g,id='A',op='open')=>g.approve(g.preview(g.allow(id,op)),true);
const panels=g=>g.view().panels.map(w=>[w.open,w.revision]);
test('only explicit single-use grant, preview, approval and commit',()=>{
  const g=create();
  a.equal(g.allow('A','send'),null);a.equal(g.allow('Rapor','open'),null);
  a.equal(g.allow('B','open'),null);
  const permit=g.allow('A','open');
  a.equal(g.approve(permit,true),null);
  a.equal(g.apply(permit),'denied');a.equal(g.preview({}),null);
  const p=g.preview(permit);a.ok(Object.isFrozen(p));
  a.deepEqual(p,{id:'A',revision:0,operation:'open',from:false,to:true});
  a.equal(g.preview(permit),null);a.equal(g.approve({...p},true),null);
  const t=g.approve(p,true);
  a.equal(g.approve(p,true),null);a.equal(g.allow('A','open'),null);
  a.deepEqual(panels(g),[[false,0],[false,0]]);
  a.equal(g.apply(t),'verified');a.equal(g.apply(t),'denied');
  a.deepEqual(panels(g),[[true,1],[false,0]]);a.equal(g.view().effects,1);
});
test('undo requires separate permission for the exact verified version',()=>{
  const g=create();g.simulate('focus');
  a.equal(g.allow('B','undo'),null);
  const open=ready(g,'B');a.equal(g.apply(open),'verified');
  a.equal(g.allow('B','open'),null);
  const undo=ready(g,'B','undo');
  a.equal(g.apply(open),'denied');a.deepEqual(panels(g),[[false,0],[true,1]]);
  a.equal(g.apply(undo),'undone');a.equal(g.apply(undo),'denied');
  a.equal(g.allow('B','undo'),null);a.deepEqual(panels(g),[[false,0],[false,2]]);
  a.equal(g.view().effects,2);
});
for(const change of ['focus','reopen','user','profile','duplicate','revision','role','move','modal','sensitive','permission','indicator','stop-lost','takeover']){
  test('invalidate open and undo at every phase on '+change,()=>{
    for(const op of ['open','undo'])for(const stage of [1,2,3]){
      const g=create();
      if(op==='undo')a.equal(g.apply(ready(g)),'verified');
      const k=g.allow('A',op),p=stage>=2&&g.preview(k),t=stage===3&&g.approve(p,true);
      a.ok(k);if(stage>=2)a.ok(p);if(stage===3)a.ok(t);
      g.simulate(change);const snapshot=g.view();
      a.equal(g.preview(k),null);a.equal(g.approve(p,true),null);a.equal(g.apply(t),'denied');
      a.deepEqual(g.view(),snapshot);a.equal(snapshot.effects,op==='undo'?1:0);
      if(change==='focus'){g.simulate('focus');a.equal(g.apply(t),'denied')}
    }
  });
}
test('undo does not overwrite external changes or a new instance',()=>{
  for(const event of ['profile','user','revision','move','reopen']){
    const g=create();g.apply(ready(g));g.simulate(event);
    a.equal(g.allow('A','undo'),null);
  }
});
test('no granting to ambiguous, covered, wrong role, sensitive or inaccessible controls',()=>{
  for(const e of ['duplicate','role','modal','sensitive','permission','indicator','stop-lost']){
    const g=create();g.simulate(e);a.equal(g.allow('A','open'),null);
  }
});
test('no truthy substitutes for consent',()=>{
  for(const value of [false,undefined,1,'yes',{}]){
    const g=create(),p=g.preview(g.allow('A','open'));
    a.equal(g.approve(p,value),null);a.equal(g.approve(p,true),null);
    a.equal(g.view().effects,0);
  }
});
test('stopped ticket never consumes the next one',()=>{
  const g=create(),old=ready(g);g.stop();g.stop();
  const t=ready(g);a.equal(g.apply(old),'denied');a.equal(g.apply(t),'verified');
  g.stop();a.equal(g.view().effects,1);a.equal(g.view().undo,'A');
});
test('expiry and clock reversal fail closed',()=>{
  for(const elapsed of [30000,30001,-1,NaN,Infinity]){
    let n=0;const g=create(()=>n),t=ready(g);n=elapsed;
    a.equal(g.apply(t),'denied');a.equal(g.view().effects,0);
  }
});
test('readback failure on both operations blocks retries until verified',()=>{
  const g=create();
  for(const op of ['open','undo']){
    const t=ready(g,'A',op);g.simulate('read-failure');
    a.equal(g.apply(t),'uncertain');const count=g.view().effects;
    a.equal(g.apply(t),'denied');a.equal(g.allow('A','undo'),null);
    a.equal(g.verify(),'uncertain');g.simulate('restore-read');
    a.equal(g.verify(),op==='open'?'verified':'undone');a.equal(g.verify(),'inactive');
    a.equal(g.view().effects,count);
  }
  a.equal(g.view().effects,2);
});
test('readback cannot confirm another window or another revision',()=>{
  for(const event of ['focus','revision','reopen','profile']){
    const g=create(),t=ready(g);g.simulate('read-failure');g.apply(t);g.simulate(event);
    g.simulate('restore-read');a.equal(g.verify(),'uncertain');a.equal(g.view().effects,1);
  }
});
test('independent labs do not inherit action or undo tokens',()=>{
  const g=create(),h=create();const t=ready(g);
  a.equal(h.apply(t),'denied');a.equal(g.apply(t),'verified');a.equal(h.allow('A','undo'),null);
  a.equal(h.view().effects,0);
});
test('offline bundle has no input, capture, remote, OCR or storage bridge',async()=>{
  const html=await (await import('../checks/build-pilot.mjs')).buildAction();
  a.match(html,/connect-src 'none'/);
  a.doesNotMatch(html,/getDisplayMedia|getUserMedia|clipboard|localStorage|sessionStorage|\.click\(|fetch\(|WebSocket|<input|<iframe|eval\(|TypeOCR|sendInput|require\('node:/i);
});
