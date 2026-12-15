/* Fixed examples only. No file picker or connection to the user's real lists. */
(()=>{
  'use strict';
  const B=globalThis.JarvisBackup;
  const lang=location.hash==='#en'?'en':'tr',tr=lang==='tr';
  const t=(a,b)=>tr?a:b,$=id=>document.getElementById(id);
  document.documentElement.lang=lang;
  document.title=$('heading').textContent=t('Yedeği karşılaştır','Compare a backup');
  $('language').textContent=t('English','Türkçe');
  $('language').onclick=()=>{location.hash=tr?'#en':'#tr';location.reload()};
  $('mode').textContent=t('DENEME  /  İŞ ALANI','PRACTICE  /  WORK');
  $('guide').textContent=t('İki örnek listedeki farkları incele. Bağlantıları koruyarak yalnızca bağımsız işleri geri yüklemeyi dene.',
    'Inspect differences between two sample lists. Try restoring independent tasks while preserving existing links.');
  $('localName').textContent=t('Cihazda','On device');
  $('fileName').textContent=t('Yedekte','In backup');
  $('device').textContent=t('Örnek görevlerin','Your sample tasks');
  $('privacy').textContent=t('Örnek veriler · F5 ile sıfırlanır','Sample data · Reload to reset');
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
})();
