const {test} = require('node:test');
const assert = require('node:assert/strict');
const {spawnSync} = require('node:child_process');
const path = require('node:path').join(__dirname,'../checks/model-integrity.cjs');
const expected = 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad';
const input = Buffer.from('abc');
const run = (args,bytes=input) => spawnSync(process.execPath,[path,...args],{
  input:bytes,encoding:'utf8',timeout:5000
});

test('Model integrity: reference is mandatory before any input is read',async()=>{
  const verify = require(path);
  let touched = false;
  function* fail() { touched=true; throw Error('private'); }
  for (const ref of [undefined,null,'',42,expected.slice(1),expected+'0',expected+'\n','g'.repeat(64)]) {
    assert.deepEqual(await verify(fail(),ref),{status:'invalid-reference'});
  }
  assert.equal(touched,false);
});
test('Model integrity: known vector works across chunk boundaries and uppercase hex',async()=>{
  assert.deepEqual(await require(path)([input.subarray(0,1),input.subarray(1)],expected.toUpperCase()),
    {status:'match',bytes:3});
});
test('Model integrity: changes, appended bytes and truncation fail',async()=>{
  for (const data of ['abd','abcx','ab']) {
    assert.equal((await require(path)([Buffer.from(data)],expected)).status,'mismatch');
  }
});
test('Model integrity: a read failure after matching bytes must not publish success',async()=>{
  async function* interrupted() { yield input; throw Error('private file name'); }
  assert.deepEqual(await require(path)(interrupted(),expected),{status:'read-error'});
});
test('Model integrity: empty input cannot authorize an empty archive',async()=>{
  const empty = 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855';
  assert.deepEqual(await require(path)([Buffer.alloc(0)],empty),{status:'empty'});
});
test('Model integrity: binary input is preserved without text conversion',async()=>{
  const bytes = Buffer.from([0,255,128,10,13,26]);
  const digest = require('node:crypto').createHash('sha256').update(bytes).digest('hex');
  const result = run([digest],bytes);
  assert.equal(result.status,0);
  assert.deepEqual(JSON.parse(result.stdout),{status:'match',bytes:6});
});
test('Model integrity: CLI rejects extra or missing arguments without echoing them',()=>{
  for (const args of [[],[expected,'private.zip'],['not-a-hash']]) {
    const r=run(args);
    assert.equal(r.status,1);
    assert.equal(r.stderr,'');
    assert.deepEqual(JSON.parse(r.stdout),{status:'invalid-reference'});
  }
});
test('Model integrity: mismatch returns failure without printing bytes or checksums',()=>{
  const r=run([expected],Buffer.from('private contents'));
  assert.equal(r.status,1);
  assert.equal(r.stderr,'');
  assert.deepEqual(JSON.parse(r.stdout),{status:'mismatch',bytes:16});
});
