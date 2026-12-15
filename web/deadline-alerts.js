/* Optional desktop adapter. Only the live Work page loads this file. */
(function(root,build){
  if(typeof module==='object'&&module.exports)module.exports=build(require('./work.js'));
  else root.JarvisDeadlineAlerts=build(root.JarvisWork);
})(globalThis,W=>{
  'use strict';
  function create({provider,allowed,read,lang,onChange=()=>{},day=W.day}){
    let mode=provider&&typeof provider.requestPermission==='function'?'off':'unavailable';
    let token=0,lastDay='',message=null;
    function set(value){mode=value;onChange(mode)}
    function dismiss(){
      const previous=message;
      message=null;
      try{previous?.close()}catch{}
    }
    function stop(reason='off'){
      token++;dismiss();
      set(mode==='unavailable'?'unavailable':reason);
    }
    function sync(){
      if(mode!=='on')return;
      try{
        if(!allowed())return stop();
        if(provider.permission!=='granted')return stop('blocked');
        const today=day(),state=read();
        const pending=state.tasks.some(t=>!t.done&&t.work?.due&&t.work.due<=today);
        if(!pending){dismiss();return}
        if(lastDay===today)return;
        dismiss();
        const body=lang==='tr'?'Bugün teslim edilecek veya geciken işlerin var. Takvimi kontrol et.':
          'You have work due today or overdue. Check your calendar.';
        const note=new provider('Jarvis Community',{body,tag:'jarvis-community-work-due',silent:true});
        lastDay=today;message=note;
        note.onerror=()=>{if(message===note){lastDay='';stop('failed')}};
        note.onclose=()=>{if(message===note)message=null};
      }catch{stop('failed')}
    }
    async function enable(){
      if(mode==='unavailable'||mode==='pending'||mode==='on'||!allowed())return;
      const request=++token;
      set('pending');
      try{
        const result=provider.permission==='default'?await provider.requestPermission():provider.permission;
        if(request!==token)return;
        if(!allowed())return stop();
        if(result!=='granted')return stop(result==='denied'?'blocked':'off');
        set('on');sync();
      }catch{if(request===token)stop('failed')}
    }
    return Object.freeze({enable,stop,sync,get mode(){return mode}});
  }
  return Object.freeze({create});
});
