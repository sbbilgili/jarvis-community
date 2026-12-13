/* Only validated command templates are stored. No access to tasks or chat. */
(function(root,build){
  if(typeof module==='object' && module.exports)module.exports=build(require('./extensions.js'));
  else root.JarvisPackStore=build(root.JarvisReply);
})(globalThis,R=>{
  'use strict';
  const key='jarvis.community.v1.packs';
  const maxChars=2*R.maxPacks*R.maxBytes+2048;
  function check(ok,reason='invalid'){if(!ok)throw Error(reason)}
  function exact(obj,names){
    check(obj && typeof obj==='object' && !Array.isArray(obj) &&
      Object.keys(obj).length===names.length && names.every(k=>Object.hasOwn(obj,k)));
  }
  const idOf=pack=>pack.packs()[0].id;
  function snapshot(items){
    check(items.filter(x=>x.saved).length<=R.maxPacks,'capacity');
    check(new Set(items.map(x=>x.id)).size===items.length,'conflict');
    let current=R;
    for(const x of items)if(x.enabled)current=current.addPack(x.pack);
    return {items:Object.freeze(items.map(Object.freeze)),current};
  }
  function decode(raw){
    if(raw===null)return snapshot([]);
    check(typeof raw==='string' && raw.length<=maxChars);
    const payload=JSON.parse(raw);
    exact(payload,['version','items']);
    check(payload.version===1 && Array.isArray(payload.items) && payload.items.length<=R.maxPacks);
    return snapshot(payload.items.map(x=>{
      exact(x,['enabled','pack','previous']);
      check(typeof x.enabled==='boolean');
      const pack=R.withPack(JSON.stringify(x.pack)),id=idOf(pack);
      const previous=x.previous===null?null:R.withPack(JSON.stringify(x.previous));
      check(!previous || idOf(previous)===id);
      return {id,pack,enabled:x.enabled,saved:true,previous};
    }));
  }
  function encode(items){
    const manifest=pack=>JSON.parse(R.packJSON(pack));
    const saved=items.filter(x=>x.saved).map(x=>({
      enabled:x.enabled,pack:manifest(x.pack),previous:x.previous?manifest(x.previous):null
    }));
    return saved.length?JSON.stringify({version:1,items:saved}):null;
  }

  function transition(items,{kind,pack,id,save},problem){
    if(kind==='reset'){
      check(problem==='corrupt');
      return items.filter(x=>!x.saved);
    }
    if(kind==='add'||kind==='replace'){
      R.packJSON(pack); // The registry authenticates the single-pack snapshot.
      id=idOf(pack);
    }
    const old=items.find(x=>x.id===id);
    if(kind==='add'){
      check(!old,'conflict');
      return [...items,{id,pack,enabled:true,saved:save===true,previous:null}];
    }
    check(old,'missing');
    let next={...old};
    switch(kind){
      case 'replace':
        next.pack=pack;
        next.saved=old.saved||save===true;
        // Never retain an earlier tab-only trial without permission.
        if(old.saved && R.packJSON(old.pack)!==R.packJSON(pack))next.previous=old.pack;
        break;
      case 'pin':check(!old.saved);next.saved=true;break;
      case 'disable':
        check(old.enabled);
        if(!old.saved)return items.filter(x=>x!==old);
        next.enabled=false;break;
      case 'resume':check(!old.enabled);next.enabled=true;break;
      case 'rollback':check(old.previous);next.pack=old.previous;next.previous=old.pack;break;
      case 'forget':check(old.saved);return items.filter(x=>x!==old);
      default:throw Error('invalid');
    }
    return items.map(x=>x===old?next:x);
  }

  function open(storage){
    let raw=null,problem='',state=snapshot([]);
    try{raw=storage.getItem(key)}catch{problem='unavailable'}
    if(!problem)try{state=decode(raw)}catch{problem='corrupt'}
    function invalidate(){
      if(problem==='stale'||problem==='unavailable')return false;
      try{if(storage.getItem(key)===raw)return false}catch{}
      state=snapshot(state.items.filter(x=>!x.saved));
      problem='stale';
      return true;
    }
    function persist(value){
      try{
        if(storage.getItem(key)!==raw)throw Error('stale');
        if(value===null)storage.removeItem(key);
        else storage.setItem(key,value);
        check(storage.getItem(key)===value,'storage');
      }catch(error){throw Error(error.message==='stale'?'stale':'storage')}
      raw=value;problem='';
    }
    function plan(change){
      const before=state;
      const next=snapshot(transition(before.items,change,problem));
      const reset=change.kind==='reset';
      const saved=encode(next.items);
      const writes=reset||saved!==encode(before.items);
      if(writes&&!reset)check(!problem,problem);
      return Object.freeze({writes,commit(){
        check(state===before,'stale');
        if(writes)persist(saved);
        state=next;
      }});
    }
    return Object.freeze({get current(){return state.current},get items(){return state.items},
      get problem(){return problem},plan,invalidate});
  }
  return Object.freeze({key,open});
});
