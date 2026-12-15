/* A single, bounded conversation. No DOM, device, provider or storage dependencies. */
(function(root,build){
  if(typeof module==='object'&&module.exports)module.exports=build();
  else root.JarvisVoiceSession=build();
})(globalThis,()=>{
  'use strict';
  function create({listen,answer,speak,enabled,change,now=Date.now,delay=setTimeout,cancel=clearTimeout}){
    let started=false,closed=false,begin,deadline,pause,turn=0,current=null;
    function end(reason){
      if(closed)return;
      closed=true;
      const device=current;
      current=null;
      cancel(deadline);cancel(pause);
      // Invalidating first makes synchronous abort and delayed events harmless.
      try{device?.stop?.()}catch{/* Already disconnected. */}
      change(reason,turn);
    }
    function valid(){
      if(closed)return false;
      const elapsed=now()-begin;
      if(elapsed<0||elapsed>=60000)end('timeout');
      else if(!enabled())end('stopped');
      return !closed;
    }
    function run(phase,factory,receive){
      if(!valid())return;
      const token={};
      current=token;
      const live=()=>current===token&&valid();
      const fail=code=>{if(live())end(code)};
      const complete=value=>{
        if(!live())return;
        current=null;
        try{receive(value)}catch{end('error')}
      };
      try{
        const device=factory({
          ready:()=>{if(live()&&phase==='opening')change('listening',turn)},
          heard:complete,done:complete,fail
        });
        token.stop=()=>device.stop();
        if(live())device.start();
      }catch{end('error')}
    }
    function next(){
      if(!valid())return;
      change('opening',turn);
      run('opening',listen,words=>{
        const text=answer(turn,words);
        if(!text){end('mismatch');return}
        change('speaking',turn,text);
        run('speaking',events=>speak(text,events),()=>{
          if(turn===2){end('complete');return}
          change('pause',turn);
          if(!closed)pause=delay(()=>{turn++;next()},600);
        });
      });
    }
    function start(){
      if(started||closed)return;
      started=true;begin=now();
      deadline=delay(()=>end('timeout'),60000);
      next();
    }
    return Object.freeze({start,stop:()=>end('stopped')});
  }
  return Object.freeze({create});
});
