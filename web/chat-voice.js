// Dictation only edits the draft. Sending and task commands are outside this module.
(() => {
  'use strict';
  function element(tag,name,text=''){
    const el=document.createElement(tag);
    el.className='chat-'+name;
    el.textContent=text;
    if(tag==='button')el.type='button';
    return el;
  }

  // Keep punctuation, spaces and surrogate pairs intact across utterances.
  function split(text){
    const chunks=[];
    const chars=Array.from(text);
    while(chars.length>220){
      let n=220;
      while(n>110&&!/\s/.test(chars[n-1]))n--;
      chunks.push(chars.splice(0,n===110?220:n).join(''));
    }
    if(chars.length)chunks.push(chars.join(''));
    return chunks;
  }

  function localVoice(engine,language){
    return engine?.getVoices().find(v=>v?.localService===true&&typeof v.lang==='string'&&
      v.lang.toLowerCase().split(/[-_]/)[0]===language);
  }

  // The same page can switch between manual and guided conversation. Keep
  // only the engine that rejected cancellation, never the reply or utterance.
  let pendingStop=null;
  function cancelOutput(engine){
    try{engine.cancel();pendingStop=null;return true}
    catch{pendingStop=engine;return false}
  }
  function retryStop(){
    return !!pendingStop&&!document.hidden&&cancelOutput(pendingStop);
  }

  // Both forms of practice and manual readout share the local-voice policy.
  function reader(language,text,{done,fail,started:onStart,authorized=()=>true}){
    const engine=window.speechSynthesis,parts=split(text);
    let started=false,closed=false,voice,line;
    function finish(code){
      if(closed)return;
      closed=true;
      if(code)fail(code);else done();
    }
    function next(){
      if(closed)return;
      if(document.hidden)return finish('stopped');
      if(!parts.length)return finish();
      // A completed utterance no longer needs cancellation. Checking access
      // can retire the panel and synchronously stop this reader.
      line=null;
      if(!authorized())return finish('stopped');
      try{
        const part=new SpeechSynthesisUtterance(parts.shift());
        line=part;part.voice=voice;part.lang=voice.lang;
        // The start belongs to the whole reply, even when split across utterances.
        part.onstart=()=>{
          if(closed||line!==part||!onStart)return;
          const notify=onStart;
          onStart=null;
          notify();
        };
        part.onend=()=>{if(line===part)next()};
        part.onerror=()=>{if(line===part)finish('playback')};
        engine.speak(part);
      }catch{finish('playback')}
    }
    function start(){
      if(closed||started)return;
      if(pendingStop)return finish('playback');
      started=true;
      try{
        voice=localVoice(engine,language);
      }catch{return finish('playback')}
      if(!voice)return finish('no-voice');
      next();
    }
    function stop(){
      if(closed)return;
      closed=true;
      if(line&&!cancelOutput(engine))return false
    }
    return {start,stop};
  }

  function attach(root,{language,input,autoRead=false,authorized=()=>true,onCapture}){
    const speech=globalThis.JarvisSpeech;
    const synthesizer=window.speechSynthesis;
    const canRead=!!(synthesizer&&window.SpeechSynthesisUtterance);
    const t=(tr,en)=>language==='tr'?tr:en;
    const locale=t('tr-TR','en-US');
    let active=null,playing=null,allowed=false,waiting=false,disposed=false,answer='';
    const box=element('div','voice');
    const tools=element('div','voice-tools');
    const mic=element('button','mic');
    const play=element('button','play');
    const retry=element('button','retry-stop',t('Durdurmayı yeniden dene','Retry stopping'));
    const label=element('label','read-label');
    const auto=element('input','auto');
    auto.type='checkbox';auto.checked=canRead&&autoRead;
    label.append(auto,element('span','read-text',t('Yanıtları sesli oku','Read replies aloud')));
    const consent=element('div','consent');
    consent.hidden=true;
    const notice=element('p','notice',t(
      'Tarayıcın sesi tanıma hizmetine gönderebilir. Özel bilgi söyleme. Her basışta bir cümle dinlenir. Metni kontrol edip kendin gönder.',
      'Your browser may send audio to a speech service. Avoid private details. Speak once per press, then review and submit the text yourself.'));
    const allow=element('button','allow',t('Dinlemeyi başlat','Start listening'));
    const deny=element('button','deny',t('Vazgeç','Cancel'));
    const status=element('p','voice-status');
    status.setAttribute('role','status');
    consent.append(notice,deny,allow);
    tools.append(mic,play,retry);
    box.append(tools,consent,label,status);
    root.append(box);
    const locked=()=>disposed||waiting||document.hidden;
    const capturing=()=>!!active||!consent.hidden;
    const fallback=t('Ses tanıma kullanılamıyor. Yazabilirsin.','Dictation unavailable. You can type.');
    const noVoice=t('Bu dilde yerel ses bulunamadı. Yanıtı ekranda okuyabilirsin.',
                    'No local voice for this language. You can read the reply on screen.');
    const stopWarning=t('Okuma durdurulamadı. Mikrofon kapalı. Yazmaya devam edebilirsin.',
      'Could not stop readout. Mic off. You can keep typing.');
    function update(){
      mic.disabled=disposed||waiting||!speech.supported;
      mic.textContent=active?t('Dinlemeyi durdur','Stop listening'):
        !consent.hidden?t('Vazgeç','Cancel'):t('Konuş','Speak');
      play.hidden=!answer||!canRead;
      play.disabled=disposed||waiting||!answer||capturing()||!canRead;
      play.textContent=playing?t('Okumayı durdur','Stop reading'):t('Yanıtı dinle','Play reply');
      auto.disabled=!canRead||disposed;
      label.hidden=!canRead;
      retry.hidden=!pendingStop;
      retry.disabled=!pendingStop||disposed||waiting;
      if(pendingStop){
        allowed=false;consent.hidden=true;mic.disabled=true;
        auto.checked=false;auto.disabled=true;
        play.hidden=true;play.disabled=true;
        status.textContent=stopWarning;
      }
      onCapture(capturing());
    }
    function stopPlayback(){
      if(!playing)return !pendingStop;
      const run=playing;
      playing=null;
      if(run.stop()===false){update();return false}
      return true;
    }
    function stop(){
      const previous=active;
      active=null;consent.hidden=true;
      previous?.stop();stopPlayback();
      status.textContent=!speech.supported?fallback:!canRead?noVoice:'';
      update();
    }
    function complete(session,message){
      if(disposed||active!==session||!authorized())return false;
      active=null;
      update();
      if(document.hidden)return false;
      status.textContent=message;
      return true;
    }
    function listen(){
      if(locked()||!allowed||active||!speech.supported)return;
      consent.hidden=true;
      if(!stopPlayback())return;
      const session=speech.session(locale,()=>{
        if(active===session&&authorized())status.textContent=t('Dinliyorum…','Listening…');
      },choices=>{
        if(!complete(session,''))return;
        const next=[input.value.trimEnd(),choices[0]].filter(Boolean).join(' ');
        if(next.length>input.maxLength){
          status.textContent=t('Cümle çok uzun. Taslak korunuyor. Daha kısa söyle.',
            'Too long. Your draft is unchanged. Try a shorter phrase.');
        }else{
          input.value=next;
          status.textContent=t('Metni kontrol et. Henüz gönderilmedi.','Review the text. Nothing submitted yet.');
        }
        input.focus();
      },code=>{
        if(active===session&&['not-allowed','service-not-allowed'].includes(code))allowed=false;
        if(complete(session,speech.explain(code,language)))mic.focus();
      });
      active=session;update();
      status.textContent=t('Mikrofon açılıyor…','Starting microphone…');
      mic.focus();
      // Focus handlers can change the active profile before capture starts.
      if(active===session&&authorized())session.start();
    }
    mic.onclick=()=>{
      if(locked()||!speech.supported||!authorized())return;
      if(capturing()){stop();mic.focus();return}
      if(!stopPlayback())return;
      status.textContent='';
      if(allowed){listen();return}
      consent.hidden=false;
      update();deny.focus();
    };
    allow.onclick=()=>{
      if(locked()||consent.hidden||!authorized())return;
      allowed=true;listen();
    };
    deny.onclick=()=>{stop();mic.focus()};
    input.oninput=()=>{if(!disposed)stop()};

    function read(){
      if(pendingStop||locked()||capturing()||!answer||!canRead||!authorized())return;
      const problem=t('Okuma durdu. Yanıt ekranda duruyor.','Playback stopped. The reply is still on screen.');
      function finish(message){
        if(playing!==run)return;
        playing=null;status.textContent=message;update();
      }
      const run=reader(language,answer,{authorized,done:()=>finish(''),fail:code=>finish(code==='no-voice'?noVoice:problem)});
      playing=run;update();
      status.textContent=t('Yanıt okunuyor…','Reading the reply…');
      run.start();
    }
    play.onclick=()=>playing?stop():read();
    retry.onclick=()=>{
      if(locked()||!pendingStop||retry.hidden)return;
      if(retryStop()){
        status.textContent=t('Durdurma isteği iletildi. Mikrofon kapalı.',
          'Stop requested. Mic off.');
        input.focus();
      }
      update();
    };
    auto.onchange=()=>{
      if(!auto.checked&&playing)stop();
    };
    function clear(){
      answer='';allowed=false;waiting=false;stop();
    }
    stop();
    return Object.freeze({
      get capturing(){return capturing()},
      busy(value){waiting=value;if(value)stop();else update()},
      reply(text,{silent=false}={}){
        if(disposed)return;
        stopPlayback();answer=text;update();
        if(silent)return;
        if(!canRead)status.textContent=noVoice;
        else if(auto.checked)read();
      },
      stop,clear,
      dispose(){disposed=true;clear();input.oninput=null}
    });
  }
  globalThis.JarvisChatVoice=Object.freeze({attach,reader,localVoice,retryStop,get stopPending(){return !!pendingStop}});
})();
