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
  // Deletion requires an explicit null. Never infer removal from malformed or empty input.
  function plan(state,id,items,space=null){
    if(!C.valid(state)||!Number.isSafeInteger(state.revision+1)||H.inspect(state)==='damaged')throw Error('invalid');
    if(!state.tasks.some(task=>task.id===id))throw Error('stale');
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
      if(after)lists.push({id,items:after.map(item=>({...item}))});
      if(lists.length)next.workChecklists=lists;
      else delete next.workChecklists;
      return next;
    }
    // A new or updated list has to fit the actual UTF-8 Work backup budget.
    if(after)B.encode(change(state),Date.now(),'work',space);
    return Object.freeze({before,after,apply(latest){
      if(!C.valid(latest)||JSON.stringify(latest)!==base)throw Error('stale');
      return change(latest);
    }});
  }
  return Object.freeze({progress,plan,limit:C.checklistLimit});
});
