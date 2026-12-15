// Everything in this example lives in memory and resets on reload.
(() => {
  'use strict';
  const W=globalThis.JarvisWork;
  const lang=['#en','#en-report','#en-calendar','#en-repeat','#en-schedule','#en-batch','#en-notes','#en-steps','#en-step-history','#en-workload','#en-workdays','#en-capacity','#en-times'].includes(location.hash)?'en':'tr';
  const t=(tr,en)=>lang==='tr'?tr:en;
  let state=globalThis.JarvisCommands.initial();
  state=globalThis.JarvisTaskHistory.configure(state,true).apply(state);
  const site=t('Web sitesi','Website'),film=t('Kısa film','Short film'),event=t('Atölye','Workshop');
  function add(title,project,status,days){
    const date=new Date();
    date.setDate(date.getDate()+days);
    state=W.plan(state,{title,project,status,due:W.day(date)}).apply(state);
  }
  add(t('Mobil menüyü test et','Test the mobile menu'),site,'todo',-1);
  add(t('Konuk listesini hazırla','Prepare the guest list'),event,'todo',2);
  add(t('Altyazıları gözden geçir','Review the subtitles'),film,'doing',0);
  add(t('İletişim formunu düzenle','Edit the contact form'),site,'doing',1);
  add(t('Senaryoyu tamamla','Finish the script'),film,'done',-3);
  add(t('Salonu seç','Choose a venue'),event,'done',-2);
  if(['#workload','#en-workload'].includes(location.hash)||document.body.dataset.start==='workload'){
    add(t('Kayıt listesini kontrol et','Check registrations'),event,'todo',0);
    add(t('Tanıtım sayfasını yayımla','Publish the landing page'),site,'todo',0);
    add(t('Ses seviyelerini karşılaştır','Compare audio levels'),film,'doing',0);
    state=W.plan(state,{title:t('Arşivi düzenle','Organize the archive'),project:'',status:'todo',due:''}).apply(state);
    for(const [id,requires,priority] of [[8,4,'high'],[4,1,'normal'],[2,6,'low']]){
      state=globalThis.JarvisTaskNotes.plan(state,id,{text:'',priority,requires}).apply(state);
    }
  }
  // Tomorrow crosses the default threshold. Two days ahead only reaches it.
  if(document.body.dataset.demo==='capacity'||['#capacity','#en-capacity'].includes(location.hash)){
    add(t('Oturma planını çıkar','Prepare the seating plan'),event,'todo',1);
    add(t('Kurguyu gözden geçir','Review the edit'),film,'doing',1);
    add(t('Görselleri sıkıştır','Compress images'),site,'todo',2);
    const day=globalThis.JarvisCalendar.shift(W.day(),2);
    const reminder={id:state.nextId,title:t('Deneme hatırlatıcısı','Demo reminder'),at:Date.parse(day+'T10:00:25')};
    state={...state,nextId:state.nextId+1,revision:state.revision+1,reminders:[reminder]};
  }
  // Three different first choices and one date with every nearby slot occupied.
  if(document.body.dataset.demo==='times'||['#times','#en-times'].includes(location.hash)){
    const offsets=[[0],[0,15],[0,15,-15],Array.from({length:17},(_,i)=>(i-8)*15)];
    for(const [index,minutes] of offsets.entries()){
      const day=globalThis.JarvisCalendar.shift(W.day(),index+1);
      for(const offset of minutes){
        const id=state.nextId++,at=Date.parse(day+'T10:00:25')+offset*60000;
        state.reminders.push({id,title:t('Örnek saat ','Example time ')+id,at});
      }
    }
    state.revision++;
  }
  // Seven demo days always contain one Sunday and one special Wednesday closure.
  if(document.body.dataset.demo==='workdays'||['#workdays','#en-workdays'].includes(location.hash)){
    const today=W.day(),weekday=new Date(today+'T00:00:00Z').getUTCDay();
    const wednesday=globalThis.JarvisCalendar.shift(today,(3-weekday+7)%7);
    state=globalThis.JarvisWorkCalendar.plan(state,{week:[1,2,3,4,5,6],closed:[wednesday]}).apply(state);
  }
  const steps=['#steps','#en-steps'].includes(location.hash)||document.body.dataset.demo==='steps';
  const report=['#report','#en-report'].includes(location.hash)||document.body.dataset.start==='report';
  const undoSteps=['#step-history','#en-step-history'].includes(location.hash)||document.body.dataset.demo==='step-history';
  if(steps||report||undoSteps){
    const items=[
      {title:t('Menüyü dar ekranda aç','Open the menu on a narrow screen'),done:true},
      {title:t('Bağlantıları klavyeyle dene','Check links with the keyboard'),done:false},
      {title:t('Esc ile menüyü kapat','Close the menu with Escape'),done:false}
    ];
    state=globalThis.JarvisChecklists.plan(state,1,items).apply(state);
    if(undoSteps){
      state=globalThis.JarvisTaskHistory.configureSteps(state,true).apply(state);
      items[1].done=true;
      state=globalThis.JarvisChecklists.plan(state,1,items).apply(state);
      state=globalThis.JarvisChecklists.plan(state,1,null).apply(state);
    }
  }
  if(report){
    const lists=globalThis.JarvisChecklists;
    state=lists.plan(state,3,[
      {title:t('Zaman kodlarını doğrula','Verify time codes'),done:true},
      {title:t('Satır sonlarını incele','Review line breaks'),done:true}
    ]).apply(state);
    state=lists.plan(state,5,[
      {title:t('Taslağı gözden geçir','Review the draft'),done:true},
      {title:t('Son okumayı yap','Proofread the final copy'),done:false}
    ]).apply(state);
  }
  const notes=['#notes','#en-notes'].includes(location.hash)||document.body.dataset.demo==='notes';
  if(notes){
    function annotate(id,text,priority,requires){
      state=globalThis.JarvisTaskNotes.plan(state,id,{text,priority,requires}).apply(state);
    }
    annotate(1,t('Dar ekranda menüyü klavyeyle aç.','Open the menu with the keyboard on a narrow screen.'),'high',4);
    annotate(2,t('Salon kapasitesini kontrol et.','Check the venue capacity.'),'normal',6);
    annotate(4,t('Form etiketlerini gözden geçir.','Review the form labels.'),'low',null);
  }
  const batch=['#batch','#en-batch'].includes(location.hash)||document.body.dataset.demo==='batch';
  if(batch){
    const start=W.day(),end=globalThis.JarvisCalendar.shift(start,3);
    const plan=globalThis.JarvisRecurrence.plan(state,{title:t('Proje kontrolü','Project review'),project:site,
      start,end,frequency:'daily',time:'18:00'});
    state=plan.apply(state);
    const id=state.tasks.at(-1).id;
    const done=globalThis.JarvisCommands.preview(state,{kind:'done',id});
    state=globalThis.JarvisTaskHistory.command(state,done,'board').state;
  }
  globalThis.JarvisWorkPanel({root:document.getElementById('board'),lang,demo:true,editable:true,
    read:()=>state,save:plan=>{state=plan.apply(state)}});
  if(undoSteps){
    document.getElementById('openHistory').click();
    document.getElementById('stepHistoryOpen').click();
  }else if(steps)document.querySelector('[data-id="1"] .checklist-link').click();
  else if(notes)document.getElementById('openNotes').click();
  else if(batch)document.getElementById('openBatch').click();
  else if(['#repeat','#en-repeat'].includes(location.hash)||document.body.dataset.demo==='repeat')
    document.getElementById('openRepeat').click();
})();
