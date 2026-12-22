'use strict';
// Offline snapshot. A publisher listing identifies a release, not trusted bytes.
const catalog = new Map([
  ['tr', {name:'vosk-model-small-tr-0.3', bytes:36855784}],
  ['en', {name:'vosk-model-small-en-us-0.15', bytes:41205931}]
]);

function lookup(language) {
  const entry = catalog.get(language);
  if (!entry) return {status:'blocked'};
  return {...entry, status:'unverified', listedDigest:'md5', sha256:null,
    source:'https://alphacephei.com/vosk/models/model-list.json', checked:'2026-12-22'};
}

module.exports = lookup;
if (require.main === module) {
  console.log(JSON.stringify(lookup(process.argv.length === 3 ? process.argv[2] : undefined)));
  process.exitCode = 1; // Neither release has a reviewed SHA-256 reference.
}
