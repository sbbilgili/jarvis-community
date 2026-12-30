const test=require('node:test');
const a=require('node:assert/strict');
const {inspect,review,journal}=require('../web/receipt-review.js');
const {file,current,incoming}=require('../web/restore-session.js').fixture();
const state=require('../web/backup.js').compare(current,file,'work').reviewSelected([]).apply(current);
const scope={generation:'profile-a',backup:'example'};
const receipt={panel:'A',revision:7},proof=journal(scope,receipt);
for(const bad of [undefined,null,'{',false,[],{}, {...receipt,panel:'B'}, {...receipt,revision:6}, {...receipt,extra:1}]){
 test('one explicit receipt-only repair '+JSON.stringify(bad),()=>{
   const row={state,writes:1,receipt:bad},base=structuredClone(row);
   const v=review(row,proof,scope,incoming);
   for(const flag of [false,undefined,1,'true'])a.equal(v.repair(row,proof,scope,flag),null);
   const repaired=v.repair(row,proof,scope,true);
   a.deepEqual(repaired,{state,writes:1,receipt});a.deepEqual(row,base);
   a.equal(v.repair(row,proof,scope,true),null);
   a.equal(inspect(repaired,proof,scope),'already');
 });
}
for(const k of ['generation','backup','profile','revision','panel']){
 test('foreign or invalid proof '+k,()=>{
   const row={state,writes:1},bad={...proof,[k]:'wrong'};
   a.equal(inspect(row,bad,scope),'blocked');
   a.equal(review(row,bad,scope,incoming).repair,undefined);
   a.equal(review(row,proof,scope,incoming).repair(row,bad,scope,true),null);
 });
}
test('missing journal never converts a completed restore into a new restore',()=>{
 a.equal(inspect({state,writes:1,receipt:null},undefined,scope),'blocked');
 a.equal(inspect({state,writes:1,receipt},undefined,scope),'blocked');
 a.equal(inspect({state,writes:0,receipt:null},proof,scope),'blocked');
});
test('concurrent repair and newer edit both invalidate approval',()=>{
 const row={state,writes:1};
 const preview=()=>review(row,proof,scope,incoming);
 const x=preview(),y=preview();
 a.equal(y.repair(x.repair(row,proof,scope,true),proof,scope,true),null);
 const newer=structuredClone(row);newer.state.workNotes[0].text='Başka giriş';
 a.equal(preview().repair(newer,proof,scope,true),null);
});
