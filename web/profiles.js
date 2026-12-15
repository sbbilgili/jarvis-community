/* Device-local workspaces and accidental edit prevention. No account authentication. */
(function(root,build){
  if(typeof module==='object'&&module.exports)module.exports=build(require('./modules.js'));
  else root.JarvisProfiles=build(root.JarvisModules);
})(globalThis,Modules=>{
  'use strict';
  const key='jarvis.community.v1.context';
  const base='jarvis.community.v1.';
  const ids=['personal','work'],modes=['editor','viewer'];
  const suffixes=['tasks','packs','memory.live.tr','memory.live.en','memory.practice.tr','memory.practice.en'];
  function open(tab,local){
    let raw,problem='',retired=false;
    try{raw=tab.getItem(key)}catch{problem='unavailable'}
    const choice=raw===null?'personal:editor':raw;
    const valid=ids.some(id=>modes.some(mode=>choice===id+':'+mode));
    if(!valid&&!problem)problem='invalid';
    const [id,mode]=valid?choice.split(':'):['',''];
    function current(){
      if(retired||problem==='unavailable')return false;
      try{return tab.getItem(key)===raw}catch{return false}
    }
    const modules=Modules.open(tab,id,mode,()=>!problem&&current());
    function can(operation){
      if(problem||!current())return false;
      if(operation==='read')return true;
      if(operation==='edit'||operation==='backup')return mode==='editor';
      return modules.can(operation);
    }
    function keyFor(name){
      if(name==='jarvis.community.lang')return name;
      if(typeof name!=='string'||!name.startsWith(base)||!suffixes.includes(name.slice(base.length)))throw Error('scope');
      return id==='work'?base+'work.'+name.slice(base.length):name;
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
      removeItem:name=>local.removeItem(authorize(name,true))
    });
    function choose(nextId,nextMode,approved){
      if(!ids.includes(nextId)||!modes.includes(nextMode)||approved!==true)throw Error('selection');
      if(!current())throw Error('stale');
      const next=nextId+':'+nextMode;
      try{
        tab.setItem(key,next);
        if(tab.getItem(key)!==next)throw Error();
      }catch{throw Error('storage')}
      retired=true;
    }
    function withTaskLock(fn){
      const locks=globalThis.navigator?.locks;
      if(id!=='work'||!locks)return fn();
      // Approval can queue behind a second tab. Guard reload until the write
      // has been verified, including while the lock is still pending.
      const warn=event=>event.preventDefault();
      const release=()=>globalThis.removeEventListener('beforeunload',warn);
      globalThis.addEventListener('beforeunload',warn);
      try{return locks.request(keyFor(base+'tasks'),fn).finally(release)}
      catch(err){release();throw err}
    }
    return Object.freeze({id,mode,problem,storage,current,can,modules,choose,withTaskLock});
  }
  return Object.freeze({open,key});
});
