const test=require('node:test'),assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {index,validate,limits}=require('../web/pdf-fields.js');
const sample=readFileSync(require.resolve('../examples/Belge-Ornegi.pdf'));
test('PDF header, trailer and offset must agree',()=>{
  assert.ok(validate(sample));
  for(const bad of [sample.slice(1),sample.slice(0,-9),Buffer.concat([sample,Buffer.from('junk')]),
    Buffer.from('%PDF-1.7\nxref\nstartxref\n1\n%%EOF'),Buffer.alloc(limits.bytes+1)])assert.equal(validate(bad),false);
});
test('PDF source is the original page and exact row',()=>{
  const query=index(['A: B\r\nSaat: 15:40','İlçe: Didim']);
  assert.deepEqual(query('ilçe nedir?'),{status:'ok',value:'Didim',sources:[{page:2,quote:'İlçe: Didim'}]});
  assert.equal(query('Saat').value,'15:40');
  assert.deepEqual(query('il'),{status:'missing'});
});
test('PDF conflicts cite both pages and ambiguous control characters fail closed',()=>{
  const query=index(['A: B','A: C\nAlan: A\u202eB']);
  assert.equal(query('A').status,'conflict');
  assert.deepEqual(query('A').sources.map(s=>s.page),[1,2]);
  assert.deepEqual(query('alan'),{status:'unsafe'});
});
test('PDF cannot silently omit empty pages or return partial over-limit results',()=>{
  for(const pages of [[],['A: B','  '],Array(41).fill('A: B'),['x'.repeat(160001)]])assert.throws(()=>index(pages));
  assert.equal(index(Array(40).fill('A: B'))('A').sources.length,3);
});
test('offline PDF contains pinned scripts and no external script or form destination',async()=>{
  const {buildPdf}=await import('../checks/build-pdf.mjs');
  const html=await buildPdf();
  assert.match(html,/connect-src 'none'/);
  assert.match(html,/form-action 'none'/);
  assert.doesNotMatch(html,/<script[^>]+ src=/i);
  const blocks=[...html.matchAll(/<script(?: type="module")?>([\s\S]*?)<\/script>/g)];
  assert.equal(blocks.length,4);
  for(const [,code] of blocks)assert.ok(html.includes('sha256-'+require('node:crypto').createHash('sha256').update(code).digest('base64')));
});
