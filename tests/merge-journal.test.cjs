const test=require('node:test'),a=require('node:assert/strict');
const J=require('../web/merge-journal.js'),F=require('../web/field-merge.js');
const pack=JSON.stringify;
function setup(note='B',reminder='A'){
 const d=F.fixture('both'),s=F.session(),p=s.preview(d,{note,reminder});
 const done=s.commit(d,p.ticket,true);
 return {d,raw:pack(d),done,next:pack(done),ticket:p.ticket};
}
for(const note of ['A','B'])for(const reminder of ['A','B']){
 test('restart '+note+reminder,()=>{
   const {d,raw,next,done,ticket}=setup(note,reminder);
   a.deepEqual(J.transition(undefined,undefined,raw),d);
   a.deepEqual(J.transition(raw,raw,next),done);
   a.deepEqual(J.read(next),done);
   a.throws(()=>J.transition(next,raw,next));
   a.throws(()=>J.transition(next,next,next));
   a.throws(()=>J.transition(next,next,raw));
   a.equal(F.session().commit(d,ticket,true),null);
   a.equal(F.session().preview(done,{note,reminder}),null);
 });
}
test('no partial or mismatched result',()=>{
 const {raw,done,next}=setup();
 a.throws(()=>J.read(next.slice(0,-1)));
 a.throws(()=>J.transition(raw,raw,setup().next));
 a.throws(()=>J.transition(undefined,undefined,next));
 done.result.picks.note='A';a.throws(()=>J.read(pack(done)));
 done.result=null;done.ticket={};a.throws(()=>J.read(pack(done)));
});
test('pending trial cannot be replaced, new trial cannot consume earlier approval',()=>{
 const x=setup(),y=setup();
 a.throws(()=>J.transition(x.raw,x.raw,y.raw));
 a.deepEqual(J.transition(x.next,x.next,y.raw),y.d);
 a.throws(()=>J.transition(y.raw,y.raw,x.next));
 a.throws(()=>J.transition(y.raw,x.raw,x.next));
});
