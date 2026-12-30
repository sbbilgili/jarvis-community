const test=require('node:test');
const a=require('node:assert/strict');
const {create}=require('../web/restore-session.js');
const {valid}=require('../web/commands.js');
for(const mode of ['notes','time']){
  test(mode+' / cancellation, missing consent and stale ticket',()=>{
    const s=create(mode),base=s.read(),p=s.preview();
    a.deepEqual(s.read(),base);
    for(const flag of [undefined,false,1,'true'])a.equal(s.confirm(p.ticket,flag),'denied');
    s.cancel();a.equal(s.confirm(p.ticket,true),'denied');
    const expired=s.preview();s.restart();
    const newer=s.preview();
    for(const t of [expired.ticket,p.ticket,{}])a.equal(s.confirm(t,true),'denied');
    a.deepEqual(s.read(),base);
    a.equal(s.confirm(newer.ticket,true),'saved');
  });
  test(mode+' / full disk, retry, lost acknowledgement and replay',()=>{
    const s=create(mode),base=s.read(),p=s.preview();
    s.quota(true);a.equal(s.confirm(p.ticket,true),'full');
    s.restart();s.quota(false);
    a.equal(s.confirm(p.ticket,true),'denied');a.deepEqual(s.read(),base);
    const q=s.preview();a.equal(s.confirm(q.ticket,true),'saved');
    s.restart();
    a.equal(s.confirm(q.ticket,true),'denied');
    const result=s.read();
    a.deepEqual(result,q.next);a.ok(valid(result));
    a.equal(result.revision,base.revision+1);
    for(const k of ['tasks','workNotes','reminders'])a.deepEqual(result[k].slice(0,base[k].length),base[k]);
    a.equal(result.tasks.length,3);a.equal(result.workNotes.length,2);
    a.equal(result.workNotes[1].id,result.tasks[2].id);
    a.equal(result.reminders.length,mode==='notes'?2:3);
    if(mode==='time')a.equal(result.reminders[2].title,'Rapor teslimi');
    for(let i=0;i<5;i++){
      s.restart();a.equal(s.preview().ticket,null);
      a.equal(s.confirm(null,true),'denied');a.deepEqual(s.read(),result);
    }
  });
}
test('changed work note invalidates the reviewed version',()=>{
  const s=create(),p=s.preview();s.edit();
  const edited=s.read();a.equal(s.confirm(p.ticket,true),'stale');
  a.deepEqual(s.read(),edited);
});
test('new preview supersedes old one and displayed copy cannot modify the plan',()=>{
  const s=create(),p=s.preview(),q=s.preview();
  q.next.tasks.length=0;
  a.equal(s.confirm(p.ticket,true),'denied');a.equal(s.confirm(q.ticket,true),'saved');
  a.equal(s.read().tasks.length,3);
});
test('broken backup has no permission to commit',()=>{
  const s=create('broken'),base=s.read();
  a.equal(s.preview().error,'invalid');a.equal(s.confirm(undefined,true),'denied');
  a.deepEqual(s.read(),base);
});
