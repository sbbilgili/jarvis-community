// Opt-in rehearsal adapter. Only the host's explicit review action may call confirm.
// One instance per profile/session. Dispose with cancel before switching profiles.
(function(root,build){
  if(typeof module==='object'&&module.exports)module.exports=build(require('./wake-events.js'),require('./chat.js'));
  else root.JarvisWakeRequest=build(root.JarvisWakeEvents,root.JarvisChat);
})(globalThis,(events,chat)=>{
  'use strict';
  return function create({language,profile,respond,now=()=>performance.now()}){
    if(typeof profile!=='string'||!profile.trim())throw TypeError('profile');
    if(!['tr','en'].includes(language)||typeof respond!=='function')throw TypeError('chat options');
    const responseMs=3000;
    let ticket=null,start=null,last=null,pending=null;
    const detector=events(matched=>{
      if(matched)start=last=clock();
    });
    function clock(){
      try{const n=now();return Number.isFinite(n)?n:null}catch{return null}
    }
    function valid(){
      const n=clock();
      if(start===null||n===null||n<last||n-start>=30000){
        start=ticket=null;
        return false;
      }
      last=n;
      return true;
    }
    function cancel(){
      detector.cancel();
      start=ticket=null;
      if(pending)pending({status:'stale'});
    }
    function setEnabled(value){
      detector.setEnabled(value);
      if(value!==true)cancel();
    }
    function begin(){
      cancel();
      return detector.begin(language);
    }
    function preview(raw){
      ticket=null;
      if(!valid())return null;
      const question=chat.modelInput(raw);
      if(!question)return null;
      ticket=Object.freeze({profile,language,question});
      return ticket;
    }
    async function confirm(review,approved){
      if(!ticket||review!==ticket)return {status:'blocked'};
      ticket=null;
      const allowed=valid()&&approved===true;
      start=null;
      if(!allowed)return {status:'blocked'};
      // Consume before dispatch, including synchronous failures and re-entry.
      const sent=last;
      // Each approval owns a fresh conversation. Validate the final payload
      // against immutable reviewed values before invoking the receiver.
      const question=review.question;
      let dispatched=false;
      const conversation=chat.create(language,(body,signal)=>{
        if(dispatched||signal.aborted||!body||Reflect.ownKeys(body).length!==2||
           Object.getOwnPropertyDescriptor(body,'question')?.value!==question||
           Object.getOwnPropertyDescriptor(body,'language')?.value!==language){
          throw Error('unapproved payload');
        }
        dispatched=true;
        return respond(Object.freeze({question,language}),signal);
      });
      return new Promise(resolve=>{
        function finish(result){
          // A queued callback from a previous turn must never clear a new turn.
          if(pending!==finish)return;
          pending=null;
          clearTimeout(timer);
          conversation.clear();
          resolve(result);
        }
        const timer=setTimeout(()=>finish({status:'timeout'}),responseMs);
        pending=finish;
        conversation.send(review.question,false).then(result=>{
          if(pending!==finish)return;
          const end=clock();
          // A suspended event loop can deliver a reply before the timer runs.
          if(end===null||end<sent||end-sent>=responseMs)finish({status:'timeout'});
          else finish(result);
        },()=>finish({status:'error'}));
      });
    }
    return Object.freeze({begin,preview,confirm,cancel,setEnabled});
  };
});
