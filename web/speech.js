/* One press, one session. No task access, transcript history or automatic retries. */
(() => {
  'use strict';
  const Recognizer = window.SpeechRecognition || window.webkitSpeechRecognition;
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
    'mismatch': ['Beklenen komut tanınmadı. Vurgulanan cümleyi tekrar söyle.', 'Unexpected command. Try the highlighted phrase again.'],
    'unknown': ['Ses alınamadı. Tekrar dene veya yazılı komut kullan.', 'No voice input. Try again or type a command.']
  };
  function explain(code, lang) {
    return (Object.hasOwn(errors, code) ? errors[code] : errors.unknown)[lang === 'tr' ? 0 : 1];
  }

  // Mark a session finished before calling abort(), which can trigger further events.
  function session(lang, onStart, onResult, onFailure) {
    let mic, timer, finished = false;
    function finish(abort) {
      if (finished) return false;
      finished = true;
      clearTimeout(timer);
      if (abort && mic) {
        try { mic.abort(); } catch { /* The browser may already have closed the input. */ }
      }
      return true;
    }
    function fail(code) {
      if (finish(true)) onFailure(Object.hasOwn(errors, code) ? code : 'unknown');
    }
    function start() {
      if (finished || mic) return;
      if (!Recognizer) return fail('unsupported');
      try {
        mic = new Recognizer();
        mic.lang = lang;
        mic.interimResults = false;
        mic.continuous = false;
        mic.onstart = () => { if (!finished) onStart(); };
        mic.onresult = event => {
          if (finished) return;
          const result = event?.results?.[event.resultIndex ?? 0];
          if (result?.isFinal === false) return;
          const text = result?.[0]?.transcript;
          if (typeof text !== 'string' || !text.trim()) return fail('no-speech');
          if (finish(false)) onResult(text.trim());
        };
        mic.onerror = event => fail(event?.error);
        mic.onnomatch = () => fail('no-speech');
        mic.onend = () => fail('no-speech');
        timer = setTimeout(() => fail('timeout'), 18000);
        mic.start();
      } catch (err) {
        fail(err?.name === 'NotAllowedError' ? 'not-allowed' : 'unknown');
      }
    }
    return {start, stop: () => finish(true)};
  }
  globalThis.JarvisSpeech = Object.freeze({session, explain, supported: !!Recognizer});
})();
