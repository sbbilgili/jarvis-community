(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const words = {
    local:['Cihazda ölçüm','On-device check'],
    title:['Mikrofon seviyesi','Microphone level'],
    intro:['Mikrofonun tarayıcıya ses iletip iletmediğini beş saniyede kontrol et.','Check whether your microphone delivers sound to the browser in five seconds.'],
    level:['Giriş seviyesi','Input level'], low:['Sessiz','Silent'], high:['Yüksek','Loud'],
    privacy:['Ses yalnızca bu sayfada ölçülür. Kaydedilmez veya gönderilmez. Konuşma tanıma çalışmaz. Sekmeyi gizlediğinde ölçüm durur.','Sound is measured only on this page. No recording, upload or speech recognition. Hiding this tab stops the check.'],
    start:['5 saniyelik ölçümü başlat','Start 5-second check'],
    stop:['Durdur','Stop'], retry:['Tekrar ölç','Check again'], unavailableLabel:['Ölçüm kullanılamıyor','Check unavailable'],
    ready:['Başlamaya hazır','Ready to start'],
    readyHint:['Başlatınca mikrofon izni istenebilir. Ölçüm başladığında normal sesinle konuş.','You may be asked for microphone permission. Speak normally once the check starts.'],
    waiting:['Mikrofon bekleniyor','Waiting for microphone'],
    waitingHint:['İstersen tarayıcıdan mikrofon izni ver. İzin penceresi açık kalırsa kapatabilirsin.','Allow microphone access in the browser if you choose. Dismiss any lingering permission prompt.'],
    measuring:['Şimdi konuşabilirsin','Speak now'],
    measuringHint:['Birden beşe kadar say. Ses geldiğinde çubuklar hareket eder.','Count from one to five. The bars move when sound comes in.'],
    signal:['Ses sinyali alındı','Sound detected'],
    signalHint:['Çevre sesi de çubukları hareket ettirebilir. Komutları ayrıca Jarvis panelindeki Mikrofon testi ile kontrol edebilirsin.','Background noise can also move the bars. Check commands separately with Microphone test in the Jarvis panel.'],
    quiet:['Ses düşük veya sessiz','Low or silent input'],
    quietHint:['Varsayılan giriş cihazını, ses düzeyini ve sessize alma düğmesini kontrol et. Mikrofona yaklaşıp yeniden dene.','Check your default input, volume and mute switch. Move closer to the microphone and try again.'],
    stopped:['Ölçüm durduruldu','Check stopped'],
    stoppedHint:['Açık bir izin penceresi varsa kapat. Hazır olduğunda yeniden başlatabilirsin.','Dismiss any remaining permission prompt. Start again when ready.'],
    denied:['Mikrofon izni yok','Microphone access denied'],
    deniedHint:['Tarayıcının site izinlerine ve Windows mikrofon ayarlarına bak. Dosyadan açtıysan BASLAT.cmd ile yerel paneli dene.','Check browser permissions and Windows microphone settings. For a local file, try the panel via BASLAT.cmd.'],
    missing:['Mikrofon bulunamadı','Microphone not found'],
    missingHint:['Giriş cihazını bağla ve Windows ses ayarlarında seç.','Connect a microphone and select it in Windows sound settings.'],
    busy:['Mikrofon açılamadı','Microphone could not start'],
    busyHint:['Mikrofonu kullanan diğer uygulamaları kontrol et ve tekrar dene.','Check other applications using the microphone and try again.'],
    disconnected:['Ses girişi kesildi','Audio input interrupted'],
    disconnectedHint:['Mikrofon bağlantısını ve izinleri kontrol edip tekrar dene.','Check your microphone connection and permissions, then retry.'],
    unsupported:['Bu sayfada ölçüm desteklenmiyor','Check unavailable on this page'],
    unsupportedHint:['Güncel bir tarayıcıda BASLAT.cmd ile yerel paneli aç. Mikrofon testi içindeki seviye bağlantısını kullan.','Open the local panel via BASLAT.cmd in a current browser. Use the level link in Microphone test.'],
    timeout:['Bekleme süresi doldu','Request timed out'],
    timeoutHint:['Bekleyen izin penceresini kapatıp yeniden başlat.','Dismiss any pending permission prompt and start again.'],
    unavailable:['Ölçüm tamamlanamadı','Check interrupted'],
    unavailableHint:['Sekmeyi açık tut ve yeniden dene. Gerekirse yerel panelden aç.','Keep the tab visible and try again. If needed, open from the local panel.']
  };
  let lang = location.hash === '#en' ? 'en' : 'tr';
  const t = key => words[key][lang === 'tr' ? 0 : 1];
  const bars = Array.from({length:32}, () => document.createElement('i'));
  $('meter').append(...bars);
  let state;
  const running = () => ['waiting','measuring'].includes(state.status);
  function paint(next) {
    const changed = state?.status !== next.status;
    state = next;
    if (changed) describe();
    $('timer').textContent = next.status === 'waiting' ? '…' :
      '0:0' + (next.status === 'ready' ? 5 : next.seconds);
    const count = Math.round(next.value * bars.length);
    bars.forEach((bar,i) => bar.classList.toggle('lit', i < count));
    $('meter').setAttribute('aria-valuenow', String(Math.round(next.value * 100)));
  }
  function describe() {
    const code = state.status;
    $('status').textContent = t(code);
    $('reason').textContent = t(code + 'Hint');
    $('toggle').classList.toggle('running',running());
    $('toggle').disabled = code === 'unsupported';
    $('toggle').textContent = t(running() ? 'stop' : code === 'unsupported' ? 'unavailableLabel' : code === 'ready' ? 'start' : 'retry');
    $('code').textContent = 'input / ' + code;
  }
  function language(next) {
    lang = next;
    document.documentElement.lang = lang;
    document.title = 'Jarvis Community · ' + t('title');
    document.querySelectorAll('[data-t]').forEach(el => el.textContent = t(el.dataset.t));
    for (const id of ['tr','en']) $(id).setAttribute('aria-pressed',String(id === lang));
    describe();
  }
  const meter = globalThis.JarvisInput.create(paint);
  $('toggle').onclick = () => {
    if (running()) meter.stop();
    else if (!document.hidden) meter.start();
  };
  $('tr').onclick = () => language('tr');
  $('en').onclick = () => language('en');
  document.addEventListener('visibilitychange', () => { if (document.hidden) meter.stop(); });
  window.addEventListener('pagehide', meter.stop);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') meter.stop(); });
  paint({status:meter.supported ? 'ready' : 'unsupported', seconds:0, value:0});
  language(lang);
})();
