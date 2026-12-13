(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const demo=globalThis.JarvisPilot.create();
  const words={
    skip:['Komut kutusuna geç','Skip to command'],
    compare:['İki komutu karşılaştır','Compare two commands'],
    compareHint:['Tarayıcı aynı konuşma için farklı metinler önerebilir. Bir örnek seç veya cümleleri değiştir. Bu alanda mikrofon açılmaz ve hiçbir komut uygulanmaz.','The browser can suggest different transcripts for the same speech. Pick a pair or edit the text. This area never opens the microphone or runs commands.'],
    numbers:['Aynı görev','Same task'],opposites:['Onay ve iptal','Confirm and cancel'],
    first:['İlk ifade','First phrase'],second:['İkinci ifade','Second phrase'],
    waiting:['Karşılaştırmak için iki ifadeyi de gir.','Enter both phrases to compare.'],
    matched:['İki ifade aynı komut olarak tanındı.','Both phrases give the same command.'],
    sameTask:['İki ifade de aynı görev ve işlemi belirtiyor.','Both phrases request the same action for the same task.'],
    blocked:['Tek bir komut belirlenemedi. Liste değişmez, varsa taslak korunur.','No single command identified. Your list and any pending change stay intact.'],
    mode:['Deneme modu','Practice mode'],
    hero:['Bir görev, dört adım','One task in four steps'],
    intro:['Örnek komutları dene veya kendi cümleni yaz. Bu sayfa kayıtlı görevlerine erişmez.','Try the examples or use your own wording. This page has no access to your saved tasks.'],
    restart:['Baştan başla','Start over'],label:['Komut','Command'],sample:['Örneği getir','Use example'],
    board:['Deneme listesi','Practice list'],aside:['Yalnızca onayladığın değişiklikler burada görünür.','Only changes you confirm appear here.'],
    help:['Takıldığın bir adım var mı?','Stuck on a step?'],
    helpText:['Görev adlarını paylaşmadan kısa bir sorun raporu hazırla.','Prepare a short report without sharing task names.'],
    feedback:['Geri bildirim hazırla','Prepare feedback'],
    privacy:['Yalnızca bu sekmede çalışır. Yenilediğinde deneme sıfırlanır.','Runs in this tab only. Refreshing resets the demo.'],
    close:['Kapat','Close'],confirm:['Onayla','Confirm'],cancel:['İptal','Cancel'],
    explain:['Raporu önce incele. Yazdığın metinler eklenmez. Hiçbir bilgi otomatik gönderilmez.','Review the report below. Typed commands are excluded. Nothing is sent automatically.'],
    topic:['Konu','Topic'],unclear:['Adım anlaşılmadı','Unclear instructions'],recognition:['Komut tanınmadı','Command not recognized'],
    display:['Ekran veya erişilebilirlik','Display or accessibility'],suggestion:['Öneri','Suggestion'],other:['Diğer','Other'],
    preview:['Rapor önizlemesi','Report preview'],select:['Metni seç','Select text'],download:['TXT indir','Download TXT'],
    public:['GitHub bildirimleri herkese açıktır. Bir sorun bildireceksen beklediğin ve gördüğün sonucu özel bilgi eklemeden açıkla.','GitHub issues are public. If reporting a problem, describe the expected and actual results without private details.'],
    issues:['GitHub bildirimlerini aç ↗','Open GitHub Issues ↗'],
    add:['Bir görev ekle','Add a task'],rename:['Görevin adını değiştir','Rename the task'],
    done:['Görevi tamamla','Complete the task'],summary:['İlerlemeyi kontrol et','Check progress'],
    finished:['Dört adımı tamamladın','All four steps complete'],
    addHint:['Hazır komutu önizle. Görevi listeye eklemek için değişikliği onayla.','Preview the suggested command. Confirm the change to add the task.'],
    renameHint:['Görev numarasını koru. Yeni adı önizleyip onayla.','Keep the task number. Preview and confirm the new name.'],
    doneHint:['1 numaralı görevi tamamla. Onaydan sonra listeyi kontrol et.','Mark task 1 complete. Check the list after confirming.'],
    summaryHint:['Özet komutunu çalıştır. Sonucu deneme listesiyle karşılaştır.','Run the summary command and compare it with the practice list.'],
    finishedHint:['Görevini ekledin, adını değiştirdin ve tamamladın. Kendi listen aynı kaldı.','You added, renamed and completed a task. Your own list is unchanged.'],
    previewHint:['Değişikliği kontrol et. Tab ile Onayla’ya geç, Esc ile iptal et.','Review the change. Tab to Confirm or press Esc to cancel.'],
    review:['Önizle','Preview'],show:['Özeti göster','Show summary'],pending:['Onay bekliyor','Awaiting confirmation'],
    cancelled:['İptal edildi. Liste değişmedi.','Cancelled. List unchanged.'],saved:['Değişiklik deneme listesine uygulandı.','Change applied to the practice list.'],
    'wrong-command':['Bu adım için farklı bir komut gerekiyor. “Örneği getir” ile yeniden dene.','This step needs a different command. Choose “Use example” to try again.'],
    missing:['Bu denemede yalnızca 1 numaralı görev var.','Only task 1 exists in this demo.'],
    same:['Yeni ad eskisiyle aynı. Başka bir ad dene.','The name is unchanged. Try another name.'],
    invalid:['Geçerli bir ad kullan. Görev adı 1–100 karakter olmalı.','Use a valid title between 1 and 100 characters.'],
    empty:['Liste boş','List empty'],emptyHint:['İlk görev onayını bekliyor.','Your first task will appear here.'],
    open:['Açık görev','Open task'],completed:['Tamamlandı','Completed'],reported:['İndirme başlatıldı. Rapor gönderilmedi.','Download requested. No report was sent.'],
    manual:['Metni seçip elle kopyalayabilirsin.','Select the text and copy it manually.']
  };
  const t=key=>words[key]?.[demo.view().lang==='tr'?0:1]||'';
  let preset='numbers';
  function compare() {
    const choices=[$('first').value,$('second').value];
    const result=$('comparison');
    for(const id of ['numbers','opposites'])$(id).setAttribute('aria-pressed',String(preset===id));
    if(choices.some(text=>!text.trim())){
      result.dataset.result='waiting';
      result.textContent=t('waiting');
      return;
    }
    const C=globalThis.JarvisCommands;
    const choice=C.resolveSpeech(choices,globalThis.JarvisReply.matchId);
    if(choice.kind!=='accepted'){
      result.dataset.result='blocked';
      result.textContent=t('blocked');
      return;
    }
    const {id}=C.parse(choice.text);
    result.dataset.result='matched';
    result.textContent=id?'#'+id+' · '+t('sameTask'):t('matched');
  }
  function showPair(next) {
    preset=next;
    if (preset) {
      const tr=demo.view().lang==='tr';
      const pair=preset==='numbers'
        ? (tr?['Görev on ikiyi tamamla','Görev 12’yi tamamla']:['Complete task twelve','Complete task 12'])
        : (tr?['Onayla','İptal et']:['Confirm','Cancel']);
      [$('first').value,$('second').value]=pair;
    }
    compare();
  }
  for(const id of ['numbers','opposites'])$(id).onclick=()=>showPair(id);
  for(const id of ['first','second'])$(id).oninput=()=>showPair(null);
  function paint(s,fill=true){
    const tr=s.lang==='tr';
    document.documentElement.lang=s.lang;
    document.title='Jarvis Community · '+t('mode');
    document.querySelectorAll('[data-t]').forEach(e=>e.textContent=t(e.dataset.t));
    for(const lang of ['tr','en'])$(lang).setAttribute('aria-pressed',String(lang===s.lang));
    $('version').textContent='Jarvis Community · v'+s.version;
    $('counter').textContent=s.complete?'4 / 4':(tr?'Adım ':'Step ')+(s.index+1)+' / 4';
    $('stepLabel').textContent=s.draft?t('pending'):s.complete?t('completed'):(tr?s.index+' adım tamamlandı':s.index+' completed');
    [...$('segments').children].forEach((child,i)=>child.dataset.step=i<s.index?'done':i===s.index?'now':'later');
    $('stageTitle').textContent=t(s.stage);
    $('instruction').textContent=t(s.draft?'previewHint':s.stage+'Hint');
    $('entry').hidden=!!s.draft||s.complete;
    $('review').hidden=!s.draft;
    $('finish').hidden=!s.complete;
    if(fill)$('command').value=s.phrase;
    $('submit').textContent=t(s.stage==='summary'?'show':'review');
    const d=s.draft;
    $('changes').textContent=!d?'':d.action==='rename'?d.before+' → '+d.title:
      d.action==='done'?d.title+' → '+t('completed'):'+ '+d.title;
    $('score').textContent=s.summary?.[0]||'';
    $('detail').textContent=s.summary?.[1]||'';
    $('count').textContent=s.task?.done?'100%':'0%';
    $('bar').dataset.full=String(!!s.task?.done);
    $('task').dataset.state=!s.task?'empty':s.task.done?'done':'open';
    $('mark').textContent=s.task?.done?'✓':'';
    $('taskState').textContent=s.task?'#1 · '+t(s.task.done?'completed':'open'):t('empty');
    $('taskName').textContent=s.task?.title||t('emptyHint');
    $('status').dataset.error=String(['missing','invalid','wrong-command','same'].includes(s.status));
    $('status').textContent=['ready','preview','finished'].includes(s.status)?'':t(s.status);
  }
  $('entry').onsubmit=e=>{
    e.preventDefault();
    const s=demo.submit($('command').value);
    paint(s,false);
    if(s.draft)$('cancel').focus();
    else if(s.complete)$('stageTitle').focus();
    else $('command').focus();
  };
  $('restore').onclick=()=>{$('command').value=demo.view().phrase;$('command').focus();$('status').textContent=''};
  $('cancel').onclick=()=>{paint(demo.cancel(),false);$('command').focus()};
  $('confirm').onclick=()=>{paint(demo.confirm());$('command').focus()};
  document.addEventListener('keydown',e=>{
    if(e.defaultPrevented || e.isComposing || $('report').open || !demo.view().draft)return;
    if(e.repeat && e.key==='Enter'){e.preventDefault();return}
    if(e.key==='Escape' && !e.repeat && !e.target?.closest?.('#compare'))$('cancel').onclick();
  });
  $('reset').onclick=()=>{paint(demo.reset());showPair('numbers');$('reportStatus').textContent='';$('content').value='';$('topic').value='unclear';$('command').focus()};
  for(const lang of ['tr','en'])$(lang).onclick=()=>{
    const useExample=$('command').value===demo.view().phrase;
    paint(demo.language(lang),useExample);
    showPair(preset);
  };
  function refreshReport(){
    $('content').value=demo.report($('topic').value);
    $('reportStatus').textContent='';
  }
  $('feedback').onclick=()=>{refreshReport();$('report').showModal()};
  $('close').onclick=()=>$('report').close();
  $('select').onclick=()=>{$('content').focus();$('content').select()};
  $('topic').onchange=refreshReport;
  $('download').onclick=()=>{
    try{
      const blob=new Blob([demo.report($('topic').value)],{type:'text/plain;charset=utf-8'});
      const url=URL.createObjectURL(blob);
      const anchor=document.createElement('a');
      anchor.download='Jarvis-Community-Feedback-v'+demo.view().version+'.txt';
      anchor.href=url;anchor.hidden=true;document.body.append(anchor);
      try{anchor.click()}finally{anchor.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)}
      $('reportStatus').textContent=t('reported');
    }catch{$('reportStatus').textContent=t('manual')}
  };
  paint(demo.view());
  showPair('numbers');
})();
