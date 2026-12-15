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
    assert(!detailed||profile==='work','profile');
    assert(space===null||profile==='work'&&Spaces.valid(space),'workspace');
    const header=space?{version:4,profile,space}:profile==='work'?{version:detailed?3:2,profile}:{version:1};
    assert(state.tasks.length+state.reminders.length<=maxItems,'large');
    const text=JSON.stringify({
      format,...header,createdAt:new Date(now).toISOString(),
      tasks:state.tasks.map(({title,done,work})=>({title,done,work})),
      reminders:state.reminders.map(({title,at})=>({title,at}))
    },null,2);
    size(text);
    return text;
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
    const scoped=obj?.version===4;
    const work=obj?.version===2||obj?.version===3||scoped;
    if(scoped)fields.push('space');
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
      ((obj.version===3||scoped) && shape(x,['title','done','work']))) &&
      obj.reminders.every(x=>shape(x,['title','at'])));
    // Share all title, type and timestamp constraints with the main application.
    const temp=C.initial();
    temp.tasks=obj.tasks.map(t=>({...t,id:temp.nextId++}));
    temp.reminders=obj.reminders.map(r=>({...r,id:temp.nextId++}));
    assert(C.valid(temp));
    if(scoped)assert(new Set(temp.tasks.map(t=>C.titleKey(t.title))).size===temp.tasks.length);
    return {obj,state:temp};
  }
  function recover(text) {
    const {obj,state}=decode(text,'work',null,true);
    return {space:obj.space,state,createdAt:obj.createdAt};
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
    assert(C.valid(next));
    const counts={tasks:tasks.length,reminders:reminders.length,
      skipped:src.tasks.length+src.reminders.length-total};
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
