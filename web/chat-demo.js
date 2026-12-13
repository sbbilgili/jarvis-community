(() => {
  'use strict';
  const get=id=>document.getElementById(id);
  const voice=globalThis.JarvisChatVoice;
  let view;
  function show(language){
    if(view&&language===document.documentElement.lang)return;
    view?.dispose();
    document.documentElement.lang=language;
    for(const id of ['tr','en'])get(id).setAttribute('aria-pressed',String(language===id));
    const copy={
      eyebrow:['Sohbet denemesi','Chat practice'],
      title:['Sunum planı','Presentation outline'],
      intro:['Konuyu bir kez yaz. Jarvis sonraki adımlarda aynı konuyu kullanır.',
        'Enter a topic once. Jarvis keeps it in mind for each follow-up.'],
      topic:['Konunu seç ve planı oluştur.','Choose a topic and create the outline.'],
      detail:['“2. Örnek” ile ayrıntıyı aç.','Choose “2. Example” for details.'],
      summary:['“Özetle” ile ana fikre dön.','Select “Summarize” to wrap up.'],
      privacy:['Sayfayı yenilemek veya dili değiştirmek sohbeti siler.',
        'Refreshing or switching languages clears this chat.']
    };
    if(voice)Object.assign(copy,{
      eyebrow:['Türkçe ve İngilizce','Turkish and English'],
      title:['Sesli sohbet','Voice chat'],
      intro:['Konuş, metni kontrol et ve yanıtı dinle. İstersen klavyeyle de deneyebilirsin.',
        'Speak, review the text and listen to the reply. You can also type.'],
      topic:['“Güneş enerjisi” de ve planı oluştur.','Say “Solar energy” and create the outline.'],
      detail:['“Örnek ver” de ve bölümü göster.','Say “Give an example” and show the section.'],
      summary:['“Özetle” ile bitir ve yanıtı dinle.','Finish with “Summarize” and play the reply.']
    });
    for(const [id,words] of Object.entries(copy))get(id).textContent=words[language==='tr'?0:1];
    document.title=get('title').textContent+' · Jarvis Community';
    view=globalThis.JarvisChatPanel.mount(get('demo'),{language,voice});
    if(!voice)view.input.value=view.input.placeholder;
  }
  for(const id of ['tr','en'])get(id).onclick=()=>show(id);
  show('tr');
  if(voice){
    document.addEventListener('visibilitychange',()=>{if(document.hidden)view.stopAudio()});
    document.addEventListener('keydown',event=>{if(event.key==='Escape')view.stopAudio()});
  }
  window.addEventListener('pagehide',()=>view.clear());
})();
