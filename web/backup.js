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
    assert((!detailed&&!state.workNotes)||profile==='work','profile');
    assert(space===null||profile==='work'&&Spaces.valid(space),'workspace');
    const header=space?{version:4,profile,space}:profile==='work'?{version:detailed?3:2,profile}:{version:1};
    assert(state.tasks.length+state.reminders.length<=maxItems,'large');
    if(state.workNotes){
      const ids=new Map(state.tasks.map((task,i)=>[task.id,i+1]));
      assert(new Set(state.tasks.map(t=>C.titleKey(t.title))).size===state.tasks.length);
      // One-based positions in the exported task list, never live storage IDs.
      header.version=5;
      header.space=space;
      header.notes=remap(state.workNotes,ids);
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
    const annotated=obj?.version===5;
    const scoped=obj?.version===4||(annotated&&obj.space!==null);
    const work=obj?.version===2||obj?.version===3||scoped||annotated;
    if(scoped||annotated)fields.push('space');
    if(annotated)fields.push('notes');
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
    if(annotated)temp.workNotes=obj.notes;
    assert(C.valid(temp));
    if(scoped||annotated)assert(new Set(temp.tasks.map(t=>C.titleKey(t.title))).size===temp.tasks.length);
    return {obj,state:temp};
  }
  function recover(text) {
    const {obj,state}=decode(text,'work',null,true);
    // A compact input may fit while its next formatted export would exceed 2 MiB.
    // Check the same budget as ordinary imports before creating a named area.
    if(state.workNotes)encode(state,Date.now(),'work',obj.space);
    return {space:obj.space,state,createdAt:obj.createdAt};
  }
  // Never attach imported notes or links to existing tasks by title. An exact
  // replay is harmless. A partially matching relationship cancels the import.
  function mergeNotes(current,src,next){
    const byTitle=new Map(next.tasks.map(t=>[C.titleKey(t.title),t]));
    const ids=new Map(),added=new Set(),used=new Set();
    assert(byTitle.size===next.tasks.length,'collision');
    src.tasks.forEach((task,i)=>{
      const target=byTitle.get(C.titleKey(task.title));
      ids.set(i+1,target.id);
      if(target.id>=current.nextId)added.add(target.id);
    });
    const existing=new Map(current.workNotes?.map(n=>[n.id,n]));
    const fresh=[];
    for(const row of remap(src.notes,ids)){
      const {id,text,priority,requires}=row;
      used.add(id);
      if(requires!==null){
        used.add(requires);
        assert(added.has(id)===added.has(requires),'collision');
      }
      if(added.has(id))fresh.push(row);
      else{
        const local=existing.get(id);
        assert(local&&local.text===text&&local.priority===priority&&local.requires===requires,'collision');
      }
    }
    src.tasks.forEach((task,i)=>{
      const target=byTitle.get(C.titleKey(task.title));
      if(!used.has(target.id)||added.has(target.id))return;
      assert(task.title===target.title&&task.done===target.done&&
        task.work?.due===target.work?.due&&task.work?.started===target.work?.started&&
        task.work?.project===target.work?.project,'collision');
    });
    if(fresh.length)next.workNotes=(current.workNotes||[]).concat(fresh);
    return fresh.length;
  }
  function preview(current,text,profile='personal',space=null) {
    assert(C.valid(current));
    const base=JSON.stringify(current), src=decode(text,profile,space).obj;
    const titles=new Set(current.tasks.map(t=>C.titleKey(t.title)));
    const tasks=src.tasks.filter(t=>{
      const key=C.titleKey(t.title);
      if(titles.has(key))return false;
      titles.add(key);
      return true;
    });
    // Match occurrences one-to-one. Two alarms scheduled for exactly the same time
    // in the original list survive a round trip, even after repeated imports.
    const alarmKey=r=>JSON.stringify([r.at,r.title]);
    const existing=new Map();
    for(const r of current.reminders){
      const k=alarmKey(r);
      existing.set(k,(existing.get(k)||0)+1);
    }
    const reminders=src.reminders.filter(r=>{
      const k=alarmKey(r),left=existing.get(k)||0;
      if(!left)return true;
      existing.set(k,left-1);
      return false;
    });
    const total=tasks.length+reminders.length;
    assert(current.tasks.length+current.reminders.length+total<=maxItems,'large');
    const next={...current,revision:current.revision+(total?1:0)};
    next.tasks=current.tasks.concat(tasks.map(t=>({...t,id:next.nextId++})));
    next.reminders=current.reminders.concat(reminders.map(r=>({...r,id:next.nextId++})));
    const imported=src.version===5?mergeNotes(current,src,next):0;
    assert(C.valid(next));
    if(next.workNotes)encode(next,Date.now(),profile,space);
    const counts={tasks:tasks.length,reminders:reminders.length,
      skipped:src.tasks.length+src.reminders.length-total};
    if(src.version===5)counts.notes=imported;
    return {
      counts,createdAt:src.createdAt,
      tasks:tasks.map(t=>t.work?{...t,work:{...t.work}}:{...t}),reminders:reminders.map(r=>({...r})),
      apply(latest) {
        assert(C.valid(latest) && JSON.stringify(latest)===base,'stale');
        return total?next:latest;
      }
    };
  }
  return Object.freeze({encode,readFile,preview,recover,maxBytes});
});
