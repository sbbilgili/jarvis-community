'use strict';
const test=require('node:test');
const a=require('node:assert/strict');
function matches(text,q){
  const search=require('../web/text-search.js')(text);
  return search(q).map(([start,end])=>text.slice(start,end));
}
test('Turkish dotted and dotless pairs remain distinct',()=>{
  a.deepEqual(matches('İ i I ı','i'),['İ','i']);
  a.deepEqual(matches('İ i I ı','I'),['I','ı']);
  a.deepEqual(matches("AYDIN Aydın Aydin",'aydın'),['AYDIN','Aydın']);
});
test('Combining letters preserve original offsets after supplementary characters',()=>{
  const word='I\u0307zmir';
  a.deepEqual(matches('🌍 '+word+' İZMİR','izmir'),[word,'İZMİR']);
  a.deepEqual(matches('O\u0308lc\u0327u\u0308m','ÖLÇÜM'),['O\u0308lc\u0327u\u0308m']);
});
test('Literal punctuation, markup and non-overlapping hits',()=>{
  a.deepEqual(matches('[.*] [.*]', '[.*]'),['[.*]','[.*]']);
  a.deepEqual(matches('<button>Sil</button>','<button>'),['<button>']);
  a.deepEqual(matches('aaaaa','aa'),['aa','aa']);
});
test('Empty input, whitespace and misses yield no results',()=>{
  for(const q of ['',null,'  ','yok'])a.deepEqual(matches('test  ',q),[]);
});
test('All hits remain reachable at the document limit',()=>{
  const find=require('../web/text-search.js')('a'.repeat(65536));
  const hits=find('A');a.equal(hits.length,65536);a.deepEqual(hits.at(-1),[65535,65536]);
});
test('A composed Hangul syllable before a Turkish word does not shift the mark',()=>{
  a.deepEqual(matches('가 İZMİR','izmir'),['İZMİR']);
});
