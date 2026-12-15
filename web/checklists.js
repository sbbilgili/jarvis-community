/* A preview holds the ordered steps the user reviewed. It never changes the parent status. */
(function(root,build){
  if(typeof module==='object'&&module.exports)module.exports=build(require('./commands.js'),require('./backup.js'),require('./task-history.js'));
  else root.JarvisChecklists=build(root.JarvisCommands,root.JarvisBackup,root.JarvisTaskHistory);
})(globalThis,(C,B,H)=>{
  'use strict';
  function progress(items){
    return {done:items.filter(item=>item.done).length,total:items.length};
  }
  const copy=items=>Object.freeze(items.map(({title,done})=>Object.freeze({title,done})));
  const clone=items=>items===null?null:items.map(({title,done})=>({title,done}));
  function check(state,id){
    if(!C.valid(state)||!Number.isSafeInteger(state.revision+1)||H.inspect(state)==='damaged')throw Error('invalid');
    if(!state.tasks.some(task=>task.id===id))throw Error('stale');
  }
  // Deletion requires an explicit null. Never infer removal from malformed or empty input.
  function plan(state,id,items,space=null){
    check(state,id);
    return review(state,id,items,space,null);
  }
  function undo(state,id,revision,space=null){
    check(state,id);
    if(!state.workStepHistory)throw Error('history');
    const entry=state.workStepHistory.findLast(e=>e.id===id);
    if(!entry||entry.revision!==revision)throw Error('stale');
    return review(state,id,entry.before,space,revision);
  }
  function review(state,id,items,space,undoRevision){
    const previous=state.workChecklists?.find(list=>list.id===id);
    const before=previous?copy(previous.items):null;
    let after=null;
    if(items!==null){
      const error=C.checklistError(items);
      if(error)throw Error(error);
      after=copy(items);
    }
    if(JSON.stringify(before)===JSON.stringify(after))throw Error('same');
    const base=JSON.stringify(state);
    function change(current){
      const next={...current,revision:current.revision+1};
      const lists=(current.workChecklists||[]).filter(list=>list.id!==id);
      if(after)lists.push({id,items:clone(after)});
      if(lists.length)next.workChecklists=lists;
      else delete next.workChecklists;
      return next;
    }
    // A new or updated list has to fit the actual UTF-8 Work backup budget.
    if(after)B.encode(change(state),Date.now(),'work',space);
    const evicts=undoRevision===null&&state.workStepHistory?.length===H.stepLimit;
    return Object.freeze({before,after,evicts,apply(latest,now=Date.now()){
      if(!C.valid(latest)||JSON.stringify(latest)!==base)throw Error('stale');
      const next=change(latest);
      if(latest.workStepHistory){
        // Consume an undo entry once. Undo never creates a fresh edit or a redo stack.
        if(undoRevision!==null){
          next.workStepHistory=latest.workStepHistory.filter(e=>e.revision!==undoRevision);
        }else{
          const entry={id,revision:next.revision,at:now,before:clone(before),after:clone(after)};
          next.workStepHistory=[...latest.workStepHistory.slice(1-H.stepLimit),entry];
        }
        if(H.inspect(next)!=='on')throw Error('history');
      }
      return next;
    }});
  }
  return Object.freeze({progress,plan,undo,limit:C.checklistLimit});
});
