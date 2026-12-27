(() => {
  'use strict';
  const get=id=>document.getElementById(id);
  const voice=globalThis.JarvisChatVoice;
  const memory=globalThis.JarvisMemoryPanel;
  let view,practice;
  function show(language){
    if(view&&language===document.documentElement.lang)return;
    if(practice&&!practice.allowLanguageChange())return;
    practice?.dispose();view?.dispose();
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
    if(voice&&!globalThis.JarvisSpeech.supported)Object.assign(copy,{
      intro:['Ses tanıma kullanılamıyor. Komutunu yaz veya “3 turlu prova” seçeneğini aç.',
        'Speech recognition is unavailable. Type a command or choose “3-turn practice”.'],
      topic:['“Güneş enerjisi” yaz ve planı oluştur.','Type “Solar energy” to create the outline.'],
      detail:['“Örnek ver” yaz ve ayrıntıyı gör.','Type “Give an example” to see the details.'],
      summary:['“Özetle” yazarak bitir.','Type “Summarize” to finish.']
    });
    if(memory)Object.assign(copy,{
      eyebrow:['Yerel hafıza denemesi','Local memory practice'],
      title:['Kaldığın yerden devam et','Pick up where you left off'],
      intro:['Örnek konuşmanı şifrele, sayfayı yenile ve parolanla yeniden aç.',
        'Encrypt a practice chat, refresh the page and open it with your passphrase.'],
      topic:['“Güneş enerjisi” yaz ve planı oluştur.','Enter “Solar energy” and create the outline.'],
      detail:['Hafıza’dan bir parola belirleyip kaydet.','Open Memory, set a passphrase and save.'],
      summary:['F5 ile yenile. Hafıza’dan kaydı aç.','Refresh. Open the save from Memory.'],
      privacy:['Bu denemenin kaydı ana panelden ayrıdır. Tarayıcı verileri silinirse kayıt da silinir.',
        'This practice save is separate from the main panel. Clearing site data removes it.']
    });
    for(const [id,words] of Object.entries(copy))get(id).textContent=words[language==='tr'?0:1];
    document.title=get('title').textContent+' · Jarvis Community';
    view=globalThis.JarvisChatPanel.mount(get('manual')||get('demo'),{language,voice,memory});
    if(voice&&get('practice'))practice=globalThis.JarvisPractice.mount(language,view);
    if(!voice&&!memory)view.input.value=view.input.placeholder;
  }
  for(const id of ['tr','en'])get(id).onclick=()=>show(id);
  show('tr');
  if(memory)document.addEventListener('keydown',e=>{if(e.key==='Escape')view.back()});
  if(voice){
    document.addEventListener('visibilitychange',()=>{if(document.hidden){practice?.stop('hidden');view.stopAudio()}});
    document.addEventListener('keydown',event=>{if(event.key==='Escape'){practice?.stop();view.stopAudio()}});
  }
  window.addEventListener('pagehide',()=>{practice?.clear();view.clear()});
})();
