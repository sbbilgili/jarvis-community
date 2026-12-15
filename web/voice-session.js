/* A single, bounded conversation. No DOM, device, provider or storage dependencies. */
(function(root,build){
  if(typeof module==='object'&&module.exports)module.exports=build();
  else root.JarvisVoiceSession=build();
})(globalThis,()=>{
  'use strict';
  const failures=new Set(['unsupported','not-allowed','service-not-allowed','no-speech','audio-capture',
    'network','language-not-supported','ambiguous','unknown','no-voice','playback','stopped']);
  const interruptions=new Set(['offline','permission-lost','hidden']);
  function create({listen,answer,speak,enabled,change,diagnostics=false,now=Date.now,delay=setTimeout,cancel=clearTimeout}){
    let started=false,closed=false,begin,deadline,pause,turn=0,current=null;
    // Timing is opt-in. Only internal phase names and relative times enter the report.
    const steps=diagnostics===true?[]:null;
    let report=null;
    function elapsed(){
      const ms=now()-begin;
      return Number.isFinite(ms)&&ms>=0?Math.min(60000,Math.round(ms)):0;
    }
    function enter(phase,text){
      if(steps)steps.push(Object.freeze({turn:turn+1,phase,ms:elapsed()}));
      change(phase,turn,text);
    }
    function end(reason){
      if(closed)return;
      closed=true;
      if(steps?.length){
        report=Object.freeze({reason,turn:turn+1,phase:steps.at(-1).phase,ms:elapsed(),
          completed:reason==='complete'?3:steps.filter(step=>step.phase==='pause').length,
          steps:Object.freeze(steps)});
      }
      const device=current;
      current=null;
      cancel(deadline);cancel(pause);
      // Invalidating first makes synchronous abort and delayed events harmless.
      try{device?.stop?.()}catch{/* Already disconnected. */}
      change(reason,turn);
    }
    function valid(){
      if(closed)return false;
      const age=now()-begin;
      if(!Number.isFinite(age)||age<0||age>=60000)end('timeout');
      else if(!enabled())end('stopped');
      return !closed;
    }
    function run(phase,factory,receive){
      if(!valid())return;
      const token={};
      current=token;
      const live=()=>current===token&&valid();
      const fail=code=>{
        if(!live())return;
        if(phase==='opening'&&code==='timeout')end('input-timeout');
        else end(failures.has(code)?code:'error');
      };
      const complete=value=>{
        if(!live())return;
        current=null;
        try{receive(value)}catch{end('error')}
      };
      try{
        let listening=false,closing=false;
        const device=factory({
          ready(){
            if(phase!=='opening'||listening||closing||!live())return;
            listening=true;enter('listening');
          },
          pending(){
            if(phase!=='opening'||closing||!live())return;
            closing=true;enter('closing');
          },
          heard:complete,done:complete,fail
        });
        token.stop=()=>device.stop();
        if(live())device.start();
      }catch{end('error')}
    }
    function next(){
      if(!valid())return;
      enter('opening');
      run('opening',listen,words=>{
        const text=answer(turn,words);
        if(closed)return;
        if(!text){end('mismatch');return}
        enter('speaking',text);
        run('speaking',events=>speak(text,events),()=>{
          if(turn===2){end('complete');return}
          enter('pause');
          if(!closed)pause=delay(()=>{if(valid()){turn++;next()}},600);
        });
      });
    }
    function start(){
      if(started||closed)return;
      started=true;begin=now();
      deadline=delay(()=>end('timeout'),60000);
      next();
    }
    return Object.freeze({start,stop:reason=>end(interruptions.has(reason)?reason:'stopped'),
      report:()=>report});
  }
  return Object.freeze({create});
});
