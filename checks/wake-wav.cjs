'use strict';

// Deliberately narrow input profile for isolated wake clips, not a WAV decoder.
const HEADER = 44;
const RATE = 16000;
const FRAME_BYTES = 2;
const MAX_BYTES = HEADER + 10 * RATE * FRAME_BYTES;

function inspectWav(bytes) {
  if (!Buffer.isBuffer(bytes) || bytes.length <= HEADER || bytes.length > MAX_BYTES) return null;
  const size = bytes.length - HEADER;
  // Latin-1 preserves high bits, so a non-ASCII identifier cannot alias a RIFF tag.
  if (size % FRAME_BYTES ||
      bytes.toString('latin1', 0, 4) !== 'RIFF' ||
      bytes.readUInt32LE(4) !== bytes.length - 8 ||
      bytes.toString('latin1', 8, 16) !== 'WAVEfmt ' ||
      bytes.readUInt32LE(16) !== 16 ||
      bytes.readUInt16LE(20) !== 1 ||
      bytes.readUInt16LE(22) !== 1 ||
      bytes.readUInt32LE(24) !== RATE ||
      bytes.readUInt32LE(28) !== RATE * FRAME_BYTES ||
      bytes.readUInt16LE(32) !== FRAME_BYTES ||
      bytes.readUInt16LE(34) !== 16 ||
      bytes.toString('latin1', 36, 40) !== 'data' ||
      bytes.readUInt32LE(40) !== size) return null;
  const frames = size / FRAME_BYTES;
  return {sampleRate: RATE, channels: 1, bits: 16, frames, durationMs: frames * 1000 / RATE};
}

async function checkStream(input) {
  // Bound memory even when the stream is fragmented or the header lies.
  const bytes = Buffer.alloc(MAX_BYTES);
  let offset = 0;
  for await (const chunk of input) {
    if (chunk.length > MAX_BYTES - offset) return null;
    bytes.set(chunk, offset);
    offset += chunk.length;
  }
  return inspectWav(bytes.subarray(0, offset));
}

module.exports = {inspectWav, checkStream};
if (require.main === module) {
  checkStream(process.stdin).then(report => {
    if (!report) throw Error();
    console.log(JSON.stringify(report));
  }).catch(() => {
    console.error('Unsupported or invalid wake WAV');
    process.exitCode = 1;
  });
}
