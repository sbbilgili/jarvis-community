// Everything in this example lives in memory and resets on reload.
(() => {
  'use strict';
  const W=globalThis.JarvisWork;
  const lang=['#en','#en-report','#en-calendar','#en-repeat','#en-schedule'].includes(location.hash)?'en':'tr';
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
  globalThis.JarvisWorkPanel({root:document.getElementById('board'),lang,demo:true,editable:true,
    read:()=>state,save:plan=>{state=plan.apply(state)}});
  if(['#repeat','#en-repeat'].includes(location.hash)||document.body.dataset.demo==='repeat')
    document.getElementById('openRepeat').click();
})();
