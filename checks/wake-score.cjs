'use strict';
const match = require('../web/wake.js');

// Labels belong to the original utterance, never to the recognizer.
const cases = [
  ['tr1', 'Jarvis', true], ['tr2', 'Merhaba Jarvis', true],
  ['tr3', 'Jarvis dedi', false], ['tr4', 'Jarvis, sil', false],
  ['tr5', '', false], ['tr6', 'Ceviz', false],
  ['en1', 'Jarvis', true], ['en2', 'Hello Jarvis', true],
  ['en3', 'Say Jarvis', false], ['en4', 'Jarvis, delete', false],
  ['en5', '', false], ['en6', 'Service', false]
];
const baseline = () => cases.map(([id, text]) => ({id, text}));

function score(rows) {
  if (!Array.isArray(rows) || rows.length !== cases.length) throw Error('Incomplete or extra results');
  const results = new Map();
  for (const row of rows) {
    if (!row || typeof row.id !== 'string' || typeof row.text !== 'string' ||
        row.text.length > 64 || Object.keys(row).length !== 2 || results.has(row.id)) {
      throw Error('Invalid or repeated result');
    }
    results.set(row.id, row.text);
  }
  const counts = () => ({hits: 0, misses: 0, falseWakes: 0, correctRejections: 0});
  const report = {tr: counts(), en: counts()};
  for (const [id, , expected] of cases) {
    if (!results.has(id)) throw Error('Missing case');
    const language = id.slice(0, 2);
    const detected = match({language, text: results.get(id), final: true});
    const key = expected ? (detected ? 'hits' : 'misses')
                         : (detected ? 'falseWakes' : 'correctRejections');
    report[language][key]++;
  }
  return report;
}

module.exports = {score, baseline};
if (require.main === module) {
  const mode = process.argv[2];
  if (!mode) console.log(JSON.stringify({source: 'synthetic', ...score(baseline())}));
  else if (mode === '--template') console.log(JSON.stringify(baseline(), null, 2));
  else if (mode === '--stdin') {
    (async () => {
      const chunks = [];
      let size = 0;
      for await (const chunk of process.stdin) {
        size += chunk.length;
        if (size > 8192) throw Error();
        chunks.push(chunk);
      }
      const input = new TextDecoder('utf-8', {fatal: true}).decode(Buffer.concat(chunks));
      console.log(JSON.stringify({source: 'input', ...score(JSON.parse(input))}));
    })().catch(() => {
      console.error('Invalid results. See WAKE-EVALUATION.md');
      process.exitCode = 1;
    });
  } else {
    console.error('Use --template or --stdin');
    process.exitCode = 1;
  }
}
