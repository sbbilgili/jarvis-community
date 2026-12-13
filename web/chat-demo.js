(() => {
  'use strict';
  const get=id=>document.getElementById(id);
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
    for(const [id,words] of Object.entries(copy))get(id).textContent=words[language==='tr'?0:1];
    document.title=get('title').textContent+' · Jarvis Community';
    view=globalThis.JarvisChatPanel.mount(get('demo'),{language});
    view.input.value=view.input.placeholder;
  }
  for(const id of ['tr','en'])get(id).onclick=()=>show(id);
  show('tr');
  window.addEventListener('pagehide',()=>view.clear());
})();
