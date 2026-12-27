// Shared by the isolated page and panel. No task store, command dispatcher or telemetry.
(() => {
  'use strict';
  const version='0.57.0-rc.133';
  const speech=globalThis.JarvisSpeech;
  const commands=globalThis.JarvisCommands;
  const match=globalThis.JarvisReply.matchId;

  function mount(body,language) {
    const en=language==='en', lang=en?'en':'tr', locale=en?'en-US':'tr-TR';
    const t=(tr,enText)=>en?enText:tr;
    function node(tag,className='',text='') {
      const el=document.createElement(tag);
      el.className=className;
      el.textContent=text;
      if(tag==='button')el.type='button';
      return el;
    }
    const steps=[
      ['time',t('Saat kaç?','What time is it?')],
      ['list',t('Görevlerimi göster','List my tasks')],
      ['count',t('Kaç görevim kaldı?','How many tasks are left?')]
    ];
    const list=node('ol','check-list');
    const rows=steps.map(([,phrase])=>{
      const row=node('li','check-row');
      row.append(node('b'),node('span','',phrase));
      list.append(row);
      return row;
    });
    const result=node('div','check-result');
    const note=node('p','check-note');
    note.setAttribute('role','status');
    const privacy=node('p','check-privacy',t(
      'Tarayıcın sesi tanıma hizmetine gönderebilir. Yalnızca örnekleri söyle. Jarvis ses kaydı oluşturmaz.',
      'Your browser may send audio to its speech provider. Say only the samples. Jarvis does not record audio files.'));
    privacy.id='voicePrivacy';
    const go=node('button','primary check-go');
    go.setAttribute('aria-describedby',privacy.id);
    const warning=node('p','check-mic-warning');
    warning.id='checkMicWarning';
    warning.hidden=true;
    warning.setAttribute('role','alert');
    warning.setAttribute('aria-atomic','true');
    const restart=node('button','check-restart',t('Testi sıfırla','Reset test'));
    const report=node('details','check-report');
    const title=node('summary','',t('Sonuç raporunu incele','Review results'));
    const preview=node('textarea','check-preview');
    preview.readOnly=true;
    preview.spellcheck=false;
    preview.rows=8;
    preview.setAttribute('aria-label',t('Test sonuçları','Test results'));
    const download=node('button','check-download',t('Raporu indir (.txt)','Download report (.txt)'));
    const notice=node('p','check-notice');
    notice.setAttribute('role','status');
    report.append(title,node('p','',t(
      'Her adımın deneme sayısı ve varsa son hata kodu aşağıda. Bir hatanın ardından durdurma da başarısız olursa stop_error görünür. Başarılı tekrar önceki hata bilgilerini korur. Söylediklerin rapora girmez. İndirdiğin rapor otomatik olarak paylaşılmaz.',
      'Each step shows attempts and its last error, even after a successful retry. A stop failure accompanying another error appears as stop_error. Speech is excluded. Downloading does not send this report.')),
      preview,download,notice);
    body.append(node('p','check-intro',t(
      'Her adımda düğmeye bas ve vurgulanan cümleyi söyle. Test görevlerini okumaz ve komut çalıştırmaz.',
      'Press once per step and say the highlighted phrase. This check never reads tasks or runs commands.')),
      list,result,note,privacy,go,warning,report,restart);

    let index,stats,code,mic=null,disposed=false;
    const unsubscribe=speech.onStopFailure(()=>{
      warning.hidden=false;
      warning.textContent=t(
        'Mikrofonun durumu doğrulanamadı. Durdurma isteği başarısız oldu. Tarayıcının mikrofon göstergesini kontrol et.',
        'Microphone status could not be verified. The stop request failed. Check your browser’s microphone indicator.');
      go.setAttribute('aria-describedby',privacy.id+' '+warning.id);
    });
    const complete=()=>index===steps.length;
    // Only fixed identifiers, known result codes and counters are rendered or exported.
    function summary() {
      return [
        'Jarvis Community '+version+' | recognition',
        'Language = '+locale,
        'Passed = '+index+'/'+steps.length,
        'Status = '+(complete()?'complete':code||'ready'),
        ...steps.map(([id],i)=>{
          const {attempts,error,stopFailed}=stats[i];
          const state=i<index?'passed':attempts?'retry':'pending';
          return (i+1)+' '+id+' | '+state+' | attempts='+attempts+' | last_error='+error+
            (stopFailed?' | stop_error=stop-unverified':'');
        })
      ].join('\n');
    }
    function render(starting=false) {
      rows.forEach((row,i)=>{
        row.className='check-row '+(i<index?'passed':i===index?'current':'');
        row.children[0].textContent=i<index?'✓':String(i+1);
        row.setAttribute('aria-current',i===index?'step':'false');
      });
      result.textContent=locale+' · '+index+'/'+steps.length+(code?' · '+code:'');
      note.textContent=code==='stop-unverified'?t('Test aynı adımda kaldı.','The test stayed on this step.'):
        code?speech.explain(code,lang):
        complete()?t('Üç komut da tanındı. Raporu aşağıda inceleyebilirsin.','All three commands matched. Review the results below.'):
        starting?t('Mikrofon açılıyor…','Starting microphone…'):
        mic?t('Şimdi konuşabilirsin.','Speak now.'):
        t('Düğmeye basıp “Şimdi konuşabilirsin” yazısını bekle.','Press the button and wait for “Speak now.”');
      go.disabled=complete()||!speech.supported;
      go.textContent=!speech.supported?t('Ses tanıma kullanılamıyor','Recognition unavailable'):
        complete()?t('Test tamamlandı','Test complete'):mic?t('Dinlemeyi durdur','Stop listening'):
        code?t('Tekrar dene','Try again'):index?t('Sıradaki komutu dinle','Listen for the next command'):
        t('Mikrofonu başlat','Start microphone');
      go.classList[mic?'add':'remove']('recording');
      report.hidden=!!mic||(!index&&!code);
      if(report.hidden)report.open=false;
      preview.value=report.hidden?'':summary();
      restart.hidden=!!mic||!speech.supported||report.hidden;
      notice.textContent='';
    }
    function reset(){
      if(disposed||mic)return;
      index=0;
      stats=steps.map(()=>({attempts:0,error:'-',stopFailed:false}));
      code=speech.supported?'':'unsupported';
      render();
    }
    function finish(error) {
      if(!mic||disposed)return;
      // Keep the stop outcome paired with this step's last error, never the page warning.
      if(error){
        stats[index].error=error;
        stats[index].stopFailed=error!=='stop-unverified'&&mic.stopFailed;
      }else index++;
      mic=null;
      code=error;
      render();
      if(complete())title.focus();
    }
    function stop(){
      if(!mic)return;
      const session=mic;
      session.stop();
      finish(session.stopFailed?'stop-unverified':'stopped');
    }
    go.onclick=()=>{
      if(disposed||go.disabled||document.hidden)return;
      if(mic)return stop();
      window.speechSynthesis?.cancel();
      stats[index].attempts++;
      code='';
      mic=speech.session(locale,()=>render(),choices=>{
        const resolved=commands.resolveSpeech(choices,match);
        if(resolved.kind==='error')return finish(resolved.code);
        const intent=commands.parse(resolved.text);
        const kind=intent.kind==='error'?match(resolved.text):intent.kind;
        finish(kind===steps[index][0]?'':'mismatch');
      },finish);
      render(true);
      mic.start();
    };
    restart.onclick=()=>{reset();if(!disposed)go.focus()};
    download.onclick=()=>{
      if(disposed||mic||report.hidden)return;
      try{
        const file=new Blob([summary()],{type:'text/plain;charset=utf-8'});
        const link=node('a');
        const url=URL.createObjectURL(file);
        link.download='Jarvis-Community-Voice-v'+version+'.txt';
        link.href=url;
        try{link.click()}finally{setTimeout(()=>URL.revokeObjectURL(url),30000)}
        notice.textContent=t('İndirme istendi. Gönderim yapılmadı.','Download requested. Nothing sent.');
      }catch{
        notice.textContent=t('İndirme başlatılamadı. Metni seçip kopyalayabilirsin.','Download unavailable. Select and copy the text.');
      }
    };
    reset();
    return {go,stop,dispose(){
      disposed=true;
      unsubscribe();
      mic?.stop();mic=null;
      stats=[];preview.value='';report.open=false;report.hidden=true;
    }};
  }
  globalThis.JarvisVoiceCheck=Object.freeze({version,mount});
})();
