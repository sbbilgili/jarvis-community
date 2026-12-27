const test=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {unpack,unpackXlsx,maxBytes}=require('../web/docx-zip.js');
// Node 20 lacks the browser's raw-deflate stream. Adapt its built-in zlib in this test process only.
try{new DecompressionStream('deflate-raw')}catch{
  globalThis.DecompressionStream=class{
    constructor(format){
      assert.equal(format,'deflate-raw');
      return require('node:stream').Duplex.toWeb(require('node:zlib').createInflateRaw());
    }
  };
}
const {address}=require('../web/xlsx-fields.js');
const source=readFileSync(require.resolve('../examples/Belge-Ornegi.xlsx'));
const fixture=name=>readFileSync(require.resolve('../tests/fixtures/xlsx/'+name+'.xlsx'));
test('XLSX accepts canonical A1 addresses within Excel bounds',()=>{
  assert.equal(address(' b4 '),'B4');
  assert.equal(address('XFD1048576'),'XFD1048576');
  for(const bad of ['XFE1','A1048577','B04','C0','B4:B6','A1!C2','1','A A1','[book]A1','=1+1',null])
    assert.equal(address(bad),null);
});
test('XLSX and DOCX archive profiles are disjoint',async()=>{
  await assert.rejects(unpack(source));
  await assert.rejects(unpackXlsx(readFileSync(require.resolve('../examples/Belge-Ornegi.docx'))));
  assert.ok((await unpackXlsx(source)).has('xl/worksheets/sheet2.xml'));
});
test('XLSX refuses macro parts and paths outside the allow list',async()=>{
  for(const name of ['macro','traversal'])await assert.rejects(unpackXlsx(fixture(name)),/restricted/);
});
test('XLSX rejects oversized input, inflated part, truncated ZIP and damaged checksum',async()=>{
  const copy=Buffer.from(source);
  copy[14]^=1;
  copy[copy.readUInt32LE(copy.length-6)+16]^=1;
  for(const bytes of [Buffer.alloc(maxBytes+1),fixture('large'),source.subarray(0,-7),copy])await assert.rejects(unpackXlsx(bytes));
});
test('XLSX test fixture has an intentionally wrong formula cache on the second sheet',async()=>{
  const files=await unpackXlsx(fixture('formula'));
  assert.ok(files.get('xl/worksheets/sheet2.xml').includes('<f>1+1</f><v>999</v>'));
});
test('XLSX abort stops in-progress inflation',async()=>{
  const c=new AbortController();
  const work=unpackXlsx(source,c.signal);c.abort();
  await assert.rejects(work);
});
test('XLSX preview includes no execution, application or storage hooks',async()=>{
  const {buildXlsx}=await import('../checks/build-pilot.mjs');
  const html=await buildXlsx();
  assert.match(html,/connect-src 'none'/);
  assert.match(html,/form-action 'none'/);
  assert.doesNotMatch(html,/JarvisCommands|<script[^>]+src=|\.innerHTML|\bfetch\(|\beval\(|localStorage|indexedDB/);
});
