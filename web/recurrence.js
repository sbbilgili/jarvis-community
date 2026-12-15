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
  // Search local wall time, then check actual minutes. Never roll into another date.
  function alternatives(rows,time,reminders,now){
    const choices=new Map();
    if(!time||!reminders.length)return choices;
    const occupied=new Set(reminders.map(r=>Math.floor(r.at/60000)));
    const [hour,minute]=time.split(':').map(Number),start=hour*60+minute;
    const pad=n=>String(n).padStart(2,'0');
    for(const {due,at} of rows){
      if(at===null||!occupied.has(Math.floor(at/60000)))continue;
      const options=new Map();
      for(let step=1;step<=16&&options.size<3;step++){
        // For equal distances prefer the later time.
        const offset=Math.ceil(step/2)*15*(step%2?1:-1);
        const value=start+offset;
        if(value<0||value>=1440)continue;
        const label=pad(Math.floor(value/60))+':'+pad(value%60);
        let target;
        try{target=alarm(due,label)}catch(err){if(err.message==='gap')continue;throw err}
        if(target>now&&!occupied.has(Math.floor(target/60000)))options.set(label,target);
      }
      choices.set(due,options);
    }
    return choices;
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
    const removed=state.workHistory?Math.max(0,state.workHistory.length+rows.length-H.limit):0;
    const base=JSON.stringify(state);
    function expand(latest,stamp,selected){
      let next=latest;
      for(const row of selected){
        const id=next.nextId,work={project:group,due:row.due,started:false};
        const task={id,title:row.title,done:false,work};
        const reminder=row.at===null?null:{id:id+1,title:row.title,at:row.at};
        next=H.record(next,{...next,nextId:id+(reminder?2:1),revision:next.revision+1,
          tasks:[...next.tasks,task],reminders:reminder?[...next.reminders,reminder]:next.reminders},id,'board',stamp);
      }
      // Exercise the actual export limits, including UTF-8 bytes and the workspace header.
      B.encode(next,stamp,'work',space);
      return Groups.link(latest,next,selected,stamp);
    }
    if(rows.length)expand(state,now,rows);
    const choices=alternatives(rows,time,state.reminders,now);
    // A suggestion only creates a new immutable review. The original approval
    // guard and the batch receipt both use the exact timestamps in that review.
    function review(selected,changes,reviewedAt){
      function checkClock(stamp){
        if(!Number.isSafeInteger(stamp)||stamp<reviewedAt||W.day(new Date(stamp))!==today)throw Error('stale');
        for(const row of selected){
          if(row.at!==null&&(row.at<=stamp||row.at!==alarm(row.due,changes[row.due]||time)))throw Error('stale');
        }
      }
      // Iterate the plan, not the order of clicks. Only still-unresolved dates
      // with a visible suggestion participate in a combined selection.
      const pending=new Map(),timeChanges=[],skippedReminders=[];
      let count=0;
      for(const [i,{due,at}] of selected.entries()){
        if(at===null){
          // Never confuse a user opt-out with a retained or elapsed reminder.
          if(rows[i].at!==null)skippedReminders.push(due);
          continue;
        }
        count++;
        const to=changes[due],options=choices.get(due);
        if(to)timeChanges.push(Object.freeze({due,from:time,to}));
        else if(options?.size)pending.set(due,options.keys().next().value);
      }
      function checkedTime(i,label,stamp){
        const {due,at}=rows[i];
        const target=label===time?at:choices.get(due).get(label);
        if(target<=stamp||alarm(due,label)!==target)throw Error('stale');
        return target;
      }
      function revise(updates,stamp){
        if(!updates.size)throw Error('choice');
        for(const [due,label] of updates){
          const options=choices.get(due);
          const reset=label===time&&Object.hasOwn(changes,due);
          if(!options||skippedReminders.includes(due)||(!reset&&!options.has(label))||changes[due]===label)throw Error('choice');
        }
        checkClock(stamp);
        // Validate every replacement against the original preview before
        // returning a new draft. Do not substitute another time if one expired.
        const next={...changes};
        const revised=selected.map((row,i)=>{
          const {due}=row;
          if(!updates.has(due))return row;
          const label=updates.get(due),reset=label===time;
          const at=checkedTime(i,label,stamp);
          if(reset)delete next[due];else next[due]=label;
          return reset?rows[i]:Object.freeze({...row,at});
        });
        return review(Object.freeze(revised),next,stamp);
      }
      return Object.freeze({rows:selected,project:group,time,count,past,existing,elapsed,retained,removed,
        closed,skipClosed,calendarAvailable:!!calendar,changes:Object.freeze(changes),
        timeChanges:Object.freeze(timeChanges),suggestedCount:pending.size,
        skippedReminders:Object.freeze(skippedReminders),
        suggestions(due){
          return Object.freeze(skippedReminders.includes(due)?[]:Array.from(choices.get(due)?.keys()||[]));
        },
        withReminder(due,enabled,stamp=Date.now()){
          const i=rows.findIndex(row=>row.due===due);
          if(i<0||rows[i].at===null||typeof enabled!=='boolean'||enabled===(selected[i].at!==null))
            throw Error('choice');
          checkClock(stamp);
          // Retain a manual time in this draft only. An omitted row reaches
          // storage through the existing task-only path, without an alarm ID.
          const at=enabled?checkedTime(i,changes[due]||time,stamp):null;
          const revised=selected.slice();
          revised[i]=Object.freeze({...rows[i],at});
          return review(Object.freeze(revised),changes,stamp);
        },
        withTime(due,label,stamp=Date.now()){
          return revise(new Map([[due,label]]),stamp);
        },
        withSuggestions(stamp=Date.now()){
          return revise(pending,stamp);
        },
        restoreTimes(stamp=Date.now()){
          return revise(new Map(timeChanges.map(({due})=>[due,time])),stamp);
        },
        apply(latest,stamp=Date.now()){
          if(!selected.length)throw Error('empty');
          if(!C.valid(latest)||JSON.stringify(latest)!==base)throw Error('stale');
          checkClock(stamp);
          return expand(latest,stamp,selected);
        }
      });
    }
    return review(rows,{},now);
  }
  return Object.freeze({plan,limit});
});
