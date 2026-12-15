/* The task key doubles as the directory entry. One write creates an area,
   including restored tasks. Listing areas reads key names only. */
(function(root,build){
  if(typeof module==='object'&&module.exports)module.exports=build(require('./commands.js'));
  else root.JarvisSpaces=build(root.JarvisCommands);
})(globalThis,C=>{
  'use strict';
  const prefix='jarvis.community.v1.space.';
  const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
  const validId=value=>typeof value==='string'&&uuid.test(value);
  function valid(space){
    return !!space&&typeof space==='object'&&!Array.isArray(space)&&
      Object.keys(space).length===2&&Object.hasOwn(space,'id')&&Object.hasOwn(space,'name')&&
      validId(space.id)&&typeof space.name==='string'&&space.name.length<=32&&
      /^[\p{L}\p{N}][\p{L}\p{N} _-]*$/u.test(space.name)&&space.name===space.name.normalize('NFC').trim()&&
      !space.name.includes('  ');
  }
  function create(label){
    if(typeof label!=='string')throw Error('name');
    const name=label.normalize('NFC').trim().replace(/ +/g,' ');
    const space={id:globalThis.crypto.randomUUID(),name};
    if(!valid(space))throw Error('name');
    return Object.freeze(space);
  }
  function scope(space){
    if(!valid(space))throw Error('workspace');
    return prefix+space.id+'.'+space.name+'.';
  }
  function list(local){
    const areas=new Map();
    for(const key of local.keys()){
      if(typeof key!=='string'||!key.startsWith(prefix)||!key.endsWith('.tasks'))continue;
      const [id,name]=key.slice(prefix.length).split('.');
      const space={id,name};
      if(!valid(space)||key!==scope(space)+'tasks')continue;
      if(areas.has(id))throw Error('ambiguous');
      areas.set(id,Object.freeze(space));
    }
    return Object.freeze([...areas.values()].sort((a,b)=>a.name.localeCompare(b.name,'tr')));
  }
  function find(local,id){
    const item=validId(id)&&list(local).find(space=>space.id===id);
    if(!item)throw Error('workspace');
    return item;
  }
  function prepare(local,space,state,allowed){
    if(!allowed())throw Error('readonly');
    const key=scope(space)+'tasks';
    if(!C.valid(state))throw Error('invalid');
    const encoded=JSON.stringify(state);
    const info=Object.freeze({...space});
    function check(){
      if(!allowed())throw Error('stale');
      // Even a leftover pack or memory slot must never be adopted on recovery.
      if(local.keys().some(k=>k.startsWith(prefix+info.id+'.')))throw Error('exists');
      if(['ana alan','default workspace'].includes(C.titleKey(info.name))||
        list(local).some(area=>C.titleKey(area.name)===C.titleKey(info.name)))throw Error('duplicate');
    }
    check();
    let consumed=false;
    async function apply(approved,visible=()=>true){
      if(approved!==true)throw Error('approval');
      if(consumed)throw Error('stale');
      consumed=true;
      function commit(){
        if(!visible())throw Error('stale');
        check();
        if(local.getItem(key)!==null)throw Error('exists');
        local.setItem(key,encoded);
        if(local.getItem(key)!==encoded)throw Error('storage');
      }
      const locks=globalThis.navigator?.locks;
      return locks?locks.request(prefix+'create',async()=>commit()):commit();
    }
    return Object.freeze({space:info,tasks:state.tasks.length,reminders:state.reminders.length,apply});
  }
  return Object.freeze({valid,validId,create,scope,list,find,prepare});
});
