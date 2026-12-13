/* Measure short windows of input energy. No output node, recordings or recognition. */
(function (root, build) {
  const meter = build();
  if (typeof module === 'object' && module.exports) module.exports = meter;
  else root.JarvisInput = meter;
})(globalThis, () => {
  'use strict';

  function level(samples) {
    let sum = 0;
    for (const sample of samples) sum += sample * sample;
    if (!Number.isFinite(sum) || sum <= 0) return 0;
    // Linear display scale from -60 dBFS to 0 dBFS. Not a sound pressure measurement.
    const db = 10 * Math.log10(sum / samples.length);
    return Math.max(0, Math.min(1, (db + 60) / 60));
  }

  function release(stream) {
    for (const track of stream.getTracks()) {
      track.onended = null;
      track.stop();
    }
  }

  function create(update, env = globalThis) {
    const Context = env.AudioContext || env.webkitAudioContext;
    const media = env.navigator?.mediaDevices;
    const supported = !!(env.isSecureContext && Context && media?.getUserMedia);
    let current = null;
    function finish(run, status) {
      if (current !== run) return;
      current = null;
      env.clearInterval(run.interval);
      env.clearTimeout(run.timer);
      if (run.stream) release(run.stream);
      if (run.context) run.context.close().catch(() => {});
      update({status, seconds:0, value:0});
    }
    async function start() {
      if (current) return;
      if (!supported) return update({status:'unsupported', seconds:0, value:0});
      const run = {};
      current = run;
      const end = status => finish(run, status);
      update({status:'waiting', seconds:0, value:0});
      run.timer = env.setTimeout(() => end('timeout'), 20000);
      try {
        run.context = new Context();
        // Request audio only within the button gesture. Permission may never resolve.
        const stream = await media.getUserMedia({audio:true, video:false});
        if (current !== run) return release(stream);
        run.stream = stream;
        const track = stream.getAudioTracks()[0];
        if (!track || track.readyState !== 'live') return end('disconnected');
        track.onended = () => end('disconnected');
        const source = run.context.createMediaStreamSource(stream);
        const analyser = run.context.createAnalyser();
        analyser.fftSize = 4096;
        source.connect(analyser);
        if (run.context.state !== 'running') await run.context.resume();
        if (current !== run) return;
        if (run.context.state !== 'running') return end('unavailable');
        env.clearTimeout(run.timer);
        const samples = new Float32Array(analyser.fftSize);
        let hits = 0;
        const started = env.performance.now();
        const sample = () => {
          if (current !== run) return;
          if (track.readyState !== 'live') return end('disconnected');
          if (run.context.state !== 'running') return end('unavailable');
          try {
            analyser.getFloatTimeDomainData(samples);
            const value = track.muted ? 0 : level(samples);
            samples.fill(0);
            if (value >= 1/6) hits++; // Three windows at or above -50 dBFS.
            const left = 5000 - (env.performance.now() - started);
            update({status:'measuring', seconds:Math.max(1, Math.ceil(left/1000)), value});
          } catch { end('unavailable'); }
        };
        run.interval = env.setInterval(sample, 80);
        run.timer = env.setTimeout(() => end(hits >= 3 ? 'signal' : 'quiet'), 5000);
        sample();
      } catch (error) {
        const name = error?.name;
        if (name === 'NotAllowedError' || name === 'SecurityError') end('denied');
        else if (name === 'NotFoundError') end('missing');
        else if (name === 'NotReadableError' || name === 'AbortError') end('busy');
        else end('unavailable');
      }
    }
    return Object.freeze({supported, start, stop() { if (current) finish(current, 'stopped'); }});
  }
  return Object.freeze({create,level});
});
