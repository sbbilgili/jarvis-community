'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const F=require('../web/field-merge.js'),I=require('../web/merge-interrupt.js');
function interrupted(){
 const seed=I.change(undefined,undefined,'seed',JSON.stringify(F.fixture('both')));
 return I.change(seed,seed,'begin');
}
function decide(snapshot,pair){
 const data=I.verify(snapshot),s=F.session();
 const p=s.preview(data,{note:pair[0],reminder:pair[1]});
 const result=s.commit(data,p.ticket,true);
 a.equal(s.commit(data,p.ticket,true),null);
 return JSON.stringify(result);
}
const pairs=['AA','AB','BA','BB'];
for(const first of pairs)for(const second of pairs){
 test('retry '+first+' wins, '+second+' blocked',()=>{
   const start=interrupted(),x=decide(start,first),y=decide(start,second);
   const end=I.change(start,start,'finish',x);
   a.throws(()=>I.change(end,start,'finish',y),/stale/);
   const result=I.verify(end);
   a.deepEqual({...result,result:null},I.verify(start));
   a.deepEqual(result.result.picks,{note:first[0],reminder:first[1]});
   a.deepEqual(result.result.state.history,result.base.history);
   a.equal(F.session().preview(result,result.result.picks),null);
 });
}
test('a new interruption consumes the snapshot even if values are identical',()=>{
 const old=interrupted(),again=I.change(old,old,'begin');
 a.throws(()=>I.change(again,old,'finish',decide(old,'BA')),/stale/);
});
