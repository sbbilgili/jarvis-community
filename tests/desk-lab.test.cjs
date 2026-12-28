'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {create,samples}=require('../web/desk-lab.js');
const pair=d=>{
  const t=d.begin();assert.ok(t);
  const k=d.confirm(t,d.state().code,true);assert.ok(k);
  return k;
};
function closed(d){
  const s=d.state();
  assert.equal(s.paired,false);assert.equal(s.code,null);assert.equal(s.reading,null);
}
for(const [name,sample] of Object.entries({mismatch:samples.mismatch,extra:samples.extra,foreign:samples.foreign,
  missing:null,noFeatures:{...samples.current,features:[]},duplicate:{...samples.current,features:['status','status']},
  wrongType:{...samples.current,protocol:'2'},unknown:{...samples.current,firmware:'9.0'},
  invalid:{...samples.legacy,features:['display']},record:{...samples.current,features:['status','record']}})){
  test('Desk rejects '+name+' including after pairing',()=>{
    const d=create(),key=pair(d);assert.ok(d.inspect(key,'status',true));
    assert.notEqual(d.configure(sample),'ok');closed(d);
    assert.equal(d.begin(),null);assert.deepEqual(d.state().features,[]);
    assert.equal(d.inspect(key,'status',true),false);
    d.restart();d.link(true);assert.equal(d.begin(),null);
  });
}
for(const [name,expected] of [['current',true],['legacy',false]]){
  test('Desk '+name+' needs explicit consent for every supported read',()=>{
    const d=create();assert.equal(d.configure(samples[name]),'ok');
    assert.equal(d.inspect(null,'status',true),false);
    const key=pair(d);assert.equal(d.state().reading,null);
    for(const c of [false,1,'true',null,undefined])assert.equal(d.inspect(key,'status',c),false);
    for(const f of ['microphone','record','send','camera','update','command','auto','__proto__'])assert.equal(d.inspect(key,f,true),false);
    assert.equal(d.state().reading,null);
    assert.equal(d.inspect(key,'display',true),expected);
    assert.ok(d.inspect(key,'status',true));d.advance(4999);assert.equal(d.state().reading,'status');
    d.advance(1);assert.equal(d.state().reading,null);
  });
}
for(const event of ['cancel','disconnect','restart','version','identity','features']){
  for(const paired of [true,false])test('Desk '+event+' retires '+(paired?'session':'pending request'),()=>{
    const d=create(),t=d.begin(),code=d.state().code;
    let key;
    if(paired){key=d.confirm(t,code,true);assert.ok(d.inspect(key,'status',true));}
    if(event==='cancel')d.clear();
    if(event==='disconnect')assert.ok(d.link(false));
    if(event==='restart'){d.restart();assert.equal(d.state().boot,2);}
    if(event==='version')d.configure(samples.legacy);
    if(event==='identity')d.configure(samples.foreign);
    if(event==='features')d.configure(samples.extra);
    closed(d);
    if(!d.state().online){assert.equal(d.begin(),null);d.link(true);}
    if(d.state().check!=='ok')d.configure(samples.current);
    closed(d);
    const next=d.begin();assert.ok(next);assert.notEqual(d.state().code,code);
    assert.equal(d.confirm(t,code,true),null);
    const fresh=d.confirm(next,d.state().code,true);assert.ok(fresh);
    assert.equal(d.inspect(key,'status',true),false);assert.equal(d.state().reading,null);
    assert.ok(d.inspect(fresh,'status',true));
  });
}
test('Desk timeout, duplicate, wrong code, missing consent and cross-device approvals',()=>{
  const d=create(),other=create();
  for(const consent of [false,'true',1,undefined]){
    assert.equal(d.confirm(d.begin(),d.state().code,consent),null);closed(d);
  }
  const first=d.begin(),code=d.state().code;
  assert.equal(d.confirm(first,'wrong',true),null);assert.equal(d.confirm(first,code,true),null);
  const expired=d.begin(),old=d.state().code;
  assert.equal(d.begin(),null);
  d.advance(30000);assert.equal(d.confirm(expired,old,true),null);closed(d);
  const t=d.begin(),current=d.state().code;d.advance(29999);
  assert.equal(d.confirm(other.begin(),current,true),null);
  assert.equal(d.confirm({...t},current,true),null);
  assert.ok(d.confirm(t,current,true));assert.equal(d.confirm(t,current,true),null);
  assert.equal(d.begin(),null);
});
test('Desk combined first setup, interruption, offline restart and controlled recovery',()=>{
  const d=create(),key=pair(d);assert.ok(d.inspect(key,'display',true));
  for(let i=0;i<20;i++){d.link(false);closed(d);d.restart();assert.equal(d.state().online,false);d.link(true);closed(d);}
  d.configure(samples.mismatch);assert.equal(d.begin(),null);
  d.configure(samples.current);const next=pair(d);
  assert.equal(d.inspect(key,'status',true),false);assert.equal(d.state().reading,null);
  assert.ok(d.inspect(next,'display',true));d.clear();closed(d);
});
const peers=d=>[d.desktop,d.mobile];
function prepare(c){
  const ticket=c.begin();assert.ok(ticket);
  const code=c.state().code,approval=c.prepare(ticket,code,true);
  assert.ok(approval);assert.equal(c.state().code,null);
  return {ticket,code,approval};
}
for(const first of ['desktop','mobile']){
  for(const profile of ['current','legacy']){
    test('Desk race '+first+' first / '+profile+' / only one commit per round',async()=>{
      const d=create();d.configure(samples[profile]);
      const a=d[first],b=peers(d).find(c=>c!==a);
      for(let i=0;i<50;i++){
        const x=prepare(a),y=prepare(b);
        assert.notEqual(x.code,y.code);
        const keys=await Promise.all([a,b].map((c,j)=>Promise.resolve().then(()=>c.deliver([x,y][j].approval))));
        assert.equal(keys.filter(Boolean).length,1);
        assert.ok(keys[0]);assert.equal(keys[1],null);
        assert.equal(a.state().owner,first);assert.equal(b.state().owner,first);
        assert.equal(b.state().paired,false);assert.equal(b.begin(),null);
        assert.equal(b.inspect(keys[0],'status',true),false);
        assert.equal(b.cancel(keys[0]),false);
        assert.equal(a.inspect(keys[0],'display',true),profile==='current');
        assert.ok(a.inspect(keys[0],'status',true));assert.equal(b.state().reading,null);
        assert.equal(a.deliver(x.approval),null);assert.equal(b.cancel(y.ticket),false);
        assert.ok(a.cancel(keys[0]));closed(a);closed(b);
        assert.equal(b.deliver(y.approval),null);
        assert.equal(a.inspect(keys[0],'status',true),false);
      }
    });
  }
  for(const action of ['cancel','restart','disconnect','timeout','configure','clear']){
    test('Desk '+first+' late approval after '+action+' cannot claim a new round',()=>{
      const d=create(),a=d[first],b=peers(d).find(c=>c!==a);
      const x=prepare(a),y=prepare(b);
      if(action==='cancel'){
        assert.equal(b.cancel(x.ticket),false);assert.ok(a.cancel(x.ticket));
        assert.ok(b.state().held);assert.equal(b.state().paired,false);
        assert.ok(b.cancel(y.ticket));
      }
      if(action==='restart'){d.restart();assert.equal(a.begin(),null);d.link(true);}
      if(action==='disconnect'){d.link(false);d.link(true);}
      if(action==='timeout')d.advance(30000);
      if(action==='configure')d.configure(samples.legacy);
      if(action==='clear')d.clear();
      closed(a);closed(b);
      const z=prepare(a);
      assert.equal(a.cancel(x.ticket),false);assert.equal(a.deliver(x.approval),null);
      assert.equal(b.deliver(y.approval),null);
      assert.equal(a.confirm(x.ticket,x.code,true),null);
      assert.equal(a.state().owner,null);assert.ok(a.deliver(z.approval));
      assert.equal(b.deliver(y.approval),null);assert.ok(a.state().paired);
    });
  }
  test('Desk '+first+' restart with owner and delayed competitor',()=>{
    const d=create(),a=d[first],b=peers(d).find(c=>c!==a);
    const x=prepare(a),y=prepare(b);
    const key=a.deliver(x.approval);assert.ok(a.inspect(key,'status',true));
    d.restart();closed(a);closed(b);assert.equal(b.state().owner,null);
    d.link(true);assert.equal(a.inspect(key,'status',true),false);
    assert.equal(b.deliver(y.approval),null);
    const next=pair(b);assert.equal(a.cancel(key),false);
    assert.equal(b.inspect(key,'status',true),false);assert.ok(b.inspect(next,'status',true));
  });
}
test('Desk separate deadlines, swapped proofs and cancellation with a live peer',()=>{
  const d=create(),[a,b]=peers(d),x=prepare(a);d.advance(5000);
  const y=prepare(b);
  assert.equal(a.deliver(y.approval),null);assert.equal(b.deliver(x.approval),null);
  assert.equal(b.deliver({...y.approval}),null);
  d.advance(25000);assert.equal(a.deliver(x.approval),null);
  assert.equal(b.state().remaining,5000);assert.equal(b.state().paired,false);
  const t=a.begin();assert.ok(a.cancel(t));assert.equal(b.state().owner,null);
  d.advance(4999);assert.ok(b.deliver(y.approval));
});
test('Desk wrong code only consumes the sender request',()=>{
  const d=create(),[a,b]=peers(d),x=a.begin(),y=b.begin(),code=b.state().code;
  assert.equal(a.confirm(y,code,true),null);assert.equal(a.confirm(x,code,true),null);
  assert.ok(b.confirm(y,code,true));assert.equal(a.state().paired,false);
});

function lostPair(owner='desktop',profile='current'){
  const d=create();d.configure(samples[profile]);
  const a=d[owner],b=peers(d).find(c=>c!==a);
  const x=prepare(a),y=prepare(b);
  const packet=a.loseResponse(x.approval);
  assert.ok(packet);
  assert.equal(a.state().owner,owner);assert.equal(b.state().owner,owner);
  assert.ok(a.state().uncertain);assert.equal(a.state().paired,false);
  assert.equal(b.state().uncertain,false);assert.equal(b.state().paired,false);
  for(const c of [a,b]){
    assert.equal(c.begin(),null);
    for(const key of [packet,null,x.ticket,x.approval]){
      assert.equal(c.inspect(key,'status',true),false);
    }
    assert.equal(c.state().reading,null);
  }
  return {a,b,d,x,y,packet};
}
for(const owner of ['desktop','mobile']){
  for(const profile of ['current','legacy']){
    test('Desk lost response '+owner+' '+profile+' reserves one owner and requires fresh consent',()=>{
      const {a,b,d,x,y,packet}=lostPair(owner,profile);
      assert.equal(b.deliver(y.approval),null);assert.equal(a.deliver(x.approval),null);
      assert.equal(b.loseResponse(y.approval),null);assert.equal(b.cancel(x.ticket),false);
      assert.equal(b.recover(x.ticket),null);assert.equal(a.recover(y.ticket),null);
      assert.equal(a.receive(packet),null);assert.equal(b.receive(packet),null);
      const t=a.recover(x.ticket),code=a.state().code;
      assert.ok(t);assert.notEqual(code,x.code);assert.equal(b.state().code,null);
      assert.equal(a.recover(x.ticket),null);
      assert.equal(b.verify(t,code,true),null);assert.equal(a.verify({...t},code,true),null);
      d.advance(29999);assert.equal(a.receive(packet),null);
      const key=a.verify(t,code,true);assert.ok(key);
      assert.equal(a.state().owner,owner);assert.ok(a.state().paired);
      assert.equal(a.state().uncertain,false);assert.equal(a.state().reading,null);
      assert.equal(a.verify(t,code,true),null);assert.equal(a.cancel(x.ticket),false);
      assert.equal(b.inspect(key,'status',true),false);
      assert.equal(a.inspect(key,'display',true),profile==='current');
      assert.ok(a.inspect(key,'status',true));
      assert.equal(a.receive(packet),null);assert.equal(a.state().reading,'status');
      assert.equal(b.begin(),null);assert.ok(a.cancel(key));
      assert.equal(b.deliver(y.approval),null);closed(a);closed(b);
    });
  }
  for(const action of ['cancel','restart','disconnect','profile','clear']){
    test('Desk '+owner+' lost reply invalid after '+action+' even after peer takes ownership',()=>{
      const {a,b,d,x,y,packet}=lostPair(owner);
      const t=a.recover(x.ticket),code=a.state().code;
      if(action==='cancel')assert.ok(a.cancel(x.ticket));
      if(action==='restart'){d.restart();d.link(true);}
      if(action==='disconnect'){d.link(false);d.link(true);}
      if(action==='profile')d.configure(samples.legacy);
      if(action==='clear')d.clear();
      assert.equal(a.state().owner,null);assert.equal(a.receive(packet),null);
      assert.equal(a.verify(t,code,true),null);assert.equal(b.deliver(y.approval),null);
      const fresh=pair(b);assert.ok(b.inspect(fresh,'status',true));
      assert.equal(a.receive(packet),null);assert.equal(a.verify(t,code,true),null);
      assert.equal(a.cancel(x.ticket),false);assert.equal(a.recover(x.ticket),null);
      assert.ok(b.state().paired);assert.equal(b.state().reading,'status');
    });
  }
}
for(const reason of ['expired','wrong','missing consent']){
  test('Desk fails closed on '+reason+' recovery without releasing or duplicating ownership',()=>{
    const {a,b,d,x,packet}=lostPair();
    const t=a.recover(x.ticket),code=a.state().code;
    if(reason==='expired')d.advance(30000);
    assert.equal(a.verify(t,reason==='wrong'?x.code:code,reason!=='missing consent'),null);
    assert.equal(a.state().code,null);assert.ok(a.state().uncertain);
    assert.equal(b.begin(),null);assert.equal(a.receive(packet),null);
    const next=a.recover(x.ticket);assert.ok(next);
    assert.equal(a.verify(t,code,true),null);
    assert.ok(a.verify(next,a.state().code,true));
  });
}
test('Desk stale response cannot confirm a later uncertain pairing of the same client',()=>{
  const {a,x,packet}=lostPair();
  const t=a.recover(x.ticket),code=a.state().code;
  assert.ok(a.cancel(x.ticket));
  const next=prepare(a);assert.ok(a.loseResponse(next.approval));
  const challenge=a.recover(next.ticket);
  assert.equal(a.receive(packet),null);assert.equal(a.verify(t,code,true),null);
  assert.equal(a.cancel(x.ticket),false);assert.ok(a.state().uncertain);
  assert.ok(a.verify(challenge,a.state().code,true));
});

const summaries={plan:'10.00 · Planı gözden geçir',report:'14.30 · Raporu hazırla',plants:'18.00 · Çiçekleri sula'};
for(const owner of ['desktop','mobile']){
  for(const [id,summary] of Object.entries(summaries)){
    test('Desk '+owner+' single-use projection / '+id,()=>{
      const d=create(),a=d[owner],b=peers(d).find(c=>c!==a);
      assert.equal(a.selectTask(null,id),null);
      const key=pair(a),ticket=a.selectTask(key,id),view=a.taskView(key);
      assert.ok(ticket);assert.equal(view.summary,null);assert.equal(view.id,id);
      assert.equal(b.selectTask(key,id),null);assert.equal(b.showTask(key,ticket,true),false);
      assert.equal(a.showTask(key,{...ticket},true),false);
      d.advance(14999);assert.ok(a.showTask(key,ticket,true));
      assert.equal(view.summary,summary);assert.equal(b.taskView(key),null);
      assert.equal(b.eraseTask(key),false);assert.equal(a.taskView({}),null);
      assert.equal(JSON.stringify(a.state()).includes(summary),false);
      d.advance(4999);assert.equal(view.remaining,1);
      assert.equal(a.showTask(key,ticket,true),false);assert.equal(view.remaining,1);
      d.advance(1);assert.equal(view.summary,null);assert.equal(view.id,null);
      assert.equal(a.taskView(key),null);assert.equal(a.showTask(key,ticket,true),false);
      assert.ok(a.state().paired);
    });
  }
  for(const action of ['cancel','disconnect','restart','owner','profile','stop','replace']){
    for(const phase of ['selected','visible']){
      test('Desk '+owner+' clears '+phase+' task on '+action,()=>{
        const d=create(),a=d[owner],b=peers(d).find(c=>c!==a),key=pair(a);
        const t=a.selectTask(key,'plan'),view=a.taskView(key);
        if(phase==='visible'){assert.ok(a.showTask(key,t,true));assert.equal(view.summary,summaries.plan);}
        if(action==='cancel')assert.ok(a.eraseTask(key));
        if(action==='disconnect'){d.link(false);d.link(true);}
        if(action==='restart'){d.restart();d.link(true);}
        if(action==='owner')assert.ok(a.cancel(key));
        if(action==='profile'){d.configure(samples.legacy);d.configure(samples.current);}
        if(action==='stop')d.clear();
        if(action==='replace')assert.ok(a.selectTask(key,'report'));
        assert.equal(view.summary,null);assert.equal(view.id,null);assert.equal(view.remaining,0);
        assert.equal(a.showTask(key,t,true),false);
        const c=action==='owner'?b:a;
        const next=c.state().paired?key:pair(c);
        assert.equal(c.taskView(next)?.summary??null,null);
        const fresh=c.selectTask(next,'plants');
        assert.equal(c.showTask(next,t,true),false);
        assert.ok(c.showTask(next,fresh,true));assert.equal(c.taskView(next).summary,summaries.plants);
        assert.equal(view.summary,null);
      });
    }
  }
}
test('Desk invalid input, no consent, expired selection, no arbitrary task text',()=>{
  const d=create(),a=d.desktop,key=pair(a);
  for(const bad of ['','__proto__','plan ',null,{id:'report'},'private task'])assert.equal(a.selectTask(key,bad),null);
  for(const consent of [false,'true',1,null,undefined]){
    const t=a.selectTask(key,'report');
    assert.equal(a.showTask(key,t,consent),false);assert.equal(a.showTask(key,t,true),false);
    assert.equal(a.taskView(key),null);
  }
  const ticket=a.selectTask(key,'plan');d.advance(15000);
  assert.equal(a.showTask(key,ticket,true),false);assert.equal(a.taskView(key),null);
});
test('Desk blocks legacy display and uncertain pairing until recovery and explicit permission',()=>{
  const {a,d,x}=lostPair();
  assert.equal(a.selectTask(x.ticket,'plan'),null);
  const t=a.recover(x.ticket),key=a.verify(t,a.state().code,true);
  assert.equal(a.taskView(key),null);assert.ok(a.selectTask(key,'plan'));
  d.configure(samples.legacy);
  const legacy=pair(a);assert.equal(a.selectTask(legacy,'plan'),null);
});
for(const owner of ['desktop','mobile'])for(const visible of [false,true]){
  for(const action of ['edit','delete'])for(const id of ['plan','report','plants']){
    test('Desk '+[owner,visible?'visible':'pending',action,id].join(' '),()=>{
      const d=create(),a=d[owner],b=peers(d).find(c=>c!==a),key=pair(a);
      const ticket=a.selectTask(key,id),view=a.taskView(key);
      if(visible)assert.ok(a.showTask(key,ticket,true));
      d.advance(visible?4999:14999);
      assert.equal(b.changeFixture(key,view,action),false);
      assert.equal(a.changeFixture({},view,action),false);
      assert.equal(a.changeFixture(key,view,'custom text'),false);
      assert.ok(a.changeFixture(key,view,action));
      assert.equal(view.id,null);assert.equal(view.summary,null);assert.equal(view.remaining,0);
      assert.equal(a.taskView(key),null);assert.equal(a.showTask(key,ticket,true),false);
      if(action==='delete')assert.equal(a.selectTask(key,id),null);
      const next=action==='edit'?id:id==='plan'?'report':'plan';
      const fresh=a.selectTask(key,next);
      assert.ok(fresh);assert.equal(a.taskView(key).summary,null);
      assert.equal(a.changeFixture(key,view,'delete'),false);
      assert.equal(a.showTask(key,ticket,true),false);
      d.advance(1);assert.ok(a.showTask(key,fresh,true));
      const updated={plan:'11.00 · Planı güncelle',report:'16.00 · Raporu gözden geçir',plants:'19.00 · Toprağı kontrol et'};
      assert.equal(a.taskView(key).summary,action==='edit'?updated[id]:summaries[next]);
      assert.equal(view.summary,null);
    });
  }
}
for(const owner of ['desktop','mobile'])for(const receiver of ['desktop','mobile']){
  for(const id of ['plan','report','plants'])for(const shown of [false,true]){
    test('Desk offline replacement '+[owner,receiver,id,shown?'visible':'pending'].join(' '),()=>{
      const d=create(),a=d[owner],b=d[receiver],oldKey=pair(a);
      const ticket=a.selectTask(oldKey,id),prior=a.taskView(oldKey);
      if(shown)assert.ok(a.showTask(oldKey,ticket,true));
      assert.equal(d.replaceOffline(id),null);
      d.link(false);
      assert.equal(prior.summary,null);assert.equal(prior.id,null);
      const next=d.replaceOffline(id);
      assert.ok(next);assert.notEqual(next,id);
      assert.deepEqual(d.fixtureList().filter(x=>x.slot===id),[{slot:id,id:next}]);
      assert.equal(d.replaceOffline(id),null);
      assert.equal(a.selectTask(oldKey,next),null);
      d.link(true);
      assert.equal(a.showTask(oldKey,ticket,true),false);
      assert.equal(b.state().owner,null);
      const key=pair(b);
      assert.equal(b.taskView(key),null);
      assert.equal(b.showTask(key,ticket,true),false);
      assert.equal(b.selectTask(key,id),null);
      const fresh=b.selectTask(key,next),view=b.taskView(key);
      assert.ok(fresh);assert.equal(view.summary,null);
      for(const visible of [false,true]){
        assert.equal(a.eraseTask(oldKey),false);
        assert.equal(b.showTask(key,ticket,true),false);
        assert.equal(b.selectTask(key,id),null);
        for(const action of ['delete','edit']){
          assert.equal(a.changeFixture(oldKey,prior,action),false);
          assert.equal(b.changeFixture(key,prior,action),false);
        }
        assert.equal(b.taskView(key),view);
        assert.equal(view.id,next);assert.equal(prior.summary,null);
        if(!visible){
          assert.equal(view.summary,null);assert.ok(b.showTask(key,fresh,true));
        }else{
          assert.ok(view.summary);assert.notEqual(view.summary,summaries[id]);
          assert.equal(b.showTask(key,fresh,true),false);
        }
      }
      d.advance(5000);assert.equal(view.summary,null);
    });
  }
}
test('Desk replacement survives multiple generations, refuses missing approval and stale edits',()=>{
  const d=create(),a=d.desktop;
  d.link(false);
  const mid=d.replaceOffline('report'),last=d.replaceOffline(mid);
  assert.notEqual(mid,last);assert.equal(d.replaceOffline(mid),null);
  d.restart();d.link(true);
  const k=pair(a);
  assert.equal(a.selectTask(k,mid),null);
  assert.equal(a.showTask(k,a.selectTask(k,last),false),false);
  assert.equal(a.taskView(k),null);
  assert.ok(a.showTask(k,a.selectTask(k,last),true));
  const v=a.taskView(k);
  assert.equal(v.summary,'16.00 · Raporu gözden geçir');
  assert.ok(a.changeFixture(k,v,'edit'));assert.equal(v.summary,null);
  assert.ok(a.showTask(k,a.selectTask(k,last),true));
  assert.equal(a.taskView(k).summary,summaries.report);
  assert.ok(a.changeFixture(k,a.taskView(k),'delete'));
  d.link(false);assert.equal(d.replaceOffline(last),null);
});
for(const owner of ['desktop','mobile'])for(const visible of [false,true]){
  for(const event of ['stay','restart','disconnect','switch','clear','configure']){
    test('Desk privacy lock '+[owner,visible?'visible':'pending',event].join(' '),()=>{
      const d=create(),a=d[owner],b=peers(d).find(c=>c!==a),k=pair(a);
      const t=a.selectTask(k,'plan'),v=a.taskView(k);
      if(visible)assert.ok(a.showTask(k,t,true));
      assert.ok(a.inspect(k,'status',true));
      assert.equal(b.lockDesk(k),false);
      assert.ok(a.lockDesk(k));
      assert.equal(v.summary,null);assert.equal(v.id,null);assert.equal(v.remaining,0);
      assert.equal(a.taskView(k),null);assert.equal(a.state().reading,null);
      assert.equal(a.showTask(k,t,true),false);assert.equal(a.selectTask(k,'plan'),null);
      assert.equal(a.inspect(k,'display',true),false);
      assert.equal(b.unlockDesk(k,true),false);
      if(event==='restart'){d.restart();d.link(true);}
      if(event==='disconnect'){d.link(false);d.link(true);}
      if(event==='switch')a.cancel(k);
      if(event==='clear')d.clear();
      if(event==='configure')d.configure(samples.current);
      const c=event==='switch'?b:a;
      if(event!=='stay')assert.equal(a.unlockDesk(k,true),false);
      const key=event==='stay'?k:pair(c);
      assert.equal(c.state().locked,true);
      assert.equal(c.selectTask(key,'report'),null);
      for(const x of [false,1,'true',null])assert.equal(c.unlockDesk(key,x,c.beginInput(key,"keyboard")),false);
      assert.ok(c.unlockDesk(key,true,c.beginInput(key,"pointer")));
      assert.equal(c.taskView(key),null);assert.equal(c.showTask(key,t,true),false);
      const fresh=c.selectTask(key,'plan');
      assert.equal(c.taskView(key).summary,null);assert.equal(c.showTask(key,t,true),false);
      assert.equal(c.changeFixture(key,v,'delete'),false);
      assert.ok(c.showTask(key,fresh,true));assert.equal(c.taskView(key).summary,summaries.plan);
      assert.equal(v.summary,null);
    });
  }
}
for(const owner of ['desktop','mobile']){
  const setup=()=>{
    const d=create(),a=d[owner],b=peers(d).find(c=>c!==a),k=pair(a);
    const press=()=>a.beginInput(k,'pointer');
    assert.equal(a.state().idle,false);d.advance(60000);assert.equal(a.state().locked,false);
    assert.equal(a.setIdle(k,true,null),false);
    assert.ok(a.setIdle(k,true,press()));
    return {a,b,k,d,press};
  };
  for(const phase of ['pending','visible'])for(const event of ['timeout','jump','restart','disconnect','manual']){
    test('Desk idle '+[owner,phase,event].join(' '),()=>{
      const {a,b,k,d,press}=setup();
      d.advance(9000);
      const t=a.selectTask(k,'plan'),v=a.taskView(k);
      if(phase==='visible')assert.ok(a.showTask(k,t,true));
      assert.ok(a.inspect(k,'status',true));
      assert.equal(b.beginInput(k,'pointer'),null);
      for(const kind of ['timer','heartbeat','mousemove','reply',true])assert.equal(a.beginInput(k,kind),null);
      d.advance(999);assert.equal(a.state().idleRemaining,1);
      const old=press();
      if(event==='timeout')d.advance(1);
      if(event==='jump')d.advance(60000);
      if(event==='restart'){d.restart();d.link(true);}
      if(event==='disconnect'){d.link(false);d.link(true);}
      if(event==='manual')a.lockDesk(k);
      assert.equal(v.id,null);assert.equal(v.summary,null);assert.equal(a.state().reading,null);
      assert.equal(a.state().locked,true);
      const key=a.state().paired?k:pair(a);
      assert.equal(a.renew(key,old),false);assert.equal(a.unlockDesk(key,true,old),false);
      assert.equal(a.unlockDesk(key,true),false);assert.equal(a.setIdle(key,false,old),false);
      const late=a.beginInput(key,'keyboard');d.advance(1500);
      assert.equal(a.unlockDesk(key,true,late),false);
      const fresh=a.beginInput(key,'keyboard');
      assert.equal(b.unlockDesk(key,true,fresh),false);
      assert.ok(a.unlockDesk(key,true,fresh));assert.equal(a.taskView(key),null);
      assert.equal(a.showTask(key,t,true),false);
      const next=a.selectTask(key,'plan');assert.equal(a.taskView(key).summary,null);
      assert.equal(a.showTask(key,t,true),false);assert.ok(a.showTask(key,next,true));
      d.advance(10000);assert.equal(a.state().locked,true);
      assert.equal(a.unlockDesk(key,true,fresh),false);
    });
  }
  for(const kind of ['pointer','keyboard']){
    test('Desk idle renew once and disable '+owner+' '+kind,()=>{
      const {a,k,d,press}=setup();
      const ticket=a.selectTask(k,'plan');
      d.advance(9999);
      const token=a.beginInput(k,kind);
      assert.ok(a.renew(k,token));d.advance(1);
      assert.equal(a.renew(k,token),false);assert.equal(a.state().idleRemaining,9999);
      d.advance(5000);assert.equal(a.showTask(k,ticket,true),false);
      assert.equal(a.state().idleRemaining,4999);
      assert.ok(a.setIdle(k,false,press()));
      d.advance(60000);assert.equal(a.state().locked,false);assert.equal(a.state().idleRemaining,0);
    });
  }
}
for(const owner of ['desktop','mobile'])for(const visible of [false,true]){
  for(const idle of [false,true])for(const event of ['immediate','long','restart','disconnect']){
    test('Desk sleep '+[owner,visible?'visible':'pending',idle,event].join(' '),()=>{
      const d=create(),a=d[owner],b=peers(d).find(c=>c!==a),k=pair(a);
      if(idle)assert.ok(a.setIdle(k,true,a.beginInput(k,'keyboard')));
      const t=a.selectTask(k,'report'),v=a.taskView(k);
      if(visible)assert.ok(a.showTask(k,t,true));
      const token=a.beginInput(k,'pointer');
      assert.equal(b.sleep(k),null);
      const cycle=a.sleep(k);assert.ok(cycle);
      assert.equal(a.sleep(k),null);assert.equal(a.state().sleeping,true);
      assert.equal(v.id,null);assert.equal(v.summary,null);assert.equal(v.remaining,0);
      assert.equal(a.taskView(k),null);assert.equal(a.beginInput(k,'keyboard'),null);
      assert.equal(a.unlockDesk(k,true,token),false);
      assert.equal(a.inspect(k,'display',true),false);
      assert.equal(a.selectTask(k,'plan'),null);
      assert.equal(a.showTask(k,t,true),false);
      assert.equal(b.wake(k,cycle),false);assert.equal(a.wake(k,{}),false);
      if(event==='long')d.advance(86400000);
      if(event==='restart'){d.restart();d.link(true);}
      if(event==='disconnect'){d.link(false);d.link(true);}
      if(event==='restart'||event==='disconnect')assert.equal(a.wake(k,cycle),false);
      else assert.ok(a.wake(k,cycle));
      const key=a.state().paired?k:pair(a);
      assert.equal(a.state().sleeping,false);assert.equal(a.state().locked,true);
      assert.equal(a.state().idleRemaining,0);assert.equal(a.taskView(key),null);
      assert.equal(a.wake(key,cycle),false);assert.equal(a.renew(key,token),false);
      assert.equal(a.unlockDesk(key,true,token),false);
      assert.equal(a.selectTask(key,'report'),null);
      assert.ok(a.unlockDesk(key,true,a.beginInput(key,'keyboard')));
      assert.equal(a.taskView(key),null);assert.equal(a.showTask(key,t,true),false);
      const fresh=a.selectTask(key,'report');
      assert.equal(a.taskView(key).summary,null);
      assert.equal(a.changeFixture(key,v,'delete'),false);
      assert.equal(a.showTask(key,t,true),false);
      assert.ok(a.showTask(key,fresh,true));
      assert.equal(a.taskView(key).summary,summaries.report);assert.equal(v.summary,null);
    });
  }
}
test('Desk stale wake cannot end another cycle or reuse a pending unlock',()=>{
  const d=create(),a=d.desktop,k=pair(a);
  a.lockDesk(k);const token=a.beginInput(k,'pointer');
  const first=a.sleep(k);assert.ok(a.wake(k,first));
  assert.equal(a.unlockDesk(k,true,token),false);
  const second=a.sleep(k);assert.equal(a.wake(k,first),false);
  assert.ok(a.state().sleeping);assert.ok(a.wake(k,second));assert.ok(a.state().locked);
});
test('Desk freeze clears a retained display before time advances',()=>{
  const d=create(),a=d.mobile,k=pair(a);
  const t=a.selectTask(k,'plan');a.showTask(k,t,true);
  const v=a.taskView(k);assert.ok(v.summary);
  d.freezeDisplay();assert.equal(v.summary,null);
  const pending=a.beginInput(k,'pointer');
  d.freezeDisplay();assert.equal(a.unlockDesk(k,true,pending),false);
  assert.ok(a.state().locked);assert.equal(a.taskView(k),null);
});
for(const from of ['SIM-D01','SIM-D03'])for(const owner of ['desktop','mobile']){
  const to=from==='SIM-D01'?'SIM-D03':'SIM-D01';
  const setup=()=>{
    const d=create();
    if(from!==d.state().serial)d.switchDesk(from);
    const a=d[owner],b=peers(d).find(x=>x!==a);
    return {d,a,b};
  };
  const unlock=(a,k)=>assert.ok(a.unlockDesk(k,true,a.beginInput(k,'pointer')));
  for(const stage of ['pending','visible','asleep'])for(const other of [false,true]){
    test('Desk same name '+[from,owner,stage,other?'peer':'same'].join(' '),()=>{
      const {d,a,b}=setup(),c=other?b:a;
      const k=pair(a);if(a.state().locked)unlock(a,k);
      const oldName=a.state().name;
      assert.ok(a.setIdle(k,true,a.beginInput(k,'keyboard')));
      const t=a.selectTask(k,'plan'),view=a.taskView(k);
      if(stage!=='pending')assert.ok(a.showTask(k,t,true));
      const gesture=a.beginInput(k,'pointer');
      const sleep=stage==='asleep'?a.sleep(k):null;
      assert.ok(d.switchDesk(to));
      assert.equal(c.state().name,oldName);assert.equal(c.state().serial,to);
      assert.equal(c.state().idle,false);assert.equal(c.state().owner,null);
      assert.equal(view.summary,null);assert.equal(view.id,null);
      assert.equal(c.state().sleeping,false);assert.equal(c.state().locked,true);
      assert.equal(a.wake(k,sleep),false);assert.equal(a.showTask(k,t,true),false);
      assert.equal(a.inspect(k,'status',true),false);assert.equal(a.cancel(k),false);
      const request=c.begin(),code=c.state().code;
      assert.ok(code.startsWith(to.slice(4)+'-'));
      assert.equal(c.confirm(request,code.replace(to.slice(4),from.slice(4)),true),null);
      const fresh=pair(c);
      assert.equal(c.selectTask(fresh,'plan'),null);
      assert.equal(c.unlockDesk(fresh,true,gesture),false);unlock(c,fresh);
      assert.equal(c.taskView(fresh),null);assert.equal(c.showTask(fresh,t,true),false);
      const next=c.selectTask(fresh,'plan');
      assert.equal(c.taskView(fresh).summary,null);
      assert.equal(c.changeFixture(fresh,view,'delete'),false);
      assert.equal(c.showTask(fresh,t,true),false);assert.ok(c.showTask(fresh,next,true));
      assert.equal(c.taskView(fresh).summary,summaries.plan);
      const cycle=c.sleep(fresh);
      assert.equal(c.wake(fresh,sleep),false);assert.equal(c.state().sleeping,true);
      assert.ok(d.switchDesk(from));assert.equal(a.state().idle,true);
      assert.equal(a.state().owner,null);assert.equal(a.wake(k,sleep),false);
      assert.equal(c.wake(fresh,cycle),false);
      const back=pair(a);assert.equal(a.unlockDesk(k,true,gesture),false);
      unlock(a,back);assert.equal(a.selectTask(k,'plan'),null);
      assert.equal(a.showTask(back,t,true),false);assert.equal(a.taskView(back),null);
    });
  }
  for(const stage of ['code','approval','recovery']){
    test('Desk retires '+[from,owner,stage].join(' '),()=>{
      const {d,a}=setup();
      const request=a.begin(),code=a.state().code;
      const approval=stage==='code'?null:a.prepare(request,code,true);
      const packet=stage==='recovery'?a.loseResponse(approval):null;
      const recovery=packet?a.recover(request):null,challenge=a.state().code;
      assert.ok(d.switchDesk(to));
      const next=a.begin(),fresh=a.state().code;
      assert.equal(a.confirm(request,code,true),null);assert.equal(a.deliver(approval),null);
      assert.equal(a.receive(packet),null);assert.equal(a.verify(recovery,challenge,true),null);
      assert.equal(a.state().code,fresh);assert.ok(a.confirm(next,fresh,true));
    });
  }
}
test('Desk refuses names, unknown targets and wrong device fixtures',()=>{
  const d=create();
  for(const name of ['Jarvis Desk','SIM-D02','SIM-D01 ',null,{},'SIM-D01'])assert.equal(d.switchDesk(name),false);
  assert.ok(d.switchDesk('SIM-D03'));
  assert.equal(d.configure(samples.current),'identity');assert.equal(d.begin(),null);
  assert.equal(d.configure(d.profile('foreign')),'identity');assert.equal(d.begin(),null);
  assert.equal(d.configure(d.profile('extra')),'features');
  assert.equal(d.configure(d.profile('mismatch')),'version');
  assert.equal(d.configure(d.profile('current')),'ok');assert.ok(pair(d));
});

const {createDual}=require('../web/desk-lab.js');
for(const side of [0,1]){
  const setup=()=>{
    const hub=createDual(),a=hub.endpoints[side],b=hub.endpoints[1-side];
    assert.equal(a.state().name,b.state().name);assert.notEqual(a.state().serial,b.state().serial);
    const ka=pair(a),kb=pair(b);
    assert.ok(a.state().paired&&b.state().paired);
    return {hub,a,b,ka,kb};
  };
  for(const visible of [false,true])for(const event of ['erase','cancel','disconnect','sleep','expiry','clear']){
    test('Dual Desk '+[side,visible?'visible':'pending',event].join(' '),()=>{
      const {hub,a,b,ka,kb}=setup();
      const ticket=a.selectTask(ka,'plan'),view=a.taskView(ka);
      assert.equal(b.selectTask(ka,'plan'),null);
      assert.equal(b.showTask(kb,ticket,true),false);
      if(visible)assert.ok(a.showTask(ka,ticket,true));
      assert.equal(view.summary,visible?summaries.plan:null);assert.equal(b.taskView(kb),null);
      assert.equal(b.eraseTask(kb,view),false);
      if(event==='erase')assert.ok(a.eraseTask(ka,view));
      if(event==='cancel')assert.ok(a.cancel(ka));
      if(event==='disconnect'){a.link(false);a.link(true);}
      if(event==='sleep'){
        const cycle=a.sleep(ka);assert.ok(cycle);
        assert.equal(b.wake(kb,cycle),false);assert.ok(a.wake(ka,cycle));
        assert.ok(a.unlockDesk(ka,true,a.beginInput(ka,'keyboard')));
      }
      if(event==='expiry')hub.advance(visible?5000:15000);
      if(event==='clear')hub.clear();
      assert.equal(view.summary,null);assert.equal(view.id,null);
      assert.equal(a.taskView(ka),null);assert.equal(b.taskView(kb),null);
      assert.equal(b.state().paired,event!=='clear');
      const key=event==='clear'?pair(b):kb;
      assert.equal(a.showTask(ka,ticket,true),false);
      const next=b.selectTask(key,'report');
      assert.equal(b.showTask(key,ticket,true),false);assert.equal(b.taskView(key).summary,null);
      assert.ok(b.showTask(key,next,true));assert.equal(b.taskView(key).summary,summaries.report);
      assert.equal(b.showTask(key,next,true),false);
    });
  }
  for(const event of ['cancel','disconnect','sleep']){
    test('Dual Desk unrelated '+event+' preserves valid display '+side,()=>{
      const {hub,a,b,ka,kb}=setup();
      assert.ok(a.showTask(ka,a.selectTask(ka,'plan'),true));hub.advance(4999);
      if(event==='cancel')b.cancel(kb);
      if(event==='disconnect')b.link(false);
      if(event==='sleep')b.sleep(kb);
      assert.equal(a.taskView(ka).summary,summaries.plan);assert.equal(a.taskView(ka).remaining,1);
      hub.advance(1);assert.equal(a.taskView(ka),null);assert.equal(b.taskView(kb),null);
    });
  }
  test('Dual Desk simultaneous requests, latest selection needs its own permission '+side,async()=>{
    const {a,b,ka,kb}=setup();
    const [first,last]=await Promise.all([Promise.resolve().then(()=>a.selectTask(ka,'plan')),
      Promise.resolve().then(()=>b.selectTask(kb,'plan'))]);
    assert.equal(a.showTask(ka,first,true),false);assert.equal(a.taskView(ka),null);
    assert.equal(b.showTask(kb,first,true),false);assert.equal(b.taskView(kb).summary,null);
    assert.ok(b.showTask(kb,last,true));
    const prior=b.taskView(kb),next=a.selectTask(ka,'plan');
    assert.equal(prior.summary,null);assert.equal(b.taskView(kb),null);
    assert.equal(a.showTask(ka,next,false),false);assert.equal(a.showTask(ka,next,true),false);
    assert.equal(a.taskView(ka),null);
  });
}
test('Dual Desk pairing codes are not interchangeable',()=>{
  const [a,b]=createDual().endpoints,ta=a.begin(),tb=b.begin(),ca=a.state().code,cb=b.state().code;
  assert.notEqual(ca,cb);assert.equal(a.confirm(ta,cb,true),null);assert.equal(b.confirm(tb,ca,true),null);
  assert.equal(a.state().paired||b.state().paired,false);
});

for(const [side,profile,other,ids,foreign] of [
  [0,'home','work',['walk','book'],['brief','review']],
  [1,'work','home',['brief','review'],['walk','book']]
]){
  const unlock=(device,k)=>device.unlockDesk(k,true,device.beginInput(k,'keyboard'));
  for(const id of ids)for(const stage of ['pending','visible','sleeping','locked']){
    test('Desk profile round trip '+[profile,id,stage].join(' '),()=>{
      const h=createDual(profile),a=h.endpoints[side],b=h.endpoints[1-side];
      const ka=pair(a),kb=pair(b);
      assert.deepEqual(a.taskList(ka).map(t=>t.id),ids);
      assert.deepEqual(a.taskList(kb),[]);assert.deepEqual(b.taskList(kb),[]);
      for(const denied of [...foreign,'plan','report','plants']){
        assert.equal(a.selectTask(ka,denied),null);
        assert.equal(b.selectTask(kb,denied),null);
      }
      const t=a.selectTask(ka,id),v=a.taskView(ka);
      if(stage==='visible')assert.ok(a.showTask(ka,t,true));
      const cycle=['sleeping','locked'].includes(stage)?a.sleep(ka):null;
      if(stage==='locked')assert.ok(a.wake(ka,cycle));
      const stale=a.beginInput(ka,'pointer');
      assert.ok(h.switchProfile(other));
      assert.ok(a.state().paired&&b.state().paired);
      assert.equal(v.summary,null);assert.equal(v.id,null);
      assert.equal(a.showTask(ka,t,true),false);assert.equal(b.showTask(kb,t,true),false);
      assert.equal(a.wake(ka,cycle),false);assert.equal(unlock(a,ka),false);
      assert.deepEqual(a.taskList(ka),[]);assert.deepEqual(b.taskList(kb),[]);
      assert.ok(unlock(b,kb));assert.deepEqual(b.taskList(kb).map(x=>x.id),foreign);
      assert.equal(b.selectTask(kb,id),null);
      const fresh=b.selectTask(kb,foreign[0]);
      assert.equal(b.showTask(kb,t,true),false);assert.equal(b.taskView(kb).summary,null);
      assert.ok(b.showTask(kb,fresh,true));const displayed=b.taskView(kb);
      assert.ok(displayed.summary);assert.equal(a.taskView(ka),null);
      assert.ok(h.switchProfile(profile));assert.equal(displayed.summary,null);
      assert.equal(a.unlockDesk(ka,true,stale),false);assert.equal(a.wake(ka,cycle),false);
      assert.ok(unlock(a,ka));assert.equal(a.taskView(ka),null);
      const again=a.selectTask(ka,id);
      assert.equal(a.showTask(ka,t,true),false);assert.equal(a.eraseTask(ka,v),false);
      assert.equal(a.taskView(ka).summary,null);assert.ok(a.showTask(ka,again,true));
      assert.equal(v.summary,null);
    });
  }
  for(const event of ['pendingPair','inactivePair','offline','shared','expired']){
    test('Desk profile boundary '+profile+' '+event,()=>{
      const h=createDual(profile),a=h.endpoints[side],b=h.endpoints[1-side];
      if(event==='pendingPair'||event==='inactivePair'){
        const d=event==='pendingPair'?a:b;
        const request=d.begin(),code=d.state().code;
        h.switchProfile(other);h.switchProfile(profile);
        const fresh=d.begin();assert.ok(fresh);
        assert.equal(d.confirm(request,code,true),null);
        assert.equal(d.confirm(fresh,code,true),null);
        assert.ok(pair(d));return;
      }
      const k=pair(a),t=a.selectTask(k,ids[0]);
      if(event==='offline')a.link(false);
      if(event==='expired')h.advance(15000);
      if(event==='shared'){
        h.switchProfile('shared');assert.equal(a.state().paired,false);
        const shared=pair(a);assert.equal(a.selectTask(shared,ids[0]),null);
        assert.equal(a.showTask(shared,t,true),false);
      }else h.switchProfile(other);
      h.switchProfile(profile);
      if(event==='offline')a.link(true);
      const key=a.state().paired?k:pair(a);
      if(a.state().locked)assert.ok(unlock(a,key));
      assert.equal(a.showTask(key,t,true),false);assert.equal(a.taskView(key),null);
      assert.deepEqual(a.taskList(key).map(x=>x.id),ids);
    });
  }
}
test('Desk profile names are strict, rejected values cannot select a different scope',()=>{
  const h=createDual('home');
  for(const bad of ['Home','__proto__','toString',null,{},'work ']){
    assert.throws(()=>createDual(bad),TypeError);
    assert.equal(h.switchProfile(bad),false);assert.equal(h.endpoints[0].state().active,true);
  }
});

for(const profile of ['home','work']){
  const setup=()=>{
    const h=createDual(profile),[a,b]=h.endpoints,keys=[pair(a),pair(b)];
    const i=profile==='home'?0:1;
    const owner=h.endpoints[i],key=keys[i],id=i?'brief':'walk';
    const t=owner.selectTask(key,id),v=owner.taskView(key);
    return {h,a,b,keys,i,owner,key,id,t,v};
  };
  const mapping=h=>h.endpoints.map(d=>d.state().profile);
  const unlock=(device,key)=>device.unlockDesk(key,true,device.beginInput(key,'pointer'));
  for(const event of ['abort','timeout','profile','clear','shared','disconnect0','disconnect1','cancel0','cancel1','sleep0','sleep1']){
    test('Desk swap interrupted '+profile+' '+event,()=>{
      const {h,keys,owner,key,t,v}=setup();
      assert.ok(owner.showTask(key,t,true));
      const gesture=owner.beginInput(key,'keyboard');
      const p=h.previewSwap(...keys);assert.ok(p);
      assert.equal(v.summary,null);assert.equal(v.id,null);
      assert.equal(h.previewSwap(...keys),null);
      assert.equal(unlock(owner,key),false);
      assert.deepEqual(mapping(h),['home','work']);
      assert.equal(h.finishSwap({...p},true),false);
      h.advance(14999);assert.equal(h.swapRemaining(),1);
      const j=Number(event.slice(-1)),d=h.endpoints[j];
      if(event==='abort')assert.equal(h.finishSwap(p,false),false);
      if(event==='timeout')h.advance(1);
      if(event==='clear')h.clear();
      if(event==='shared'){h.switchProfile('shared');h.switchProfile(profile);}
      if(event==='profile'){h.switchProfile(profile==='home'?'work':'home');h.switchProfile(profile);}
      if(event.startsWith('disconnect')){d.link(false);d.link(true);}
      if(event.startsWith('cancel'))assert.ok(d.cancel(keys[j]));
      if(event.startsWith('sleep'))assert.ok(d.sleep(keys[j]));
      assert.equal(h.swapRemaining(),0);
      assert.equal(h.finishSwap(p,true),false);
      assert.deepEqual(mapping(h),['home','work']);
      assert.equal(owner.unlockDesk(key,true,gesture),false);
      for(const [i,unit] of h.endpoints.entries()){
        assert.deepEqual(unit.taskList(keys[i]),[]);
        assert.equal(unit.taskView(keys[i]),null);
        assert.equal(unit.showTask(keys[i],t,true),false);
      }
    });
  }
  for(const phase of ['pending','visible']){
    test('Desk swap confirmed and reversed '+profile+' '+phase,()=>{
      const {h,a,b,keys,owner,key,t,v,id,i}=setup();
      if(phase==='visible')assert.ok(owner.showTask(key,t,true));
      const old=h.previewSwap(...keys);assert.ok(old);
      assert.equal(h.finishSwap(old,false),false);
      const p=h.previewSwap(...keys);assert.ok(Object.isFrozen(p)&&Object.isFrozen(p[0]));
      assert.equal(h.finishSwap(old,true),false);
      assert.deepEqual(mapping(h),['home','work']);
      h.advance(14999);assert.ok(h.finishSwap(p,true));
      assert.equal(h.finishSwap(p,true),false);
      assert.deepEqual(mapping(h),['work','home']);
      assert.equal(v.summary,null);assert.equal(v.id,null);
      assert.equal(a.state().paired||b.state().paired,false);
      assert.equal(h.previewSwap(...keys),null);
      const fresh=[pair(a),pair(b)],target=h.endpoints[1-i],k=fresh[1-i];
      assert.equal(unlock(owner,fresh[i]),false);
      assert.equal(unlock(target,keys[1-i]),false);
      assert.deepEqual(target.taskList(k),[]);assert.ok(unlock(target,k));
      assert.equal(target.selectTask(k,i?'walk':'brief'),null);
      assert.equal(target.taskView(k),null);
      const next=target.selectTask(k,id);assert.ok(next);
      assert.equal(target.showTask(k,t,true),false);assert.equal(target.taskView(k).summary,null);
      assert.ok(target.showTask(k,next,true));
      const current=target.taskView(k);
      assert.equal(current.summary,i?'09.30 · Ekip toplantısına katıl':'08.00 · Parkta yürüyüş');
      const back=h.previewSwap(...fresh);
      assert.equal(current.summary,null);
      assert.ok(h.finishSwap(back,true));
      assert.deepEqual(mapping(h),['home','work']);
      const again=pair(owner);assert.ok(unlock(owner,again));
      assert.equal(owner.selectTask(key,id),null);
      assert.equal(owner.showTask(again,t,true),false);assert.equal(owner.taskView(again),null);
    });
  }
  test('Desk swap rejects wrong sessions and implicit consent '+profile,()=>{
    const {h,keys,key,owner,t}=setup();
    assert.equal(h.previewSwap(keys[1],keys[0]),null);
    assert.equal(h.previewSwap(keys[0],null),null);
    assert.ok(owner.showTask(key,t,true));
    for(const value of [1,'true',undefined,null,{}]){
      const p=h.previewSwap(...keys);assert.ok(p);
      assert.equal(h.finishSwap(p,value),false);assert.equal(h.finishSwap(p,true),false);
      assert.deepEqual(mapping(h),['home','work']);
    }
    h.switchProfile('shared');assert.equal(h.previewSwap(...h.endpoints.map(pair)),null);
  });
}

for(const profile of ['home','work']){
  const setup=()=>{
    const h=createDual(profile),[a,b]=h.endpoints,keys=[pair(a),pair(b)];
    const i=profile==='home'?0:1,owner=h.endpoints[i],id=i?'brief':'walk';
    const t=owner.selectTask(keys[i],id),v=owner.taskView(keys[i]);
    assert.ok(owner.showTask(keys[i],t,true));
    const request=h.previewSwap(...keys);assert.ok(request);
    assert.equal(h.loseSwapResponse(request,true),null);
    return {h,a,b,keys,request,t,v,id,i};
  };
  const blocked=(d,key)=>{
    assert.equal(d.state().profile,null);assert.ok(d.state().unverified);
    assert.equal(d.state().active,false);assert.equal(d.taskView(key),null);
    assert.deepEqual(d.taskList(key),[]);assert.equal(d.selectTask(key,'walk'),null);
    assert.equal(d.selectTask(key,'brief'),null);
    assert.equal(d.beginInput(key,'keyboard'),null);
    assert.equal(d.unlockDesk(key,true,{}),false);
  };
  // Device reports are independent of the committed assignment.
  for(const missing of [0,1]){
    for(const elapsed of [14999,15000,90000])for(const partial of [0,12000]){
      test('Desk check boundary '+[profile,missing,elapsed,partial].join(' '),()=>{
        const {h,request,t,v,id,i}=setup(),ds=h.endpoints,keys=ds.map(pair);
        const replies=h.startCheck(request,...keys,true);
        assert.equal(h.checkRemaining(),15000);
        h.advance(partial);
        assert.equal(h.receiveCheck(replies[1-missing]),false);
        assert.equal(h.receiveCheck(replies[1-missing]),false);
        assert.equal(h.checkRemaining(),15000-partial);
        h.advance(elapsed-partial);
        assert.equal(h.checkRemaining(),Math.max(0,15000-elapsed));
        if(elapsed<15000){
          assert.ok(h.receiveCheck(replies[missing]));
          assert.equal(h.checkRemaining(),0);
          h.advance(1);
          assert.deepEqual(ds.map(d=>d.state().profile),['work','home']);
          assert.equal(h.lastProblem(),null);
        }else{
          const issue={serial:ds[missing].state().serial,reason:'timeout'};
          assert.deepEqual(h.lastProblem(),issue);
          ds.forEach((d,j)=>{closed(d);blocked(d,keys[j]);});
          assert.equal(h.receiveCheck(replies[missing]),false);
          assert.equal(h.verifySwap(request,...keys,true),false);
          assert.equal(h.finishSwap(request,true),false);
          assert.equal(h.loseSwapResponse(request,true),null);
          const fresh=[null,null];
          fresh[missing]=pair(ds[missing]);
          assert.equal(h.receiveCheck(replies[missing]),false);
          assert.equal(h.verifySwap(request,...fresh,true),false);
          fresh[1-missing]=pair(ds[1-missing]);
          assert.equal(h.previewSwap(...fresh),null);
          assert.equal(h.startCheck(request,...fresh,false),null);
          assert.equal(h.startCheck(request,keys[0],fresh[1],true),null);
          assert.equal(h.startCheck(request,fresh[0],keys[1],true),null);
          const next=h.startCheck(request,...fresh,true);
          assert.equal(h.receiveCheck(next[1-missing]),false);
          assert.equal(h.receiveCheck(replies[missing]),false);
          assert.deepEqual(h.lastProblem(),issue);
          ds.forEach((d,j)=>blocked(d,fresh[j]));
          assert.ok(h.receiveCheck(next[missing]));
          assert.equal(h.lastProblem(),null);
          const d=ds[1-i],key=fresh[1-i];
          assert.deepEqual(d.taskList(key),[]);
          assert.ok(d.unlockDesk(key,true,d.beginInput(key,'keyboard')));
          assert.equal(d.showTask(key,t,true),false);
          assert.equal(d.taskView(key),null);
          assert.ok(d.showTask(key,d.selectTask(key,id),true));
          assert.equal(h.receiveCheck(replies[missing]),false);
          assert.ok(d.taskView(key).summary);
        }
        assert.equal(v.summary,null);
        assert.equal(h.appliedCount(),1);
      });
    }
  }
  test('Earlier deadline cannot close replacement check '+profile,()=>{
    const {h,request}=setup(),ds=h.endpoints,keys=ds.map(pair);
    const old=h.startCheck(request,...keys,true);
    h.advance(14999);
    const fresh=h.startCheck(request,...keys,true);
    h.advance(1);
    assert.equal(h.checkRemaining(),14999);
    assert.equal(h.receiveCheck(old[0]),false);
    assert.equal(h.receiveCheck(fresh[1]),false);
    assert.ok(h.receiveCheck(fresh[0]));
    assert.equal(h.appliedCount(),1);
  });
  test('No replies retire both sessions '+profile,()=>{
    const {h,request}=setup(),ds=h.endpoints;
    const old=h.startCheck(request,...ds.map(pair),true);
    h.advance(15000);
    ds.forEach(closed);
    assert.deepEqual(h.lastProblem(),{serial:'SIM-D01 / SIM-D03',reason:'timeout'});
    const r=h.restartCenter(),fresh=ds.map(pair);
    for(const token of old)assert.equal(h.receiveCheck(token),false);
    assert.equal(h.verifySwap(request,...fresh,true),false);
    assert.ok(h.verifySwap(r,...fresh,true));
    assert.equal(h.appliedCount(),1);
  });
  function orders(ids){
    return ids.length?ids.flatMap(x=>orders(ids.filter(y=>y!==x)).map(rest=>[x,...rest])):[[]];
  }
  for(const order of orders([0,1,2,3]))for(const bad of ['old','new','neither']){
    test('Readback ordering '+[profile,bad,order.join('')].join(' '),()=>{
      const {h,request,t,v,id,i}=setup(),ds=h.endpoints,keys=ds.map(pair);
      if(bad==='old')h.simulateReport('SIM-D01','different');
      const old=h.startCheck(request,...keys,true);
      h.simulateReport('SIM-D03',bad==='new'?'stale':'current');
      assert.equal(h.startCheck(request,...keys,false),null);
      const current=h.startCheck(request,...keys,true),tokens=[...old,...current];
      let count=0;
      for(const n of order){
        const last=n>=2&&++count===2;
        assert.equal(h.receiveCheck(tokens[n]),last&&bad!=='new');
        assert.equal(h.receiveCheck(tokens[n]),false);
        assert.equal(h.receiveCheck({}),false);
        assert.equal(h.appliedCount(),1);
        assert.equal(h.finishSwap(request,true),false);
        assert.equal(v.summary,null);
        if(count<2||bad==='new')ds.forEach((d,j)=>blocked(d,keys[j]));
        assert.deepEqual(h.lastProblem(),count===2&&bad==='new'?{serial:'SIM-D03',reason:'stale'}:null);
      }
      if(bad==='new'){
        assert.equal(h.verifySwap(request,...keys,true),false);
        assert.equal(h.previewSwap(...keys),null);
        return;
      }
      const d=ds[1-i],key=keys[1-i];
      assert.deepEqual(d.taskList(key),[]);
      assert.ok(d.unlockDesk(key,true,d.beginInput(key,'pointer')));
      const ticket=d.selectTask(key,id);
      assert.equal(d.showTask(key,t,true),false);
      assert.ok(d.showTask(key,ticket,true));
      for(const token of tokens)assert.equal(h.receiveCheck(token),false);
      assert.equal(d.taskView(key).summary,i?'09.30 · Ekip toplantısına katıl':'08.00 · Parkta yürüyüş');
      assert.equal(h.appliedCount(),1);
    });
  }
  for(const interruption of ['restart','clear','disconnect'])test('Partial readback '+profile+' '+interruption,()=>{
    const {h,request}=setup(),ds=h.endpoints,keys=ds.map(pair);
    const old=h.startCheck(request,...keys,true);
    assert.equal(h.receiveCheck(old[0]),false);
    let next=request;
    if(interruption==='restart')next=h.restartCenter();
    if(interruption==='clear')h.clear();
    if(interruption==='disconnect'){ds[0].link(false);ds[0].link(true);}
    const fresh=ds.map(pair),current=h.startCheck(next,...fresh,true);
    assert.equal(h.receiveCheck(current[0]),false);
    assert.equal(h.receiveCheck(old[1]),false);
    ds.forEach((d,j)=>blocked(d,fresh[j]));
    assert.ok(h.receiveCheck(current[1]));
    assert.equal(h.appliedCount(),1);
  });
  for(const serial of ['SIM-D01','SIM-D03'])for(const kind of ['missing','stale','different','foreign']){
    for(const reboot of [false,true])test('Swap result '+[profile,serial,kind,reboot].join(' '),()=>{
      const {h,keys,request,t,v,id,i}=setup();
      const ds=h.endpoints;
      assert.ok(h.simulateReport(serial,kind));
      const retired=ds.map(pair);
      assert.equal(h.verifySwap(request,...retired,true),false);
      assert.deepEqual(h.lastProblem(),{serial,reason:kind});
      assert.equal(v.summary,null);
      const check=reboot?h.restartCenter():request;
      const retry=ds.map(pair);
      ds.forEach((d,n)=>{
        blocked(d,keys[n]);blocked(d,retired[n]);blocked(d,retry[n]);
        assert.equal(d.showTask(retry[n],t,true),false);
      });
      assert.equal(h.previewSwap(...retry),null);
      assert.equal(h.finishSwap(request,true),false);
      h.loseSwapResponse(request,true);
      assert.equal(h.verifySwap(check,...retry,true),false);
      assert.deepEqual(h.lastProblem(),{serial,reason:kind});
      assert.equal(h.appliedCount(),1);
      assert.ok(h.simulateReport(serial,'current'));
      assert.equal(h.verifySwap(check,...retry,true),false);
      const fresh=ds.map(pair);
      assert.equal(h.verifySwap(check,fresh[0],retry[1],true),false);
      assert.equal(h.verifySwap(check,retry[0],fresh[1],true),false);
      if(reboot)assert.equal(h.verifySwap(request,...fresh,true),false);
      assert.equal(h.verifySwap(check,...fresh,false),false);
      ds.forEach((d,n)=>blocked(d,fresh[n]));
      assert.ok(h.verifySwap(check,...fresh,true));
      assert.equal(h.lastProblem(),null);
      assert.deepEqual(ds.map(d=>d.state().profile),['work','home']);
      const d=ds[1-i],k=fresh[1-i];
      assert.deepEqual(d.taskList(k),[]);
      assert.ok(d.unlockDesk(k,true,d.beginInput(k,'pointer')));
      assert.equal(d.showTask(k,t,true),false);
      assert.equal(d.taskView(k),null);
      assert.ok(d.showTask(k,d.selectTask(k,id),true));
      assert.equal(v.summary,null);
      assert.equal(h.appliedCount(),1);
    });
  }
  for(const first of [0,1])for(const event of ['none','cancel','disconnect','clear','expiredCode','late']){
    test('Lost swap '+[profile,first,event].join(' '),()=>{
      const {h,a,b,keys,request,t,v,id,i}=setup();
      assert.equal(v.summary,null);assert.equal(v.id,null);
      assert.equal(h.finishSwap(request,true),false);
      assert.equal(h.verifySwap(request,...keys,true),false);
      assert.equal(h.switchProfile('shared'),false);
      assert.equal(h.switchProfile(i?'home':'work'),false);
      const [x,y]=[h.endpoints[first],h.endpoints[1-first]];
      let k=pair(x);blocked(x,k);blocked(y,null);
      assert.equal(h.verifySwap(request,k,k,true),false);
      if(event==='disconnect'){y.link(false);y.link(true);}
      if(event==='cancel')x.cancel(k);
      if(event==='clear')h.clear();
      if(event==='expiredCode'){
        const r=y.begin(),code=y.state().code;h.advance(30000);
        assert.equal(y.confirm(r,code,true),null);
      }
      if(['cancel','disconnect','clear'].includes(event)){
        assert.equal(x.state().paired,false);blocked(x,k);
        k=pair(x);
      }
      const second=pair(y),fresh=first?[second,k]:[k,second];
      if(event==='late'){
        h.advance(60000);
        assert.equal(h.loseSwapResponse(request,true),null);
        assert.equal(h.finishSwap(request,true),false);
      }
      assert.equal(h.previewSwap(...fresh),null);
      assert.equal(h.verifySwap([...request],...fresh,true),false);
      assert.equal(h.verifySwap(request,fresh[1],fresh[0],true),false);
      for(const bad of [1,'true',false,null,undefined])assert.equal(h.verifySwap(request,...fresh,bad),false);
      blocked(a,fresh[0]);blocked(b,fresh[1]);
      assert.ok(h.verifySwap(request,...fresh,true));
      assert.equal(h.verifySwap(request,...fresh,true),false);
      assert.deepEqual([a.state().profile,b.state().profile],['work','home']);
      assert.equal(h.finishSwap(request,true),false);
      const d=h.endpoints[1-i],key=fresh[1-i];
      assert.deepEqual(d.taskList(key),[]);
      assert.ok(d.unlockDesk(key,true,d.beginInput(key,'keyboard')));
      assert.equal(d.selectTask(keys[1-i],id),null);
      const next=d.selectTask(key,id);assert.ok(next);
      assert.equal(d.showTask(key,t,true),false);
      assert.equal(d.taskView(key).summary,null);assert.ok(d.showTask(key,next,true));
      assert.equal(d.taskView(key).summary,i?'09.30 · Ekip toplantısına katıl':'08.00 · Parkta yürüyüş');
      assert.equal(v.summary,null);
    });
  }
  test('Lost swap '+profile+' old readback cannot resolve a later operation',()=>{
    const {h,a,b,request}=setup();
    const current=[pair(a),pair(b)];assert.ok(h.verifySwap(request,...current,true));
    const next=h.previewSwap(...current);h.loseSwapResponse(next,true);
    const fresh=[pair(a),pair(b)];
    assert.equal(h.verifySwap(request,...fresh,true),false);
    assert.equal(h.verifySwap(next,...current,true),false);
    blocked(a,fresh[0]);blocked(b,fresh[1]);
    assert.ok(h.verifySwap(next,...fresh,true));
    assert.deepEqual([a.state().profile,b.state().profile],['home','work']);
  });
}
test('Lost response simulation does not commit an unapproved or expired preview',()=>{
  const h=createDual('home'),keys=h.endpoints.map(pair);
  const p=h.previewSwap(...keys);h.loseSwapResponse(p,false);
  const next=h.previewSwap(...keys);h.advance(15000);h.loseSwapResponse(next,true);
  assert.deepEqual(h.endpoints.map(d=>d.state().profile),['home','work']);
  assert.equal(h.verifySwap(next,...keys,true),false);
});

for(const profile of ['home','work'])for(const first of [0,1]){
  for(const phase of ['before','pending','one','two','repeat','offline','cancel']){
    test('Desk centre restart '+[profile,first,phase].join(' '),()=>{
      const h=createDual(profile),devices=h.endpoints;
      const old=devices.map(pair),i=profile==='home'?0:1;
      const id=i?'brief':'walk',a=devices[i],b=devices[1-i];
      const grant=a.selectTask(old[i],id),view=a.taskView(old[i]);
      assert.ok(a.showTask(old[i],grant,true));
      const gesture=a.beginInput(old[i],'keyboard');
      const request=h.previewSwap(...old);
      assert.equal(h.loseSwapResponse(request,true),null);
      assert.equal(h.appliedCount(),1);
      const partial=[null,null],x=devices[first],y=devices[1-first];
      if(phase!=='before')partial[first]=pair(x);
      if(['two','repeat','cancel'].includes(phase))partial[1-first]=pair(y);
      const pending=phase==='pending'?y.begin():null,code=y.state().code;
      if(phase==='offline')y.link(false);
      if(phase==='cancel')x.cancel(partial[first]);
      let recovery=h.restartCenter();
      assert.ok(recovery);assert.notEqual(recovery,request);
      assert.equal(view.summary,null);assert.equal(view.id,null);
      assert.equal(h.finishSwap(request,true),false);
      h.loseSwapResponse(request,true);
      assert.equal(h.appliedCount(),1);
      assert.equal(h.verifySwap(recovery,...partial,true),false);
      assert.equal(h.verifySwap(request,...old,true),false);
      if(phase==='offline')y.link(true);
      for(const [j,d] of devices.entries()){
        assert.equal(d.state().paired,false);assert.equal(d.state().profile,null);
        assert.equal(d.state().unverified,true);assert.equal(d.state().code,null);
        assert.deepEqual(d.taskList(partial[j]),[]);
        assert.equal(d.selectTask(old[j],id),null);
        assert.equal(d.unlockDesk(old[j],true,gesture),false);
        assert.equal(d.showTask(old[j],grant,true),false);
      }
      if(phase==='pending'){
        assert.equal(y.confirm(pending,code,true),null);
        const fresh=y.begin();assert.notEqual(y.state().code,code);
        assert.equal(y.confirm(fresh,code,true),null);
      }
      const fresh=[null,null];fresh[1-first]=pair(y);
      assert.equal(h.verifySwap(recovery,...fresh,true),false);
      assert.equal(y.beginInput(fresh[1-first],'pointer'),null);
      fresh[first]=pair(x);
      if(phase==='repeat'){
        const prior=recovery;recovery=h.restartCenter();
        assert.equal(h.verifySwap(recovery,...fresh,true),false);
        fresh[0]=pair(devices[0]);fresh[1]=pair(devices[1]);
        assert.equal(h.verifySwap(prior,...fresh,true),false);
      }
      assert.equal(h.verifySwap(request,...fresh,true),false);
      assert.equal(h.verifySwap(recovery,...fresh,false),false);
      assert.equal(h.previewSwap(...fresh),null);
      assert.equal(h.switchProfile('shared'),false);
      assert.deepEqual(b.taskList(fresh[1-i]),[]);
      assert.equal(b.selectTask(fresh[1-i],id),null);
      assert.ok(h.verifySwap(recovery,...fresh,true));
      assert.equal(h.verifySwap(recovery,...fresh,true),false);
      assert.deepEqual(devices.map(d=>d.state().profile),['work','home']);
      assert.equal(h.appliedCount(),1);
      const key=fresh[1-i];assert.deepEqual(b.taskList(key),[]);
      assert.ok(b.unlockDesk(key,true,b.beginInput(key,'pointer')));
      const ticket=b.selectTask(key,id);assert.ok(ticket);
      assert.equal(b.showTask(key,grant,true),false);assert.equal(b.taskView(key).summary,null);
      assert.ok(b.showTask(key,ticket,true));
      assert.equal(b.taskView(key).summary,i?'09.30 · Ekip toplantısına katıl':'08.00 · Parkta yürüyüş');
      assert.equal(h.appliedCount(),1);
    });
  }
}
test('Centre restart before commit discards pending swap without applying it',()=>{
  const h=createDual('home'),keys=h.endpoints.map(pair),request=h.previewSwap(...keys);
  assert.equal(h.restartCenter(),null);assert.equal(h.finishSwap(request,true),false);
  assert.equal(h.appliedCount(),0);assert.deepEqual(h.endpoints.map(d=>d.state().profile),['home','work']);
});
test('Centre restart after successful readback cannot bring back an old recovery',()=>{
  const h=createDual('home'),keys=h.endpoints.map(pair),p=h.previewSwap(...keys);
  h.loseSwapResponse(p,true);const r=h.restartCenter();
  assert.ok(h.verifySwap(r,...h.endpoints.map(pair),true));
  assert.equal(h.restartCenter(),null);assert.equal(h.verifySwap(r,...h.endpoints.map(pair),true),false);
  assert.equal(h.appliedCount(),1);
});

// One hub per run. Never reset the model between the failure and recovery.
for(const start of [0,1])for(const lost of [0,1])for(const silent of [0,1])
for(const first of [0,1])for(const restart of [false,true]){
  test('Desk lifecycle '+[start,lost,silent,first,restart].join(' '),()=>{
    const names=['home','work'],ids=['walk','brief'];
    const summaries=['08.00 · Parkta yürüyüş','09.30 · Ekip toplantısına katıl'];
    const h=createDual(names[start]),ds=h.endpoints;
    const grants=[],views=[];
    function display(index,profile,keys){
      const d=ds[index],k=keys[index],other=ds[1-index];
      assert.deepEqual(other.taskList(keys[1-index]),[]);
      assert.equal(other.taskView(keys[1-index]),null);
      assert.equal(d.state().profile,names[profile]);
      if(d.state().locked)assert.ok(d.unlockDesk(k,true,d.beginInput(k,'pointer')));
      assert.deepEqual(d.taskList(k).map(x=>x.id),profile?['brief','review']:['walk','book']);
      assert.equal(d.selectTask(k,ids[1-profile]),null);
      const ticket=d.selectTask(k,ids[profile]);
      assert.ok(ticket);
      for(const old of grants)assert.equal(d.showTask(k,old,true),false);
      const view=d.taskView(k);
      assert.equal(view.summary,null);
      assert.ok(d.showTask(k,ticket,true));
      assert.equal(view.summary,summaries[profile]);
      assert.equal(d.showTask(k,ticket,true),false);
      grants.push(ticket);views.push(view);
    }
    function hidden(keys){
      for(const v of views){assert.equal(v.summary,null);assert.equal(v.id,null);}
      ds.forEach((d,j)=>{
        assert.deepEqual(d.taskList(keys[j]),[]);
        assert.equal(d.taskView(keys[j]),null);
        for(const t of grants)assert.equal(d.showTask(keys[j],t,true),false);
      });
    }
    const initial=ds.map(pair);
    display(start,start,initial);
    assert.ok(h.switchProfile(names[1-start]));hidden(initial);
    display(1-start,1-start,initial);
    const pending=ds[1-start].selectTask(initial[1-start],ids[1-start]);
    assert.ok(pending);grants.push(pending);
    const swap=h.previewSwap(...initial);assert.ok(swap);hidden(initial);
    h.loseSwapResponse(swap,true);hidden(initial);
    assert.equal(h.appliedCount(),1);
    const before=ds.map(pair),partial=h.startCheck(swap,...before,true);
    assert.equal(h.receiveCheck(partial[lost]),false);
    assert.ok(ds[lost].link(false));hidden(before);
    assert.ok(ds[lost].link(true));ds.forEach(closed);
    assert.equal(h.receiveCheck(partial[1-lost]),false);
    const again=ds.map(pair),timeout=h.startCheck(swap,...again,true);
    assert.equal(h.receiveCheck(timeout[1-silent]),false);
    h.advance(14999);hidden(again);
    assert.equal(h.checkRemaining(),1);
    h.advance(1);ds.forEach(closed);hidden(again);
    assert.equal(h.lastProblem().reason,'timeout');
    const request=restart?h.restartCenter():swap;
    assert.equal(h.finishSwap(swap,true),false);
    h.loseSwapResponse(swap,true);
    const fresh=[null,null];fresh[first]=pair(ds[first]);
    assert.equal(h.receiveCheck(timeout[silent]),false);hidden(fresh);
    assert.equal(h.verifySwap(request,...fresh,true),false);
    fresh[1-first]=pair(ds[1-first]);hidden(fresh);
    for(const retired of [initial,before,again])assert.equal(h.verifySwap(request,...retired,true),false);
    assert.equal(h.verifySwap(request,...fresh,false),false);
    const current=h.startCheck(request,...fresh,true);
    assert.equal(h.receiveCheck(current[1-silent]),false);
    for(const reply of [...partial,...timeout])assert.equal(h.receiveCheck(reply),false);
    hidden(fresh);
    assert.ok(h.receiveCheck(current[silent]));hidden(fresh);
    assert.equal(h.verifySwap(request,...fresh,true),false);
    display(start,1-start,fresh);
    assert.ok(h.switchProfile(names[start]));hidden(fresh);
    display(1-start,start,fresh);
    h.clear();ds.forEach(closed);hidden(fresh);
    for(const token of [...current,...timeout])assert.equal(h.receiveCheck(token),false);
    assert.equal(h.finishSwap(swap,true),false);
    assert.equal(h.appliedCount(),1);
    assert.deepEqual(ds.map(d=>d.state().profile),['work','home']);
  });
}
