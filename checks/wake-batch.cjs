'use strict';
const clip = require('./wake-fixture.cjs');
const {inspectWav, recognizeStream} = require('./wake-wav.cjs');
const {baseline, score} = require('./wake-score.cjs');

const cases = baseline();
function fixtures() {
  return cases.map(({id,text}, index) => {
    const wav = clip();
    // A synthetic sample identifies each phrase. Silence stays all zero.
    if (text) wav.writeInt16LE(index + 1,44);
    return {id,wav};
  });
}

function simulate(pcm) {
  const marker = pcm.readInt16LE(0);
  const text = marker === 0 ? '' : cases[marker - 1]?.text;
  if (text === undefined) throw Error();
  return JSON.stringify({text});
}

async function evaluate(rows, recognize, options) {
  const pending = new Set(cases.map(row => row.id));
  if (!Array.isArray(rows) || rows.length !== pending.size) throw Error('Invalid batch');
  const batch = [];
  for (const row of rows) {
    const {id,wav} = row ?? {};
    if (!pending.delete(id) || !inspectWav(wav)) throw Error('Invalid batch');
    batch.push({id,wav});
  }
  const results = [];
  for (const {id,wav} of batch) {
    const text = await recognizeStream([wav], (pcm,signal) => recognize(pcm,id,signal), options);
    results.push({id,text});
  }
  if (options?.signal?.aborted) throw Error('Recognition cancelled');
  return score(results);
}

module.exports = {fixtures, simulate, evaluate};
if (require.main === module) {
  const mode = process.argv[2];
  let calls = 0;
  async function run() {
    if (![undefined,'--errors','--fail-last','--timeout-last'].includes(mode) || process.argv.length > 3) throw Error();
    const report = await evaluate(fixtures(), (pcm,id) => {
      calls++;
      if (mode === '--timeout-last' && calls === cases.length) return new Promise(() => {});
      if (mode === '--fail-last' && calls === cases.length) throw Error();
      if (mode === '--errors' && id === 'tr2') return '{"text":""}';
      if (mode === '--errors' && id === 'en4') return '{"text":"Jarvis"}';
      return simulate(pcm);
    }, mode === '--timeout-last' ? {timeoutMs:250} : undefined);
    console.log(JSON.stringify({source:'simulation',calls,...report}));
  }
  run().catch(error => {
    console.error(error.message === 'Recognition timed out'
      ? 'No score: recognition timed out' : 'No score: simulation failed');
    process.exitCode = 1;
  });
}
