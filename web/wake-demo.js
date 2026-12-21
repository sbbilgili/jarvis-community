(()=>{
  'use strict';
  const get=id=>document.getElementById(id);
  const input=get('phrase'),partial=get('partial'),screen=get('screen');
  let lang='tr';
  const t=(tr,en)=>lang==='tr'?tr:en;
  function show(state,result,detail){
    screen.dataset.state=state;
    get('result').textContent=result;
    get('detail').textContent=detail;
  }
  function idle(){
    show('idle',t('Hazır','Ready'),t('Bir örnek seç veya metin yaz.','Choose an example or type a phrase.'));
  }
  function test(){
    const text=input.value;
    if(!text.trim()||text.length>64){
      show('no',t('Metni kontrol et','Check the text'),t('1–64 karakter yaz.','Enter 1–64 characters.'));return;
    }
    if(partial.checked){
      show('no',t('Eksik ifade','Partial phrase'),t('Yalnızca tamamlanmış ifadeler değerlendirilir.','Only final phrases qualify.'));return;
    }
    if(JarvisWake({text,language:lang,final:true})){
      show('yes',t('Seslenme algılandı','Direct address'),t('Yalnızca gösterge değişti.','Only this indicator changed.'));
    }else show('no',t('Eşleşme yok','No match'),t('Yalnızca adı veya selamlamayla birlikte adı dene.','Try the name alone or with a greeting.'));
  }
  function reset(){input.value='';partial.checked=false;idle()}
  function select(language){
    lang=language;document.documentElement.lang=lang;
    for(const id of ['tr','en'])get(id).setAttribute('aria-pressed',String(id===lang));
    const copy={
      tag:t('Çevrimdışı · Metin deneyi','Offline · Text exercise'),
      title:t('Jarvis’e mi seslendin?','Did you call Jarvis?'),
      intro:t('“Jarvis” diye seslenmekle bir cümlede Jarvis’ten bahsetmeyi karşılaştır. Bu deneme ses dinlemez ve komut çalıştırmaz.',
        'Compare calling Jarvis with mentioning the name in a sentence. This exercise never listens or runs commands.'),
      label:t('Deneme metni','Test phrase'),partialLabel:t('İfade henüz tamamlanmadı','This phrase is still incomplete'),
      test:t('Dene','Test'),clear:t('Sıfırla','Reset'),examples:t('Örnekleri dene','Try examples'),
      privacy:t('Mikrofon kapalı · Veri kaydedilmez veya gönderilmez','Microphone off · No data saved or sent')
    };
    document.title='Jarvis · '+copy.title;
    for(const [id,value] of Object.entries(copy))get(id).textContent=value;
    get('samples').replaceChildren();
    for(const text of ['Jarvis',t('Merhaba, Jarvis!','Hello, Jarvis!'),t('Jarvis dedi.','I said Jarvis.'),t('Jarvis, sil.','Jarvis, delete.')]){
      const button=document.createElement('button');button.textContent=text;
      button.onclick=()=>{input.value=text;test()};
      get('samples').append(button);
    }
    reset();
  }
  get('tr').onclick=()=>select('tr');get('en').onclick=()=>select('en');
  get('test').onclick=test;get('clear').onclick=()=>{reset();input.focus()};
  input.oninput=partial.onchange=idle;
  input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)test()};
  window.addEventListener('pagehide',reset);
  select(lang);
})();
