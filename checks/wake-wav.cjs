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

async function readClip(input) {
  // Bound memory even when the stream is fragmented or the header lies.
  const bytes = Buffer.alloc(MAX_BYTES);
  let offset = 0;
  for await (const chunk of input) {
    if (!(chunk instanceof Uint8Array) || chunk.length > MAX_BYTES - offset) return null;
    bytes.set(chunk, offset);
    offset += chunk.length;
  }
  const wav = bytes.subarray(0, offset);
  const info = inspectWav(wav);
  return info ? {wav, info} : null;
}

async function checkStream(input) {
  return (await readClip(input))?.info ?? null;
}

async function recognizeStream(input, recognize) {
  const clip = await readClip(input);
  if (!clip) throw Error('Invalid WAV');
  // A subarray alone would expose the header through its backing ArrayBuffer.
  const pcm = Buffer.alloc(clip.wav.length - HEADER);
  clip.wav.copy(pcm, 0, HEADER);
  clip.wav.fill(0);
  const {parseFinal} = require('./wake-score.cjs');
  try {
    return parseFinal(await recognize(pcm));
  } catch {
    throw Error('Recognition failed');
  } finally {
    pcm.fill(0);
  }
}

async function simulateSilence(input) {
  let calls = 0, pcmBytes = 0;
  const text = await recognizeStream(input, pcm => {
    calls++;
    pcmBytes = pcm.length;
    if (pcm.some(value => value !== 0)) throw Error();
    return '{"text":""}';
  });
  return {source:'simulation', calls, pcmBytes, emptyFinal:text === ''};
}

module.exports = {inspectWav, checkStream, recognizeStream};
if (require.main === module) {
  const simulate = process.argv[2] === '--simulate-silence';
  const run = simulate ? simulateSilence : checkStream;
  run(process.stdin).then(report => {
    if (!report) throw Error();
    console.log(JSON.stringify(report));
  }).catch(() => {
    console.error(simulate ? 'Simulation failed' : 'Unsupported or invalid wake WAV');
    process.exitCode = 1;
  });
}
