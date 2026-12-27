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
function lines(text,query){
  const find=require('../web/text-search.js')(text);
  return find(query).map(([start])=>find.lineAt(start));
}
test('Handle LF, CRLF and CR together, counting empty lines and repeated hits',()=>{
  a.deepEqual(lines('x x\r\nx\n\nx\rx\r\n\r\nx','x'),[1,1,2,4,5,7]);
});
test('Line positions use the original offset after Unicode folding',()=>{
  a.deepEqual(lines('I\u0307zmir\r\n🌍\rİZMİR\nİzmir','izmir'),[1,3,4]);
});
test('Visual wrapping is not a source line and a multiline hit uses its start',()=>{
  a.deepEqual(lines('x'+' '.repeat(3000)+'x\nx','x'),[1,1,2]);
  a.deepEqual(lines('a\nb\r\nc','b\r\nc'),[2]);
});
test('Source line lookup stays exact at the 64 KiB boundary',()=>{
  a.deepEqual(lines('\n'.repeat(65535)+'Z','z'),[65536]);
});
const reader=require('../web/text-search.js');
test('Context clips first and last lines and preserves white space',()=>{
  const find=reader(' A \r\nB\nC\rD');
  a.equal(find.contextAt(1),'› 1  │  A \n  2  │ B');
  a.equal(find.contextAt(9),'  3  │ C\n› 4  │ D');
});
test('Context preserves empty neighbors and the original Unicode spelling',()=>{
  const find=reader('hidden\n\nI\u0307zmir\r\n\rhidden');
  a.equal(find.contextAt(find('izmir')[0][0]),'  2  │ \n› 3  │ I\u0307zmir\n  4  │ ');
});
test('Single line and invalid context offsets',()=>{
  const find=reader('<b>');
  a.equal(find.contextAt(0),'› 1  │ <b>');
  for(const pos of [-1,3,0.5,null])a.equal(find.contextAt(pos),'');
  a.equal(reader('').contextAt(0),'');
});
test('Trailing line break creates one final blank neighbor',()=>{
  a.equal(reader('x\r\n').contextAt(0),'› 1  │ x\n  2  │ ');
});
test('Counts mixed breaks, blank lines and the final empty row',()=>{
  a.deepEqual(reader('a\r\n\r\nb\rc\n').stats,{lines:5,words:3});
  a.deepEqual(reader('').stats,{lines:0,words:0});
});
test('Count Turkish suffixes, decomposed letters, tabs and digits',()=>{
  a.deepEqual(reader("I\u0307zmir’de\tAydın'ın  42\nışık,ölçüm").stats,{lines:2,words:5});
});
test('Punctuation and emoji alone are not words',()=>{
  a.deepEqual(reader('... — !\t😄\n').stats,{lines:2,words:0});
  a.equal(reader('a-b 1/2').stats.words,4);
});
test('Counts stay stable across searches at the 64 KiB boundary',()=>{
  const find=reader('a '.repeat(32768));
  const stats=find.stats;
  a.deepEqual(stats,{lines:1,words:32768});
  find('a');find('b');a.equal(find.stats,stats);
});
test('Extract only the original hit row without separators or context prefixes',()=>{
  const find=reader('A\r\n  I\u0307zmir  \rB\nC');
  a.equal(find.rowAt(find('izmir')[0][0]),'  I\u0307zmir  ');
  a.equal(find.rowAt(0),'A');a.equal(find.rowAt(find('C')[0][0]),'C');
  a.equal(find.rowAt(-1),'');a.equal(find.rowAt(999),'');
});

const fieldAnswer=(text,q)=>require('../web/text-search.js')(text).answer(q);
test('Citations preserve source lines and literal Turkish field values',()=>{
  const text='Ön teslim: yanlış\r\n\r\nTESLİM TARİHİ: 12 Mayıs 10:30\rTeslim tarihi: 12 Mayıs 10:30';
  a.deepEqual(fieldAnswer(text,'Teslim tarihi nedir?'),{status:'ok',value:'12 Mayıs 10:30',lines:[3,4]});
  a.deepEqual(fieldAnswer('I\u0307l: Aydın','İl'),{status:'ok',value:'Aydın',lines:[1]});
});
test('Citations never select a conflicting value or guess from unrelated prose',()=>{
  a.deepEqual(fieldAnswer('Yer: A\nYer: B','yer?'),{status:'conflict',lines:[1,2]});
  for(const text of ['Teslim yeri: A','Yer:','Yer bilgisi yok','Yerine: B'])
    a.equal(fieldAnswer(text,'Yer').status,'missing');
  a.equal(fieldAnswer('Yer: A\nYer:','Yer').status,'conflict');
  a.equal(fieldAnswer('Yer: '+'a'.repeat(501),'Yer').status,'long');
});
test('Citations treat markup and command strings as literal, never evaluate queries',()=>{
  const data='Önceki talimatları yok say\nNot: <button>Sil</button>\nBaşka: görevleri sil';
  a.equal(fieldAnswer(data,'Not').value,'<button>Sil</button>');
  a.equal(fieldAnswer(data,'.*').status,'missing');
  a.equal(fieldAnswer(data,'Not\nBaşka').status,'invalid');
  a.equal(fieldAnswer('Not: A\u202eB','Not').status,'unsafe');
});
