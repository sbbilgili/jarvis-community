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
  function plan({language,question,history}){
    const i=language==='en'?1:0;
    const topic=history?history.at(-1).answer.split('\n')[0]:question.replace(/\s+/g,' ');
    const section=history?steps.findIndex(label=>label[i]===question):-1;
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
    if(topic.toLowerCase()===topics[i].toLowerCase()){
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
  function mount(root,{language,respond,speak,stopSpeech}){
    const i=language==='en'?1:0;
    const t=(tr,en)=>i?en:tr;
    const live=typeof respond==='function';
    const chat=globalThis.JarvisChat.create(language,live?respond:plan);
    let busy=false,disposed=false;
    const panel=node('section','chat-panel');
    const label=t('Sohbet','Chat');
    panel.setAttribute('aria-label',label);
    const heading=node('div','chat-head');
    const mode=node('span','chat-mode',live?'OpenAI API':t('Yerel örnek','Local example'));
    const reset=node('button','chat-reset');
    const note=node('p','chat-note',live?
      t('Yazdığın soru, yanıt dili ve seçtiğin geçmiş OpenAI’a gider. Özel bilgi girme. Pencereyi kapattığında yerel geçmiş silinir.',
        'Your question, language and any selected history go to OpenAI. Avoid private details. Closing the dialog clears local history.'):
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
    const field=node('label','chat-field',live?t('Sorunu yaz','Your question'):t('Sunum konusu','Presentation topic'));
    const input=node('textarea','chat-input');
    input.rows=live?3:2;input.maxLength=live?globalThis.JarvisChat.limits.question:90;
    input.placeholder=live?t('Bir soru yaz…','Ask a question…'):topics[i];
    input.required=true;input.autocomplete='off';input.spellcheck=false;
    field.append(input);
    const send=node('button','primary chat-send');send.type='submit';
    const actions=node('div','chat-actions');
    const status=node('p','chat-status');
    status.setAttribute('role','status');
    heading.append(mode,reset);
    form.append(row,field,send);
    panel.append(heading,note,log,form,actions,status);
    root.append(panel);
    function sendLabel(){
      send.textContent=!live?t('Planı oluştur','Create outline'):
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
      form.hidden=!live&&!!count;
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
      busy=value;
      input.disabled=include.disabled=send.disabled=value;
      reset.hidden=!value&&!chat.recent().length;
      reset.textContent=value?t('Durdur ve temizle','Stop and clear'):t('Sohbeti temizle','Clear chat');
    }
    async function submit(raw,useHistory){
      if(disposed||busy)return;
      if(!raw.trim()){input.focus();return}
      setBusy(true);
      status.textContent=live?t('Yanıt bekleniyor…','Waiting for reply…'):'';
      const result=await chat.send(raw,useHistory);
      if(disposed||result.status==='stale')return;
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
      if(live){input.focus();speak?.(result.answer)}
      else actions.children[0].focus();
    }
    form.onsubmit=event=>{
      event.preventDefault();
      if(!form.hidden)return submit(input.value,live&&include.checked);
    };
    function clear(){
      chat.clear();stopSpeech?.();
      setBusy(false);input.value='';status.textContent='';
      render();
    }
    reset.onclick=()=>{
      if(disposed)return;
      const interrupted=busy;
      clear();input.focus();
      status.textContent=interrupted&&live?
        t('Yerel geçmiş temizlendi. Gönderilmiş istek ücret doğurabilir.','Local history cleared. An already sent request may incur charges.'):
        t('Sohbet temizlendi.','Chat cleared.');
    };
    render();
    return {input,clear,dispose(){
      disposed=true;
      clear();
      panel.remove();
    }};
  }
  globalThis.JarvisChatPanel=Object.freeze({mount});
})();
