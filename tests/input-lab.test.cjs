const test=require('node:test'),a=require('node:assert/strict');
const {create}=require('../web/input-lab.js');
const modes=['mouse','keyboard','window'],keys={mouse:['MouseLeft'],keyboard:['Shift','A'],window:[]};
const start=(g,m,op='apply')=>g.confirm(g.preview(g.grant(m,g.view().focus,op),m),m,true);
for(const m of modes){
  test(m+' single permission requires preview, explicit consent and correct window',()=>{
    const g=create();a.equal(g.grant(m,'B','apply'),null);a.equal(g.grant(m,'A','undo'),null);
    const p=g.preview(g.grant(m,'A','apply'),m);
    a.ok(Object.isFrozen(p));a.equal(g.confirm({...p},m,true),null);
    a.equal(g.confirm(p,m,1),null);a.equal(g.confirm(p,m,true),null);
    const t=start(g,m);a.deepEqual(g.view().held,keys[m]);
    a.equal(g.view().effects,0);a.equal(g.grant(m,'A','apply'),null);
    const other=g.view().panels[1];
    a.equal(g.finish(t,m),'verified');a.equal(g.finish(t,m),'blocked');
    a.deepEqual(g.view().panels[1],other);a.equal(g.view().effects,1);
    a.deepEqual(g.view().released,[...keys[m]].reverse());a.deepEqual(g.view().held,[]);
    a.equal(g.grant(m,'A','apply'),null);
    const u=start(g,m,'undo');a.ok(u);
    if(m==='keyboard')a.deepEqual(g.view().held,['Backspace']);
    a.equal(g.finish(u,m),'undone');a.equal(g.finish(u,m),'blocked');
    a.deepEqual(g.view().panels,create().view().panels);a.equal(g.view().effects,2);
  });
  for(const other of modes.filter(x=>x!==m)){
    test(m+' cannot authorize '+other+' at any step',()=>{
      for(const phase of [1,2,3])for(const op of ['apply','undo']){
        const g=create();if(op==='undo')g.finish(start(g,m),m);
        const t=g.grant(m,'A',op);a.ok(t);
        if(phase===1)a.equal(g.preview(t,other),null);
        if(phase===2)a.equal(g.confirm(g.preview(t,m),other,true),null);
        if(phase===3){
          const token=g.confirm(g.preview(t,m),m,true);
          a.equal(g.finish(token,other),'blocked');a.equal(g.finish(token,m),'blocked');
        }
        a.equal(g.view().phase,'idle');a.deepEqual(g.view().held,[]);
        a.equal(g.view().effects,op==='undo'?1:0);
      }
    });
  }
  for(const event of ['blur','switch','takeover','profile','actor','reopen','duplicate','duplicate-control','role',
    'sensitive','submit','move','external-edit','revoked','modal','indicator-lost','stop-lost','emergency']){
    test(m+' releases on '+event+' and cancels delayed work',()=>{
      for(const op of ['apply','undo']){
        const g=create();
        if(op==='undo')g.finish(start(g,m),m);
        const before=g.view().panels,t=start(g,m,op);
        a.ok(t);const held=g.view().held;
        g.simulate(event,m);g.stop();
        a.deepEqual(g.view().released,held.reverse());a.deepEqual(g.view().held,[]);
        a.equal(g.finish(t,m),'blocked');a.deepEqual(g.view().panels,before);
        if(event==='emergency'){
          a.equal(g.view().phase,'emergency');a.equal(g.grant(m,'A',op),null);
        }
      }
    });
  }
  test(m+' late clock or repeated stop never leaves held inputs',()=>{
    for(const v of [-1,30000,Infinity,NaN]){
      let n=0;const g=create(()=>n),t=start(g,m);n=v;
      a.equal(g.finish(t,m),'blocked');a.deepEqual(g.view().held,[]);a.equal(g.view().effects,0);
    }
  });
  test(m+' uncertain outcome never retries',()=>{
    const g=create();g.simulate('read-failure');
    const t=start(g,m);a.equal(g.finish(t,m),'uncertain');
    a.deepEqual(g.view().held,[]);a.equal(g.finish(t,m),'blocked');a.equal(g.grant(m,'A','undo'),null);
    a.equal(g.verify(),'verified');a.equal(g.view().effects,1);
    g.simulate('external-edit',m);a.equal(g.grant(m,'A','undo'),null);
  });
  test(m+' cannot target an ambiguous, disabled, sensitive or submit control',()=>{
    for(const reason of ['role','duplicate-control','sensitive','submit','modal','duplicate','revoked']){
      const g=create();g.simulate(reason,m);a.equal(g.grant(m,'A','apply'),null);
    }
  });
}
test('undo is field-specific and preserves the other grants and results',()=>{
  const g=create();
  for(const m of modes)a.equal(g.finish(start(g,m),m),'verified');
  a.deepEqual(g.view().undo,modes);
  a.equal(g.finish(start(g,'keyboard','undo'),'keyboard'),'undone');
  a.deepEqual(g.view().panels[0],{id:'A',mouse:true,keyboard:'',window:'wide'});
  a.deepEqual(g.view().undo,['mouse','window']);
  g.simulate('switch');a.deepEqual(g.view().undo,[]);
});
test('user-held input remains down on takeover or emergency',()=>{
  const g=create();g.simulate('user-shift');
  a.equal(g.grant('keyboard','A','apply'),null);
  const t=start(g,'mouse');g.emergency();g.emergency();
  a.deepEqual(g.view().user,['Shift']);a.deepEqual(g.view().released,['MouseLeft']);
  a.equal(g.finish(t,'mouse'),'blocked');
  const h=create();start(h,'keyboard');h.simulate('user-button');
  a.deepEqual(h.view().released,['A','Shift']);a.deepEqual(h.view().user,['MouseLeft']);
  a.equal(h.grant('mouse','A','apply'),null);
});
test('unknown operations and commands never accepted',()=>{
  const g=create();
  for(const mode of ['__proto__','Enter','send','all',null])a.equal(g.grant(mode,'A','apply'),null);
  for(const op of ['Enter','\n','submit','delete','run'])a.equal(g.grant('keyboard','A',op),null);
});
test('bundle excludes host input, persistent data and network tools',async()=>{
  const html=await (await import('../checks/build-pilot.mjs')).buildInput();
  a.match(html,/connect-src 'none'/);
  a.doesNotMatch(html,/getDisplayMedia|getUserMedia|clipboard|localStorage|sessionStorage|\.click\(|fetch\(|WebSocket|<input|<iframe|eval\(|dispatchEvent|sendInput|require\('node:/i);
});
