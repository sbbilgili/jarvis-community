/* Task annotations stay outside task snapshots and reports. No storage or network. */
(function(root,build){
  if(typeof module==='object'&&module.exports)module.exports=build(require('./commands.js'),require('./backup.js'),require('./task-history.js'));
  else root.JarvisTaskNotes=build(root.JarvisCommands,root.JarvisBackup,root.JarvisTaskHistory);
})(globalThis,(C,B,H)=>{
  'use strict';
  function index(state){
    const tasks=new Map(state.tasks.map(task=>[task.id,task]));
    const notes=new Map(state.workNotes?.map(n=>[n.id,n]));
    const incoming=new Map();
    for(const note of notes.values()){
      if(note.requires===null)continue;
      if(!incoming.has(note.requires))incoming.set(note.requires,[]);
      incoming.get(note.requires).push(note.id);
    }
    function search(query='',priority='all'){
      const key=C.titleKey(query);
      return state.tasks.filter(task=>{
        const note=notes.get(task.id);
        return (priority==='all'||priority===(note?.priority??'normal'))&&
          (!key||C.titleKey('#'+task.id+' '+task.title+' '+(note?.text||'')).includes(key));
      });
    }
    return {tasks,notes,incoming,search};
  }
  // null explicitly clears all three fields. Empty input never triggers deletion.
  function plan(state,id,input,space=null){
    if(!C.valid(state)||!Number.isSafeInteger(state.revision+1)||H.inspect(state)==='damaged')throw Error('invalid');
    if(!state.tasks.some(task=>task.id===id))throw Error('stale');
    const rows=state.workNotes||[],before=rows.find(row=>row.id===id);
    const remaining=rows.filter(row=>row.id!==id);
    let item=null;
    if(input!==null){
      if(typeof input?.text!=='string')throw Error('note');
      const {text,priority,requires}=input;
      item=Object.freeze({id,text:text.trim(),priority,requires});
      if(!C.validNotes(state.tasks,[item]))throw Error('note');
      if(before&&before.text===item.text&&before.priority===priority&&before.requires===requires)throw Error('same');
      remaining.push(item);
      if(!C.validNotes(state.tasks,remaining))throw Error('cycle');
    }else if(!before)throw Error('same');
    const base=JSON.stringify(state);
    function change(current){
      const next={...current,revision:current.revision+1};
      const kept=(current.workNotes||[]).filter(row=>row.id!==id);
      if(item)kept.push(item);
      if(kept.length)next.workNotes=kept;
      else delete next.workNotes;
      return next;
    }
    // Refuse new annotations that would make this workspace impossible to back up.
    if(item)B.encode(change(state),Date.now(),'work',space);
    return Object.freeze({item,apply(latest){
      if(!C.valid(latest)||JSON.stringify(latest)!==base)throw Error('stale');
      return change(latest);
    }});
  }
  return Object.freeze({index,plan});
});
