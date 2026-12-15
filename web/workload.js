/* Local deadline counts, never time estimates. Only live Work records enter this model. */
(function(root,build){
  if(typeof module==='object'&&module.exports)module.exports=build(require('./commands.js'),require('./work.js'),
    require('./calendar.js'),require('./task-history.js'),require('./backup.js'),require('./work-calendar.js'));
  else root.JarvisWorkload=build(root.JarvisCommands,root.JarvisWork,root.JarvisCalendar,root.JarvisTaskHistory,root.JarvisBackup,root.JarvisWorkCalendar);
})(globalThis,(C,W,K,H,B,Schedule)=>{
  'use strict';
  const defaultLimit=3,maxLimit=20;
  const rank={high:0,normal:1,low:2};
  const order=(a,b)=>(a.due||'~').localeCompare(b.due||'~')||rank[a.priority]-rank[b.priority]||a.id-b.id;
  function validLimit(n){
    if(!Number.isInteger(n)||n<1||n>maxLimit)throw Error('limit');
  }
  function openCounts(tasks){
    const counts=new Map();
    for(const task of tasks){
      const date=task.work?.due;
      if(!task.done&&date)counts.set(date,(counts.get(date)||0)+1);
    }
    return counts;
  }

  // Only inspect dates retained by the planner. One new task per date, across all projects.
  // Count absolute minutes so two local clock readings during a DST fold stay distinct.
  function previewPlan(state,rows,limit=defaultLimit){
    if(!C.valid(state)||!Array.isArray(rows))throw Error('invalid');
    validLimit(limit);
    const counts=openCounts(state.tasks),minutes=new Map(),days=[];
    const minute=at=>Math.floor(at/60000);
    for(const r of state.reminders){
      const key=minute(r.at);
      minutes.set(key,(minutes.get(key)||0)+1);
    }
    let overDays=0,collisionDays=0,previous='';
    for(const row of rows){
      if(!C.validDate(row?.due)||row.due<=previous)throw Error('date');
      const {due,at}=row;
      if(at!==null&&(!Number.isSafeInteger(at)||at<1||at>=8640000000000000||W.day(new Date(at))!==due))
        throw Error('time');
      const before=counts.get(due)||0,after=before+1;
      const excess=Math.max(0,after-limit);
      const conflicts=at===null?0:minutes.get(minute(at))||0;
      if(excess)overDays++;
      if(conflicts)collisionDays++;
      days.push(Object.freeze({due,before,after,excess,conflicts}));
      previous=due;
    }
    return Object.freeze({limit,overDays,collisionDays,days:Object.freeze(days)});
  }
  function describe(task){
    return {id:task.id,title:task.title,project:task.work?.project||'',due:task.work?.due||''};
  }
  function analyze(state,{today=W.day(),start=today,limit=defaultLimit,project=null}={}){
    if(!C.valid(state)||!C.validDate(today)||!C.validDate(start)||
       (project!==null&&typeof project!=='string'))throw Error('invalid');
    validLimit(limit);
    const days=new Map(),rows=[];
    for(let i=0;i<7;i++){
      const date=K.shift(start,i);
      if(!date)break;
      days.set(date,{date,count:0,excess:0});
    }
    // Resolve the direct predecessor in the workspace before filtering by project.
    const open=new Map(state.tasks.filter(task=>!task.done).map(task=>[task.id,task]));
    const notes=new Map(state.workNotes?.map(note=>[note.id,note]));
    for(const task of open.values()){
      const row=describe(task);
      if(project!==null&&C.titleKey(row.project)!==project)continue;
      const note=notes.get(task.id),previous=open.get(note?.requires);
      row.priority=note?.priority||'normal';
      row.previous=previous?describe(previous):null;
      row.late=!!row.due&&row.due<today;
      rows.push(row);
      const day=days.get(row.due);
      if(day)day.count++;
    }
    rows.sort(order);
    for(const day of days.values())day.excess=Math.max(0,day.count-limit);
    const calendar=Schedule.read(state);
    const closed=calendar?rows.filter(r=>r.due&&Schedule.isClosed(calendar,r.due)):[];
    const week=rows.filter(r=>days.has(r.due)),busy=rows.filter(r=>days.get(r.due)?.excess);
    return {today,start,limit,days:[...days.values()],busyDays:[...days.values()].filter(d=>d.excess).length,
      week,busy,closed,late:rows.filter(r=>r.late),waiting:rows.filter(r=>r.previous),undated:rows.filter(r=>!r.due)};
  }
  function context(state,id,today,limit){
    if(!C.valid(state)||!Number.isSafeInteger(state.revision+1)||!C.validDate(today))throw Error('invalid');
    validLimit(limit);
    const mode=H.inspect(state);
    if(mode==='damaged')throw Error('history');
    const open=new Map(state.tasks.filter(t=>!t.done).map(t=>[t.id,t]));
    const task=open.get(id);
    if(!task)throw Error('stale');
    return {open,mode,from:task.work?.due||''};
  }

  // Pure advice about one deadline. No project filter, storage access or write plan.
  // We know dates, not times, so suggestions leave linked tasks on different days.
  const horizon=14;
  function suggest(state,id,{today=W.day(),limit=defaultLimit,weekdaysOnly=false}={}){
    if(typeof weekdaysOnly!=='boolean')throw Error('invalid');
    const {open,from}=context(state,id,today,limit);
    const calendar=Schedule.read(state);
    if(!calendar)throw Error('calendar');
    const counts=openCounts(open.values());
    let after='',before='',missing=0,priority='normal';
    for(const note of state.workNotes||[]){
      if(note.id===id){
        priority=note.priority;
        const previous=open.get(note.requires);
        if(previous){
          after=previous.work?.due||'';
          if(!after)missing++;
        }
      }
      if(note.requires!==id||!open.has(note.id))continue;
      const due=open.get(note.id).work?.due;
      if(!due)missing++;
      else if(!before||due<before)before=due;
    }
    const choices=[];
    let end=today,inBounds=0,alternatives=0,scheduled=0,working=0;
    for(let offset=0;offset<horizon;offset++){
      const date=K.shift(today,offset);
      if(!date)break;
      end=date;
      if(missing||date<=after||(before&&date>=before))continue;
      inBounds++;
      if(date===from)continue;
      alternatives++;
      if(Schedule.isClosed(calendar,date))continue;
      scheduled++;
      const day=new Date(date+'T00:00:00Z').getUTCDay();
      if(weekdaysOnly&&(day===0||day===6))continue;
      working++;
      const count=counts.get(date)||0;
      if(count>=limit)continue;
      choices.push(Object.freeze({date,count,later:!!from&&date>from}));
    }
    // For equal loads, use chronological order regardless of browser locale.
    choices.sort((a,b)=>{
      const chronological=a.date<b.date?-1:a.date>b.date?1:0;
      if(priority==='high')return chronological;
      if(priority==='normal'&&a.later!==b.later)return a.later?1:-1;
      return a.count-b.count||chronological;
    });
    const reason=choices.length?null:missing?'missing':!inBounds?'links':
      !alternatives?'current':!scheduled?'closed':!working?'weekend':'full';
    return Object.freeze({today,end,priority,after,before,missing,limit,reason,
      options:Object.freeze(choices.slice(0,3))});
  }

  // A date-only change must preserve even legacy titles and project spellings verbatim.
  function plan(state,id,due,{space=null,limit=defaultLimit,today=W.day()}={}){
    const {open,from,mode}=context(state,id,today,limit);
    if(!C.validDate(due))throw Error('date');
    if(from===due)throw Error('same');
    let targetCount=0,sourceCount=0,earlierDependents=0,previous=null;
    for(const item of open.values()){
      if(item.work?.due===due)targetCount++;
      if(from&&item.work?.due===from)sourceCount++;
    }
    for(const note of state.workNotes||[]){
      if(note.id===id&&open.has(note.requires))previous=Object.freeze(describe(open.get(note.requires)));
      const deadline=open.get(note.id)?.work?.due;
      if(note.requires===id&&deadline&&deadline<due)earlierDependents++;
    }
    const base=JSON.stringify(state);
    function change(current){
      const tasks=current.tasks.map(t=>t.id!==id?t:
        {...t,work:{project:t.work?.project||'',started:t.work?.started??false,due}});
      return {...current,tasks,revision:current.revision+1};
    }
    B.encode(change(state),Date.now(),'work',space);
    return Object.freeze({id,from,due,sourceCount,targetCount,overLimit:targetCount+1>limit,late:due<today,
      previous,earlierDependents,tracked:mode==='on',evicts:state.workHistory?.length===H.limit,
      apply(latest,now=Date.now()){
        if(!Number.isSafeInteger(now)||!C.valid(latest)||JSON.stringify(latest)!==base||W.day(new Date(now))!==today)throw Error('stale');
        return H.record(latest,change(latest),id,'board',now);
      }});
  }
  return Object.freeze({defaultLimit,maxLimit,analyze,suggest,plan,previewPlan});
});
