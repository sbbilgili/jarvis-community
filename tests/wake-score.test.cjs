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
