// Only loaded by talk.html. The simulated path never touches speech APIs.
(() => {
  'use strict';
  function mount(language,manual){
    const get=id=>document.getElementById(id);
    const t=(tr,en)=>language==='tr'?tr:en;
    const lesson=globalThis.JarvisChatPanel.lesson(language);
    const speech=globalThis.JarvisSpeech;
    const log=get('practiceLog'),status=get('practiceStatus'),actions=get('practiceActions');
    const consent=get('practiceConsent'),read=get('practiceRead'),stopButton=get('stopPractice');
    const meter=Array.from(get('practiceMeter').children);
    const ordinaryIntro=get('intro').textContent;
    let active=null,disposed=false,permission=null;
    const copy={
      single:['Tek komut','Single turn'],guided:['3 turlu prova','3-turn practice'],
      practiceTitle:['Bir konuyu üç adımda anlat','Explain a topic in three steps'],
      practiceInfo:['En çok 60 saniye. Önce mikrofonsuz izle veya ekrandaki cümleleri sırayla söyle.',
        'Up to 60 seconds. Watch a silent rehearsal or say the prompts in order.'],
      simulate:['Mikrofonsuz dene','Simulate without mic'],withMic:['Mikrofonla dene','Try with mic'],
      practiceWarning:['Tarayıcın sesi bir tanıma hizmetine gönderebilir. Özel bilgi söyleme. Ekrandaki ifadeler otomatik işlenir. Her yanıttan sonra mikrofon tekrar açılır. En fazla üç tur. Durdur veya Esc ile bitir.',
        'Your browser may send audio to a speech service. Avoid private information. The exercise processes the prompts automatically and reopens the mic after a reply. Up to three turns. Stop or press Esc to end.'],
      practiceReadLabel:['Yanıtları cihazdaki sesle oku','Read replies with a local voice'],
      cancelPractice:['Vazgeç','Cancel'],startPractice:['Onayla ve başlat','Agree and start'],
      stopPractice:['Durdur · Esc','Stop · Esc']
    };
    for(const [id,labels] of Object.entries(copy))get(id).textContent=t(...labels);
    get('practiceModes').setAttribute('aria-label',t('Konuşma biçimi','Conversation mode'));
    get('withMic').disabled=!speech.supported;
    read.checked=false;
    read.disabled=!(window.speechSynthesis&&window.SpeechSynthesisUtterance);
    const idle=speech.supported?t('Hazır · Mikrofon kapalı','Ready · Mic off'):
      t('Ses tanıma yok. Mikrofonsuz deneyebilirsin.','Recognition unavailable. Try the simulation.');
    const reasons={
      complete:t('3 / 3 · Prova tamamlandı.','3 / 3 · Practice complete.'),
      timeout:t('Süre doldu.','Time is up.'),
      stopped:t('Prova durdu.','Practice stopped.'),
      mismatch:t('Beklenen ifade duyulmadı. Prova durdu.','Unexpected phrase. Practice stopped.'),
      playback:t('Seslendirme kesildi.','Readout interrupted.'),
      'no-voice':t('Uygun yerel ses yok. Okumayı kapatıp tekrar dene.','No matching local voice. Try again without readout.'),
      error:t('Prova sonlandırıldı.','Practice ended.')
    };
    function clean(){
      if(permission)permission.removeEventListener('change',permissionChanged);
      permission=null;
      window.removeEventListener('offline',offline);
    }
    function finish(message){
      const moveFocus=document.activeElement===stopButton||consent.contains(document.activeElement);
      active=null;clean();
      stopButton.hidden=consent.hidden=true;actions.hidden=false;
      read.checked=false;
      status.textContent=message;
      if(moveFocus&&!document.hidden)get('simulate').focus();
    }
    function stop(){
      if(active)active.session.stop();
      else if(!consent.hidden)finish(idle);
    }
    function clear(){
      stop();log.replaceChildren();log.hidden=true;
      status.textContent=idle;
      for(const bar of meter)bar.className='';
    }
    function mode(guided){
      if(disposed||get('practice').hidden!==guided)return;
      clear();manual.stopAudio();
      get('single').setAttribute('aria-pressed',String(!guided));
      get('guided').setAttribute('aria-pressed',String(guided));
      get('manual').hidden=guided;get('practice').hidden=!guided;
      get('intro').textContent=guided?t('Güneş enerjisi hakkında kısa bir sunum. Örnek yanıtlar cihazda hazırlanır.',
        'A short talk about solar energy. Sample replies are prepared on this device.'):ordinaryIntro;
    }
    function offline(){active?.session.stop()}
    function permissionChanged(){
      if(permission&&permission.state!=='granted')active?.session.stop();
    }
    async function watchPermission(run){
      try{
        const result=await navigator.permissions.query({name:'microphone'});
        if(active!==run)return;
        permission=result;
        permission.addEventListener('change',permissionChanged);
        if(permission.state==='denied')permissionChanged();
      }catch{ /* Engines without a permission query still report recognition errors. */ }
    }
    function timed(ms,fn){
      let timer;
      return {start(){timer=setTimeout(fn,ms)},stop(){clearTimeout(timer)}};
    }
    function start(simulated){
      if(disposed||active||document.hidden||get('practice').hidden)return;
      if(simulated&&!consent.hidden)return;
      if(!simulated&&(consent.hidden||!speech.supported))return;
      const spoken=!simulated&&read.checked;
      consent.hidden=actions.hidden=true;stopButton.hidden=false;
      log.replaceChildren();log.hidden=true;
      const run={};
      let index=0;
      run.session=globalThis.JarvisVoiceSession.create({
        enabled:()=>active===run&&!disposed&&!document.hidden&&!get('practice').hidden,
        listen({ready,heard,fail}){
          if(simulated)return timed(1000,()=>heard(lesson[index].prompt));
          return speech.session(t('tr-TR','en-US'),ready,choices=>heard(choices[0]),fail,{waitForEnd:true});
        },
        answer(n,words){return lesson[n].matches(words)?lesson[n].reply:null},
        speak(text,events){
          if(spoken)return globalThis.JarvisChatVoice.reader(language,text,events);
          return timed(simulated?2600:1800,events.done);
        },
        change(state,n,text){
          if(active!==run)return;
          index=n;
          const prompt=lesson[n].prompt;
          const messages={
            opening:simulated?t('Mikrofonsuz · ','Simulation · ')+prompt:t('Mikrofon açılıyor…','Opening mic…'),
            listening:t('Dinliyorum · ','Listening · ')+prompt,
            speaking:spoken?t('Yanıt okunuyor','Reading reply'):t('Örnek yanıt · Mikrofon kapalı','Sample reply · Mic off'),
            pause:simulated?t('Sıradaki örnek','Next example'):t('Mikrofon yeniden açılacak','Mic will reopen')
          };
          if(!Object.hasOwn(messages,state)){
            const reason=Object.hasOwn(reasons,state)?reasons[state]:speech.explain(state,language);
            finish(reason+t(' Mikrofon kapalı.',' Mic off.'));
            return;
          }
          status.textContent=(n+1)+' / 3 · '+messages[state];
          meter.forEach((el,i)=>{el.className=i<=n?'filled':''});
          if(state==='speaking'){
            const entry=document.createElement('div'),label=document.createElement('strong');
            label.textContent=(n+1)+' · '+prompt;
            entry.append(label,document.createTextNode(text));
            log.prepend(entry);log.hidden=false;
          }
        }
      });
      active=run;stopButton.focus();
      if(!simulated){window.addEventListener('offline',offline);watchPermission(run)}
      run.session.start();
    }
    get('single').onclick=()=>mode(false);
    get('guided').onclick=()=>mode(true);
    get('simulate').onclick=()=>start(true);
    get('withMic').onclick=()=>{
      if(disposed||active||document.hidden||get('practice').hidden||!speech.supported)return;
      actions.hidden=true;consent.hidden=false;
      status.textContent=t('Onay bekleniyor · Mikrofon kapalı','Awaiting consent · Mic off');
      get('cancelPractice').focus();
    };
    get('cancelPractice').onclick=stop;
    get('startPractice').onclick=()=>start(false);
    stopButton.onclick=stop;
    clear();
    return {stop,clear,dispose(){clear();mode(false);disposed=true}};
  }
  globalThis.JarvisPractice=Object.freeze({mount});
})();
