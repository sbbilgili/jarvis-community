/* A single, bounded conversation. No DOM, device, provider or storage dependencies. */
(function(root,build){
  if(typeof module==='object'&&module.exports)module.exports=build();
  else root.JarvisVoiceSession=build();
})(globalThis,()=>{
  'use strict';
  const failures=new Set(['unsupported','not-allowed','service-not-allowed','no-speech','audio-capture',
    'network','language-not-supported','ambiguous','unknown','no-voice','playback','stopped']);
  const interruptions=new Set(['offline','permission-lost','hidden']);
  const retryable=new Set(['no-speech','mismatch','ambiguous','input-timeout']);
  // Only turn position and the original time window carry over. Never retain a
  // recognizer, transcript, readout choice or diagnostics setting in the offer.
  function offer(turn,begin,now){
    const issued=now();
    let used=false;
    function remaining(){
      const time=now();
      if(used||!Number.isFinite(time)||!(time>=issued&&issued>=begin)||time-begin>=60000){
        used=true;return 0;
      }
      return 60000-(time-begin);
    }
    return Object.freeze({turn,remaining,cancel(){used=true},create(options){
      if(!remaining())return null;
      used=true;
      return open({...options,now},turn,begin,issued);
    }});
  }
  function open({listen,answer,speak,enabled,change,diagnostics=false,now=Date.now,delay=setTimeout,cancel=clearTimeout},
                from=0,original,issued){
    let retry=null,phaseName;
    let started=false,closed=false,begin,deadline,pause,turn=from,current=null;
    // Timing is opt-in. Only internal phase names and relative times enter the report.
    const steps=diagnostics===true?[]:null;
    let report=null;
    function elapsed(){
      const ms=now()-begin;
      return Number.isFinite(ms)&&ms>=0?Math.min(60000,Math.round(ms)):0;
    }
    function enter(phase,text){
      phaseName=phase;
      if(steps)steps.push(Object.freeze({turn:turn+1,phase,ms:elapsed()}));
      change(phase,turn,text);
    }
    function end(reason){
      if(closed)return;
      closed=true;
      if(!from&&turn>0&&retryable.has(reason)&&['opening','listening','closing'].includes(phaseName)){
        retry=offer(turn,begin,now);
        if(!retry.remaining())retry=null;
      }
      if(steps?.length){
        report=Object.freeze({reason,turn:turn+1,phase:steps.at(-1).phase,ms:elapsed(),
          from,completed:reason==='complete'?3:from+steps.filter(step=>step.phase==='pause').length,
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
      const time=now(),age=time-original;
      if(!Number.isFinite(age)||time<begin||age>=60000)end('timeout');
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
      if(!from)original=issued=begin;
      const remaining=60000-(begin-original);
      if(!Number.isFinite(remaining)||begin<issued||remaining<=0){end('timeout');return}
      deadline=delay(()=>end('timeout'),remaining);
      next();
    }
    function stop(reason){
      if(closed)retry?.cancel();
      else end(interruptions.has(reason)?reason:'stopped');
    }
    return Object.freeze({start,stop,
      report:()=>report,retry:()=>retry});
  }
  return Object.freeze({create:options=>open(options)});
});
