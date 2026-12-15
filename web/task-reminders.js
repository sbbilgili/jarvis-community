/* Task titles are copied on creation. Later edits target reminder IDs only. */
(function(root,build){
  if(typeof module==='object'&&module.exports)module.exports=build(require('./commands.js'),require('./work.js'),
    require('./task-history.js'),require('./backup.js'),require('./work-calendar.js'),require('./reminder-times.js'));
  else root.JarvisTaskReminders=build(root.JarvisCommands,root.JarvisWork,root.JarvisTaskHistory,
    root.JarvisBackup,root.JarvisWorkCalendar,root.JarvisReminderTimes);
})(globalThis,(C,W,H,B,Calendar,Times)=>{
  'use strict';
  const minute=at=>Math.floor(at/60000);
  const offset=at=>new Date(at).getTimezoneOffset();
  function plan(state,id,input,options){
    return review(state,id,input,options,false);
  }
  function move(state,id,input,options){
    return review(state,id,input,options,true);
  }
  function review(state,id,input,{space=null,now=Date.now()}={},moving,restore=null){
    if(!C.valid(state)||H.inspect(state)==='damaged'||!Number.isSafeInteger(now)||now<0||
      (!moving&&!Number.isSafeInteger(state.nextId+1))||!Number.isSafeInteger(state.revision+1))throw Error('invalid');
    const today=W.day(new Date(now));
    if(!C.validDate(today))throw Error('invalid');
    const source=(moving?state.reminders:state.tasks).find(item=>item.id===id);
    if(!source||(!moving&&source.done))throw Error(moving?'reminder':'task');
    const {date,time}=input||{};
    if(!C.validDate(date))throw Error('date');
    if(!Times.valid(time))throw Error('time');
    // Only an undo receipt may supply a previously stored exact instant.
    const at=restore??Times.alarm(date,time);
    if(at<=now)throw Error('past');
    const previous=moving?source.at:null;
    if(moving&&minute(previous)===minute(at))throw Error('same');
    const title=source.title,key=C.titleKey(title);
    const matching=[];
    let conflicts=0,duplicate=false;
    let reversible=moving&&restore===null&&previous>now&&Number.isSafeInteger(state.revision+2);
    for(const r of state.reminders){
      if(moving&&r.id===id)continue;
      const same=key===C.titleKey(r.title);
      if(same&&r.at>now)matching.push(r.at);
      if(same&&reversible&&minute(r.at)===minute(previous))reversible=false;
      if(minute(r.at)===minute(at)){
        conflicts++;
        if(same)duplicate=true;
      }
    }
    // Leave the old minute occupied for suggestions so no button offers a no-op.
    const slots=restore===null?Times.alternatives([{due:date,at}],time,state.reminders,now).get(date):null;
    const calendar=Calendar.read(state),due=moving?null:source.work?.due;
    const base=JSON.stringify(state),zone=offset(at),oldZone=moving?offset(previous):null;
    function change(latest,stamp){
      const next={...latest,revision:latest.revision+1};
      if(moving)next.reminders=latest.reminders.map(r=>r.id===id?{...r,at}:r);
      else{
        next.reminders=[...latest.reminders,{id:latest.nextId,title,at}];
        next.nextId++;
      }
      B.encode(next,stamp,'work',space);
      return next;
    }
    const proposed=duplicate?null:change(state,now);
    const expected=reversible&&!duplicate?JSON.stringify(proposed):null;
    function undo(latest,stamp=Date.now()){
      if(!Number.isSafeInteger(stamp)||stamp<now||stamp>=previous||offset(previous)!==oldZone||
        offset(at)!==zone||!C.valid(latest)||JSON.stringify(latest)!==expected)throw Error('stale');
      const d=new Date(previous);
      return review(latest,id,{date:W.day(d),time:d.toTimeString().slice(0,5)},{space,now:stamp},true,previous);
    }
    return Object.freeze({id,title,date,time,at,conflicts,duplicate,
      ...(moving?{previous}:{}),...(expected?{undo}:{}),
      matching:Object.freeze(matching.sort((a,b)=>a-b)),
      afterDue:!!due&&date>due,closed:calendar?Calendar.isClosed(calendar,date):null,
      suggestions:Object.freeze(Array.from(slots?.keys()||[])),
      apply(latest,stamp=Date.now()){
        if(duplicate)throw Error('duplicate');
        if(!Number.isSafeInteger(stamp)||stamp<now||stamp>=at||W.day(new Date(stamp))!==today||
          offset(at)!==zone||(moving&&offset(previous)!==oldZone)||
          !C.valid(latest)||JSON.stringify(latest)!==base)throw Error('stale');
        if(restore===null){
          let current;
          try{current=Times.alarm(date,time)}catch{throw Error('stale')}
          if(current!==at)throw Error('stale');
        }
        return change(latest,stamp);
      }
    });
  }
  return Object.freeze({plan,move});
});
