const {test} = require('node:test');
const assert = require('node:assert/strict');
const {spawnSync} = require('node:child_process');
const path = require('node:path').join(__dirname,'../checks/wake-batch.cjs');
const {baseline} = require('../checks/wake-score.cjs');
const {inspectWav} = require('../checks/wake-wav.cjs');
const run = (...args) => spawnSync(process.execPath,[path,...args],{encoding:'utf8'});
const clean = {hits:2,misses:0,falseWakes:0,correctRejections:4};

test('Wake batch: twelve unique cases pass through PCM exactly once in reverse order', async () => {
  const {fixtures,evaluate,simulate} = require(path);
  const rows = fixtures().reverse();
  const seen = [];
  for (const {wav} of rows) assert.ok(inspectWav(wav));
  const result = await evaluate(rows, (pcm,id) => {
    seen.push(id);
    assert.equal(pcm.length,320);
    return simulate(pcm);
  });
  assert.deepEqual(seen,baseline().reverse().map(x=>x.id));
  assert.deepEqual(result,{tr:clean,en:clean});
});
test('Wake batch: CLI reports deliberate errors in the correct language only', () => {
  const r = run('--errors');
  assert.equal(r.status,0);
  assert.deepEqual(JSON.parse(r.stdout),{source:'simulation',calls:12,
    tr:{...clean,hits:1,misses:1},en:{...clean,falseWakes:1,correctRejections:3}});
});
test('Wake batch: malformed last clip or invalid IDs stop before any callback', async () => {
  const {evaluate,fixtures} = require(path);
  for (const patch of [{id:'en1'},{id:'unknown'},{wav:Buffer.alloc(3)}]) {
    const rows = fixtures();
    Object.assign(rows[11],patch);
    let calls = 0;
    await assert.rejects(evaluate(rows,()=>{calls++;return '{"text":""}';}));
    assert.equal(calls,0);
  }
});
test('Wake batch: no missing or extra clips', async () => {
  const {evaluate,fixtures,simulate} = require(path);
  const rows = fixtures();
  await assert.rejects(evaluate(rows.slice(1),simulate));
  await assert.rejects(evaluate([...rows,rows[0]],simulate));
});
test('Wake batch: late engine failure yields no partial output or private details', () => {
  const r = run('--fail-last');
  assert.equal(r.status,1);
  assert.equal(r.stdout,'');
  assert.equal(r.stderr.trim(),'No score: simulation failed');
});
test('Wake batch: partial transcript stops immediately without retry and next run is independent', async () => {
  const {evaluate,fixtures,simulate} = require(path);
  let calls = 0;
  await assert.rejects(evaluate(fixtures(),pcm=>++calls===6?'{"partial":"Jarvis"}':simulate(pcm)),/Recognition failed/);
  assert.equal(calls,6);
  assert.deepEqual(await evaluate(fixtures(),simulate),{tr:clean,en:clean});
});
test('Wake batch: recognizer sees PCM, swapping addresses with mentions changes scores', async () => {
  const {evaluate,fixtures,simulate} = require(path);
  const rows = fixtures();
  [rows[0].wav,rows[2].wav] = [rows[2].wav,rows[0].wav];
  assert.deepEqual(await evaluate(rows,simulate),{tr:{hits:1,misses:1,falseWakes:1,correctRejections:3},en:clean});
});
