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

function parseFinal(raw) {
  // Require exactly one text member before JSON.parse can collapse duplicate keys.
  if (typeof raw !== 'string' || Buffer.byteLength(raw) > 8192 ||
    !/^\s*\{\s*"text"\s*:\s*"(?:[^"\\]|\\.)*"\s*\}\s*$/.test(raw)) throw Error();
  const {text} = JSON.parse(raw);
  if (text.length > 64 || /[\uD800-\uDFFF]/u.test(text)) throw Error();
  return text;
}

// The caller supplies the event type. A text field alone cannot prove finality.
function voskRows(events) {
  if (!Array.isArray(events) || events.length !== cases.length) throw Error();
  return events.map(event => {
    if (!Array.isArray(event) || event.length !== 3) throw Error();
    const [id, kind, raw] = event;
    if (kind !== 'final') throw Error();
    return {id, text: parseFinal(raw)};
  });
}

module.exports = {score, baseline, parseFinal};
if (require.main === module) {
  const mode = process.argv[2];
  if (!mode) console.log(JSON.stringify({source: 'synthetic', ...score(baseline())}));
  else if (mode === '--template') console.log(JSON.stringify(baseline(), null, 2));
  else if (mode === '--vosk-template') {
    const events = baseline().map(({id,text}) => [id, 'final', JSON.stringify({text})]);
    console.log(JSON.stringify(events, null, 2));
  } else if (mode === '--stdin' || mode === '--vosk') {
    (async () => {
      const chunks = [];
      let size = 0;
      for await (const chunk of process.stdin) {
        size += chunk.length;
        if (size > 8192) throw Error();
        chunks.push(chunk);
      }
      const input = new TextDecoder('utf-8', {fatal: true}).decode(Buffer.concat(chunks));
      const data = JSON.parse(input);
      const vosk = mode === '--vosk';
      const report = score(vosk ? voskRows(data) : data);
      console.log(JSON.stringify({source: vosk ? 'vosk-format' : 'input', ...report}));
    })().catch(() => {
      console.error('Invalid results. See WAKE-EVALUATION.md');
      process.exitCode = 1;
    });
  } else {
    console.error('Use --template, --stdin, --vosk-template or --vosk');
    process.exitCode = 1;
  }
}
