// Offline teaching model. Only the fixture's synthetic record is accepted.
(function(root){
  'use strict';
  const keys=['pid','started','window','generation','child','profile'];
  const valid=t=>t&&keys.every(k=>Number.isSafeInteger(t[k])&&t[k]>0)&&t.child!==t.window&&
    t.visible===true&&t.enabled===true&&t.clear===true;
  function create(now=()=>performance.now()){
    let ticket,source,time,state='off';
    const matches=t=>valid(t)&&keys.every(k=>t[k]===source[k]);
    function stop(){ticket=source=time=null;state='off';return state}
    function begin(t,visible,canStop){
      stop();
      if(!valid(t)||!visible||!canStop)return null;
      source=Object.fromEntries(keys.map(k=>[k,t[k]]));
      time=now();state='waiting';
      return ticket=Object.freeze({});
    }
    function poll(t,visible,canStop){
      const age=now()-time;
      if(state==='off'||!visible||!canStop||!matches(t)||!Number.isFinite(age)||age<0||
         age>=(state==='waiting'?1000:12000))return stop();
      return state;
    }
    function accept(token,o,t,visible,canStop){
      if(state!=='waiting'||ticket!==token)return false;
      if(poll(t,visible,canStop)!=='waiting'||!matches(o?.source)||o.id!==101||
         o.role!=='button'||o.intent!=='preview'||o.sensitive!==false){stop();return false}
      ticket=null;state='shown';return true;
    }
    return {begin,accept,poll,stop};
  }
  if(typeof module==='object')module.exports={create};
  else root.JarvisFixture={create};
})(globalThis);
