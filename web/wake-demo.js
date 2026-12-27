(()=>{
  'use strict';
  const get=id=>document.getElementById(id);
  const input=get('phrase'),partial=get('partial'),screen=get('screen');
  let lang='tr',enabled=true;
  const t=(tr,en)=>lang==='tr'?tr:en;
  function show(state,result,detail){
    screen.dataset.state=state;
    get('result').textContent=result;
    get('detail').textContent=detail;
  }
  let held=null,updates=0;
  const events=JarvisWakeEvents(matched=>{
    updates++;
    if(matched){
      show('yes',t('Seslenme algılandı','Direct address'),t('Yalnızca gösterge değişti.','Only this indicator changed.'));
    }else show('no',t('Eşleşme yok','No match'),t('Yalnızca adı veya selamlamayla birlikte adı dene.','Try the name alone or with a greeting.'));
  });
  function cancel(){
    events.cancel();
    get('cancel').disabled=true;
    get('report').textContent='';
  }
  function idle(){
    cancel();
    if(!enabled)return show('off',t('Deneme kapalı','Test off'),
      t('Devam etmek için metin denemesini aç.','Turn on the text test to continue.'));
    show('idle',t('Hazır','Ready'),t('Bir örnek seç veya metin yaz.','Choose an example or type a phrase.'));
  }
  // A tab switch ends recognition, but only leaving the page clears the draft.
  function suspend(){
    held=null;
    get('deliver').disabled=true;
    idle();
    if(!enabled)return;
    get('report').textContent=t('Sekme gizlendi. Yeni bir deneme için Dene veya Beklet seç.',
      'Tab hidden. Choose Test or Hold to start a new attempt.');
  }
  function test(){
    if(!enabled||document.hidden)return;
    cancel();
    const text=input.value;
    if(!text.trim()||text.length>64){
      show('no',t('Metni kontrol et','Check the text'),t('1–64 karakter yaz.','Enter 1–64 characters.'));return;
    }
    const receive=events.begin(lang);
    receive({text,final:!partial.checked});
    if(partial.checked){
      show('no',t('Eksik ifade','Partial phrase'),t('Yalnızca tamamlanmış ifadeler değerlendirilir.','Only final phrases qualify.'));return;
    }
  }
  // Retain only the synthetic callback so a tester can deliver it after reset.
  const sample=Object.freeze({text:'Jarvis',final:true});
  get('twice').onclick=()=>{
    if(!enabled||document.hidden)return;
    cancel();
    const receive=events.begin(lang);
    updates=0;receive(sample);receive(sample);
    get('report').textContent=t('2 sonuç · Gösterge güncellemesi: ','2 results · Indicator updates: ')+updates;
  };
  get('hold').onclick=()=>{
    if(!enabled||document.hidden)return;
    idle();
    held=events.begin(lang);
    held({text:'Jar',final:false});
    get('deliver').disabled=get('cancel').disabled=false;
    get('report').textContent=t('Sonuç bekliyor. İptal et veya sonucu getir.','Result pending. Cancel or deliver it.');
  };
  get('cancel').onclick=()=>{
    if(!enabled||document.hidden)return;
    idle();
    get('report').textContent=t('İptal edildi. Eski sonucu şimdi getirebilirsin.','Cancelled. You can now deliver the old result.');
  };
  get('deliver').onclick=()=>{
    // The hidden flag can change before visibilitychange is delivered.
    if(document.hidden){suspend();return}
    if(!enabled||!held)return;
    const receive=held;
    held=null;get('deliver').disabled=get('cancel').disabled=true;
    updates=0;receive(sample);
    get('report').textContent=updates?t('Sonuç bir kez işlendi.','Result handled once.'):
      t('Eski sonuç yok sayıldı.','Stale result ignored.');
  };
  function reset(){input.value='';partial.checked=false;idle()}
  function drop(){held=null;get('deliver').disabled=true;reset()}
  function syncControls(){
    get('enabled').checked=enabled;
    for(const id of ['phrase','partial','test','twice','hold'])get(id).disabled=!enabled;
    for(const button of get('samples').children)button.disabled=!enabled;
  }
  get('enabled').onchange=()=>{
    enabled=get('enabled').checked===true&&!document.hidden;
    events.setEnabled(enabled);
    held=null;get('deliver').disabled=true;
    syncControls();idle();
  };
  document.addEventListener('keydown',e=>{
    if(e.repeat&&e.key==='Enter'&&e.target?.tagName==='BUTTON')e.preventDefault();
  });
  function select(language){
    lang=language;document.documentElement.lang=lang;
    for(const id of ['tr','en'])get(id).setAttribute('aria-pressed',String(id===lang));
    const copy={
      tag:t('Çevrimdışı · Metin deneyi','Offline · Text exercise'),
      title:t('Jarvis’e mi seslendin?','Did you call Jarvis?'),
      intro:t('“Jarvis” diye seslenmekle bir cümlede Jarvis’ten bahsetmeyi karşılaştır. Bu deneme ses dinlemez ve komut çalıştırmaz.',
        'Compare calling Jarvis with mentioning the name in a sentence. This exercise never listens or runs commands.'),
      enabledLabel:t('Metin denemesini etkinleştir','Enable text test'),
      label:t('Deneme metni','Test phrase'),partialLabel:t('İfade henüz tamamlanmadı','This phrase is still incomplete'),
      test:t('Dene','Test'),clear:t('Sıfırla','Reset'),examples:t('Örnekleri dene','Try examples'),
      eventsTitle:t('Tanıma simülasyonu','Recognition simulation'),
      hint:t('Örnek ifade “Jarvis”. Beklet, ardından iptal et veya sıfırla. Sekme değiştirirsen bekleyen sonuç silinir.',
        'Sample phrase “Jarvis”. Hold it, then cancel or reset. Switching tabs drops the pending result.'),
      twice:t('İki kez ilet','Deliver twice'),hold:t('Beklet','Hold'),cancel:t('İptal et','Cancel'),deliver:t('Sonucu getir','Deliver result'),
      privacy:t('Mikrofon kapalı · Veri kaydedilmez veya gönderilmez','Microphone off · No data saved or sent')
    };
    document.title='Jarvis · '+copy.title;
    for(const [id,value] of Object.entries(copy))get(id).textContent=value;
    get('samples').replaceChildren();
    for(const text of ['Jarvis',t('Merhaba, Jarvis!','Hello, Jarvis!'),t('Jarvis dedi.','I said Jarvis.'),t('Jarvis, sil.','Jarvis, delete.')]){
      const button=document.createElement('button');button.textContent=text;
      button.onclick=()=>{if(enabled&&!document.hidden){input.value=text;test()}};
      get('samples').append(button);
    }
    syncControls();drop();
  }
  get('tr').onclick=()=>select('tr');get('en').onclick=()=>select('en');
  get('test').onclick=test;get('clear').onclick=()=>{reset();input.focus()};
  input.oninput=partial.onchange=idle;
  input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing&&!e.repeat)test()};
  document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend()});
  window.addEventListener('pagehide',drop);
  select(lang);
})();
