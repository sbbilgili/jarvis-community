// Context is explicit, including after restoring an approved local snapshot.
(function(root,build) {
  if(typeof module==='object' && module.exports)module.exports=build();
  else root.JarvisChat=build();
})(globalThis,()=>{
  'use strict';
  const limits=Object.freeze({pairs:3,question:1000,answer:4000});
  const valid=(s,n)=>typeof s==='string'&&s.length<=n&&s.trim().length>0;
  const copy=pairs=>pairs.map(({question,answer})=>({question,answer}));

  // Caller-provided roles, tool inputs, and arbitrary objects are never forwarded.
  function modelInput(question,history){
    if(!valid(question,limits.question))return null;
    if(history===undefined)return question.trim();
    if(!Array.isArray(history)||!history.length||history.length>limits.pairs)return null;
    const input=[];
    for(const pair of history){
      if(!pair||Array.isArray(pair)||Object.keys(pair).length!==2||
        !Object.hasOwn(pair,'question')||!Object.hasOwn(pair,'answer')||
        !valid(pair.question,limits.question)||!valid(pair.answer,limits.answer))return null;
      input.push({role:'user',content:pair.question.trim()},
                 {role:'assistant',content:pair.answer.trim()});
    }
    input.push({role:'user',content:question.trim()});
    return input;
  }

  function create(language,respond){
    if(!['tr','en'].includes(language)||typeof respond!=='function')throw TypeError('chat options');
    let turns=[],pending=null;
    function clear(){
      const active=pending;
      turns=[];pending=null;
      active?.abort();
    }
    function restore(pairs){
      if(pending||turns.length||!Array.isArray(pairs)||!modelInput('check',pairs))return false;
      turns=copy(pairs);
      return true;
    }
    async function send(raw,include=false){
      if(pending)return {status:'busy'};
      if(!valid(raw,limits.question))return {status:'invalid'};
      const question=raw.trim();
      const context=include===true?turns:[];
      const payload={question,language};
      if(context.length)payload.history=copy(context);
      const controller=new AbortController();
      pending=controller;
      try{
        const answer=await respond(payload,controller.signal);
        if(pending!==controller)return {status:'stale'};
        if(!valid(answer,limits.answer))return {status:'error'};
        const pair={question,answer:answer.trim()};
        turns=[...context,pair].slice(-limits.pairs);
        return {status:'ok',answer:pair.answer};
      }catch(error){
        if(pending!==controller)return {status:'stale'};
        return {status:error?.status===429?'slow':'error'};
      }finally{
        if(pending===controller)pending=null;
      }
    }
    return Object.freeze({send,clear,restore,recent:()=>copy(turns)});
  }
  return Object.freeze({limits,modelInput,create});
});
