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

const {evaluate, fixtures, simulate} = require(path);
const {getEventListeners} = require('node:events');
const {recognizeStream} = require('../checks/wake-wav.cjs');
const {setTimeout: delay} = require('node:timers/promises');

test('Wake deadline: a stalled middle clip stops the batch, wipes PCM and ignores late success', async () => {
  let calls = 0, held, signal, resume;
  const late = new Promise(resolve => { resume = resolve; });
  const job = evaluate(fixtures(), (pcm,id,stop) => {
    calls++;
    if (id !== 'tr3') return simulate(pcm);
    held = pcm;
    signal = stop;
    return late;
  }, {timeoutMs:50});
  const guard = setTimeout(()=>resume('{"text":"Jarvis"}'),1000);
  try {
    await assert.rejects(job,{message:'Recognition timed out'});
    assert.equal(calls,3);
    assert.equal(signal.aborted,true);
    assert.deepEqual(held,Buffer.alloc(320));
    const next = evaluate(fixtures(),simulate);
    resume('{"text":"Jarvis"}');
    assert.deepEqual(await next,{tr:clean,en:clean});
    assert.equal(calls,3);
  } finally { clearTimeout(guard); }
});
test('Wake deadline: pre-cancelled batch cannot start a recognizer', async () => {
  let calls = 0;
  const signal = AbortSignal.abort('private reason');
  await assert.rejects(evaluate(fixtures(),pcm=>{calls++;return simulate(pcm);},{signal}),
    {message:'Recognition cancelled'});
  assert.equal(calls,0);
});
test('Wake deadline: cancellation wins over a callback returning in the same turn', async () => {
  const control = new AbortController();
  let held, stop;
  await assert.rejects(recognizeStream([fixtures()[0].wav],(pcm,signal)=>{
    held = pcm;
    stop = signal;
    control.abort('private reason');
    return '{"text":"Jarvis"}';
  },{signal:control.signal}),{message:'Recognition cancelled'});
  assert.equal(stop.aborted,true);
  assert.deepEqual(held,Buffer.alloc(320));
  assert.equal(getEventListeners(control.signal,'abort').length,0);
});
test('Wake deadline: cancel pending work, consume late rejection, leave parallel batch alone', async () => {
  const control = new AbortController();
  let rejectLate;
  const late = new Promise((_,reject)=>{rejectLate=reject;});
  const pending = evaluate(fixtures(),()=>{
    setImmediate(()=>control.abort());
    return late;
  },{signal:control.signal,timeoutMs:2000});
  const other = evaluate(fixtures(),simulate);
  const guard = setTimeout(()=>rejectLate(Error('private')),1000);
  try {
    await assert.rejects(pending,{message:'Recognition cancelled'});
    rejectLate(Error('private'));
    assert.deepEqual(await other,{tr:clean,en:clean});
    assert.equal(getEventListeners(control.signal,'abort').length,0);
  } finally {clearTimeout(guard);}
});
test('Wake deadline: release listeners and timers on normal completion', async () => {
  const control = new AbortController();
  let stop;
  await recognizeStream([fixtures()[0].wav],(pcm,signal)=>{
    stop = signal;
    return simulate(pcm);
  },{signal:control.signal,timeoutMs:30});
  assert.equal(getEventListeners(control.signal,'abort').length,0);
  control.abort();
  await delay(45);
  assert.equal(stop.aborted,false);
});
test('Wake deadline: invalid timer limits cannot disable the guard', async () => {
  let calls = 0;
  for (const timeoutMs of [0,-1,1.5,Infinity,NaN,2147483648,'10']) {
    await assert.rejects(recognizeStream([fixtures()[0].wav],pcm=>{calls++;return simulate(pcm);},
      {timeoutMs}), RangeError);
  }
  assert.equal(calls,0);
});
test('Wake deadline: CLI timeout on the last clip never publishes partial counts', () => {
  const result = run('--timeout-last');
  assert.equal(result.status,1);
  assert.equal(result.stdout,'');
  assert.equal(result.stderr.trim(),'No score: recognition timed out');
});
