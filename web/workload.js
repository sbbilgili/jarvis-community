/* Local deadline counts, never time estimates. Only live Work records enter this model. */
(function(root,build){
  if(typeof module==='object'&&module.exports)module.exports=build(require('./commands.js'),require('./work.js'),
    require('./calendar.js'),require('./task-history.js'),require('./backup.js'));
  else root.JarvisWorkload=build(root.JarvisCommands,root.JarvisWork,root.JarvisCalendar,root.JarvisTaskHistory,root.JarvisBackup);
})(globalThis,(C,W,K,H,B)=>{
  'use strict';
  const defaultLimit=3,maxLimit=20;
  const rank={high:0,normal:1,low:2};
  const order=(a,b)=>(a.due||'~').localeCompare(b.due||'~')||rank[a.priority]-rank[b.priority]||a.id-b.id;
  function validLimit(n){
    if(!Number.isInteger(n)||n<1||n>maxLimit)throw Error('limit');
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
    const week=rows.filter(r=>days.has(r.due)),busy=rows.filter(r=>days.get(r.due)?.excess);
    return {today,start,limit,days:[...days.values()],busyDays:[...days.values()].filter(d=>d.excess).length,
      week,busy,late:rows.filter(r=>r.late),waiting:rows.filter(r=>r.previous),undated:rows.filter(r=>!r.due)};
  }
  // A date-only change must preserve even legacy titles and project spellings verbatim.
  function plan(state,id,due,{space=null,limit=defaultLimit,today=W.day()}={}){
    if(!C.valid(state)||!Number.isSafeInteger(state.revision+1)||!C.validDate(today))throw Error('invalid');
    validLimit(limit);
    if(!C.validDate(due))throw Error('date');
    const mode=H.inspect(state);
    if(mode==='damaged')throw Error('history');
    const open=new Map(state.tasks.filter(t=>!t.done).map(t=>[t.id,t]));
    const task=open.get(id);
    if(!task)throw Error('stale');
    const from=task.work?.due||'';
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
  return Object.freeze({defaultLimit,maxLimit,analyze,plan});
});
