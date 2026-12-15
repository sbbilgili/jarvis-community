/* Fixed examples only. No file picker or connection to the user's real lists. */
(()=>{
  'use strict';
  const B=globalThis.JarvisBackup;
  const lang=location.hash.startsWith('#en')?'en':'tr',tr=lang==='tr';
  const t=(a,b)=>tr?a:b,$=id=>document.getElementById(id);
  document.documentElement.lang=lang;
  document.title=$('heading').textContent=t('Yedeği karşılaştır','Compare a backup');
  $('language').textContent=t('English','Türkçe');
  const times=location.hash.endsWith('-times');
  function switchTo(english,reminders){
    location.hash=(english?'#en':'#tr')+(reminders?'-times':'');
    location.reload();
  }
  $('language').onclick=()=>switchTo(tr,times);
  $('scenario').textContent=times?t('Görev örneği','Task example'):t('Hatırlatıcı örneği','Reminder example');
  $('scenario').onclick=()=>switchTo(!tr,!times);
  $('mode').textContent=t('DENEME  /  İŞ ALANI','PRACTICE  /  WORK');
  $('guide').textContent=t('İki örnek listedeki farkları incele. Bağlantıları koruyarak yalnızca bağımsız işleri geri yüklemeyi dene.',
    'Inspect differences between two sample lists. Try restoring independent tasks while preserving existing links.');
  $('localName').textContent=t('Cihazda','On device');
  $('fileName').textContent=t('Yedekte','In backup');
  $('device').textContent=t('Örnek görevlerin','Your sample tasks');
  $('privacy').textContent=t('Örnek veriler · F5 ile sıfırlanır','Sample data · Reload to reset');
  if(times)return reminderExample();
  const titles=tr?['Tasarım taslağı','Baskı onayı','Proje toplantısı','Yayın takvimi','Metin kontrolü','Yayın duyurusu']:
    ['Design draft','Print approval','Project meeting','Publication calendar','Copy review','Launch announcement'];
  const task=(id,done=false)=>({id,title:titles[id-1],done});
  const note=(id,requires,text,priority='normal')=>({id,requires,text,priority});
  const start=()=>({revision:0,nextId:5,tasks:[task(1),task(3),task(4,true)],reminders:[],
    workNotes:[note(1,null,t('İlk deneme','First draft'))]});
  const stamp=Date.parse('2026-12-15T09:00:00Z');
  const file=B.encode({revision:0,nextId:8,tasks:titles.map((_,i)=>task(i+1)),
    reminders:[{id:7,title:t('Toplantı','Meeting'),at:stamp+3600000}],
    workNotes:[note(1,null,t('Son deneme','Final draft'),'high'),note(2,1,''),
      note(5,null,t('Başlığı kontrol et','Check the headline')),note(6,5,'','high')]},stamp,'work');
  $('fileCount').textContent=titles.length;
  let state=start();
  function button(id,text,fn,primary=false){
    const b=document.createElement('button');
    b.type='button';b.id=id;b.textContent=text;b.onclick=fn;
    if(primary)b.className='primary';
    return b;
  }
  function render(stage=0){
    const report=B.compare(state,file,'work'),partial=stage===1;
    $('step').textContent=[t('01 · Farkları incele','01 · Inspect differences'),t('02 · Eklenecek görevler','02 · Review additions'),t('03 · Sonucu kontrol et','03 · Verify results')][stage];
    $('localCount').textContent=state.tasks.length;
    $('saved').replaceChildren(...state.tasks.map(task=>{
      const li=document.createElement('li');li.textContent=task.title;
      if(task.id>=5)li.className='new';
      return li;
    }));
    $('result').textContent=stage===2?t('İki görev eklendi. Çakışan görevler değişmedi. Hatırlatıcı eklenmedi.',
      'Two tasks added. Conflicting tasks are unchanged. No reminders added.'):'';
    $('compare').replaceChildren(globalThis.JarvisBackupDiff(report,lang,partial));
    const reset=button('demoReset',partial?t('İptal','Cancel'):t('Sıfırla','Reset'),()=>{state=start();render()});
    $('buttons').replaceChildren(reset);
    if(partial){
      const plan=report.reviewIndependent();
      $('buttons').append(button('demoConfirm',t('İki görevi ekle','Add two tasks'),()=>{
        state=plan.apply(state);render(2);
      },true));
    }else if(stage===0){
      $('buttons').append(button('demoReview',t('Bağımsız görevleri önizle','Preview independent tasks'),()=>render(1),true));
    }
    if(stage!==0)reset.focus();
  }
  render();

  function reminderExample(){
    $('heading').textContent=t('Hangi saati ekleyelim?','Which time should we add?');
    $('guide').textContent=t('Prova 11.00’e taşındı. Eski yedekte 10.00 ve yeni bir kargo hatırlatıcısı var. Önce seçmeden ekle. Sıfırla ve kutuyu işaretleyerek tekrar dene.',
      'Rehearsal moved to 11 am. The backup has the old 10 am time and a new delivery reminder. Add without selecting, reset, then try with the box checked.');
    $('device').textContent=t('Örnek hatırlatıcıların','Your sample reminders');
    const at=hour=>new Date(2030,4,14,hour).getTime();
    const rehearsal=t('Prova','Rehearsal'),delivery=t('Kargo','Delivery');
    const initial={revision:1,nextId:2,tasks:[],reminders:[{id:1,title:rehearsal,at:at(11)}]};
    const backup=B.encode({...initial,nextId:3,reminders:[
      {id:1,title:rehearsal,at:at(10)},{id:2,title:delivery,at:at(14)}
    ]},at(8),'work');
    $('fileCount').textContent='2';
    const report=B.compare(initial,backup,'work');
    function display(data){
      $('localCount').textContent=data.reminders.length;
      const labels=data.reminders.map(r=>r.title+' · '+new Date(r.at).toLocaleTimeString(tr?'tr-TR':'en-US',{hour:'2-digit',minute:'2-digit'}));
      $('saved').replaceChildren(...labels.map((title,i)=>{
        const li=document.createElement('li');li.textContent=title;
        if(i)li.className='new';
        return li;
      }));
      return labels.join(' / ');
    }
    function reset(){
      display(initial);
      $('step').textContent=t('Saatleri karşılaştır','Compare times');
      $('result').textContent='';
      let plan;
      const resetButton=button('demoReset',t('Sıfırla','Reset'),reset);
      const confirm=button('demoConfirm','',()=>{
        $('step').textContent=t('Eklenenlerle birlikte cihazda','On device after import');
        $('result').textContent=display(plan.apply(initial));
        $('compare').replaceChildren();confirm.remove();resetButton.focus();
      },true);
      function update(selection){
        plan=report.reviewSelected(selection);
        confirm.textContent=t('Hatırlatıcıları ekle','Add reminders')+' · '+plan.counts.reminders;
      }
      update([]);
      $('compare').replaceChildren(globalThis.JarvisBackupDiff(report,lang,false,update));
      $('buttons').replaceChildren(resetButton,confirm);
    }
    reset();
  }
})();
