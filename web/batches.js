/* Group only tasks created by a single approval. Never infer membership from dates or text. */
(function(root,build){
  if(typeof module==='object'&&module.exports)module.exports=build(require('./commands.js'),require('./task-history.js'));
  else root.JarvisBatches=build(root.JarvisCommands,root.JarvisTaskHistory);
})(globalThis,(C,H)=>{
  'use strict';
  const temporary=new WeakSet();
  const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  const validTime=n=>Number.isSafeInteger(n)&&n>=0&&n<8640000000000000;
  // The only persistent metadata is an index into the optional history.
  // The i-th alarm slot is null unless this approval actually allocated it.
  function link(before,next,rows,stamp){
    if(rows.length<2||H.inspect(next)!=='on')return next;
    const groups=Array.isArray(next.workBatches)?next.workBatches:[];
    const group={first:before.revision+1,id:before.nextId,stamp,times:rows.map(r=>r.at)};
    return {...next,workBatches:[...groups,group]};
  }
  // Without history, only an immediate undo in this page is available.
  // Keep just the newly created records until the next change or reload.
  function recent(next,rows){
    if(rows.length<2||rows.length>H.limit||H.inspect(next)!=='off')return null;
    const tasks=next.tasks.slice(-rows.length);
    const entries=tasks.map((task,i)=>{
      if(task.title!==rows[i].title||task.work?.due!==rows[i].due||task.done||task.work.started)throw Error('batch');
      const after=Object.freeze({...task,work:Object.freeze({...task.work})});
      return Object.freeze({after,at:rows[i].at});
    });
    const receipt=Object.freeze({revision:next.revision,nextId:next.nextId,entries:Object.freeze(entries)});
    temporary.add(receipt);
    return receipt;
  }
  function groupsFor(state,receipt){
    const mode=H.inspect(state);
    if(mode==='off'){
      return temporary.has(receipt)&&receipt.revision===state.revision&&receipt.nextId===state.nextId?
        [{first:receipt.revision,entries:receipt.entries}]:[];
    }
    if(mode!=='on'||!Array.isArray(state.workBatches)||state.workBatches.length>H.limit/2)return [];
    const changes=new Map(state.workHistory.map(e=>[e.revision,e]));
    const result=[];
    let lastRevision=0,lastId=0;
    for(const item of state.workBatches){
      if(!item||typeof item!=='object'||Object.keys(item).length!==4)return [];
      const {first,id,stamp,times}=item;
      if(!Number.isSafeInteger(first)||first<=lastRevision||!Number.isSafeInteger(id)||id<=lastId||
        !validTime(stamp)||!Array.isArray(times)||times.length<2||times.length>H.limit)return [];
      const entries=[];
      let taskId=id;
      for(let i=0;i<times.length;i++){
        const change=changes.get(first+i),task=change?.after,at=times[i];
        if(!task?.work||task.done||task.work.started||!task.work.due||task.id!==taskId||
          change.before!==null||change.source!=='board'||change.at!==stamp||
          (at!==null&&(!validTime(at)||at<=stamp||taskId+1>=state.nextId)))return [];
        // Verify the saved link against the original generated snapshots only.
        // The current title is never used to discover other members.
        const previous=entries.at(-1)?.after;
        if(!task.title.endsWith(' · '+task.work.due)||
          (previous&&(previous.work.project!==task.work.project||previous.work.due>=task.work.due||
            previous.title.slice(0,-13)!==task.title.slice(0,-13))))return [];
        entries.push({after:task,revision:change.revision,at,undone:change.undoneAt!==null});
        taskId+=at===null?1:2;
      }
      lastRevision=first+times.length-1;lastId=taskId-1;
      if(entries.some(e=>!e.undone))result.push({first,entries});
    }
    return result.reverse();
  }
  function list(state,receipt=null){
    if(!C.valid(state))throw Error('invalid');
    const tasks=new Map(state.tasks.map(t=>[t.id,t]));
    const alarms=new Map(state.reminders.map(r=>[r.id,r]));
    return groupsFor(state,receipt).map(({first,entries})=>{
      const rows=entries.map(({after,revision,at,undone})=>{
        const {id,title,work}=after,task=tasks.get(id);
        let eligible=!undone&&same(task,after)&&!C.linked(state,id);
        if(eligible&&revision!==undefined){
          try{H.check(state,revision)}catch{eligible=false}
        }
        const alarm=alarms.get(id+1);
        const paired=at!==null&&alarm?.title===title&&alarm.at===at;
        return {id,title,due:work.due,project:work.project,eligible,revision,alarm:paired?alarm.id:null};
      });
      return {first,rows};
    });
  }
  function plan(state,first,ids,includeAlarms=false,receipt=null){
    if(!Array.isArray(ids)||!ids.length||ids.length>H.limit||new Set(ids).size!==ids.length||
      typeof includeAlarms!=='boolean'||!Number.isSafeInteger(state?.revision+1))throw Error('selection');
    const group=list(state,receipt).find(g=>g.first===first);
    const chosen=new Set(ids);
    const rows=group?.rows.filter(r=>chosen.has(r.id)&&r.eligible);
    if(!rows||rows.length!==ids.length)throw Error('selection');
    const removing=new Set(includeAlarms?rows.filter(r=>r.alarm!==null).map(r=>r.alarm):[]);
    const revisions=new Set(rows.map(r=>r.revision));
    const base=JSON.stringify(state);
    return Object.freeze({rows:Object.freeze(rows.map(r=>Object.freeze(r))),alarmCount:removing.size,
      apply(latest,now=Date.now()){
        if(!validTime(now)||!C.valid(latest)||JSON.stringify(latest)!==base)throw Error('stale');
        const next=C.pruneStepHistory({...latest,revision:latest.revision+1,
          tasks:latest.tasks.filter(t=>!chosen.has(t.id)),reminders:latest.reminders.filter(r=>!removing.has(r.id))},chosen);
        if(latest.workHistory)next.workHistory=latest.workHistory.map(e=>revisions.has(e.revision)?{...e,undoneAt:now}:e);
        if(!C.valid(next)||H.inspect(next)==='damaged'||latest.tasks.length-next.tasks.length!==chosen.size||
          latest.reminders.length-next.reminders.length!==removing.size)throw Error('invalid');
        return next;
      }});
  }
  return Object.freeze({link,recent,list,plan});
});
