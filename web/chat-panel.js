// A provider is optional. The standalone page only has the local presentation template.
(() => {
  'use strict';
  const topics=['Güneş enerjisi','Solar energy'];
  const steps=[
    ['1. Giriş','1. Opening'],
    ['2. Örnek','2. Example'],
    ['3. Kapanış','3. Closing'],
    ['Özetle','Summarize']
  ];
  // The local practice understands a small, explicit set of section requests.
  const prompts=[
    [['giriş','başla','birinci bölüm','girişi aç'],['opening','start','first section','open the introduction']],
    [['örnek','örnek ver','bir örnek ver','ikinci bölüm','ikinci bölümü aç'],['example','give an example','show an example','second section']],
    [['kapanış','kapanışı aç','üçüncü bölüm'],['closing','close','third section']],
    [['özet','özetle','kısaca özetle','bunu özetle'],['summary','summarize','summarise','summarize it']]
  ];
  function normalize(value,i){
    return value.toLocaleLowerCase(i?'en':'tr').normalize('NFC')
      .replace(/[.?!,]/g,' ').replace(/\s+/g,' ').trim();
  }
  function sectionFor(text,i){
    const key=normalize(text,i);
    return steps.findIndex((names,n)=>normalize(names[i],i)===key||prompts[n][i].includes(key));
  }
  function plan({language,question,history}){
    const i=language==='en'?1:0;
    const topic=history?history.at(-1).answer.split('\n')[0]:question.replace(/\s+/g,' ');
    const section=history?sectionFor(question,i):-1;
    const lines=i?[
      'Open with a question. “Where does this come up in daily life?” Ask the audience for one prediction.',
      'Show a before and after example. Describe the situation, what changed and one measurable result. Cite the source of any figures.',
      'Return to the opening question. Give a one-sentence answer and suggest one thing the audience can try.',
      'Ask a question, illustrate the answer with a concrete example, then suggest a next step.'
    ]:[
      '“Günlük hayatta bununla nerede karşılaşıyoruz?” diye sor. Dinleyicilerden bir tahmin al ve sunum boyunca yanıtlayacağın soruyu göster.',
      'Önceki ve sonraki durumu yan yana göster. Neyin değiştiğini ve ölçülebilen bir sonucu anlat. Bir sayı kullanırsan kaynağını belirt.',
      'Başlangıçtaki soruya dön. Tek cümleyle yanıtla ve dinleyicilerin deneyebileceği bir adım öner.',
      'Bir soruyla aç, yanıtı somut bir örnekle göster ve uygulanabilir bir adımla bitir.'
    ];
    if(topic.replace(/[.?!]+$/,'').toLocaleLowerCase(language)===topics[i].toLocaleLowerCase(language)){
      lines[1]=i?
        'Draw two rooftops, one sunny and one shaded. Ask which panel would supply more electricity under otherwise identical conditions. Compare measurements from the same hour if available.':
        'Biri güneşli, diğeri gölgeli iki çatı çiz. Diğer koşullar aynıyken hangi panelin daha çok elektrik üreteceğini sor. Varsa aynı saatte alınmış ölçümleri karşılaştır.';
      lines[3]=i?
        'Ask how shade affects a solar panel, compare the two rooftops, then invite the audience to look for shade on a nearby roof.':
        'Gölgenin güneş paneline etkisini sor, iki çatıyı karşılaştır ve dinleyicilerden çevrelerindeki bir çatının gölge aldığı saatlere dikkat etmelerini iste.';
    }
    const outline=i?'1. Open with a question\n2. Show an example\n3. End with an action':
      '1. Bir soruyla başla\n2. Somut bir örnek göster\n3. Bir eylem öner';
    return topic+'\n'+(section<0?outline:lines[section]);
  }
  function node(tag,cls,text=''){
    const el=document.createElement(tag);
    el.className=cls;el.textContent=text;
    if(tag==='button')el.type='button';
    return el;
  }
  function mount(root,{language,respond,voice,autoRead=false,memory,canChat=()=>true}){
    const i=language==='en'?1:0;
    const t=(tr,en)=>i?en:tr;
    const live=typeof respond==='function';
    const chat=globalThis.JarvisChat.create(language,live?respond:plan);
    let busy=false,disposed=false,generation=0;
    const panel=node('section','chat-panel');
    // Stop and start share buttons. Holding Enter across a state or focus
    // change must not authorize another capture, playback or submission.
    panel.onkeydown=event=>{
      if(event.key==='Enter'&&event.repeat&&event.target?.tagName==='BUTTON')event.preventDefault();
    };
    const label=t('Sohbet','Chat');
    panel.setAttribute('aria-label',label);
    const heading=node('div','chat-head');
    const mode=node('span','chat-mode',live?'OpenAI API':t('Yerel örnek','Local example'));
    const reset=node('button','chat-reset');
    const note=node('p','chat-note',live?
      t('Yazdığın soru, yanıt dili ve seçtiğin geçmiş OpenAI’a gider. Özel bilgi girme. Pencereyi kapattığında yerel geçmiş silinir.',
        'Your question, language and any selected history go to OpenAI. Avoid private details. Closing the dialog clears local history.'):
      voice?t('Sunum planı hazır bir şablon kullanır. API anahtarı gerekmez.','This presentation exercise uses a template. No API key needed.'):
      t('Bir sunum konusu yaz, ardından bir bölümü seç. Bu örnek hazır metinler kullanır. Veri göndermez.',
        'Enter a presentation topic, then choose a section. This demo uses templates and sends nothing.'));
    const log=node('div','chat-log');
    log.setAttribute('role','log');log.setAttribute('aria-label',t('Son mesajlar','Recent messages'));
    log.tabIndex=0;
    const form=node('form','chat-form');
    form.autocomplete='off';
    const row=node('label','chat-include');
    const include=node('input','chat-toggle');include.type='checkbox';
    const context=node('span','chat-context');
    row.append(include,context);
    const field=node('label','chat-field');
    const caption=node('span','chat-caption');
    const input=node('textarea','chat-input');
    input.rows=live?3:2;input.maxLength=live?globalThis.JarvisChat.limits.question:90;
    input.placeholder=live?t('Bir soru yaz…','Ask a question…'):topics[i];
    input.required=true;input.autocomplete='off';input.spellcheck=false;
    field.append(caption,input);
    const send=node('button','primary chat-send');send.type='submit';
    const actions=node('div','chat-actions');
    const status=node('p','chat-status');
    status.setAttribute('role','status');
    const remember=node('button','chat-memory',t('Hafıza','Memory'));
    const memoryBox=node('section','mem-panel');
    memoryBox.hidden=true;
    memoryBox.setAttribute('aria-label',t('Cihaz hafızası','Device memory'));
    let memoryView=null,visible=[];
    heading.append(mode);
    if(memory)heading.append(remember);
    heading.append(reset);
    form.append(row,field);
    const audio=voice?.attach(form,{input,language,autoRead,authorized,onCapture(locked){
      send.disabled=busy||locked;
      for(const option of actions.children)option.disabled=busy||locked;
      if(locked)status.textContent='';
    }});
    form.append(send);
    panel.append(heading,note,log,form,actions,status);
    if(memory)panel.append(memoryBox);
    root.append(panel);
    function leaveMemory(){
      memoryView?.dispose();memoryView=null;
      memoryBox.hidden=true;
      for(const item of visible)item.hidden=false;
      visible=[];
    }
    // Standalone exercises have no profile. In the main panel a lost grant
    // retires this view even if the same profile is later selected again.
    let retired=false;
    function authorized(){
      if(disposed||retired)return false;
      try{if(canChat()===true)return true}catch{/* Unreadable session. */}
      retired=true;
      clear();
      audio?.dispose();
      form.hidden=actions.hidden=remember.hidden=reset.hidden=true;
      status.textContent=t(
        'Yanıt alınamadı. Sohbet erişimi değişti. Pencereyi kapatıp profil ve izinleri kontrol et.',
        'No reply. Chat access changed. Close this dialog and check your profile and permissions.');
      return false;
    }
    remember.onclick=()=>{
      if(!memory||busy||memoryView||!authorized())return;
      audio?.stop();
      include.checked=false;sendLabel();
      visible=Array.from(panel.children).filter(item=>!item.hidden);
      for(const item of visible)item.hidden=true;
      memoryBox.hidden=false;
      memoryView=memory.mount(memoryBox,{
        language,mode:live?'live':audio?'practice':'sample',
        turns:chat.recent(),hasDraft:!!input.value,authorized,
        exit(message,pairs){
          // Access can change while a saved conversation is opening.
          if(!authorized())return;
          leaveMemory();
          if(pairs&&chat.restore(pairs)){
            render();audio?.reply(pairs.at(-1).answer,{silent:true});
            log.focus();
          }else remember.focus();
          status.textContent=message||'';
        }
      });
    };
    function sendLabel(){
      send.textContent=!live?(chat.recent().length?t('Bölümü göster','Show section'):t('Planı oluştur','Create outline')):
        include.checked?t('Geçmişle gönder · Ücretli olabilir','Send with history · Charges may apply'):
        t('Yalnızca soruyu gönder · Ücretli olabilir','Send question only · Charges may apply');
    }
    include.onchange=sendLabel;
    function render(){
      const turns=chat.recent();
      const count=turns.length;
      log.hidden=!count;
      log.replaceChildren();
      for(const pair of turns){
        for(const [who,value] of [['user',pair.question],['answer',pair.answer]]){
          const msg=node('div','chat-message chat-'+who);
          msg.append(node('strong','',who==='user'?t('Sen','You'):'Jarvis'),node('div','',value));
          log.append(msg);
        }
      }
      if(count){
        const latest=log.children[log.children.length-2];
        log.scrollTop=latest.offsetTop;
      }
      row.hidden=!live||!count;
      context.textContent=t('Önceki '+count+' soru ve yanıtı da gönder',
        'Include '+count+' previous '+(count===1?'exchange':'exchanges'));
      include.checked=false;
      sendLabel();
      const follow=!live&&!!count;
      caption.textContent=live?t('Sorunu yaz','Your question'):follow?
        t('Bölüm veya özet','Section or summary'):t('Sunum konusu','Presentation topic');
      input.placeholder=live?t('Bir soru yaz…','Ask a question…'):follow?
        t('Örnek ver, özetle…','Give an example, summarize…'):topics[i];
      form.hidden=follow&&!audio;
      actions.hidden=live||!count;
      actions.replaceChildren();
      if(!actions.hidden){
        for(const names of steps){
          const option=node('button','chat-follow',names[i]);
          option.onclick=()=>submit(names[i],true);
          actions.append(option);
        }
      }
      reset.hidden=!count&&!busy;
      if(!busy)reset.textContent=t('Sohbeti temizle','Clear chat');
    }
    function setBusy(value){
      busy=value;remember.disabled=value;
      input.disabled=include.disabled=send.disabled=value;
      audio?.busy(value);
      reset.hidden=!value&&!chat.recent().length;
      reset.textContent=value?t('Durdur ve temizle','Stop and clear'):t('Sohbeti temizle','Clear chat');
    }
    async function submit(raw,useHistory){
      if(busy||memoryView||audio?.capturing||!authorized())return;
      if(!raw.trim()){input.focus();return}
      if(!live&&useHistory&&sectionFor(raw,i)<0){
        status.textContent=t('“Giriş”, “örnek ver”, “kapanış” veya “özetle” diyebilirsin.',
          'Try “opening”, “give an example”, “closing” or “summarize”.');
        input.focus();
        return;
      }
      // The model can finish before this panel resumes its await. A reset
      // in that gap must also retire the pending UI and readout updates.
      const submitted=generation;
      setBusy(true);
      status.textContent=live?t('Yanıt bekleniyor…','Waiting for reply…'):'';
      const result=await chat.send(raw,useHistory);
      if(submitted!==generation||result.status==='stale'||!authorized())return;
      setBusy(false);
      if(result.status!=='ok'){
        include.checked=false;sendLabel();
        status.textContent=result.status==='slow'?
          t('İstekler çok yakın. Birkaç saniye bekleyip yeniden gönder.','Requests too close together. Wait a few seconds and send again.'):
          t('Yanıt alınamadı. Otomatik tekrar yapılmadı.','No reply. No automatic retry.');
        input.focus();
        return;
      }
      input.value='';
      render();
      status.textContent=live?t('Bu pencere en fazla son üç soru ve yanıtı tutar.','This dialog keeps up to three exchanges.'):
        t('Bir bölüm seç veya yeni konu için sohbeti temizle.','Choose a section or clear the chat to start a new topic.');
      if(live||audio)log.focus();
      else actions.children[0].focus();
      if(submitted===generation&&authorized())audio?.reply(result.answer);
    }
    form.onsubmit=event=>{
      event.preventDefault();
      if(!form.hidden)return submit(input.value,live?include.checked:chat.recent().length>0);
    };
    function clear(){
      generation++;
      leaveMemory();chat.clear();audio?.clear();
      setBusy(false);input.value='';status.textContent='';
      render();
    }
    reset.onclick=()=>{
      if(disposed||retired)return;
      const interrupted=busy;
      clear();input.focus();
      status.textContent=interrupted&&live?
        t('Yerel geçmiş temizlendi. Gönderilmiş istek ücret doğurabilir.','Local history cleared. An already sent request may incur charges.'):
        memory?t('Ekrandaki sohbet temizlendi. Varsa şifreli kayıt korundu.','Chat cleared. Any encrypted save remains.'):
        t('Sohbet temizlendi.','Chat cleared.');
    };
    render();
    return {input,clear,back:()=>{if(memoryView&&authorized()){leaveMemory();remember.focus()}},stopAudio:()=>audio?.stop(),
      stopCapture(){
        if(!audio?.capturing)return false;
        audio.stop();
        return true;
      },
      dispose(){
      disposed=true;
      clear();
      audio?.dispose();panel.remove();
    }};
  }
  // The guided exercise accepts only these local intents. It never submits a draft.
  function lesson(language){
    const i=language==='en'?1:0;
    const topic=topics[i],outline=plan({language,question:topic});
    return [topic,i?'Give an example':'Örnek ver',steps[3][i]].map((prompt,n)=>({
      prompt,
      matches:text=>typeof text==='string'&&text.length<=90&&(n===0?
        normalize(text,i)===normalize(topic,i):sectionFor(text,i)===(n===1?1:3)),
      reply:n===0?outline:plan({language,question:prompt,history:[{answer:outline}]})
    }));
  }
  globalThis.JarvisChatPanel=Object.freeze({mount,lesson});
})();
