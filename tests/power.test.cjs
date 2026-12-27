const test=require('node:test'),a=require('node:assert/strict');
const {create}=require('../web/bulb-lab.js');
const state=(g,id)=>g.view().bulbs.find(b=>b.id===id);
function stage(id,phase){
 const g=create();g.select(id);
 if(phase==='queued')g.online(id,false);
 const p=g.preview(30);
 const t=phase==='preview'?null:g.approve(p,true);
 if(t)g.deliver(t,id);
 if(['applied','reported'].includes(phase))a.ok(g.apply(t));
 if(phase==='reported')a.ok(g.report(t,id,30));
 return {g,p,t};
}
for(const id of ['A','B'])for(const mode of ['loss','shutdown','restart']){
 for(const phase of ['preview','queued','accepted','applied','reported']){
  test(id+' '+mode+' at '+phase,()=>{
   const {g,p,t}=stage(id,phase),other=id==='A'?'B':'A';
   const before=state(g,other),n=['applied','reported'].includes(phase)?1:0;
   if(mode==='restart')a.ok(g.restart(id));
   else{
    a.ok(g.powerDown(id,mode));a.equal(state(g,id).power,mode);
    a.equal(g.powerDown(id,mode),false);a.equal(g.online(id,true),false);
    a.equal(g.preview(30),null);a.equal(g.approve(p,true),null);
    a.equal(g.deliver(t,id),'blocked');a.equal(g.apply(t),false);
    a.equal(g.report(t,id,30),false);a.ok(g.start(id));
   }
   a.equal(g.start(id),false);
   a.equal(g.view().command,null);a.equal(state(g,id).level,0);
   a.equal(state(g,id).boot,2);a.equal(state(g,id).online,false);
   a.equal(state(g,id).effects,n);
   a.equal(g.review(id,true),null);
   a.ok(g.online(id,true));a.equal(g.approve(p,true),null);
   for(let i=0;i<100;i++){
    a.equal(g.deliver({...t},id),'blocked');a.equal(g.apply(t),false);
    a.equal(g.report(t,id,30),false);
   }
   a.equal(state(g,id).effects,n);a.equal(state(g,id).level,0);
   a.deepEqual(state(g,other),before);
   if(phase==='applied'){
    a.equal(g.preview(30),null);a.equal(g.review(id,false),null);
    const r=g.review(id,true);
    a.deepEqual(r.receipt,{id:p.id,boot:1,level:30,at:0});
    a.equal(r.current,0);a.equal(r.physicalVerified,false);
    a.equal(g.review(id,true),null);
   }else a.equal(state(g,id).review,false);
   const fresh=g.preview(45);a.ok(fresh);a.equal(fresh.boot,2);
   const next=g.approve(fresh,true);a.equal(g.deliver(t,id),'blocked');
   a.equal(g.deliver(next,id),'accepted');a.equal(g.apply(t),false);
   a.ok(g.apply(next));a.equal(g.report(t,id,30),false);a.ok(g.report(next,id,45));
   a.equal(state(g,id).effects,n+1);
  });
 }
}
for(const mode of ['loss','shutdown','restart']){
 test(mode+' never restores revoked pairing',()=>{
  const {g,t}=stage('A','accepted');
  g.revoke('A');
  if(mode==='restart')g.restart('A');else{g.powerDown('A',mode);g.start('A')}
  a.equal(g.online('A',true),false);a.equal(g.preview(30),null);
  a.equal(g.deliver(t,'A'),'blocked');a.equal(state(g,'A').paired,false);
 });
 test(mode+' on other bulb keeps current approval bound to A',()=>{
  const {g,p}=stage('A','preview');
  if(mode==='restart')g.restart('B');else g.powerDown('B',mode);
  const t=g.approve(p,true);a.equal(g.deliver(t,'B'),'blocked');
  a.equal(g.deliver(t,'A'),'accepted');a.ok(g.apply(t));
  a.equal(state(g,'B').effects,0);
 });
}
test('lost result stays unresolved over five restarts and target changes',()=>{
 const {g,t}=stage('A','applied');g.online('A',false);
 a.equal(g.view().command.phase,'uncertain');g.select('B');g.select('A');
 for(let i=0;i<5;i++){
   g.restart('A');g.online('A',true);g.advance(20);
   a.equal(g.preview(30),null);a.equal(g.apply(t),false);
   a.equal(state(g,'A').effects,1);a.equal(state(g,'A').receipt.boot,1);
 }
 a.equal(g.review('B',true),null);a.equal(g.review('A',true).receipt.id,t.id);
 a.equal(g.apply(t),false);
});
test('unanswered application requires review after expiry without any power loss',()=>{
 const {g,t}=stage('A','applied');a.equal(g.review('A',true),null);g.advance(10);
 a.equal(g.preview(30),null);a.equal(g.report(t,'A',30),false);
 a.equal(g.review('A',true).current,30);a.equal(state(g,'A').effects,1);
});
test('invalid targets and shutdown modes cannot change the fixture',()=>{
 const {g}=stage('B','queued'),v=g.view();
 a.equal(g.powerDown('B','oops'),false);a.equal(g.restart('Çalışma odası'),false);
 a.equal(g.powerDown(null,'loss'),false);a.equal(g.start('C'),false);
 a.deepEqual(g.view(),v);
});
