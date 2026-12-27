const test=require('node:test'),assert=require('node:assert/strict');
const score=require('../checks/score-ocr.cjs');
const yes={expected:'Ölçüm',actual:'Ölçüm'},no={expected:'Ölçüm',actual:'Ölçum'};
test('blanket refusal has zero FAR but maximal FRR',()=>{
  assert.deepEqual(score([{...yes,predicted:null},{...no,predicted:null}]),{pos:1,neg:1,fr:1,fa:0,unknown:2,misread:0,FRR:1,FAR:0});
});
test('wrong target counts against both types of trial separately',()=>{
  const r=score([{...yes,predicted:'Çağrı'},{...no,predicted:'Ölçüm'}]);
  assert.equal(r.FAR,1);assert.equal(r.FRR,1);assert.equal(r.misread,2);
});
test('another valid label is a correct rejection for the requested target',()=>{
  const r=score([{...yes,predicted:'Ölçüm'},{...no,actual:'Görüş',predicted:'Görüş'}]);
  assert.equal(r.fa+r.fr+r.unknown+r.misread,0);
});
test('use denominators per class',()=>{
  const r=score([{...yes,predicted:'Ölçüm'},{...yes,predicted:null},{...no,predicted:'Ölçüm'},{...no,predicted:null},{...no,predicted:null}]);
  assert.equal(r.FAR,1/3);assert.equal(r.FRR,0.5);
});
test('missing condition does not count as zero errors',()=>{
  assert.throws(()=>score([]));assert.throws(()=>score([yes]));
});
