/* One press, one session. No task access, transcript history or automatic retries. */
(() => {
  'use strict';
  const recognitionLimitMs = 18000;
  const Recognizer = window.SpeechRecognition || window.webkitSpeechRecognition;
  // A retired recognizer's late events cannot establish device state.
  // Keep only the failure flag for this page, never the exception or transcript.
  let stopUncertain=false;
  const listeners=new Set();
  function onStopFailure(listener){
    if(stopUncertain)listener();
    else listeners.add(listener);
    return ()=>listeners.delete(listener);
  }
  function reportStopFailure(){
    if(stopUncertain)return;
    stopUncertain=true;
    for(const listener of listeners){
      try{listener()}catch{/* A detached view must not interrupt session cleanup. */}
    }
    listeners.clear();
  }
  const errors = {
    'unsupported': ['Bu tarayıcıda ses tanıma yok. Yazılı komutları kullanabilirsin.', 'Speech recognition is unavailable in this browser. You can still type.'],
    'not-allowed': ['Mikrofon izni verilmedi. Tarayıcının site izinlerini ve cihazın mikrofon ayarlarını kontrol et.', 'Microphone permission was denied. Check site permissions and your device settings.'],
    'service-not-allowed': ['Tarayıcı ses tanıma hizmetine izin vermiyor. Başka bir tarayıcı dene.', 'The browser blocked speech recognition. Try another browser.'],
    'no-speech': ['Konuşma algılanmadı. Dinleme başlayınca komutu tekrar söyle.', 'No speech detected. Speak once listening starts.'],
    'audio-capture': ['Mikrofona erişilemedi. Giriş cihazını ve bağlantısını kontrol et.', 'Cannot access the microphone. Check your input device and its connection.'],
    'network': ['Ses tanıma hizmetine bağlanılamadı. İnternet bağlantını kontrol edip tekrar dene.', 'Cannot reach the speech service. Check your connection and try again.'],
    'language-not-supported': ['Tarayıcın seçilen dilde ses tanımayı desteklemiyor. Dili veya tarayıcıyı değiştir.', 'Recognition is unavailable in this language. Switch language or browser.'],
    'timeout': ['18 saniye içinde yanıt gelmedi. Tekrar başlatabilirsin.', 'No response in 18 seconds. You can try again.'],
    'stopped': ['Dinleme durdu. Kaldığın adımdan devam edebilirsin.', 'Listening stopped. You can resume this step.'],
    'ambiguous': ['Sesli komut belirsiz. İşlem yapılmadı. Tekrar söyle veya yaz.', 'Ambiguous voice command. Nothing changed. Say it again or type it.'],
    'mismatch': ['Beklenen komut tanınmadı. Vurgulanan cümleyi tekrar söyle.', 'Unexpected command. Try the highlighted phrase again.'],
    'unknown': ['Ses alınamadı. Tekrar dene veya yazılı komut kullan.', 'No voice input. Try again or type a command.']
  };
  function explain(code, lang) {
    return (Object.hasOwn(errors, code) ? errors[code] : errors.unknown)[lang === 'tr' ? 0 : 1];
  }

  // Mark a session finished before calling abort(), which can trigger further events.
  function session(lang, onStart, onResult, onFailure, {waitForEnd=false,onPending,isCurrent}={}) {
    let mic, timer, pending, finished = false, stopFailed = false;
    function finish(abort) {
      if (finished) return false;
      finished = true;
      clearTimeout(timer);
      if (abort) pending = undefined;
      if (abort && mic) {
        try { mic.abort(); } catch { stopFailed = true; reportStopFailure(); }
      }
      return true;
    }
    function fail(code) {
      if (finish(true)) onFailure(typeof code === 'string' && Object.hasOwn(errors, code) ? code : 'unknown');
    }
    function start() {
      if (finished || mic) return;
      if (!Recognizer) return fail('unsupported');
      try {
        mic = new Recognizer();
        mic.lang = lang;
        mic.interimResults = false;
        mic.continuous = false;
        // Engines can still return a single candidate or lack this setting.
        try { mic.maxAlternatives = 3; } catch { /* Keep the engine default. */ }
        // Sleep may pause the monotonic clock. Wall-clock rollback must not extend a turn.
        const wallStart = Date.now();
        const steadyStart = globalThis.performance?.now?.();
        function withinDeadline() {
          if (finished) return false;
          // Check ownership before reading any transcript, including late starts.
          if (isCurrent) {
            let valid=false;
            try { valid=isCurrent()===true; } catch { /* fail closed */ }
            if (!valid) { fail('aborted'); return false; }
          }
          if (Date.now() - wallStart >= recognitionLimitMs ||
              (steadyStart !== undefined && globalThis.performance.now() - steadyStart >= recognitionLimitMs)) {
            fail('timeout');
            return false;
          }
          return true;
        }
        mic.onstart = () => { if (withinDeadline() && !pending) onStart(); };
        mic.onresult = event => {
          if (!withinDeadline()) return;
          const results = Array.from(event?.results || []);
          const index = event?.resultIndex ?? 0;
          const result = results[index];
          if (!result) return fail('no-speech');
          if (result.isFinal === false) return;
          // Never execute just the first fragment of a multi-part utterance.
          if (results.some((part,i) => i !== index && (i > index || part?.isFinal !== false)))
            return fail('ambiguous');
          const texts = Array.from(result, item => typeof item?.transcript === 'string' ? item.transcript.trim() : '');
          if (!texts[0]) return fail('no-speech');
          // Guided practice must wait for disconnect before starting a reply.
          if (waitForEnd) {
            if (pending) return fail('ambiguous');
            pending = texts;
            onPending?.();
          } else if (finish(false)) onResult(texts);
        };
        mic.onerror = event => { if (withinDeadline()) fail(event?.error); };
        mic.onnomatch = () => { if (withinDeadline()) fail('no-speech'); };
        mic.onend = () => {
          if (!withinDeadline()) return;
          if (!pending) return fail('no-speech');
          const texts = pending;
          pending = undefined;
          if (finish(false)) onResult(texts);
        };
        timer = setTimeout(() => fail('timeout'), recognitionLimitMs);
        mic.start();
      } catch (err) {
        fail(err?.name === 'NotAllowedError' ? 'not-allowed' : 'unknown');
      }
    }
    return {start, stop: () => finish(true), get stopFailed(){return stopFailed}};
  }
  globalThis.JarvisSpeech = Object.freeze({session, explain, onStopFailure, get stopUncertain(){return stopUncertain}, supported: !!Recognizer});
})();
