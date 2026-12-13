(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const test=globalThis.JarvisVoiceCheck;
  let lang,check;
  function language(next){
    if(lang===next)return;
    check?.dispose();
    lang=next;
    const tr=lang==='tr';
    document.documentElement.lang=lang;
    for(const id of ['tr','en'])$(id).setAttribute('aria-pressed',String(id===lang));
    $('heading').textContent=tr?'Sesli komut testi':'Voice command check';
    document.title='Jarvis Community · '+$('heading').textContent;
    $('tag').textContent=tr?'Konuşma tanıma · 3 adım':'Speech recognition · 3 steps';
    $('changeHint').textContent=tr?
      'Esc dinlemeyi durdurur. Dil değiştirince veya sayfayı yenileyince test sıfırlanır. Dosyadan izin alamazsan yerel panelde Mikrofon testi’ni dene.':
      'Press Esc to stop listening. Changing languages or reloading resets the test. If file access is blocked, try Microphone test in the local panel.';
    $('privacy').textContent=tr?'Rapor otomatik gönderilmez.':'Reports are never sent automatically.';
    $('version').textContent='Jarvis Community · v'+test.version;
    $('test').replaceChildren();
    check=test.mount($('test'),lang);
  }
  $('tr').onclick=()=>language('tr');
  $('en').onclick=()=>language('en');
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&!event.isComposing)check.stop();
    if(event.key==='Enter'&&event.repeat)event.preventDefault();
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden)check.stop()});
  window.addEventListener('pagehide',()=>check.stop());
  language(location.hash==='#en'?'en':'tr');
})();
