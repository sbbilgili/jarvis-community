/* A local, versioned data format. Nothing here can issue or execute a command. */
(function (root, build) {
  if (typeof module === 'object' && module.exports) module.exports = build(require('./commands.js'),require('./spaces.js'));
  else root.JarvisBackup = build(root.JarvisCommands,root.JarvisSpaces);
})(globalThis, (C,Spaces) => {
  'use strict';
  const format='jarvis-community-backup';
  const maxBytes=2*1024*1024, maxItems=5000;
  function assert(ok,reason='invalid') { if(!ok)throw Error(reason); }
  function shape(obj,keys) {
    return obj!==null && typeof obj==='object' && !Array.isArray(obj) &&
      Object.keys(obj).length===keys.length && keys.every(k=>Object.hasOwn(obj,k));
  }
  function size(text) {
    assert(typeof text==='string');
    assert(text.length<=maxBytes && new TextEncoder().encode(text).length<=maxBytes,'large');
  }
  function encode(state,now=Date.now(),profile='personal',space=null) {
    assert(profile==='personal'||profile==='work','profile');
    assert(C.valid(state));
    const detailed=state.tasks.some(t=>Object.hasOwn(t,'work'));
    assert((!detailed&&!state.workNotes&&!state.workChecklists)||profile==='work','profile');
    assert(space===null||profile==='work'&&Spaces.valid(space),'workspace');
    const header=space?{version:4,profile,space}:profile==='work'?{version:detailed?3:2,profile}:{version:1};
    assert(state.tasks.length+state.reminders.length<=maxItems,'large');
    if(state.workNotes||state.workChecklists){
      const ids=new Map(state.tasks.map((task,i)=>[task.id,i+1]));
      assert(new Set(state.tasks.map(t=>C.titleKey(t.title))).size===state.tasks.length);
      // One-based positions in the exported task list, never live storage IDs.
      header.version=state.workChecklists?6:5;
      header.space=space;
      if(state.workNotes)header.notes=remap(state.workNotes,ids);
      if(state.workChecklists)header.checklists=remapLists(state.workChecklists,ids);
    }
    const text=JSON.stringify({
      format,...header,createdAt:new Date(now).toISOString(),
      tasks:state.tasks.map(({title,done,work})=>({title,done,work})),
      reminders:state.reminders.map(({title,at})=>({title,at}))
    },null,2);
    size(text);
    return text;
  }
  function remap(rows,ids){
    return rows.map(({id,text,priority,requires})=>({
      id:ids.get(id),text,priority,requires:requires===null?null:ids.get(requires)
    }));
  }
  function remapLists(lists,ids){
    return lists.map(({id,items})=>({id:ids.get(id),items:items.map(({title,done})=>({title,done}))}));
  }
  async function readFile(file) {
    assert(file && file.size>0);
    assert(file.size<=maxBytes,'large');
    try {
      const buffer=await file.arrayBuffer();
      return new TextDecoder('utf-8',{fatal:true}).decode(buffer);
    } catch { throw Error('invalid'); }
  }
  function decode(text,profile,space,recover=false) {
    size(text);
    let obj;
    try {obj=JSON.parse(text)} catch {throw Error('invalid')}
    const fields=['format','version','createdAt','tasks','reminders'];
    const withLists=obj?.version===6;
    const annotated=obj?.version===5||withLists;
    const withNotes=obj?.version===5||(withLists&&Object.hasOwn(obj,'notes'));
    const scoped=obj?.version===4||(annotated&&obj.space!==null);
    const work=obj?.version===2||obj?.version===3||scoped||annotated;
    if(scoped||annotated)fields.push('space');
    if(withNotes)fields.push('notes');
    if(withLists)fields.push('checklists');
    if(work)fields.push('profile');
    assert(shape(obj,fields)&&obj.format===format);
    assert(work?obj.profile==='work':obj.version===1);
    assert(profile===(work?'work':'personal'),'profile');
    if(scoped)assert(Spaces.valid(obj.space));
    if(recover)assert(scoped,'workspace');
    else if(scoped||space!==null)assert(scoped&&Spaces.valid(space)&&
      space.id===obj.space.id&&space.name===obj.space.name,'workspace');
    assert(typeof obj.createdAt==='string' && Number.isFinite(Date.parse(obj.createdAt)) &&
      new Date(obj.createdAt).toISOString()===obj.createdAt);
    assert(Array.isArray(obj.tasks) && Array.isArray(obj.reminders));
    assert(obj.tasks.length+obj.reminders.length<=maxItems,'large');
    assert(obj.tasks.every(x=>shape(x,['title','done'])||
      ((obj.version===3||scoped||annotated) && shape(x,['title','done','work']))) &&
      obj.reminders.every(x=>shape(x,['title','at'])));
    // Share all title, type and timestamp constraints with the main application.
    const temp=C.initial();
    temp.tasks=obj.tasks.map(t=>({...t,id:temp.nextId++}));
    temp.reminders=obj.reminders.map(r=>({...r,id:temp.nextId++}));
    if(withNotes)temp.workNotes=obj.notes;
    if(withLists)temp.workChecklists=obj.checklists;
    assert(C.valid(temp));
    if(scoped||annotated)assert(new Set(temp.tasks.map(t=>C.titleKey(t.title))).size===temp.tasks.length);
    return {obj,state:temp};
  }
  function recover(text) {
    const {obj,state}=decode(text,'work',null,true);
    // A compact input may fit while its next formatted export would exceed 2 MiB.
    // Check the same budget as ordinary imports before creating a named area.
    encode(state,Date.now(),'work',obj.space);
    return {space:obj.space,state,createdAt:obj.createdAt};
  }
  // Public comparison rows intentionally omit note bodies, step titles, history and internal IDs.
  function describe(state,lists){
    const notes=new Map(state.workNotes?.map(n=>[n.id,n]));
    const names=new Map(state.tasks.map(t=>[t.id,t.title]));
    return task=>{
      const note=notes.get(task.id),items=lists.get(task.id);
      return Object.freeze({
        title:task.title,done:task.done,project:task.work?.project,due:task.work?.due,
        started:task.work?.started,priority:note?.priority??'normal',
        requires:note?.requires?names.get(note.requires):null,hasText:!!note?.text,
        checklist:items?items.filter(item=>item.done).length+'/'+items.length:null
      });
    };
  }
  function taskRows(local,source){
    const present=new Map(local.tasks.map(t=>[C.titleKey(t.title),t]));
    if(source.workNotes||source.workChecklists)assert(present.size===local.tasks.length,'collision');
    const lists=state=>new Map(state.workChecklists?.map(list=>[list.id,list.items]));
    const currentLists=lists(local),incomingLists=lists(source);
    const localDetails=describe(local,currentLists),incomingDetails=describe(source,incomingLists);
    const saved=new Map(local.workNotes?.map(n=>[n.id,n]));
    const incoming=new Map(source.workNotes?.map(n=>[n.id,n]));
    const seen=new Set();
    const rows=source.tasks.map(task=>{
      const key=C.titleKey(task.title),target=present.get(key);
      const before=target?localDetails(target):null,after=incomingDetails(task);
      const duplicate=seen.has(key);
      seen.add(key);
      const changes=[];
      if(before){
        for(const field of ['title','done','project','due','started','priority','requires']){
          if(before[field]!==after[field])changes.push(field);
        }
        const savedItems=currentLists.get(target.id)||[],newItems=incomingLists.get(task.id)||[];
        if(savedItems.length!==newItems.length||savedItems.some((item,i)=>
          item.title!==newItems[i].title||item.done!==newItems[i].done))changes.push('checklist');
        if((saved.get(target.id)?.text??'')!==(incoming.get(task.id)?.text??''))changes.push('text');
      }
      const status=duplicate?'keep':!target?'add':changes.length?'keep':'same';
      return {kind:'task',status,before,after,changes:Object.freeze(changes),reason:duplicate?'duplicate':''};
    });
    if(source.workNotes||source.workChecklists)protectLinks(source.workNotes||[],rows,incomingLists);
    return rows;
  }
  // Backup positions are one-based and have already passed graph validation.
  // A conflict quarantines the entire connected component in both directions.
  function protectLinks(notes,rows,lists){
    const neighbours=new Map(),queue=[];
    function block(i,reason){
      if(rows[i].status==='conflict')return;
      rows[i].status='conflict';rows[i].reason=reason;queue.push(i);
    }
    function connect(i,j){
      if(!neighbours.has(i))neighbours.set(i,[]);
      neighbours.get(i).push(j);
    }
    // Protect checklist owners even when a backup has no notes or links.
    for(const id of lists.keys()){
      const row=rows[id-1];
      if(row.before&&row.changes.length)block(id-1,'different');
    }
    for(const {id,requires} of notes){
      const i=id-1,row=rows[i];
      if(row.before&&row.changes.length)block(i,'different');
      if(requires===null)continue;
      const j=requires-1,target=rows[j];
      connect(i,j);connect(j,i);
      if(!!row.before!==!!target.before){
        block(i,'partial');block(j,'partial');
      }
      if(target.changes.some(k=>['title','done','project','due','started'].includes(k)))block(j,'different');
    }
    for(let i=0;i<queue.length;i++){
      for(const related of neighbours.get(queue[i])||[])block(related,'connected');
    }
  }
  function reminderRows(local,source,blocked){
    // Equal reminders are matched one-to-one. A reminder has no reliable task
    // reference, so partial recovery never implicitly imports any alarms.
    const key=r=>JSON.stringify([r.at,r.title]),existing=new Map(),titles=new Map();
    for(const r of local.reminders){
      const name=C.titleKey(r.title);
      existing.set(key(r),(existing.get(key(r))||0)+1);
      if(!titles.has(name))titles.set(name,{title:r.title,at:r.at,others:0});
      else titles.get(name).others++;
    }
    return source.reminders.map(r=>{
      const count=existing.get(key(r))||0;
      if(count)existing.set(key(r),count-1);
      const after=Object.freeze({title:r.title,at:r.at});
      // Backups have no stable reminder IDs. A title match is a prompt, never proof of identity.
      const row={kind:'reminder',status:count?'same':blocked?'keep':'add',before:count?after:null,
        after,changes:Object.freeze([]),reason:!count&&blocked?'alarm':''};
      const sample=titles.get(C.titleKey(r.title));
      if(!blocked&&!count&&sample){
        row.similar=Object.freeze(existing.has(key(r))?{...after,others:sample.others}:sample);
      }
      return row;
    });
  }
  function compare(current,text,profile='personal',space=null){
    assert(C.valid(current));
    const {obj,state:source}=decode(text,profile,space);
    const base=JSON.stringify(current),local=JSON.parse(base);
    const tasks=taskRows(local,source);
    const blocked=tasks.some(r=>r.status==='conflict');
    const reminders=reminderRows(local,source,blocked);
    const rows=Object.freeze([...tasks,...reminders].map(Object.freeze));
    const counts={add:0,keep:0,same:0,conflict:0};
    for(const row of rows)counts[row.status]++;
    const area=space&&{...space};
    const optional=new Set(reminders.filter(row=>row.similar));
    function reviewSelected(selection=[]){
      assert(Array.isArray(selection)&&selection.length<=optional.size,'selection');
      const selected=new Set(selection);
      assert(selected.size===selection.length,'selection');
      for(const row of selected)assert(optional.has(row),'selection');
      return review(false,selected);
    }
    // Existing programmatic callers retain exact multiset matching.
    function review(partial,selected=optional){
      if(blocked&&!partial)throw Error('collision');
      if(partial)assert(blocked&&counts.add>0,'selection');
      const ids=new Map(),added=[],alarms=[];
      let nextId=local.nextId;
      tasks.forEach((row,i)=>{
        if(row.status!=='add')return;
        ids.set(i+1,nextId);
        added.push({...obj.tasks[i],id:nextId++});
      });
      reminders.forEach((row,i)=>{
        if(row.status==='add'&&(!row.similar||selected.has(row)))alarms.push({...obj.reminders[i],id:nextId++});
      });
      const total=added.length+alarms.length;
      assert(total===counts.add-optional.size+selected.size&&local.tasks.length+local.reminders.length+total<=maxItems,'large');
      const next={...local,nextId,revision:local.revision+(total?1:0),
        tasks:local.tasks.concat(added),reminders:local.reminders.concat(alarms)};
      const summary={tasks:added.length,reminders:alarms.length,skipped:rows.length-total};
      if(source.workNotes){
        const fresh=source.workNotes.filter(n=>ids.has(n.id));
        assert(fresh.every(n=>n.requires===null||ids.has(n.requires)),'collision');
        if(fresh.length)next.workNotes=(local.workNotes||[]).concat(remap(fresh,ids));
        summary.notes=fresh.length;
      }
      if(source.workChecklists){
        const fresh=source.workChecklists.filter(list=>ids.has(list.id));
        if(fresh.length)next.workChecklists=(local.workChecklists||[]).concat(remapLists(fresh,ids));
        summary.checklists=fresh.length;
      }
      assert(C.valid(next));
      if(total)encode(next,Date.now(),profile,area);
      return {
        counts:summary,createdAt:obj.createdAt,
        tasks:added.map(({id,...t})=>t.work?{...t,work:{...t.work}}:t),
        reminders:alarms.map(({title,at})=>({title,at})),
        apply(latest){
          assert(C.valid(latest)&&JSON.stringify(latest)===base,'stale');
          return total?JSON.parse(JSON.stringify(next)):latest;
        }
      };
    }
    return Object.freeze({rows,counts:Object.freeze(counts),createdAt:obj.createdAt,version:obj.version,
      optionalCount:optional.size,reviewSelected,review:()=>review(false),reviewIndependent:()=>review(true)});
  }
  function preview(current,text,profile='personal',space=null){
    return compare(current,text,profile,space).review();
  }
  return Object.freeze({encode,readFile,preview,recover,compare,maxBytes});
});
