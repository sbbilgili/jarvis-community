/* Device-local workspaces and accidental edit prevention. No account authentication. */
(function(root,build){
  if(typeof module==='object'&&module.exports)module.exports=build(require('./modules.js'),require('./spaces.js'));
  else root.JarvisProfiles=build(root.JarvisModules,root.JarvisSpaces);
})(globalThis,(Modules,Spaces)=>{
  'use strict';
  const key='jarvis.community.v1.context';
  const base='jarvis.community.v1.';
  const ids=['personal','work'],modes=['editor','viewer'];
  const suffixes=['reminder.receipts','memory.task-context','tasks','packs','memory.live.tr','memory.live.en','memory.practice.tr','memory.practice.en'];
  function open(tab,local){
    let raw,problem='',retired=false;
    try{raw=tab.getItem(key)}catch{problem='unavailable'}
    const choice=raw===null?'personal:editor':raw;
    const parts=typeof choice==='string'?choice.split(':'):[];
    let space=null;
    if(parts.length===3&&parts[0]==='work'&&modes.includes(parts[1])){
      try{space=Spaces.find(local,parts[2])}catch{problem='invalid'}
    }else if(parts.length!==2||!ids.includes(parts[0])||!modes.includes(parts[1])){
      if(!problem)problem='invalid';
    }
    const [id,mode]=problem?['','']:parts;
    const scope=space?Spaces.scope(space):id==='work'?base+'work.':base;
    function current(){
      if(retired||problem==='unavailable')return false;
      try{return tab.getItem(key)===raw&&(!space||local.getItem(scope+'tasks')!==null)}catch{return false}
    }
    const modules=Modules.open(tab,id,mode,()=>!problem&&current(),space?.id);
    function can(operation){
      if(problem||!current())return false;
      if(operation==='read')return true;
      if(operation==='edit'||operation==='backup')return mode==='editor';
      return modules.can(operation);
    }
    function keyFor(name){
      if(name==='jarvis.community.lang')return name;
      if(typeof name!=='string'||!name.startsWith(base)||!suffixes.includes(name.slice(base.length)))throw Error('scope');
      return scope+name.slice(base.length);
    }
    function authorize(name,write){
      const slot=keyFor(name);
      if(!can('read'))throw Error('stale');
      if(write&&!can('edit'))throw Error('readonly');
      if(write&&name===base+'packs'&&!can('extensions'))throw Error('readonly');
      if(write&&name.startsWith(base+'memory.')&&!can('chat'))throw Error('readonly');
      return slot;
    }
    const storage=Object.freeze({
      keyFor,
      getItem:name=>local.getItem(authorize(name,false)),
      setItem:(name,value)=>local.setItem(authorize(name,true),value),
      removeItem:name=>{
        if(space&&name===base+'tasks')throw Error('scope');
        local.removeItem(authorize(name,true));
      }
    });
    function areas(){
      if(!can('read')||id!=='work')throw Error('scope');
      return Spaces.list(local);
    }
    function prepareSpace(info,state){
      return Spaces.prepare(local,info,state,()=>id==='work'&&can('edit'));
    }
    function choose(nextId,nextMode,approved,area=nextId==='work'&&space?space.id:''){
      if(!ids.includes(nextId)||!modes.includes(nextMode)||approved!==true)throw Error('selection');
      if(!current())throw Error('stale');
      if(area!==''){
        if(nextId!=='work')throw Error('selection');
        Spaces.find(local,area);
      }
      const next=nextId+':'+nextMode+(area?':'+area:'');
      try{
        tab.setItem(key,next);
        if(tab.getItem(key)!==next)throw Error();
      }catch{throw Error('storage')}
      retired=true;
    }
    function withTaskLock(fn,signal){
      const locks=globalThis.navigator?.locks;
      if(id!=='work'||!locks)return fn();
      // Approval can queue behind a second tab. Guard reload until the write
      // has been verified, including while the lock is still pending.
      const warn=event=>event.preventDefault();
      const release=()=>globalThis.removeEventListener('beforeunload',warn);
      globalThis.addEventListener('beforeunload',warn);
      try{
        const name=keyFor(base+'tasks');
        const request=signal?locks.request(name,{signal},fn):locks.request(name,fn);
        return request.finally(release);
      }
      catch(err){release();throw err}
    }
    return Object.freeze({id,mode,problem,storage,current,can,modules,space,areas,prepareSpace,choose,withTaskLock});
  }
  return Object.freeze({open,key});
});
