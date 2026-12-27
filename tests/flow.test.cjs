const test=require('node:test'),a=require('node:assert/strict');
const {create}=require('../web/flow-session.js');
const steps=['select','field','write','verify','undo','verifyUndo'];
function run(g,action){
  const p=g.preview(action),t=g.approve(p,true);
  a.ok(t);
  let result;
  for(let i=0;i<40;i++){
    result=g.advance(t);
    if(result!=='pending')break;
  }
  a.notEqual(result,'pending');
  a.equal(g.advance(t),'blocked');
  return result;
}
function until(stage,id='A',clock){
  const g=create(id,clock);
  for(const s of steps){
    if(s===stage)break;
    a.equal(run(g,s),steps[steps.indexOf(s)+1]||'done');
  }
  return g;
}
for(const id of ['A','B'])test('same title, exact instance '+id,()=>{
  const g=until('verify',id);
  a.equal(g.view().values,null);
  a.equal(g.view().effects,1);
  a.equal(g.preview('write'),null);
  run(g,'verify');
  const values=['',''];values[id==='A'?0:1]='İzmir 35\nÖlçüm: 25';
  a.deepEqual(g.view().values,values);
  run(g,'undo');
  a.equal(g.view().values,null);
  run(g,'verifyUndo');
  a.deepEqual(g.view().values,['','']);
  a.equal(g.view().effects,2);
});
for(const s of steps){
  test(s+' scope, refusal and replay',()=>{
    const g=until(s),before=g.view().effects;
    for(const other of steps)if(other!==s)a.equal(g.preview(other),null);
    const p=g.preview(s);
    a.equal(g.preview(s),null);
    a.equal(g.approve({...p},true),null);
    a.equal(g.approve(p,1),null);
    a.equal(g.approve(p,true),null);
    a.equal(g.view().effects,before);
  });
  test(s+' expired approval and interrupted ticket',()=>{
    for(const cause of ['expired','blur','takeover','stop','emergency','revoked','switch','actor','profile','reopen','duplicate','modal','move']){
      let time=0;
      const g=until(s,'B',()=>time),before=g.view().effects;
      const p=g.preview(s),t=g.approve(p,true);
      a.ok(t);a.equal(g.approve(p,true),null);
      if(cause==='expired')time=30000;
      else g.interrupt(cause);
      a.equal(g.advance(t),'blocked');
      a.deepEqual(g.view().held,[]);
      a.equal(g.view().effects,before);
    }
  });
}
for(const kind of ['role','sensitive','submit','duplicate-control'])test('wrong draft '+kind,()=>{
  const g=until('field');
  g.interrupt(kind);
  a.equal(run(g,'field'),'stopped');
  a.equal(g.preview('write'),null);
  a.equal(g.view().effects,0);
});
test('stop between strokes discards entire draft',()=>{
  for(let i=1;i<'İzmir 35\nÖlçüm: 25'.length;i++){
    const g=until('write'),t=g.approve(g.preview('write'),true);
    for(let j=0;j<i;j++)a.equal(g.advance(t),'pending');
    g.stop();
    a.equal(g.advance(t),'blocked');
    a.equal(g.view().effects,0);
    a.deepEqual(g.view().held,[]);
  }
});
for(const s of ['verify','verifyUndo']){
  test(s+' requires fresh read after stop and read fault',()=>{
    const g=until(s),before=g.view().effects;
    g.stop();
    g.interrupt('read-failure');
    a.equal(run(g,s),'stopped');
    a.equal(g.preview('write'),null);
    a.equal(g.preview('undo'),null);
    a.equal(g.view().values,null);
    a.equal(run(g,s),s==='verify'?'undo':'done');
    a.equal(g.view().effects,before);
  });
  test(s+' rejects drift even with matching text',()=>{
    const g=until(s);
    g.interrupt('external-edit');
    a.equal(run(g,s),'stopped');
    a.equal(g.preview('undo'),null);
    a.equal(g.view().values,null);
  });
}
test('unknown and stale targets',()=>{
  a.throws(()=>create('Rapor'));
  const g=until('undo');
  g.interrupt('external-edit');
  a.equal(g.preview('undo'),null);
  a.equal(g.view().effects,1);
});
