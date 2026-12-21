const {test} = require('node:test');
const assert = require('node:assert/strict');
const {spawnSync} = require('node:child_process');
const path = require.resolve('../checks/wake-wav.cjs');
const {inspectWav, checkStream} = require(path);

function clip(size = 320) {
  const b = Buffer.alloc(44 + size);
  b.write('RIFF');
  b.writeUInt32LE(36 + size, 4);
  b.write('WAVEfmt ', 8);
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20);
  b.writeUInt16LE(1, 22);
  b.writeUInt32LE(16000, 24);
  b.writeUInt32LE(32000, 28);
  b.writeUInt16LE(2, 32);
  b.writeUInt16LE(16, 34);
  b.write('data', 36);
  b.writeUInt32LE(size, 40);
  return b;
}
const expected = {sampleRate:16000, channels:1, bits:16, frames:160, durationMs:10};

test('Wake WAV: preserve nonzero samples and report metadata only', () => {
  const b = clip();
  b.writeInt16LE(-32768, 44);
  b.writeInt16LE(32767, 46);
  const copy = Buffer.from(b);
  assert.deepEqual(inspectWav(b), expected);
  assert.deepEqual(b, copy);
});
test('Wake WAV: one silent frame and ten seconds allowed, empty, odd and overlong rejected', () => {
  assert.equal(inspectWav(clip(2)).frames, 1);
  assert.equal(inspectWav(clip(320000)).durationMs, 10000);
  for (const n of [0,1,319,320002]) assert.equal(inspectWav(clip(n)), null);
});
test('Wake WAV: reject non-buffers, all truncated prefixes and trailing bytes', () => {
  const b = clip();
  for (const x of [null, 'recording.wav', {}, Buffer.concat([b, Buffer.alloc(2)])]) {
    assert.equal(inspectWav(x), null);
  }
  for (let n = 0; n < b.length; n++) assert.equal(inspectWav(b.subarray(0,n)), null);
});
test('Wake WAV: every header bit matters, including high bits of identifiers', () => {
  for (let bit = 0; bit < 44 * 8; bit++) {
    const b = clip();
    b[bit >> 3] ^= 1 << (bit % 8);
    assert.equal(inspectWav(b), null, String(bit));
  }
});
test('Wake WAV: reject oversized declarations, wrong formats and additional chunks', () => {
  for (const offset of [4,16,40]) assert.equal(inspectWav(clip().fill(255,offset,offset+4)),null);
  for (const [offset,value] of [[20,3],[22,2],[24,8000],[34,24]]) {
    const b = clip();
    b.writeUInt16LE(value,offset);
    assert.equal(inspectWav(b),null);
  }
  const b = clip();
  b.write('LIST',36);
  assert.equal(inspectWav(b),null);
});
test('Wake WAV: fragmented binary input yields the same result', async () => {
  const b = clip();
  assert.deepEqual(await checkStream([new Uint8Array(b)]), expected);
  assert.deepEqual(await checkStream([b.subarray(0,3),b.subarray(3,41),b.subarray(41)]),expected);
});
test('Wake WAV: stop reading on overflow and never accept a partial stream', async () => {
  function* long() {yield clip(320000); yield Buffer.alloc(1); assert.fail('read after limit');}
  function* broken() {yield clip(); throw Error('stream failed');}
  assert.equal(await checkStream(long()),null);
  await assert.rejects(checkStream(broken()), /stream failed/);
});
test('Wake WAV: CLI never prints raw input or scores invalid audio', () => {
  const run = input => spawnSync(process.execPath, [path], {input, encoding:'utf8'});
  assert.deepEqual(JSON.parse(run(clip()).stdout),expected);
  const bad = run(Buffer.from('private phrase'));
  assert.equal(bad.status,1);
  assert.equal(bad.stdout,'');
  assert.equal(bad.stderr.trim(),'Unsupported or invalid wake WAV');
});

const {recognizeStream} = require(path);
test('Wake bridge: invalid and incomplete audio never reaches the recognizer', async () => {
  let calls = 0;
  const fake = () => { calls++; return '{"text":""}'; };
  for (const b of [clip(0),clip(1),clip(320002),clip().subarray(0,64)]) {
    await assert.rejects(recognizeStream([b], fake), /Invalid WAV/);
  }
  function* broken() { yield clip(); throw Error('read failed'); }
  await assert.rejects(recognizeStream(broken(), fake), /read failed/);
  assert.equal(calls,0);
});
test('Wake bridge: one isolated headerless PCM copy per complete clip, wiped on return', async () => {
  const b = clip();
  b.writeInt16LE(-32768,44);
  b.writeInt16LE(32767,b.length-2);
  const copy = Buffer.from(b);
  let calls = 0, held;
  const text = await recognizeStream([b.subarray(0,45),b.subarray(45)],async pcm => {
    calls++;
    held = pcm;
    await Promise.resolve();
    assert.equal(pcm.buffer.byteLength,320);
    assert.deepEqual(pcm,b.subarray(44));
    pcm[0] = 42;
    return '{"text":"Jarvis"}';
  });
  assert.equal(text,'Jarvis');
  assert.equal(calls,1);
  assert.deepEqual(held,Buffer.alloc(320));
  assert.deepEqual(b,copy);
});
test('Wake bridge: empty final is a successful response', async () => {
  assert.equal(await recognizeStream([clip(2)],()=>'{"text":""}'),'');
});
test('Wake bridge: thrown and rejected failures are private and never retried', async () => {
  for (const fail of [()=>{throw Error('private')},()=>Promise.reject(Error('private'))]) {
    let calls = 0, held;
    const b = clip();
    b[44] = 1;
    await assert.rejects(recognizeStream([b], pcm => { calls++; held = pcm; return fail(); }),
      {message:'Recognition failed'});
    assert.equal(calls,1);
    assert.deepEqual(held,Buffer.alloc(320));
  }
});
test('Wake bridge: incomplete, ambiguous, oversized and malformed output is not silence', async () => {
  for (const raw of [undefined,null,'','{"partial":"Jarvis"}','{"text":"","text":"Jarvis"}',
    '{"text":false}',JSON.stringify({text:'a'.repeat(65)}),' '.repeat(8192)+'{"text":""}']) {
    await assert.rejects(recognizeStream([clip()],()=>raw),{message:'Recognition failed'});
  }
});
test('Wake bridge: simultaneous synthetic clips keep independent samples', async () => {
  const results = await Promise.all([1,2].map(n => {
    const b = clip();
    b[44] = n;
    return recognizeStream([b],async pcm => {
      await new Promise(resolve=>setImmediate(resolve));
      return JSON.stringify({text:String(pcm[0])});
    });
  }));
  assert.deepEqual(results,['1','2']);
});
test('Wake bridge: silence CLI labels simulation and refuses nonzero samples', () => {
  const run = input => spawnSync(process.execPath,[path,'--simulate-silence'],{input,encoding:'utf8'});
  assert.deepEqual(JSON.parse(run(clip()).stdout),{source:'simulation',calls:1,pcmBytes:320,emptyFinal:true});
  const b = clip();
  b[44] = 1;
  const failed = run(b);
  assert.equal(failed.status,1);
  assert.equal(failed.stdout,'');
  assert.equal(failed.stderr.trim(),'Simulation failed');
});
