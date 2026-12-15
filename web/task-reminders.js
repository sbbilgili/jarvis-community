/* Select by task ID once. Store a normal, independent reminder after review. */
(function(root,build){
  if(typeof module==='object'&&module.exports)module.exports=build(require('./commands.js'),require('./work.js'),
    require('./task-history.js'),require('./backup.js'),require('./work-calendar.js'),require('./reminder-times.js'));
  else root.JarvisTaskReminders=build(root.JarvisCommands,root.JarvisWork,root.JarvisTaskHistory,
    root.JarvisBackup,root.JarvisWorkCalendar,root.JarvisReminderTimes);
})(globalThis,(C,W,H,B,Calendar,Times)=>{
  'use strict';
  function plan(state,id,input,{space=null,now=Date.now()}={}){
    if(!C.valid(state)||H.inspect(state)==='damaged'||!Number.isSafeInteger(now)||now<0||
      !Number.isSafeInteger(state.nextId+1)||!Number.isSafeInteger(state.revision+1))throw Error('invalid');
    const today=W.day(new Date(now));
    if(!C.validDate(today))throw Error('invalid');
    const task=state.tasks.find(t=>t.id===id);
    if(!task||task.done)throw Error('task');
    const {date,time}=input||{};
    if(!C.validDate(date))throw Error('date');
    if(!Times.valid(time))throw Error('time');
    const at=Times.alarm(date,time);
    if(at<=now)throw Error('past');
    const title=task.title,key=C.titleKey(title),minute=Math.floor(at/60000);
    const matching=[];
    let conflicts=0,duplicate=false;
    for(const r of state.reminders){
      const same=key===C.titleKey(r.title);
      if(same&&r.at>now)matching.push(r.at);
      if(Math.floor(r.at/60000)===minute){
        conflicts++;
        if(same)duplicate=true;
      }
    }
    const slots=Times.alternatives([{due:date,at}],time,state.reminders,now).get(date);
    const calendar=Calendar.read(state),due=task.work?.due;
    const base=JSON.stringify(state);
    function append(latest,stamp){
      const reminder={id:latest.nextId,title,at};
      const next={...latest,revision:latest.revision+1,nextId:latest.nextId+1,reminders:[...latest.reminders,reminder]};
      B.encode(next,stamp,'work',space);
      return next;
    }
    if(!duplicate)append(state,now);
    return Object.freeze({id,title,date,time,at,conflicts,duplicate,
      matching:Object.freeze(matching.sort((a,b)=>a-b)),
      afterDue:!!due&&date>due,closed:calendar?Calendar.isClosed(calendar,date):null,
      suggestions:Object.freeze(Array.from(slots?.keys()||[])),
      apply(latest,stamp=Date.now()){
        if(duplicate)throw Error('duplicate');
        if(!Number.isSafeInteger(stamp)||stamp<now||stamp>=at||W.day(new Date(stamp))!==today||
          !C.valid(latest)||JSON.stringify(latest)!==base)throw Error('stale');
        // A time zone change can move the selected minute or make it disappear.
        let current;
        try{current=Times.alarm(date,time)}catch{throw Error('stale')}
        if(current!==at)throw Error('stale');
        return append(latest,stamp);
      }
    });
  }
  return Object.freeze({plan});
});
