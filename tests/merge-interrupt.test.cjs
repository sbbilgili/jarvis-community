const test=require('node:test'),a=require('node:assert/strict');
const I=require('../web/merge-interrupt.js'),F=require('../web/field-merge.js');
function scenario(){
 const data=F.fixture('both'),s=F.session();
 const row=I.change(undefined,undefined,'seed',JSON.stringify(data));
 const plan=s.preview(data,{note:'A',reminder:'B'});
 return {data,s,row,plan};
}
test('attempt only records a counter and unmodified sources',()=>{
 const {row}=scenario();
 const pending=I.change(row,row,'begin');
 a.deepEqual(pending,{raw:row.raw,attempt:1});
 a.equal(I.verify(pending).result,null);
 a.throws(()=>I.change(pending,row,'begin'));
 a.throws(()=>I.change(pending,pending,'seed',scenario().row.raw));
});
test('interrupted write cannot publish a stale result after a new attempt',()=>{
 const {row,s,data,plan}=scenario(),p=I.change(row,row,'begin'),retry=I.change(p,p,'begin');
 const result=JSON.stringify(s.commit(data,plan.ticket,true));
 a.throws(()=>I.change(retry,p,'finish',result));
 a.throws(()=>I.change(row,row,'finish',result));
 const done=I.change(retry,retry,'finish',result);
 a.equal(done.attempt,null);
 a.throws(()=>I.change(done,done,'begin'));
 a.throws(()=>I.change(done,retry,'finish',result));
 a.throws(()=>I.verify({...done,attempt:1}));
});
test('no automatic retry after cancellation or missing consent',async()=>{
 const {row,s,data,plan}=scenario();
 await a.rejects(I.merge(row,s,data,plan.ticket,false),/approval/);
 await a.rejects(I.merge(row,s,data,plan.ticket,true),/approval/);
 const next=s.preview(data,{note:'B',reminder:'A'});
 s.cancel();
 await a.rejects(I.merge(row,s,data,next.ticket,true),/approval/);
});
test('old approval does not cross sessions or changed sources',async()=>{
 const {row,s,data,plan}=scenario();
 await a.rejects(I.merge(row,F.session(),data,plan.ticket,true),/approval/);
 await a.rejects(I.merge(row,s,scenario().data,plan.ticket,true),/source/);
});
test('reject malformed attempts, foreign result and embedded approval',()=>{
 const {row}=scenario(),other=scenario();
 for(const attempt of [0,-1,'1',true,2.5,undefined])a.throws(()=>I.verify({...row,attempt}));
 a.throws(()=>I.verify({...row,approved:true}));
 const pending=I.change(row,row,'begin');
 a.throws(()=>I.change(pending,pending,'finish',JSON.stringify(other.s.commit(other.data,other.plan.ticket,true))));
});
