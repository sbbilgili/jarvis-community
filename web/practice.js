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
    const typeInstead=get('typeInstead'),writing=get('writing'),words=get('typedWords');
    const voiceButton=get('resumeVoice'),hintText=get('writingHint');
    const writeButton=get('writeInstead'),proceed=get('continueTurn');
    const clock=get('turnTime'),writingClock=get('writingTime');
    const wait=get('waitForChoice'),turnChoice=get('turnChoice');
    const typingHint=t('Enter ile gönder. Yalnızca bu örneğin ifadesi kabul edilir.',
      'Press Enter to submit. Only the current example is accepted.');
    let retry=null;
    const version='0.57.0-rc.63';
    const meter=Array.from(get('practiceMeter').children);
    const ordinaryIntro=get('intro').textContent;
    let active=null,disposed=false,permission=null;
    const copy={
      single:['Tek komut','Single turn'],guided:['3 turlu prova','3-turn practice'],
      practiceTitle:['Bir konuyu üç adımda anlat','Explain a topic in three steps'],
      practiceInfo:['En çok 60 saniye. Ekrandaki ifadeleri sırayla yaz, mikrofonsuz izle veya sesli söyle.',
        'Up to 60 seconds. Type the prompts, watch a silent rehearsal or say them in order.'],
      startTyping:['Yazıyla başla','Start typing'],
      simulate:['Mikrofonsuz dene','Simulate without mic'],withMic:['Mikrofonla dene','Try with mic'],
      simulateDenial:['1. turda izin reddini dene · Mikrofonsuz','Simulate permission denial on turn 1 · No mic'],
      simulateBreak:['3. turda kesintiyi dene · Mikrofonsuz','Simulate a turn 3 interruption · No mic'],
      simulateLoss:['2. turda izin kaybını dene · Mikrofonsuz','Simulate lost permission on turn 2 · No mic'],
      simulateOffline:['2. turda bağlantı kesintisini dene · Mikrofonsuz','Simulate connection loss on turn 2 · No mic'],
      simulateOutput:['2. yanıtta ses kesintisini dene · Mikrofonsuz','Simulate readout loss on reply 2 · No mic'],
      readoutSummary:['Ses beklemesini dene · Mikrofonsuz','Test readout delays · No mic'],
      readoutInstructions:[
        'Süreleri açıp bir örnek seç. İlk yanıt göründüğünde yazıya geç veya iki saniye sonra Durdur’a bas. Ses çalınmaz.',
        'Choose a silent example. Switch to typing at the first reply or enable timings before starting and stop after two seconds.'],
      simulateNoStart:['Başlangıç bildirimi yok','No start event'],
      simulateNoEnd:['Bitiş bildirimi yok','No end event'],
      writeInstead:['Okumayı bırak ve yaz','Stop reading and type'],
      typeInstead:['Yazıyla devam et','Continue by typing'],
      sendWords:['Yanıtı göster','Show reply'],
      resumeVoice:['Mikrofonla sürdür','Resume with mic'],
      practiceWarning:['Tarayıcın sesi bir tanıma hizmetine gönderebilir. Özel bilgi söyleme. Ekrandaki ifadeler otomatik işlenir. Her yanıttan sonra mikrofon tekrar açılır. En fazla üç tur. Durdur veya Esc ile bitir.',
        'Your browser may send audio to a speech service. Avoid private information. The exercise processes the prompts automatically and reopens the mic after a reply. Up to three turns. Stop or press Esc to end.'],
      practiceReadLabel:['Yanıtları cihazdaki sesle oku','Read replies with a local voice'],
      cancelPractice:['Vazgeç','Cancel'],startPractice:['Onayla ve başlat','Agree and start'],
      turnLabel:['Her yanıttan sonra seçimimi bekle','Wait for my choice after each reply'],
      turnInfo:['Sonraki tura sesle veya yazıyla geç. Bekleme süresi 60 saniyeye dahildir.',
        'Choose voice or typing for the next turn. Waiting counts toward the 60 seconds.'],
      waitWarning:['Tarayıcın sesi bir tanıma hizmetine gönderebilir. Özel bilgi söyleme. İlk dinleme onayla başlar. Sonraki turlarda mikrofon yalnızca sen seçersen açılır. 3 tur, toplam 60 saniye. Durdur veya Esc ile bitir.',
        'Your browser may send audio to a speech service. Avoid private information. Confirm to start listening. Later turns require a separate mic choice. Three turns within 60 seconds. Stop or press Esc to end.'],
      timingLabel:['Bu prova için süreleri göster','Show timings for this run'],
      timingInfo:['Yalnızca aşamalar, süreler ve sonuç. Ses ve konuşma metni rapora girmez.',
        'Only stages, timings and outcome. No audio or transcript in the report.'],
      timingSummary:['Teknik raporu incele','Review technical report'],
      timingSave:['Raporu indir (.txt)','Download report (.txt)'],
      timingClear:['Raporu temizle','Clear report'],
      stopPractice:['Durdur · Esc','Stop · Esc']
    };
    if(!speech.supported){
      copy.practiceInfo=['Üç ifadeyi sırayla yaz veya örneği izle. Yazılı prova için 60 saniyen var.',
        'Type the three prompts in order or watch the example. You have 60 seconds to type.'];
      get('startTyping').setAttribute('aria-describedby','practiceInfo');
    }
    actions.setAttribute('data-primary',speech.supported?'simulate':'typing');
    for(const [id,labels] of Object.entries(copy))if(id!=='waitWarning')get(id).textContent=t(...labels);
    get('practiceModes').setAttribute('aria-label',t('Konuşma biçimi','Conversation mode'));
    const audio=globalThis.JarvisChatVoice;
    const retryStop=get('retryStop');
    retryStop.textContent=t('Durdurmayı yeniden dene','Retry stopping');
    function syncStop(){
      const pending=!!audio?.stopPending;
      get('withMic').disabled=pending||!speech.supported;
      retryStop.hidden=!pending||!!active;
      if(pending&&!active)status.textContent=t('Okuma durdurulamadı. Mikrofon kapalı.',
        'Could not stop readout. Mic off.');
    }
    retryStop.onclick=()=>{
      if(disposed||active||document.hidden||get('practice').hidden||retryStop.hidden)return;
      if(audio.retryStop()){
        status.textContent=t('Durdurma isteği iletildi. Mikrofon kapalı.','Stop requested. Mic off.');
        get('simulate').focus();
      }
      syncStop();
    };
    read.checked=false;
    read.disabled=!(window.speechSynthesis&&window.SpeechSynthesisUtterance);
    const idle=speech.supported?t('Hazır · Mikrofon kapalı','Ready · Mic off'):
      t('Bu tarayıcıda ses tanıma yok. “Yazıyla başla” seçeneğini kullan.',
        'Speech recognition is unavailable in this browser. Choose “Start typing”.');
    const reasons={
      complete:t('3 / 3 · Prova tamamlandı.','3 / 3 · Practice complete.'),
      timeout:t('60 saniyelik prova sınırına ulaşıldı.','The 60-second practice limit was reached.'),
      'input-timeout':t('Tanıma 18 saniyede tamamlanmadı.','Recognition did not finish in 18 seconds.'),
      'permission-lost':t('Mikrofon izni artık geçerli değil.','Microphone access is no longer granted.'),
      offline:t('Bağlantı kesildi. Tek komut modunda yazabilirsin.','Connection lost. You can type in single-turn mode.'),
      hidden:t('Sekme gizlendiği için prova durdu.','Practice stopped because the tab was hidden.'),
      stopped:t('Prova durdu.','Practice stopped.'),
      mismatch:t('Beklenen ifade duyulmadı. Prova durdu.','Unexpected phrase. Practice stopped.'),
      'cancel-failed':t('Ses iptali istenemedi. Prova kapandı. Ses çıkışını kontrol et.',
        'Could not request cancellation. Practice ended. Check audio output.'),
      playback:t('Seslendirme kesildi.','Readout interrupted.'),
      'no-voice':t('Uygun yerel ses yok.','No matching local voice.'),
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
      const waiting=(run.spoken||run.readoutExample)&&Object.hasOwn(result,'readoutStart');
      const reported=result.readoutStart!=null;
      const kind=run.typing?t('Yazılı prova','Typed practice'):run.simulated?t('Simülasyon','Simulation'):t('Mikrofon denemesi','Mic practice');
      const phases={
        typing:t('Yazılı giriş','Typing'),written:t('Yazılı yanıt','Written reply'),
        opening:run.simulated?t('Örnek hazırlanıyor','Preparing example'):t('Mikrofon açılışı','Mic startup'),
        listening:t('Dinleme','Listening'),closing:t('Tanımanın kapanışı','Recognition shutdown'),
        speaking:run.readoutExample?t('Örnek seslendirme','Simulated readout'):run.spoken?t('Yerel seslendirme','Local readout'):t('Ekranda yanıt','On-screen reply'),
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
      if(run.typing)hint=t('Yazılan ifade rapora eklenmedi. Mikrofon kullanılmadı.',
        'Typed input is excluded. No mic was used.');
      else if(run.simulated)hint=t('Yapay süreler kullanıldı. Mikrofon ve hoparlör denenmedi.',
        'Timing is simulated. No microphone or speaker was tested.');
      else if(reason==='input-timeout'&&phase==='closing')hint=t(
        'Sonuç geldi ancak tarayıcı kapanış bildirmedi. Yanıt başlamadı.',
        'A result arrived but the browser did not signal the end. No reply started.');
      else if(reason==='input-timeout'&&phase==='opening')hint=t(
        'Dinleme başlangıcı bildirilmedi. Site iznini kontrol et veya tek komut moduna dön.',
        'No listening start was reported. Check site permissions or switch to single-turn mode.');
      if(waiting){
        const signal=reported?t('Okuma başlangıcı bildirildi, bitişi bildirilmedi.',
          'A readout start was reported but no end was received.'):
          t('Okuma başlangıcı bildirilmedi.','No readout start was reported.');
        hint=signal+(run.simulated?t(' Bu sessiz bir örnek.',' This is a silent example.'):
          t(' Bu bilgi sesin duyulduğunu göstermez. Okuma kapalıyken tekrar deneyebilirsin.',
            'This does not establish audibility. Try again with readout off.'));
      }
      if(result.retained)hint=t('Ekranda kalan yanıt sayısı ','Replies kept on screen ')+result.retained+
        t('. Kesilen okuma tamamlanmış sayılmadı.','. Interrupted readout was not counted as finished.')+
        (run.simulated?t(' Mikrofon ve hoparlör kullanılmadı.',' No microphone or speaker was used.'):'');
      if(result.keyboardAfterPause)hint=t('Okuma bitti. Kalan turlar yazıyla devam etti. ',
        'Readout finished. Switched to typing between turns. ')+hint;
      if(result.skippedReadout)hint=t(
        result.skippedReadout+'. yanıt ekranda kabul edildi. Kalan turlar yalnızca yazılı. ',
        'Reply '+result.skippedReadout+' was accepted on screen. Remaining turns are text only. ')+hint;
      if(resumed)hint=t('Süreler yalnızca devam bölümüne ait. Önceden biten tur sayısı ',
        'Times cover the retry only. Previously finished turns ')+result.from+'. '+hint;
      get('timingHint').textContent=hint;
      exportText=[
        'Jarvis Community v'+version+' | voice practice',
        'mode='+(run.typing?'keyboard':run.simulated?'simulation':'microphone')+' | language='+t('tr','en')+' | readout='+(run.spoken?'local':'off'),
        ...(run.wait?['turn_control=manual']:[]),
        ...(resumed?['retry_from='+(result.from+1)+' | completed_before='+result.from+' | timing=segment']:[]),
        'completed='+completed+'/3 | turn='+turn+' | phase='+phase,
        'result='+reason+' | elapsed_ms='+ms,
        ...(waiting?['readout_start='+(reported?'reported':'unreported')+
          (reported?' | start_elapsed_ms='+result.readoutStart:'')]:[]),
        ...(result.skippedReadout?['readout_skipped='+result.skippedReadout+
          ' | keyboard_from='+(result.skippedReadout+1)]:[]),
        ...(result.keyboardAfterPause?['after_pause=true | keyboard_from='+(result.keyboardAfterPause+1)]:[]),
        ...(result.retained?['retained_text='+result.retained+'/3']:[]),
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
    const retryClock=get('retryTime');
    function hideRetryClock(){
      if(retry){clearTimeout(retry.tick);retry.refresh=null}
      retryClock.hidden=true;retryClock.textContent='';
    }
    function showRetryClock(offer){
      countdown(offer,retryClock,()=>retry===offer&&!retryBox.hidden&&!document.hidden&&!disposed,
        ()=>offer.ticket.remaining());
    }
    function dropRetry(){
      if(retry?.ticket.turn===0&&document.activeElement===typeInstead&&!document.hidden&&!stopButton.hidden)
        stopButton.focus();
      hideRetryClock();
      if(retry){
        retry.ticket.cancel();
        clearTimeout(retry.timer);
        retry=null;
      }
      if((document.activeElement===retryButton||document.activeElement===typeInstead)&&!document.hidden&&!actions.hidden)get('simulate').focus();
      retryBox.hidden=typeInstead.hidden=retryButton.hidden=true;
      get('retryInfo').textContent=retryButton.textContent='';
      clean();
    }
    function expire(offer){
      if(retry!==offer)return;
      dropRetry();
      finish(reasons.timeout+t(' Mikrofon kapalı.',' Mic off.'));
    }
    function offerRetry(run,reason){
      const voice=run.session.retry(),keyboard=run.session.keyboard();
      const ticket=voice||keyboard;
      if(!ticket||disposed||document.hidden||!ticket.remaining())return;
      const offer={ticket,voice,keyboard,keyboardOnly:ticket.turn===0,wait:run.wait,simulated:run.simulated,offline:reason==='offline'};
      retryButton.hidden=!voice;
      typeInstead.hidden=!keyboard;
      retry=offer;
      offer.timer=setTimeout(()=>expire(offer),ticket.remaining());
      const n=ticket.turn+1;
      retryButton.textContent=run.simulated?t('Simülasyonu '+n+'. turdan sürdür','Resume simulation at turn '+n):
        t(n+'. turu yeniden dene','Retry turn '+n);
      get('retryInfo').textContent=t('Sıradaki ifade “','Next prompt “')+lesson[ticket.turn].prompt+
        t('”. İlk 60 saniye içinde bir kez devam edebilirsin.','”. One retry within the original 60 seconds.')+
        (run.simulated||!voice?t(' Yazarken mikrofon kapalı.',' Mic off while typing.') :
          t(' Mikrofon için yeniden onay gerekir.',' Fresh mic consent required.'));
      meter.forEach((el,i)=>{el.className=i<ticket.turn?'filled':''});
      retryBox.hidden=false;showRetryClock(offer);
    }
    let stopConnectionWatch;
    function closeWriter(){
      stopConnectionWatch?.();stopConnectionWatch=null;
      writing.hidden=true;
      words.value=hintText.textContent='';
      voiceButton.disabled=false;
      voiceButton.onclick=get('sendWords').onclick=words.onkeydown=words.oninput=null;
    }
    function finish(message,launcher='simulate'){
      const moveFocus=document.activeElement===stopButton||consent.contains(document.activeElement)||
        writing.contains(document.activeElement);
      closeWriter();
      active=null;if(!retry?.voice)clean();
      const firstDenial=retry?.ticket.turn===0;
      consent.hidden=true;stopButton.hidden=!firstDenial;actions.hidden=firstDenial;
      read.checked=timing.checked=false;choice.hidden=turnChoice.hidden=firstDenial;wait.checked=false;
      status.textContent=message;syncStop();
      if(moveFocus&&!document.hidden)(retry?(retry.voice?retryButton:typeInstead):get(launcher)).focus();
    }
    function stop(reason){
      if(active)active.session.stop(reason);
      else if(retry||!consent.hidden){
        dropRetry();
        finish(Object.hasOwn(reasons,reason)?reasons[reason]:idle);
      }
    }
    function clear(){
      stop();dropRetry();closeWriter();clearReport();timing.checked=false;choice.hidden=turnChoice.hidden=false;wait.checked=false;
      log.replaceChildren();log.hidden=true;
      status.textContent=idle;syncStop();
      for(const bar of meter)bar.className='';
    }
    function mode(guided){
      if(disposed||get('practice').hidden!==guided)return;
      clear();manual.stopAudio();syncStop();
      get('single').setAttribute('aria-pressed',String(!guided));
      get('guided').setAttribute('aria-pressed',String(guided));
      get('manual').hidden=guided;get('practice').hidden=!guided;
      if(guided&&!speech.supported&&!document.hidden&&!audio?.stopPending)get('startTyping').focus();
      get('intro').textContent=guided?t('Güneş enerjisi hakkında kısa bir sunum. Örnek yanıtlar cihazda hazırlanır.',
        'A short talk about solar energy. Sample replies are prepared on this device.'):ordinaryIntro;
    }
    function loseReturn(reason){
      const offer=retry;
      if(!offer?.grant||consent.hidden||disposed||document.hidden||get('practice').hidden){
        stop(reason);return;
      }
      const keyboard=offer.ticket.onlyTyping();
      if(!keyboard){expire(offer);return}
      // Retire the consent UI before displaying a single text-only choice.
      clean();
      offer.ticket=offer.keyboard=keyboard;
      offer.voice=offer.grant=null;
      offer.keyboardOnly=true;
      retryButton.hidden=true;
      retryBox.hidden=typeInstead.hidden=false;showRetryClock(offer);
      get('retryInfo').textContent=t('Sıradaki ifade “','Next prompt “')+lesson[offer.ticket.turn].prompt+
        t('”. Yalnız yazıyla devam edebilirsin. Süre yeniden başlamaz.',
          '”. Keyboard only. The timer does not restart.');
      finish(reason==='offline'?t('Bağlantı kesildi. Mikrofon kapalı.','Connection lost. Mic off.'):
        t('İzin değişti. Mikrofon kapalı.','Permission changed. Mic off.'));
      stopButton.hidden=false;
    }
    function offline(){loseReturn('offline')}
    function permissionChanged(){
      if(permission&&permission.state!=='granted')loseReturn('permission-lost');
    }
    async function watchPermission(run){
      try{
        const result=await navigator.permissions.query({name:'microphone'});
        if(run.keyboardOnly||(active!==run&&(!retry||retry.ticket!==run.session.retry())))return;
        permission=result;
        permission.addEventListener('change',permissionChanged);
        if(permission.state==='denied')permissionChanged();
      }catch{ /* Engines without a permission query still report recognition errors. */ }
    }
    function timed(ms,fn){
      let timer;
      return {start(){timer=setTimeout(fn,ms)},stop(){clearTimeout(timer)}};
    }
    // All views use the original deadline, including after a delayed wake.
    function countdown(run,display,current,remaining=()=>run.session.checkDeadline()){
      function refresh(){
        if(run.refresh!==refresh||!current())return;
        clearTimeout(run.tick);
        const ms=remaining();
        if(!ms)return;
        const seconds=Math.ceil(ms/1000);
        display.textContent=t('Kalan süre · '+seconds+' sn','Time left · '+seconds+' s');
        display.hidden=false;
        run.tick=setTimeout(refresh,ms%1000||1000);
      }
      run.refresh=refresh;
      refresh();
    }
    function showWriter(run,index){
      stopConnectionWatch?.();stopConnectionWatch=null;
      writing.hidden=false;
      words.value='';
      get('writingLabel').textContent=t('Şunu yaz → ','Type this → ')+lesson[index].prompt;
      hintText.textContent=typingHint;
      voiceButton.hidden=run.keyboardOnly||run.simulated||!speech.supported;
      voiceButton.disabled=false;
      // Bind each action to the displayed turn. A stale permission result must
      // not replace a correction, a later prompt or a different user decision.
      let check=0;
      const current=()=>active===run&&run.index===index&&!disposed&&!document.hidden;
      countdown(run,writingClock,current);
      // A disconnect retires an outstanding permission check. The next
      // connection notification never authorizes a query, a mic or a reply.
      const offlineHint=t('Bağlantı kesildi. Mikrofon kapalı. Yazıyla devam edebilirsin.',
        'Offline. Mic off. You can keep typing.');
      let correction='';
      function showHint(status){
        hintText.textContent=[status,correction].filter(Boolean).join(' ');
      }
      function disconnect(){
        if(!current())return;
        check++;run.disconnected=true;
        showHint(offlineHint);
        voiceButton.disabled=true;
      }
      function reconnect(){
        if(!current()||!run.disconnected)return;
        run.disconnected=false;
        voiceButton.disabled=false;
        showHint(t('Bağlantı geri geldi. Mikrofon kapalı. Ses için yeniden seç.',
          'Back online. Mic off. Select it again to use voice.'));
      }
      if(!voiceButton.hidden){
        window.addEventListener('offline',disconnect);
        window.addEventListener('online',reconnect);
        stopConnectionWatch=()=>{
          window.removeEventListener('offline',disconnect);
          window.removeEventListener('online',reconnect);
        };
        if(run.disconnected)disconnect();
      }
      function submit(){
        if(!current())return;
        check++;voiceButton.disabled=!!run.disconnected;
        if(!run.session.submit(index,words.value)&&current()){
          correction=t('İfade eşleşmedi. Yukarıdaki ifadeyi yaz.',
            'No match. Type the phrase shown above.');
          showHint(run.disconnected?offlineHint:'');
          words.focus();
        }
      }
      words.oninput=()=>{
        // The same field is reused when a new practice starts after a tab switch.
        if(!current())return;
        check++;voiceButton.disabled=!!run.disconnected;
        correction='';
        showHint(run.disconnected?offlineHint:typingHint);
      };
      words.onkeydown=event=>{
        // Some IMEs report 229 on the final keydown after isComposing clears.
        if(!current()||event.key!=='Enter'||event.isComposing||event.keyCode===229||event.repeat)return;
        event.preventDefault();
        submit();
      };
      get('sendWords').onclick=submit;
      voiceButton.onclick=async()=>{
        if(!current()||run.keyboardOnly||run.simulated||run.disconnected||voiceButton.disabled)return;
        if(words.value){
          hintText.textContent=t('Önce yazdığını gönder veya temizle.','Submit or clear your text first.');
          words.focus();return;
        }
        // onLine is only a hint. A change during this request invalidates
        // it even if the offline event has not reached the page yet.
        const online=navigator.onLine;
        const id=++check;
        voiceButton.disabled=true;
        let grant;
        try{grant=await navigator.permissions.query({name:'microphone'})}catch{/* Keep typing. */}
        // Permission can settle before wake timers, even after an edit.
        // Expire only the active turn before processing any outcome.
        if(!current()||!run.session.checkDeadline()||id!==check)return;
        if(online===true&&navigator.onLine===false){disconnect();return}
        voiceButton.disabled=false;
        if(words.value)return;
        if(grant?.state!=='granted'||typeof grant.addEventListener!=='function'||typeof grant.removeEventListener!=='function'){
          hintText.textContent=t('İzin doğrulanamadı. Yazıyla devam edebilirsin.',
            'Access could not be verified. You can keep typing.');
          return;
        }
        const ticket=run.session.requestVoice(index);
        if(!ticket)return;
        const offer={ticket,voice:ticket,wait:run.wait,simulated:false,grant,online:navigator.onLine};
        retry=offer;
        offer.timer=setTimeout(()=>expire(offer),ticket.remaining());
        permission=grant;permission.addEventListener('change',permissionChanged);
        window.addEventListener('offline',offline);
        requestMic(offer);
      };
      words.focus();
    }
    function start({simulated=false,offer=null,interrupt=null,typing=false,manualTurns=!!(offer?.wait||wait.checked)}={}){
      if(disposed||active||document.hidden||get('practice').hidden)return;
      if(!typing&&!simulated&&audio?.stopPending)return;
      const direct=typing&&!offer;
      if(!offer&&retry?.ticket.turn===0)return;
      if(direct&&actions.hidden)return;
      if(typing&&offer&&(!offer.keyboard||retryBox.hidden))return;
      if((simulated||typing)&&!consent.hidden)return;
      if(!simulated&&!typing&&(consent.hidden||!speech.supported))return;
      if(offer&&!typing&&!offer.voice)return;
      if(offer&&(retry!==offer||offer.simulated!==simulated))return;
      if(offer?.grant&&offer.grant.state!=='granted'){loseReturn('permission-lost');return}
      if(offer?.grant&&offer.online===true&&navigator.onLine===false){loseReturn('offline');return}
      if(offer&&!offer.ticket.remaining()){expire(offer);return}
      const spoken=!typing&&!simulated&&read.checked;
      clearReport();turnChoice.hidden=choice.hidden=consent.hidden=actions.hidden=true;stopButton.hidden=false;
      if(!offer){log.replaceChildren();log.hidden=true}
      get('readoutExamples').open=false;
      const readoutExample=simulated&&(interrupt==='no-start'||interrupt==='no-end');
      const run={online:globalThis.navigator?.onLine,simulated,spoken,typing,readoutExample,wait:manualTurns,keyboardOnly:direct||!!offer?.keyboardOnly,
        disconnected:typing&&!simulated&&offer?.offline&&navigator.onLine===false};
      let index=0;
      const sessions=globalThis.JarvisVoiceSession;
      const create=offer?(typing?offer.keyboard.create:offer.voice.create):
        direct?sessions.createKeyboard:sessions.create;
      run.session=create({
        diagnostics:timing.checked,waitForChoice:run.wait,
        enabled:()=>active===run&&!disposed&&!document.hidden&&!get('practice').hidden,
        listen({ready,heard,fail,pending}){
          if(simulated)return timed(1000,()=>{
            if(interrupt==='denial'&&index===0)return fail('not-allowed');
            if(interrupt==='offline'&&index===1){
              pending();
              run.session.stop('offline');
              return;
            }
            if(interrupt==='loss'&&index===1)run.session.stop('permission-lost');
            else if(interrupt==='miss'&&index===2)fail('no-speech');
            else heard(lesson[index].prompt);
          });
          return speech.session(t('tr-TR','en-US'),ready,choices=>heard(choices[0]),fail,{waitForEnd:true,onPending:pending});
        },
        answer(n,words){return lesson[n].matches(words)?lesson[n].reply:null},
        speak(text,events){
          if(spoken)return globalThis.JarvisChatVoice.reader(language,text,events);
          // Reuse the original deadline. Neither example opens an audio device.
          if(readoutExample)return interrupt==='no-end'?timed(200,events.started):{start(){},stop(){}};
          if(simulated&&interrupt==='output'&&index===1)return timed(800,()=>events.fail('playback'));
          return timed(simulated?2600:1800,events.done);
        },
        change(state,n,text){
          if(active!==run)return;
          index=run.index=n;
          clearTimeout(run.tick);run.refresh=null;
          writingClock.hidden=true;writingClock.textContent='';
          clock.hidden=true;clock.textContent='';
          run.between=state==='pause';
          if(document.activeElement===proceed&&!document.hidden)stopButton.focus();
          proceed.hidden=true;proceed.onclick=null;
          if(run.between&&run.wait){
            const entry=log.children[0];
            const current=()=>active===run&&run.between&&run.index===n&&!disposed&&!document.hidden&&
              !get('practice').hidden&&!log.hidden&&log.children.length===n+1&&log.children[0]===entry;
            countdown(run,clock,current);
            proceed.hidden=writeButton.hidden=false;
            proceed.textContent=simulated?t('Sonraki örneği göster','Show next example'):
              t('Sonraki tur için mikrofonu aç','Use mic for next turn');
            writeButton.textContent=t(...copy.typeInstead);
            writeButton.onclick=()=>{if(current())run.session.typeBetweenTurns(n)};
            proceed.onclick=()=>{
              if(!current()||audio?.stopPending&&!simulated)return;
              if(!simulated&&run.online===true&&navigator.onLine===false){offline();return}
              if(!simulated&&permission&&permission.state!=='granted'){permissionChanged();return}
              run.session.continueTurn(n);
            };
          }else if(run.between&&!writeButton.hidden){
            writeButton.textContent=t('Yazıyla devam et','Continue typing');
          }else if(state!=='reading'){
            if(document.activeElement===writeButton&&!document.hidden)stopButton.focus();
            writeButton.hidden=true;writeButton.onclick=null;
          }
          if(state==='switch'){finish(idle);return}
          const prompt=lesson[n].prompt;
          const messages={
            typing:t('Yazıyla devam · Mikrofon kapalı','Typing · Mic off'),
            written:t('Örnek yanıt','Sample reply'),
            opening:simulated?t('Mikrofonsuz · ','Simulation · ')+prompt:t('Mikrofon açılıyor…','Opening mic…'),
            listening:t('Dinliyorum · ','Listening · ')+prompt,
            closing:t('Sonuç geldi · Tanıma kapanıyor…','Result received · Waiting for recognition to end…'),
            speaking:readoutExample?t('Örnek · Başlangıç bekleniyor','Simulation · Waiting for start'):
              spoken?t('Okuma başlangıcı bekleniyor','Waiting for readout to start'):t('Örnek yanıt · Mikrofon kapalı','Sample reply · Mic off'),
            reading:readoutExample?t('Örnek · Bitiş bekleniyor','Simulation · Waiting for end'):
              t('Yanıt okunuyor','Reading reply'),
            pause:run.wait?t('Mikrofon kapalı. Sonraki adımı seç.','Mic off. Choose the next step.'):simulated?t('Sıradaki örnek','Next example'):t('Mikrofon yeniden açılacak','Mic will reopen')
          };
          if(!Object.hasOwn(messages,state)){
            let reason=Object.hasOwn(reasons,state)?reasons[state]:speech.explain(state,language);
            if((state==='playback'||state==='no-voice')&&log.children.length===n+1){
              if(interrupt==='output')reason=t('Örnek ses kesintisi.','Simulated readout loss.');
              reason+=t(' Yanıt ekranda kaldı.',' Reply kept on screen.');
            }
            if(interrupt==='denial'&&state==='not-allowed')
              reason=t('Simülasyon · İlk turda izin reddedildi. Gerçek izin istenmedi.',
                'Simulation · Permission denied on turn 1. No actual permission was requested.');
            offerRetry(run,state);
            if(state==='offline'&&retry?.keyboard){
              reason=interrupt==='offline'?
                t('Örnek bağlantı kesintisi. İkinci ifade işlenmedi.','Simulated connection loss. Second prompt discarded.'):
                t('Bağlantı kesildi. Yazıyla devam edebilirsin.','Connection lost. You can continue by typing.');
            }
            const summary=interrupt==='loss'&&state==='permission-lost'?
              t('Örnek izin kaybı · İlk tur tamamlandı.','Simulated permission loss · First turn complete.'):
              simulated&&interrupt&&state==='no-speech'?
              t('Örnek kesinti · İki tur tamamlandı.','Simulated interruption · Two turns complete.'):reason;
            finish(summary+t(' Mikrofon kapalı.',' Mic off.'),(direct||offer?.ticket.turn===0)?'startTyping':'simulate');
            showReport(run);
            return;
          }
          status.textContent=(n+1)+' / 3 · '+messages[state];
          meter.forEach((el,i)=>{el.className=i<=n?'filled':''});
          if(state==='typing'){
            // A deliberate readout handoff is keyboard-only for the rest of
            // this run. A late permission query must not reattach listeners.
            if(!typing){run.keyboardOnly=true;clean()}
            showWriter(run,n);
          }
          if(state==='speaking'||state==='written'){
            const entry=document.createElement('div'),label=document.createElement('strong');
            label.textContent=(n+1)+' · '+prompt;
            entry.append(label,document.createTextNode(text));
            log.prepend(entry);log.hidden=false;
            if(state==='speaking'&&!offer&&n<2&&(spoken||readoutExample)){
              writeButton.textContent=t(...copy.writeInstead);
              writeButton.hidden=false;
              writeButton.onclick=()=>{
                if(active!==run||run.index!==n||writeButton.hidden||log.hidden||
                   log.children.length!==n+1||log.children[0]!==entry)return;
                if(run.between)run.session.typeBetweenTurns(n);
                else run.session.writeInstead(n);
              };
            }
            return true; // The reply is visible even if its local readout fails.
          }
        }
      });
      if(!run.session){expire(offer);return}
      dropRetry();
      active=run;retryStop.hidden=true;stopButton.focus();
      if(!typing&&!simulated){window.addEventListener('offline',offline);watchPermission(run)}
      run.session.start();
    }
    get('single').onclick=()=>mode(false);
    get('guided').onclick=()=>mode(true);
    get('startTyping').onclick=()=>start({typing:true});
    get('simulate').onclick=()=>start({simulated:true});
    get('simulateDenial').onclick=()=>start({simulated:true,interrupt:'denial'});
    get('simulateBreak').onclick=()=>start({simulated:true,interrupt:'miss'});
    get('simulateLoss').onclick=()=>start({simulated:true,interrupt:'loss'});
    get('simulateOffline').onclick=()=>start({simulated:true,interrupt:'offline'});
    get('simulateOutput').onclick=()=>start({simulated:true,interrupt:'output'});
    get('simulateNoStart').onclick=()=>start({simulated:true,interrupt:'no-start'});
    get('simulateNoEnd').onclick=()=>start({simulated:true,interrupt:'no-end'});
    typeInstead.onclick=()=>{
      if(retry?.keyboard&&!retryBox.hidden)start({simulated:retry.simulated,offer:retry,typing:true});
    };
    function requestMic(offer=null){
      if(audio?.stopPending||retry?.ticket.turn===0)return;
      if(disposed||active||document.hidden||get('practice').hidden||!speech.supported||!consent.hidden)return;
      if(offer){
        if(offer!==retry||!offer.voice||offer.simulated)return;
        if(!offer.ticket.remaining()){expire(offer);return}
        retryBox.hidden=true;hideRetryClock();
      }else dropRetry();
      read.checked=false;
      const manualTurns=!!(offer?.wait||wait.checked);
      get('practiceWarning').textContent=t(...(manualTurns?copy.waitWarning:copy.practiceWarning))+(offer?
        t(' Önceki yanıtlar korunur. Süre yeniden başlamaz.',' Earlier replies stay. The timer does not restart.'):'');
      get('startPractice').textContent=offer?t('Onayla ve sürdür','Agree and resume'):t(...copy.startPractice);
      clearReport();turnChoice.hidden=choice.hidden=actions.hidden=true;consent.hidden=false;
      status.textContent=t('Onay bekleniyor · Mikrofon kapalı','Awaiting consent · Mic off');
      const confirm=()=>{
        if(get('startPractice').onclick===confirm&&offer===retry)start({offer,manualTurns});
      };
      get('startPractice').onclick=confirm;
      get('cancelPractice').focus();
    }
    retryButton.onclick=()=>{
      if(!retry?.voice||retryBox.hidden)return;
      if(retry.simulated)start({simulated:true,offer:retry});
      else requestMic(retry);
    };
    get('withMic').onclick=()=>requestMic();
    get('cancelPractice').onclick=()=>stop();

    stopButton.onclick=stop;
    clear();
    function checkOnReturn(){
      if(active){if(active.session.checkDeadline())active.refresh?.()}
      else if(retry&&!retry.ticket.remaining())expire(retry);
      else retry?.refresh?.();
    }
    window.addEventListener('focus',checkOnReturn);
    window.addEventListener('pageshow',checkOnReturn);
    return {stop,clear,dispose(){
      window.removeEventListener('focus',checkOnReturn);
      window.removeEventListener('pageshow',checkOnReturn);
      clear();mode(false);disposed=true;
    }};
  }
  globalThis.JarvisPractice=Object.freeze({mount});
})();
