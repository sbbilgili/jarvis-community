const {test} = require('node:test');
const assert = require('node:assert/strict');
const {spawnSync} = require('node:child_process');
const path = require.resolve('../checks/wake-score.cjs');
const {baseline, score} = require(path);
const run = (input, mode = '--stdin') => spawnSync(process.execPath, [path, mode], {input, encoding:'utf8'});
const clean = {hits:2, misses:0, falseWakes:0, correctRejections:4};

test('Wake score: order does not change labels', () => {
  assert.deepEqual(score(baseline().reverse()), {tr:clean, en:clean});
});
test('Wake score: missed address and false activation are distinct across languages', () => {
  const rows = baseline();
  rows.find(x => x.id === 'tr2').text = '';
  rows.find(x => x.id === 'en4').text = 'Jarvis';
  assert.deepEqual(score(rows), {
    tr:{...clean, hits:1, misses:1}, en:{...clean, falseWakes:1, correctRejections:3}
  });
});
test('Wake score: silence and missing recognition are distinct', () => {
  const rows = baseline();
  rows.find(x => x.id === 'tr5').text = 'Jarvis';
  assert.equal(score(rows).tr.falseWakes, 1);
  assert.throws(() => score(rows.slice(1)));
});
test('Wake score: repeated, unknown and extra results fail', () => {
  const rows = baseline();
  for (const id of ['en2','__proto__','tr9']) assert.throws(() => score([{id,text:''}, ...rows.slice(1)]));
  assert.throws(() => score([...rows, rows[0]]));
});
test('Wake score: no label override, provisional or malformed results', () => {
  for (const patch of [{expected:false},{final:false},{language:'en'},{text:null},{text:'a'.repeat(65)}]) {
    const rows = baseline();
    Object.assign(rows[0],patch);
    assert.throws(() => score(rows));
  }
});
test('Wake score: CLI template round trip emits counts only', () => {
  const rows = JSON.parse(run('', '--template').stdout);
  rows[0].text = 'private phrase';
  const result = run(JSON.stringify(rows));
  assert.equal(result.status,0);
  assert.deepEqual(JSON.parse(result.stdout),{source:'input',tr:{...clean,hits:1,misses:1},en:clean});
});
test('Wake score: CLI rejects broken, oversized and invalid UTF-8 input privately', () => {
  const json = JSON.stringify(baseline());
  for (const input of ['private phrase', json+' '.repeat(8192), Buffer.from(json.replace('Jarvis','\xff'),'latin1')]) {
    const result = run(input);
    assert.equal(result.status,1);
    assert.equal(result.stdout,'');
    assert.equal(result.stderr.trim(),'Invalid results. See WAKE-EVALUATION.md');
  }
});

const vosk = () => baseline().map(({id,text}) => [id,'final',JSON.stringify({text})]);
const submit = rows => run(JSON.stringify(rows), '--vosk');
function reject(rows) {
  const result = submit(rows);
  assert.equal(result.status,1);
  assert.equal(result.stdout,'');
  assert.equal(result.stderr.trim(),'Invalid results. See WAKE-EVALUATION.md');
}
test('Vosk: synthetic template round trip preserves empty silence and order independence', () => {
  const template = run('', '--vosk-template');
  assert.equal(template.status,0);
  const rows = JSON.parse(template.stdout);
  assert.deepEqual(rows,vosk());
  assert.deepEqual(JSON.parse(submit(rows.reverse()).stdout),{source:'vosk-format',tr:clean,en:clean});
});
test('Vosk: empty final is a miss on an address and a hallucination on silence is a false wake', () => {
  const rows = vosk();
  rows[0][2] = '{"text":""}';
  rows[10][2] = '{"text":"Jarvis"}';
  assert.deepEqual(JSON.parse(submit(rows).stdout),{
    source:'vosk-format',tr:{...clean,hits:1,misses:1},en:{...clean,falseWakes:1,correctRejections:3}
  });
});
test('Vosk: reject nonfinal events even when the transcript matches', () => {
  for (const kind of ['partial','result','error']) {
    const rows = vosk();
    rows[0][1] = kind;
    reject(rows);
  }
});
test('Vosk: partial, ambiguous and repeated fields do not score', () => {
  for (const raw of ['{"partial":"Jarvis"}','{"text":"Jarvis","partial":""}',
    '{"text":"","text":"Jarvis"}','{"alternatives":[{"text":"Jarvis"}]}']) {
    const rows = vosk();
    rows[11][2] = raw;
    reject(rows);
  }
});
test('Vosk: reject missing, repeated or extra events as a batch', () => {
  const rows = vosk();
  reject(rows.slice(1));
  reject([...rows, rows[0]]);
  reject([rows[1],...rows.slice(1)]);
});
test('Vosk: malformed finals produce no transcript or partial report', () => {
  for (const raw of ['{"text":"private phrase"', '{"text":null}', null, '{"text":"\\ud800"}', JSON.stringify({text:'a'.repeat(65)})]) {
    const rows = vosk();
    rows[11][2] = raw;
    reject(rows);
  }
});
test('Vosk: pretty JSON and escaped Turkish letters work without reflecting text', () => {
  const rows = vosk();
  rows[0][2] = '{\n  "text" : "JARV\\u0130S"\n}';
  rows[3][2] = JSON.stringify({text:'"Jarvis", private phrase'});
  assert.deepEqual(JSON.parse(submit(rows).stdout),{source:'vosk-format',tr:clean,en:clean});
});
