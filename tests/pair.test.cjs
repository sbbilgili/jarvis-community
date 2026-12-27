const test=require('node:test'),a=require('node:assert/strict');
const {createPair}=require('../web/flow-session.js');
function finish(g,id,t){
  for(let n=0;n<40;n++){
    const r=g.advance(id,t);
    if(r!=='pending')return r;
  }
  a.fail('unfinished');
}
function run(g,id,stage){
  const p=g.preview(id,stage),t=g.approve(id,p,true);
  a.ok(t);
  return finish(g,id,t);
}
function ready(g,id){
  a.equal(run(g,id,'select'),'field');
  a.equal(run(g,id,'field'),'write');
  return g.preview(id,'write');
}
for(const first of ['A','B']){
  const other=first==='A'?'B':'A';
  for(const delay of [0,1,8,17,18,30])test(first+' wins, sibling approval at tick '+delay,()=>{
    const g=createPair(),p=ready(g,first),q=ready(g,other);
    a.equal(g.approve(other,p,true),null);
    a.equal(g.approve(first,{...p},true),null);
    const t=g.approve(first,p,true);
    a.ok(t);
    a.equal(g.advance(other,t),'blocked');
    for(let i=0;i<delay;i++)g.advance(first,t);
    a.equal(g.approve(other,q,true),null);
    a.equal(g.approve(first,p,true),null);
    finish(g,first,t);
    a.equal(g.view().value,null);
    a.equal(run(g,first,'verify'),'undo');
    a.equal(g.view().value,first==='A'?'İzmir 35\nÖlçüm: 25':'Ankara 06\nÖlçüm: 40');
    a.equal(g.view().effects,1);
    a.equal(g.view().writes,1);
    a.equal(g.preview(other,'undo'),null);
    run(g,first,'undo');run(g,first,'verifyUndo');
    a.equal(g.view().value,'');
    a.equal(g.view().writes,1);
    a.equal(g.view().effects,2);
    a.equal(g.approve(other,q,true),null);
  });
}
test('two queued microtasks compete for the same revision',async()=>{
  const g=createPair(),ids=['A','B'],plans=ids.map(id=>ready(g,id));
  const tickets=await Promise.all(ids.map(async(id,i)=>{await Promise.resolve();return g.approve(id,plans[i],true)}));
  a.equal(tickets.filter(Boolean).length,1);
  ids.forEach((id,i)=>finish(g,id,tickets[i]));
  a.equal(g.view().effects,1);
});
for(const kind of ['stop','blur','takeover','expired'])test(kind+' discards partial draft and both old permissions',()=>{
  let time=0;
  const g=createPair(()=>time),p=ready(g,'A'),q=ready(g,'B'),t=g.approve('A',p,true);
  g.advance('A',t);
  if(kind==='expired'){time=30000;g.advance('A',t)}else g.interrupt(kind);
  a.deepEqual(g.view().held,[]);
  a.equal(g.view().effects,0);
  a.equal(g.approve('B',q,true),null);
  a.equal(g.advance('A',t),'blocked');
  const fresh=ready(g,'B');
  const u=g.approve('B',fresh,true);
  a.equal(g.advance('A',t),'blocked');
  a.equal(finish(g,'B',u),'verify');
  a.equal(g.view().effects,1);
});
test('late approval expires independently',()=>{
  let t=0;
  const g=createPair(()=>t),p=ready(g,'A');
  t=29999;
  const q=ready(g,'B');
  t++;
  a.equal(g.approve('A',p,true),null);
  a.equal(finish(g,'B',g.approve('B',q,true)),'verify');
});
for(const phase of ['preview','typing','published','verified','undo'])test('user owns draft after edit at '+phase,()=>{
  const g=createPair(),p=ready(g,'A'),q=ready(g,'B');
  let t;
  if(phase!=='preview'){
    t=g.approve('A',p,true);
    if(phase==='typing')g.advance('A',t);
    else finish(g,'A',t);
    if(['verified','undo'].includes(phase))run(g,'A','verify');
    if(phase==='undo')t=g.approve('A',g.preview('A','undo'),true);
  }
  const n=g.view().effects;
  g.interrupt('user-draft');
  a.equal(g.advance('A',t),'blocked');
  a.equal(g.approve('A',p,true),null);
  a.equal(g.approve('B',q,true),null);
  g.interrupt('stop');
  a.equal(g.view().value,'Kullanıcı notu');
  a.equal(g.view().effects,n);
  a.deepEqual(g.view().held,[]);
  for(const id of ['A','B'])for(const s of ['select','write','verify','undo'])a.equal(g.preview(id,s),null);
});
test('uncertain result and stale read ticket require fresh read only',()=>{
  const g=createPair(),p=ready(g,'A'),q=ready(g,'B');
  finish(g,'A',g.approve('A',p,true));
  const read=g.approve('A',g.preview('A','verify'),true);
  g.interrupt('stop');
  a.equal(g.advance('A',read),'blocked');
  a.equal(g.approve('B',q,true),null);
  g.interrupt('read-failure');
  a.equal(run(g,'A','verify'),'stopped');
  a.equal(g.preview('A','write'),null);
  a.equal(run(g,'A','verify'),'undo');
  a.equal(g.view().effects,1);
});
for(const cause of ['switch','reopen','profile','actor','revoked','emergency'])test('no automatic takeover on '+cause,()=>{
  const g=createPair(),p=ready(g,'A'),q=ready(g,'B'),t=g.approve('A',p,true);
  g.interrupt(cause);
  a.equal(g.advance('A',t),'blocked');
  a.equal(g.approve('B',q,true),null);
  a.equal(g.preview('B','select'),null);
  a.equal(g.view().effects,0);
});
