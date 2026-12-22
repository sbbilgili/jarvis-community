'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {spawnSync} = require('node:child_process');
const script = require('node:path').resolve(__dirname, '../checks/model-source.cjs');

function query(...args) {
  const result = spawnSync(process.execPath, [script,...args], {encoding:'utf8',input:'',timeout:5000});
  assert.equal(result.status,1);
  assert.equal(result.stderr,'');
  return JSON.parse(result.stdout);
}
for (const [lang,name,bytes] of [['tr','vosk-model-small-tr-0.3',36855784],['en','vosk-model-small-en-us-0.15',41205931]]) {
  test('publisher lists MD5 only for '+lang, () => {
    assert.deepEqual(query(lang), {status:'unverified',name,bytes,listedDigest:'md5',sha256:null,
      source:'https://alphacephei.com/vosk/models/model-list.json',checked:'2026-12-22'});
  });
}
test('reject unknown language without echo',()=> assert.deepEqual(query('private-path'),{status:'blocked'}));
test('no default model',()=> assert.deepEqual(query(),{status:'blocked'}));
test('caller cannot override publisher evidence',()=> assert.deepEqual(query('tr','a'.repeat(64)),{status:'blocked'}));
test('catalog result cannot mutate later queries',()=>{
  const lookup = require(script);
  lookup('en').sha256='a'.repeat(64);
  assert.equal(lookup('en').sha256,null);
  assert.equal(lookup('constructor').status,'blocked');
});
