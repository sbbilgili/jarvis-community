/* Fixed, local options. Data in the tab can never register a new operation. */
(function(root,build){
  if(typeof module==='object'&&module.exports)module.exports=build();
  else root.JarvisModules=build();
})(globalThis,()=>{
  'use strict';
  const common=Object.freeze(['chat','extensions']);
  const work=Object.freeze([...common,'csv','alerts']);
  function open(tab,profile,mode,active,area=''){
    const ids=profile==='personal'?common:profile==='work'?work:Object.freeze([]);
    const key='jarvis.community.v1.modules.'+profile+(area?'.'+area:'');
    const editor=mode==='editor'&&ids.length>0;
    // The original four operations keep their v0.19 behavior on a first visit.
    // A new option must be explicitly opted in or added to these defaults.
    const defaults=['chat','extensions','csv','alerts'];
    const encode=list=>JSON.stringify({version:1,profile,...(area?{area}:{}),enabled:list});
    function validate(list){
      if(!Array.isArray(list)||list.length>ids.length)throw Error('selection');
      const ordered=ids.filter(id=>list.includes(id));
      if(ordered.length!==list.length)throw Error('selection');
      return ordered;
    }
    let raw,problem='',enabled=[],retired=false;
    try{
      raw=tab.getItem(key);
      if(raw===null)enabled=area?[]:ids.filter(id=>defaults.includes(id));
      else{
        if(typeof raw!=='string'||raw.length>256)throw Error();
        const read=validate(JSON.parse(raw).enabled);
        if(raw!==encode(read))throw Error();
        enabled=read;
      }
    }catch{problem=raw===undefined?'unavailable':'invalid'}
    Object.freeze(enabled);
    function current(){
      if(retired||!active())return false;
      try{return tab.getItem(key)===raw}catch{return false}
    }
    function can(id){
      return editor&&!problem&&enabled.includes(id)&&current();
    }
    function plan(list){
      if(!editor||problem==='unavailable')throw Error('readonly');
      if(!current())throw Error('stale');
      const next=validate(list);
      const changes=ids.filter(id=>enabled.includes(id)!==next.includes(id));
      if(!problem&&!changes.length)throw Error('unchanged');
      const value=encode(next);
      function apply(approved){
        if(approved!==true)throw Error('approval');
        if(!current())throw Error('stale');
        try{
          tab.setItem(key,value);
          if(tab.getItem(key)!==value)throw Error();
        }catch{throw Error('storage')}
        retired=true;
      }
      return Object.freeze({changes:Object.freeze(changes),enabled:Object.freeze(next),apply});
    }
    return Object.freeze({ids,enabled,problem,can,current,plan});
  }
  return Object.freeze({open});
});
