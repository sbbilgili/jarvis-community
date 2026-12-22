'use strict';
const {createHash} = require('node:crypto');

// Compare only the bytes supplied by the caller. Never infer trust from a
// filename, an adjacent checksum file or a digest calculated on first use.
async function verify(input, reference) {
  if (typeof reference !== 'string' || !/^[a-fA-F0-9]{64}$/.test(reference)) {
    return {status:'invalid-reference'};
  }
  if (input?.isTTY) return {status:'input-required'};
  try {
    const hash = createHash('sha256');
    let bytes = 0;
    for await (const chunk of input) {
      if (!(chunk instanceof Uint8Array)) return {status:'read-error'};
      hash.update(chunk);
      bytes += chunk.byteLength;
    }
    if (!bytes) return {status:'empty'};
    const match = hash.digest('hex') === reference.toLowerCase();
    return {status:match ? 'match' : 'mismatch',bytes};
  } catch {
    return {status:'read-error'};
  }
}

module.exports = verify;
if (require.main === module) {
  const reference = process.argv.length === 3 ? process.argv[2] : undefined;
  verify(process.stdin, reference).then(result => {
    console.log(JSON.stringify(result));
    if (result.status !== 'match') process.exitCode = 1;
  });
}
