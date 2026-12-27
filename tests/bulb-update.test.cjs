const test=require('node:test'),a=require('node:assert/strict');
const {create}=require('../web/bulb-lab.js');
const row=(g,id)=>g.view().bulbs.find(b=>b.id===id);
function setup(id='A'){const g=create();g.select(id);return g}
function begin(g,id,fixture,phase='trial'){
 const p=g.propose(id,fixture);a.ok(p);
 const t=phase==='preview'?null:g.authorizeUpdate(p,true);
 if(['staged','trial'].includes(phase))a.ok(g.progress(t));
 if(phase==='trial')a.ok(g.progress(t));
 a.equal(g.firmwareState(id).phase,phase);
 return {p,t};
}
function stable(g,id,version='1.0'){
 const b=row(g,id),s=g.firmwareState(id);
 a.equal(s.stable,version);a.equal(s.running,version);a.equal(s.candidate,null);
 a.equal(b.online,false);a.equal(b.level,0);a.equal(g.view().command,null);
}
function stale(g,id,p,t){
 a.equal(g.approve(p,true),null);a.equal(g.deliver({...t},id),'blocked');
 a.equal(g.apply(t),false);a.equal(g.report(t,id,30),false);
}
for(const id of ['A','B']){
 const other=id==='A'?'B':'A';
 for(const fixture of ['corrupt','incompatible','untrusted','old','write-fault','boot-failure','good']){
  for(const pending of ['preview','queued','accepted','applied'])test([id,fixture,pending].join(' '),()=>{
    const g=setup(id),untouched=row(g,other);
    if(pending==='queued')g.online(id,false);
    const p=g.preview(30),t=pending==='preview'?null:g.approve(p,true);
    if(t)g.deliver(t,id);
    if(pending==='applied')a.ok(g.apply(t));
    const plan=g.propose(id,fixture);a.ok(plan);
    stale(g,id,p,t);a.equal(g.preview(25),null);a.equal(g.online(id,true),false);
    const ticket=g.authorizeUpdate(plan,true);a.equal(g.authorizeUpdate(plan,true),null);
    if(['good','boot-failure','write-fault'].includes(fixture)){
      a.ok(ticket);a.ok(g.progress(ticket));
      a.equal(g.progress(ticket),fixture!=='write-fault');
      if(fixture!=='write-fault'){
        a.equal(g.firmwareState(id).running,'1.1');
        a.equal(g.firmwareState(id).stable,'1.0');
        a.equal(g.health(ticket,true),fixture==='good');
      }
    }else a.equal(ticket,null);
    const expected={good:'confirmed','boot-failure':'failed','write-fault':'corrupt'}[fixture]||fixture;
    a.equal(g.firmwareState(id).phase,expected);
    stable(g,id,fixture==='good'?'1.1':'1.0');
    a.equal(g.health(ticket,true),false);a.equal(g.progress(ticket),false);
    g.online(id,true);stale(g,id,p,t);
    a.equal(row(g,id).effects,pending==='applied'?1:0);
    if(pending==='applied'){
      a.equal(g.preview(30),null);a.equal(g.review(id,true).receipt.id,p.id);
    }
    const next=g.approve(g.preview(45),true);
    stale(g,id,p,t);a.equal(g.deliver(next,id),'accepted');a.ok(g.apply(next));
    a.equal(row(g,id).effects,pending==='applied'?2:1);
    a.deepEqual(row(g,other),untouched);
  });
 }
 for(const phase of ['preview','writing','staged','trial']){
  for(const event of ['loss','shutdown','restart','timeout','revoke','stop'])test(id+' '+event+' at '+phase,()=>{
   const g=setup(id);
   a.ok(g.health(begin(g,id,'good').t,true));
   g.online(id,true);
   const old=g.preview(30),packet=g.approve(old,true);g.deliver(packet,id);g.apply(packet);
   const {p,t}=begin(g,id,'good',phase);
   if(event==='loss'||event==='shutdown'){
     a.ok(g.powerDown(id,event));a.equal(g.firmwareState(id).running,null);
     a.equal(g.health(t,true),false);a.equal(g.progress(t),false);a.ok(g.start(id));
   }else if(event==='restart')g.restart(id);
   else if(event==='timeout')g.advance(30);
   else if(event==='revoke')g.revoke(id);
   else g.stop();
   stable(g,id,'1.1');a.equal(g.authorizeUpdate(p,true),null);
   a.equal(g.progress(t),false);a.equal(g.health(t,true),false);
   a.equal(g.online(id,true),event!=='revoke');
   stale(g,id,old,packet);a.equal(row(g,id).effects,1);
   if(event==='revoke'){a.equal(g.propose(id,'good'),null);a.equal(g.preview(30),null)}
   else{
     const next=begin(g,id,'good');
     a.equal(g.health(t,true),false);a.ok(g.health(next.t,true));
     stable(g,id,'1.2');a.equal(g.firmwareState(id).slot,0);
     a.equal(row(g,id).effects,1);
   }
  });
 }
}
test('exact proposal, consent and trial ticket only',()=>{
 const g=setup();a.equal(g.propose('B','good'),null);a.equal(g.propose('A','other'),null);
 const p=g.propose('A','good');a.equal(g.authorizeUpdate({...p},true),null);
 a.equal(g.authorizeUpdate(p,1),null);a.equal(g.authorizeUpdate(p,true),null);
 stable(g,'A');
 const {t}=begin(g,'A','good','writing');
 a.equal(g.health(t,true),false);a.equal(g.progress({...t}),false);
 a.equal(g.propose('A','good'),null);g.progress(t);g.progress(t);
 a.equal(g.health(t,false),false);stable(g,'A');
});
test('power loss after commit retains newly confirmed version',()=>{
 const g=setup(),{t}=begin(g,'A','good');a.ok(g.health(t,true));
 g.powerDown('A','loss');g.start('A');stable(g,'A','1.1');
 a.equal(g.health(t,false),false);
});
test('retargeting aborts the trial, no stale approval on return',()=>{
 const g=setup(),{t}=begin(g,'A','good');
 g.select('B');g.select('A');a.equal(g.health(t,true),false);stable(g,'A');
});
test('failed second upgrade returns to latest confirmed version',()=>{
 const g=setup();a.ok(g.health(begin(g,'A','good').t,true));
 a.equal(g.health(begin(g,'A','boot-failure').t,true),false);
 stable(g,'A','1.1');a.equal(g.firmwareState('A').slot,1);
});
