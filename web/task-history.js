/* Optional local undo for single Work tasks. No complete list or reminder snapshots. */
(function(root,build){
  if(typeof module==='object'&&module.exports)module.exports=build(require('./commands.js'));
  else root.JarvisTaskHistory=build(root.JarvisCommands);
})(globalThis,C=>{
  'use strict';
  const limit=50,stepLimit=20;
  const exact=(value,keys)=>value!==null&&typeof value==='object'&&!Array.isArray(value)&&
    Object.keys(value).length===keys.length&&keys.every(k=>Object.hasOwn(value,k));
  const time=n=>Number.isSafeInteger(n)&&n>=0&&n<8640000000000000;
  const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  const find=(state,id)=>state.tasks.find(t=>t.id===id)??null;
  const taskId=entry=>(entry.after||entry.before).id;
  function snapshot(value){
    if(!value)return null;
    const {id,title,done,work}=value;
    return work?{id,title,done,work:{project:work.project,due:work.due,started:work.started}}:{id,title,done};
  }
  function validTask(task,nextId){
    if(task===null)return true;
    return (exact(task,['id','title','done'])||exact(task,['id','title','done','work']))&&
      C.valid({revision:0,nextId,tasks:[task],reminders:[]});
  }
  function inspectTasks(state){
    if(!Object.hasOwn(state,'workHistory'))return 'off';
    const list=state.workHistory;
    if(!Array.isArray(list)||list.length>limit)return 'damaged';
    let last=0;
    for(const entry of list){
      if(!exact(entry,['revision','at','source','before','after','undoneAt']))return 'damaged';
      const {revision,at,source,before,after,undoneAt}=entry;
      if(!Number.isSafeInteger(revision)||revision<=last||revision>state.revision||
        !time(at)||(undoneAt!==null&&!time(undoneAt))||!['board','home'].includes(source)||
        !validTask(before,state.nextId)||!validTask(after,state.nextId)||
        (before&&after&&before.id!==after.id)||same(snapshot(before),snapshot(after)))return 'damaged';
      last=revision;
    }
    return 'on';
  }
  // Step history needs its own opt-in. Validate the per-task chain backwards
  // from the actual saved list. Only its oldest retained boundary may be missing.
  function inspect(state){
    const mode=inspectTasks(state);
    if(!Object.hasOwn(state,'workStepHistory'))return mode;
    const log=state.workStepHistory;
    if(mode!=='on'||!Array.isArray(log)||log.length>stepLimit)return 'damaged';
    if(!log.length)return mode;
    const owners=new Set(state.tasks.map(task=>task.id));
    const expected=new Map(state.workChecklists?.map(list=>[list.id,list.items]));
    const taskRevisions=new Set(state.workHistory.map(e=>e.revision));
    const equal=(a,b)=>a===null||b===null?a===b:
      a.length===b.length&&a.every((step,i)=>step.title===b[i].title&&step.done===b[i].done);
    let newer=Infinity;
    for(let i=log.length-1;i>=0;i--){
      const entry=log[i];
      if(!exact(entry,['revision','at','id','before','after']))return 'damaged';
      const {id,revision,at,before,after}=entry;
      if(!owners.has(id)||!time(at)||!Number.isSafeInteger(revision)||revision<1||
        revision>=newer||revision>state.revision||taskRevisions.has(revision)||
        (before!==null&&C.checklistError(before))||(after!==null&&C.checklistError(after))||
        equal(before,after)||!equal(after,expected.get(id)??null))return 'damaged';
      expected.set(id,before);
      newer=revision;
    }
    return mode;
  }
  // State and history are serialized by the existing writer in a single operation.
  function record(state,next,id,source,now=Date.now()){
    const mode=inspect(state);
    if(mode==='off')return next;
    if(mode!=='on')throw Error('history');
    const before=snapshot(find(state,id)),after=snapshot(find(next,id));
    if(same(before,after))return next;
    const entry={revision:next.revision,at:now,source,before,after,undoneAt:null};
    const result={...next,workHistory:[...state.workHistory.slice(1-limit),entry]};
    if(Object.hasOwn(result,'workBatches')){
      const first=result.workHistory[0].revision;
      const groups=Array.isArray(result.workBatches)?result.workBatches.filter(g=>g?.first>=first):[];
      if(groups.length)result.workBatches=groups;
      else delete result.workBatches;
    }
    if(inspect(result)!=='on')throw Error('history');
    return result;
  }
  function command(state,draft,source='home',now=Date.now()){
    const out=C.apply(state,draft,now);
    if(out.kind!=='saved'||(!Object.hasOwn(state,'workHistory')&&!Object.hasOwn(state,'workStepHistory')))return out;
    if(draft.action==='clear'){
      // Bulk clearing is irreversible, including any retained titles.
      delete out.state.workHistory;
      delete out.state.workBatches;
      delete out.state.workStepHistory;
    }else if(['add','rename','done','reopen','remove'].includes(draft.action)){
      const id=draft.action==='add'?state.nextId:draft.id;
      out.state=record(state,out.state,id,source,now);
    }
    return out;
  }
  function plan(state,transition){
    if(!C.valid(state)||!Number.isSafeInteger(state.revision+1))throw Error('invalid');
    const base=JSON.stringify(state);
    return Object.freeze({apply(latest,now=Date.now()){
      if(!C.valid(latest)||JSON.stringify(latest)!==base)throw Error('stale');
      const result=transition({...latest,revision:latest.revision+1},now);
      if(!C.valid(result)||inspect(result)==='damaged')throw Error('invalid');
      return result;
    }});
  }
  function configure(state,enabled){
    const mode=inspect(state);
    if(enabled!==true&&enabled!==false)throw Error('invalid');
    if(enabled&&mode!=='off'||!enabled&&mode==='off')throw Error('same');
    return plan(state,next=>{
      delete next.workBatches;
      delete next.workStepHistory;
      if(enabled)next.workHistory=[];
      else delete next.workHistory;
      return next;
    });
  }
  function configureSteps(state,enabled){
    if(typeof enabled!=='boolean')throw Error('invalid');
    if(inspectTasks(state)!=='on')throw Error('history');
    if(enabled===Object.hasOwn(state,'workStepHistory'))throw Error('same');
    return plan(state,next=>{
      if(enabled)next.workStepHistory=[];
      else delete next.workStepHistory;
      return next;
    });
  }
  // Only the newest non-reverted change for a given task can be reversed.
  function candidate(state,revision){
    if(inspect(state)!=='on')throw Error('history');
    const rows=state.workHistory;
    const entry=rows.find(e=>e.revision===revision);
    if(!entry||entry.undoneAt!==null)throw Error('stale');
    const id=taskId(entry);
    if(rows.some(e=>e.revision>revision&&e.undoneAt===null&&taskId(e)===id))throw Error('newer');
    if(!entry.before&&C.linked(state,id))throw Error('linked');
    const current=find(state,id);
    if(!same(snapshot(current),snapshot(entry.after))||
       (current&&!validTask(current,state.nextId))||
       state.reminders.some(r=>r.id===id))throw Error('stale');
    if(entry.before&&state.tasks.some(t=>t.id!==id&&C.titleKey(t.title)===C.titleKey(entry.before.title)))throw Error('duplicate');
    return entry;
  }
  function check(state,revision){candidate(state,revision)}
  function undo(state,revision){
    candidate(state,revision);
    return plan(state,(next,now)=>{
      const entry=candidate(next,revision),id=taskId(entry);
      if(!entry.before){
        next.tasks=next.tasks.filter(t=>t.id!==id);
        next=C.pruneStepHistory(next,new Set([id]));
      }else if(!entry.after){
        const pos=next.tasks.findIndex(t=>t.id>id);
        next.tasks=next.tasks.slice();
        next.tasks.splice(pos<0?next.tasks.length:pos,0,snapshot(entry.before));
      }else{
        next.tasks=next.tasks.map(t=>t.id===id?snapshot(entry.before):t);
      }
      next.workHistory=next.workHistory.map(e=>e.revision===revision?{...e,undoneAt:now}:e);
      return next;
    });
  }
  return Object.freeze({limit,stepLimit,inspect,inspectTasks,taskId,command,record,configure,configureSteps,check,undo});
});
