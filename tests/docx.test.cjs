const test=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {unpack,maxBytes}=require('../web/docx-zip.js');
// Node 20 lacks the browser's raw-deflate stream. Adapt its built-in zlib in this test process only.
try{new DecompressionStream('deflate-raw')}catch{
  globalThis.DecompressionStream=class{
    constructor(format){
      assert.equal(format,'deflate-raw');
      return require('node:stream').Duplex.toWeb(require('node:zlib').createInflateRaw());
    }
  };
}
const sample=readFileSync(require.resolve('../examples/Belge-Ornegi.docx'));
const bad=name=>readFileSync(require.resolve('../tests/fixtures/docx/'+name+'.docx'));
test('DOCX decompression returns text in memory',async()=>{
  const files=await unpack(sample);
  assert.match(files.get('word/document.xml'),/12 Mayıs 2027/);
  assert.equal(files.get('docProps/thumbnail.jpeg'),null);
});
test('DOCX refuses missing archive end, garbage and excess input',async()=>{
  for(const bytes of [sample.subarray(0,-1),Buffer.alloc(90),Buffer.alloc(maxBytes+1)])await assert.rejects(unpack(bytes));
});
test('DOCX rejects inconsistent names and CRC even when both records agree on wrong checksum',async()=>{
  const copy=Buffer.from(sample),c=copy.readUInt32LE(copy.length-6);
  copy[30]^=1;
  await assert.rejects(unpack(copy));
  copy[30]^=1;
  copy[14]^=1;copy[c+16]^=1;
  await assert.rejects(unpack(copy));
});
test('DOCX enforces actual decompressed length independent of declared length',async()=>{
  const copy=Buffer.from(sample),c=copy.readUInt32LE(copy.length-6);
  copy.writeUInt32LE(1,22);copy.writeUInt32LE(1,c+24);
  await assert.rejects(unpack(copy),/limit/);
  await assert.rejects(unpack(bad('large')),/limit/);
});
test('DOCX disallows macro parts, paths outside package and encrypted flags',async()=>{
  for(const key of ['macro','traversal'])await assert.rejects(unpack(bad(key)),/restricted/);
  const copy=Buffer.from(sample),c=copy.readUInt32LE(copy.length-6);
  copy[6]|=1;copy[c+8]|=1;
  await assert.rejects(unpack(copy));
});
test('DOCX abort cancels decompression',async()=>{
  const ctrl=new AbortController();
  const pending=unpack(sample,ctrl.signal);
  ctrl.abort();
  await assert.rejects(pending);
});
test('DOCX preview excludes command and remote script loaders',async()=>{
  const {buildDocx}=await import('../checks/build-pilot.mjs');
  const html=await buildDocx();
  assert.match(html,/connect-src 'none'/);
  assert.match(html,/form-action 'none'/);
  assert.doesNotMatch(html,/JarvisCommands|<script[^>]+src=|\.innerHTML|\bfetch\(/);
});
