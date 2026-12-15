/* Expand a finite calendar rule into ordinary Work records. No stored scheduler. */
(function(root,build){
  if(typeof module==='object'&&module.exports)module.exports=build(require('./commands.js'),
    require('./work.js'),require('./task-history.js'),require('./backup.js'),require('./batches.js'),require('./work-calendar.js'));
  else root.JarvisRecurrence=build(root.JarvisCommands,root.JarvisWork,root.JarvisTaskHistory,root.JarvisBackup,root.JarvisBatches,root.JarvisWorkCalendar);
})(globalThis,(C,W,H,B,Groups,Calendar)=>{
  'use strict';
  const limit=50;
  const frequencies=['daily','weekly','monthly'];
  const dayMs=86400000;
  function dates({start,end,frequency,weekdays}){
    if(!C.validDate(start)||!C.validDate(end)||start>end||!frequencies.includes(frequency))throw Error('range');
    const first=Date.parse(start),last=Date.parse(end);
    if(last-first>=366*dayMs)throw Error('range');
    const weekly=frequency==='weekly';
    if(weekly&&(!Array.isArray(weekdays)||!weekdays.length||weekdays.length>7||
      !Array.from(weekdays).every(n=>Number.isInteger(n)&&n>=1&&n<=7)))throw Error('days');
    const anchor=Number(start.slice(-2)),result=[];
    // Use UTC for date fields only. A short month never changes the anchor.
    for(let ms=first;ms<=last;ms+=dayMs){
      const d=new Date(ms);
      if(weekly&&!weekdays.includes(d.getUTCDay()||7))continue;
      if(frequency==='monthly'&&d.getUTCDate()!==anchor&&
        !(d.getUTCDate()<anchor&&new Date(ms+dayMs).getUTCDate()===1))continue;
      result.push(d.toISOString().slice(0,10));
    }
    return result;
  }
  function alarm(day,time){
    const d=new Date(day+'T'+time+':00');
    // Reject a local time in a DST gap instead of silently rolling it forward.
    if(W.day(d)!==day||d.getHours()!==Number(time.slice(0,2))||
      d.getMinutes()!==Number(time.slice(3)))throw Error('gap');
    return d.getTime();
  }
  function plan(state,input,{space=null,now=Date.now()}={}){
    if(!C.valid(state)||H.inspect(state)==='damaged'||!Number.isSafeInteger(now))throw Error('invalid');
    const title=typeof input?.title==='string'?input.title.trim():'';
    const project=typeof input?.project==='string'?input.project.trim():null;
    if(!title||!C.titleKey(title)||title.length>87||/[\u0000-\u001f\u007f]/.test(title))throw Error('title');
    if(!C.validWork({project,due:'',started:false}))throw Error('project');
    const group=W.projects(state.tasks).get(C.titleKey(project))??project;
    const {time='',skipClosed=false}=input;
    if(typeof skipClosed!=='boolean')throw Error('policy');
    const calendar=Calendar.read(state);
    if(skipClosed&&!calendar)throw Error('calendar');
    if(typeof time!=='string'||(time&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)))throw Error('time');
    const today=W.day(new Date(now));
    if(!C.validDate(today))throw Error('invalid');
    const names=new Set(state.tasks.map(t=>C.titleKey(t.title)));
    if(names.size!==state.tasks.length)throw Error('invalid');
    const alarms=new Set(state.reminders.map(r=>C.titleKey(r.title)));
    const rows=[],closed=[];
    let past=0,existing=0,elapsed=0,retained=0;
    for(const due of dates(input)){
      if(due<today){past++;continue}
      const name=title+' · '+due,key=C.titleKey(name);
      if(names.has(key)){existing++;continue}
      // Count each date once. Never allocate alarms, IDs or history for an omitted date.
      const reason=calendar&&Calendar.closure(calendar,due);
      if(reason){
        closed.push(Object.freeze({due,reason}));
        if(skipClosed)continue;
      }
      if(rows.length>=limit)throw Error('limit');
      let at=null;
      if(time){
        if(alarms.has(key))retained++;
        else{
          const target=alarm(due,time);
          if(target<=now)elapsed++;
          else at=target;
        }
      }
      rows.push(Object.freeze({title:name,due,at}));
    }
    Object.freeze(rows);Object.freeze(closed);
    const count=rows.filter(r=>r.at!==null).length;
    const removed=state.workHistory?Math.max(0,state.workHistory.length+rows.length-H.limit):0;
    const base=JSON.stringify(state);
    function expand(latest,stamp){
      let next=latest;
      for(const row of rows){
        const id=next.nextId,work={project:group,due:row.due,started:false};
        const task={id,title:row.title,done:false,work};
        const reminder=row.at===null?null:{id:id+1,title:row.title,at:row.at};
        next=H.record(next,{...next,nextId:id+(reminder?2:1),revision:next.revision+1,
          tasks:[...next.tasks,task],reminders:reminder?[...next.reminders,reminder]:next.reminders},id,'board',stamp);
      }
      // Exercise the actual export limits, including UTF-8 bytes and the workspace header.
      B.encode(next,stamp,'work',space);
      return Groups.link(latest,next,rows,stamp);
    }
    if(rows.length)expand(state,now);
    return Object.freeze({rows,project:group,time,count,past,existing,elapsed,retained,removed,
      closed,skipClosed,calendarAvailable:!!calendar,
      apply(latest,stamp=Date.now()){
        if(!rows.length)throw Error('empty');
        if(!Number.isSafeInteger(stamp)||stamp<now||W.day(new Date(stamp))!==today||
          !C.valid(latest)||JSON.stringify(latest)!==base)throw Error('stale');
        for(const row of rows){
          if(row.at!==null&&(row.at<=stamp||row.at!==alarm(row.due,time)))throw Error('stale');
        }
        return expand(latest,stamp);
      }
    });
  }
  return Object.freeze({plan,limit});
});
