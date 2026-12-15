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
    const timing=get('practiceTiming'),choice=get('timingChoice'),panel=get('timingReport');
    const preview=get('timingText'),notice=get('timingNotice');
    const retryBox=get('retryBox'),retryButton=get('retryTurn');
    let retry=null;
    const version='0.45.0';
    const meter=Array.from(get('practiceMeter').children);
    const ordinaryIntro=get('intro').textContent;
    let active=null,disposed=false,permission=null;
    const copy={
      single:['Tek komut','Single turn'],guided:['3 turlu prova','3-turn practice'],
      practiceTitle:['Bir konuyu üç adımda anlat','Explain a topic in three steps'],
      practiceInfo:['En çok 60 saniye. Önce mikrofonsuz izle veya ekrandaki cümleleri sırayla söyle.',
        'Up to 60 seconds. Watch a silent rehearsal or say the prompts in order.'],
      simulate:['Mikrofonsuz dene','Simulate without mic'],withMic:['Mikrofonla dene','Try with mic'],
      simulateBreak:['3. turda kesintiyi dene · Mikrofonsuz','Simulate a turn 3 interruption · No mic'],
      practiceWarning:['Tarayıcın sesi bir tanıma hizmetine gönderebilir. Özel bilgi söyleme. Ekrandaki ifadeler otomatik işlenir. Her yanıttan sonra mikrofon tekrar açılır. En fazla üç tur. Durdur veya Esc ile bitir.',
        'Your browser may send audio to a speech service. Avoid private information. The exercise processes the prompts automatically and reopens the mic after a reply. Up to three turns. Stop or press Esc to end.'],
      practiceReadLabel:['Yanıtları cihazdaki sesle oku','Read replies with a local voice'],
      cancelPractice:['Vazgeç','Cancel'],startPractice:['Onayla ve başlat','Agree and start'],
      timingLabel:['Bu prova için süreleri göster','Show timings for this run'],
      timingInfo:['Yalnızca aşamalar, süreler ve sonuç. Ses ve konuşma metni rapora girmez.',
        'Only stages, timings and outcome. No audio or transcript in the report.'],
      timingSummary:['Teknik raporu incele','Review technical report'],
      timingSave:['Raporu indir (.txt)','Download report (.txt)'],
      timingClear:['Raporu temizle','Clear report'],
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
      timeout:t('60 saniyelik prova sınırına ulaşıldı.','The 60-second practice limit was reached.'),
      'input-timeout':t('Tanıma 18 saniyede tamamlanmadı.','Recognition did not finish in 18 seconds.'),
      'permission-lost':t('Mikrofon izni artık geçerli değil.','Microphone access is no longer granted.'),
      offline:t('Bağlantı kesildi. Tek komut modunda yazabilirsin.','Connection lost. You can type in single-turn mode.'),
      hidden:t('Sekme gizlendiği için prova durdu.','Practice stopped because the tab was hidden.'),
      stopped:t('Prova durdu.','Practice stopped.'),
      mismatch:t('Beklenen ifade duyulmadı. Prova durdu.','Unexpected phrase. Practice stopped.'),
      playback:t('Seslendirme kesildi.','Readout interrupted.'),
      'no-voice':t('Uygun yerel ses yok. Okumayı kapatıp tekrar dene.','No matching local voice. Try again without readout.'),
      error:t('Prova sonlandırıldı.','Practice ended.')
    };
    // The private export string never comes from the editable DOM or a recognition result.
    let exportText='';
    function clearReport(){
      exportText=preview.value=notice.textContent='';
      for(const id of ['timingTitle','timingResult','timingHint'])get(id).textContent='';
      panel.hidden=true;get('timingDetails').open=false;
    }
    function showReport(run){
      const result=run.session.report();
      if(!result)return;
      const {turn,phase,reason,steps,completed,ms}=result;
      const kind=run.simulated?t('Simülasyon','Simulation'):t('Mikrofon denemesi','Mic practice');
      const phases={
        opening:run.simulated?t('Örnek hazırlanıyor','Preparing example'):t('Mikrofon açılışı','Mic startup'),
        listening:t('Dinleme','Listening'),closing:t('Tanımanın kapanışı','Recognition shutdown'),
        speaking:run.spoken?t('Yerel seslendirme','Local readout'):t('Ekranda yanıt','On-screen reply'),
        pause:t('Tur arası','Between turns')
      };
      const resumed=result.from>0;
      get('timingTitle').textContent=kind+(resumed?t(' · Devam',' · Retry'):'')+' · '+completed+'/3 '+t('tur tamamlandı','turns finished');
      const last=t('Son aşama','Last stage')+' · '+turn+' / 3 · '+phases[phase];
      const seconds=(ms/1000).toLocaleString(t('tr-TR','en-US'),{maximumFractionDigits:1});
      get('timingResult').textContent=last+' · '+seconds+
        (resumed?t(' sn devam süresi',' s in retry'):t(' sn toplam',' s total'));
      let hint=t('Bu rapor yalnızca bu sayfada. Yeni deneme başlatınca silinir.',
        'This report stays on this page until you start another run.');
      if(run.simulated)hint=t('Yapay süreler kullanıldı. Mikrofon ve hoparlör denenmedi.',
        'Timing is simulated. No microphone or speaker was tested.');
      else if(reason==='input-timeout'&&phase==='closing')hint=t(
        'Sonuç geldi ancak tarayıcı kapanış bildirmedi. Yanıt başlamadı.',
        'A result arrived but the browser did not signal the end. No reply started.');
      else if(reason==='input-timeout'&&phase==='opening')hint=t(
        'Dinleme başlangıcı bildirilmedi. Site iznini kontrol et veya tek komut moduna dön.',
        'No listening start was reported. Check site permissions or switch to single-turn mode.');
      else if(reason==='timeout'&&phase==='speaking'&&run.spoken)hint=t(
        'Süre bittiğinde okuma tamamlanmamıştı. Okumayı kapatarak karşılaştırabilirsin.',
        'Readout was unfinished at the deadline. Compare with readout off.');
      if(resumed)hint=t('Süreler yalnızca devam bölümüne ait. Önceden biten tur sayısı ',
        'Times cover the retry only. Previously finished turns ')+result.from+'. '+hint;
      get('timingHint').textContent=hint;
      exportText=[
        'Jarvis Community v'+version+' | voice practice',
        'mode='+(run.simulated?'simulation':'microphone')+' | language='+t('tr','en')+' | readout='+(run.spoken?'local':'off'),
        ...(resumed?['retry_from='+(result.from+1)+' | completed_before='+result.from+' | timing=segment']:[]),
        'completed='+completed+'/3 | turn='+turn+' | phase='+phase,
        'result='+reason+' | elapsed_ms='+ms,
        ...steps.map(step=>'turn='+step.turn+' | ms='+step.ms+' | '+step.phase)
      ].join('\n');
      preview.value=exportText;panel.hidden=false;
    }
    get('timingClear').onclick=()=>{clearReport();timing.focus()};
    get('timingSave').onclick=()=>{
      if(disposed||active||panel.hidden||!exportText||document.hidden)return;
      try{
        const link=document.createElement('a');
        link.download='Jarvis-Community-Practice-v'+version+'.txt';
        const url=URL.createObjectURL(new Blob([exportText],{type:'text/plain;charset=utf-8'}));
        try{link.href=url;link.click()}finally{setTimeout(()=>URL.revokeObjectURL(url),30000)}
        notice.textContent=t('İndirme istendi. Rapor paylaşılmadı.','Download requested. Nothing sent.');
      }catch{
        notice.textContent=t('İndirme başlatılamadı. Metni seçip kopyalayabilirsin.',
          'Download unavailable. Select and copy the text.');
      }
    };
    function clean(){
      if(permission)permission.removeEventListener('change',permissionChanged);
      permission=null;
      window.removeEventListener('offline',offline);
    }
    function dropRetry(){
      if(retry){
        retry.ticket.cancel();
        clearTimeout(retry.timer);
        retry=null;
      }
      if(document.activeElement===retryButton&&!document.hidden&&!actions.hidden)get('simulate').focus();
      retryBox.hidden=true;
      get('retryInfo').textContent=retryButton.textContent='';
      clean();
    }
    function expire(offer){
      if(retry!==offer)return;
      dropRetry();
      finish(reasons.timeout+t(' Mikrofon kapalı.',' Mic off.'));
    }
    function offerRetry(run){
      const ticket=run.session.retry();
      if(!ticket||disposed||document.hidden||!ticket.remaining())return;
      const offer={ticket,simulated:run.simulated};
      retry=offer;
      offer.timer=setTimeout(()=>expire(offer),ticket.remaining());
      const n=ticket.turn+1;
      retryButton.textContent=run.simulated?t('Simülasyonu '+n+'. turdan sürdür','Resume simulation at turn '+n):
        t(n+'. turu yeniden dene','Retry turn '+n);
      get('retryInfo').textContent=t('Sıradaki ifade “','Next prompt “')+lesson[ticket.turn].prompt+
        t('”. İlk 60 saniye içinde bir kez devam edebilirsin.','”. One retry within the original 60 seconds.')+
        (run.simulated?t(' Mikrofon kullanılmaz.',' No mic.') :
          t(' Mikrofon için yeniden onay gerekir.',' Fresh mic consent required.'));
      meter.forEach((el,i)=>{el.className=i<ticket.turn?'filled':''});
      retryBox.hidden=false;
    }
    function finish(message){
      const moveFocus=document.activeElement===stopButton||consent.contains(document.activeElement);
      active=null;if(!retry)clean();
      stopButton.hidden=consent.hidden=true;actions.hidden=false;
      read.checked=timing.checked=false;choice.hidden=false;
      status.textContent=message;
      if(moveFocus&&!document.hidden)(retry?retryButton:get('simulate')).focus();
    }
    function stop(reason){
      if(active)active.session.stop(reason);
      else if(retry||!consent.hidden){
        dropRetry();
        finish(Object.hasOwn(reasons,reason)?reasons[reason]:idle);
      }
    }
    function clear(){
      stop();dropRetry();clearReport();timing.checked=false;choice.hidden=false;
      log.replaceChildren();log.hidden=true;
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
    function offline(){stop('offline')}
    function permissionChanged(){
      if(permission&&permission.state!=='granted')stop('permission-lost');
    }
    async function watchPermission(run){
      try{
        const result=await navigator.permissions.query({name:'microphone'});
        if(active!==run&&(!retry||retry.ticket!==run.session.retry()))return;
        permission=result;
        permission.addEventListener('change',permissionChanged);
        if(permission.state==='denied')permissionChanged();
      }catch{ /* Engines without a permission query still report recognition errors. */ }
    }
    function timed(ms,fn){
      let timer;
      return {start(){timer=setTimeout(fn,ms)},stop(){clearTimeout(timer)}};
    }
    function start(simulated,offer=null,interrupt=false){
      if(disposed||active||document.hidden||get('practice').hidden)return;
      if(simulated&&!consent.hidden)return;
      if(!simulated&&(consent.hidden||!speech.supported))return;
      if(offer&&(retry!==offer||offer.simulated!==simulated))return;
      if(offer&&!offer.ticket.remaining()){expire(offer);return}
      const spoken=!simulated&&read.checked;
      clearReport();choice.hidden=consent.hidden=actions.hidden=true;stopButton.hidden=false;
      if(!offer){log.replaceChildren();log.hidden=true}
      const run={simulated,spoken};
      let index=0;
      const create=offer?offer.ticket.create:globalThis.JarvisVoiceSession.create;
      run.session=create({
        diagnostics:timing.checked,
        enabled:()=>active===run&&!disposed&&!document.hidden&&!get('practice').hidden,
        listen({ready,heard,fail,pending}){
          if(simulated)return timed(1000,()=>{
            if(interrupt&&index===2)fail('no-speech');
            else heard(lesson[index].prompt);
          });
          return speech.session(t('tr-TR','en-US'),ready,choices=>heard(choices[0]),fail,{waitForEnd:true,onPending:pending});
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
            closing:t('Sonuç geldi · Tanıma kapanıyor…','Result received · Waiting for recognition to end…'),
            speaking:spoken?t('Yanıt okunuyor','Reading reply'):t('Örnek yanıt · Mikrofon kapalı','Sample reply · Mic off'),
            pause:simulated?t('Sıradaki örnek','Next example'):t('Mikrofon yeniden açılacak','Mic will reopen')
          };
          if(!Object.hasOwn(messages,state)){
            const reason=Object.hasOwn(reasons,state)?reasons[state]:speech.explain(state,language);
            offerRetry(run);
            const summary=simulated&&interrupt&&state==='no-speech'?
              t('Örnek kesinti · İki tur tamamlandı.','Simulated interruption · Two turns complete.'):reason;
            finish(summary+t(' Mikrofon kapalı.',' Mic off.'));
            showReport(run);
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
      if(!run.session){expire(offer);return}
      dropRetry();
      active=run;stopButton.focus();
      if(!simulated){window.addEventListener('offline',offline);watchPermission(run)}
      run.session.start();
    }
    get('single').onclick=()=>mode(false);
    get('guided').onclick=()=>mode(true);
    get('simulate').onclick=()=>start(true);
    get('simulateBreak').onclick=()=>start(true,null,true);
    function requestMic(offer=null){
      if(disposed||active||document.hidden||get('practice').hidden||!speech.supported||!consent.hidden)return;
      if(offer){
        if(offer!==retry||offer.simulated)return;
        if(!offer.ticket.remaining()){expire(offer);return}
        retryBox.hidden=true;
      }else dropRetry();
      read.checked=false;
      get('practiceWarning').textContent=t(...copy.practiceWarning)+(offer?
        t(' Önceki yanıtlar korunur. Süre yeniden başlamaz.',' Earlier replies stay. The timer does not restart.'):'');
      get('startPractice').textContent=offer?t('Onayla ve sürdür','Agree and resume'):t(...copy.startPractice);
      clearReport();choice.hidden=actions.hidden=true;consent.hidden=false;
      status.textContent=t('Onay bekleniyor · Mikrofon kapalı','Awaiting consent · Mic off');
      get('cancelPractice').focus();
    }
    retryButton.onclick=()=>{
      if(!retry||retryBox.hidden)return;
      if(retry.simulated)start(true,retry);
      else requestMic(retry);
    };
    get('withMic').onclick=()=>requestMic();
    get('cancelPractice').onclick=()=>stop();
    get('startPractice').onclick=()=>start(false,retry);
    stopButton.onclick=stop;
    clear();
    return {stop,clear,dispose(){clear();mode(false);disposed=true}};
  }
  globalThis.JarvisPractice=Object.freeze({mount});
})();
