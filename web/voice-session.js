/* A single, bounded conversation. No DOM, device, provider or storage dependencies. */
(function(root,build){
  if(typeof module==='object'&&module.exports)module.exports=build();
  else root.JarvisVoiceSession=build();
})(globalThis,()=>{
  'use strict';
  const failures=new Set(['unsupported','not-allowed','service-not-allowed','no-speech','audio-capture',
    'network','language-not-supported','ambiguous','unknown','no-voice','playback','stopped']);
  const interruptions=new Set(['offline','permission-lost','hidden']);
  const firstTypingReasons=new Set(['not-allowed','permission-lost','audio-capture','input-timeout','no-speech','mismatch','ambiguous']);
  const retryable=new Set(['no-speech','mismatch','ambiguous','input-timeout']);
  const unavailable=new Set(['permission-lost','not-allowed','service-not-allowed','audio-capture',
    'language-not-supported','offline','network']);
  // Keep one clock across all handoffs. A wall-clock rollback within a phase
  // cannot refund elapsed time. Readings before the phase began remain invalid.
  function sessionClock(read=Date.now){
    const steady=read===Date.now?globalThis.performance:undefined;
    let floor,previous,current,tick;
    return function sample(boundary=false){
      const wall=read();
      if(!Number.isFinite(wall)||wall<floor)return NaN;
      const stamp=steady?.now?.();
      if(previous===undefined)current=wall;
      else{
        const delta=Number.isFinite(tick)&&Number.isFinite(stamp)
          ? stamp-tick : wall-previous;
        current=Math.max(wall,current+Math.max(0,delta));
      }
      if(boundary)floor=wall;
      previous=wall;
      tick=stamp;
      return current;
    };
  }
  // Only turn position and the original time window carry over. Never retain a
  // recognizer, transcript, readout choice or diagnostics setting in the offer.
  function offer(turn,begin,now,returning=false){
    const issued=now(true);
    // A first-turn handoff is text-only for the rest of the practice.
    let used=false,keyboardOnly=turn===0;
    function remaining(){
      const time=now();
      if(used||!Number.isFinite(time)||!(time>=issued&&issued>=begin)||time-begin>=60000){
        used=true;return 0;
      }
      return 60000-(time-begin);
    }
    // The voice and typing alternatives share one decision and one clock.
    function choice(typing){
      return Object.freeze({turn,remaining,cancel(){used=true},create(options){
        if(!remaining()||(!typing&&keyboardOnly))return null;
        used=true;
        return open({...options,now},turn,begin,issued,typing,keyboardOnly);
      }});
    }
    const keyboard=choice(true),voice=choice(false);
    if(!returning)return {voice,keyboard};
    // Downgrade the outstanding decision in place, without renewing its clock.
    return Object.freeze({...voice,onlyTyping(){
      if(!remaining()||keyboardOnly)return null;
      keyboardOnly=true;
      return keyboard;
    }});
  }
  function open({listen,answer,speak,enabled,change,diagnostics=false,waitForChoice=false,now=Date.now,delay=setTimeout,cancel=clearTimeout},
                from=0,original,issued,typing=false,keyboardOnly=false){
    if(original===undefined)now=sessionClock(now);
    let retry=null,keyboard=null,returnTicket=null,phaseName,displayed=false;
    let started=false,closed=false,begin,deadline,pause,turn=from,current=null;
    // Timing is opt-in. Only internal phase names and relative times enter the report.
    const steps=diagnostics===true?[]:null;
    let report=null,readoutStart=null,skippedReadout=0,keyboardAfterPause=0;
    function elapsed(){
      const ms=now()-begin;
      return Number.isFinite(ms)&&ms>=0?Math.min(60000,Math.round(ms)):0;
    }
    function enter(phase,text){
      phaseName=phase;
      if(steps)steps.push(Object.freeze({turn:turn+1,phase,ms:elapsed()}));
      return change(phase,turn,text);
    }
    function end(reason){
      if(closed)return;
      closed=true;
      // A completed text reply can outlive its failed readout. Never assume a
      // headless client has shown it or count the failed audio as complete.
      const kept=phaseName==='speaking'&&displayed&&(reason==='playback'||reason==='no-voice');
      if(!from&&!typing){
        const input=['opening','listening','closing'].includes(phaseName);
        const available=input&&retryable.has(reason);
        const lost=(input||phaseName==='pause')&&unavailable.has(reason);
        const index=phaseName==='pause'||kept?turn+1:turn;
        const keyboardAtStart=index===0&&input&&firstTypingReasons.has(reason);
        if(keyboardAtStart||(index>0&&index<3&&(available||lost||kept))){
          const choices=offer(index,begin,now);
          if(choices.keyboard.remaining()){
            keyboard=choices.keyboard;
            if(available&&!keyboardAtStart)retry=choices.voice;
          }
        }
      }
      if(steps?.length){
        report=Object.freeze({reason,turn:turn+1,phase:steps.at(-1).phase,ms:elapsed(),
          from,completed:reason==='complete'?3:from+(skippedReadout?1:0)+
            steps.filter(step=>step.phase==='pause'||step.phase==='written').length,
          ...(skippedReadout?{skippedReadout}:{}),
          ...(keyboardAfterPause?{keyboardAfterPause}:{}),
          ...(kept?{retained:turn+1}:{}),
          ...(phaseName==='speaking'&&(reason==='timeout'||reason==='stopped')?{readoutStart}:{}),
          steps:Object.freeze(steps)});
      }
      const device=current;
      current=null;
      cancel(deadline);cancel(pause);
      // Invalidating first makes synchronous abort and delayed events harmless.
      try{device?.stop?.()}catch{/* Already disconnected. */}
      change(reason,turn);
    }
    // A read-only view. Only the original session deadline can end a turn.
    function remainingMs(){
      if(!started||closed)return 0;
      const time=now();
      return Number.isFinite(time)&&time>=begin?Math.max(0,60000-(time-original)):0;
    }
    // A resumed page may receive focus before its scheduled timeout.
    function checkDeadline(){
      const left=remainingMs();
      if(started&&!closed&&!left)end('timeout');
      return left;
    }
    function valid(){
      if(closed)return false;
      checkDeadline();
      if(!closed&&!enabled())end('stopped');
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
        let listening=false,closing=false,reading=false;
        const device=factory({
          ready(){
            if(phase!=='opening'||listening||closing||!live())return;
            listening=true;enter('listening');
          },
          // A start event is evidence about this output only. It never advances a turn.
          started(){
            if(phase!=='speaking'||reading||!live())return;
            reading=true;
            if(steps)readoutStart=elapsed();
            change('reading',turn);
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
      if(typing){enter('typing');return}
      enter('opening');
      run('opening',listen,words=>{
        const text=answer(turn,words);
        if(closed)return;
        if(!text){end('mismatch');return}
        readoutStart=null;
        displayed=enter('speaking',text)===true;
        run('speaking',events=>speak(text,events),()=>{
          if(turn===2){end('complete');return}
          enter('pause');
          if(waitForChoice)return;
          // A cleared timer can already be queued. Only the original gap may advance.
          const expected=turn;
          if(!closed&&!typing)pause=delay(()=>{
            if(!typing&&phaseName==='pause'&&turn===expected&&valid()){turn++;next()}
          },600);
        });
      });
    }
    function continueTurn(index){
      if(!waitForChoice||typing||phaseName!=='pause'||!displayed||turn!==index||turn>=2||!valid())return false;
      turn++;
      next();
      return true;
    }
    // The readout has finished, so the pause already counts as a completed
    // turn. Keep its original deadline and do not cancel the audio twice.
    function typeBetweenTurns(index){
      if((from&&!waitForChoice)||typing||phaseName!=='pause'||!displayed||turn!==index||turn>=2||!valid())return false;
      typing=keyboardOnly=true;
      keyboardAfterPause=turn+1;
      cancel(pause);pause=null;
      turn++;
      next();
      return true;
    }
    // Accept the visible reply and keep this session's deadline. Invalidate
    // the device before cancelling: some engines emit synchronous callbacks.
    function writeInstead(index){
      if(from||typing||phaseName!=='speaking'||!displayed||turn!==index||turn>=2||
         !current?.stop||!valid())return false;
      const output=current;
      current=null;
      let cancelled;
      try{cancelled=output.stop()!==false}catch{cancelled=false}
      if(!valid())return false;
      if(!cancelled){end('cancel-failed');return false}
      skippedReadout=turn+1;
      typing=true;
      turn++;
      next();
      return true;
    }
    // No input or output device is constructed for a keyboard segment.
    function submit(index,words){
      if(!typing||phaseName!=='typing'||index!==turn||!valid())return false;
      let text;
      try{text=answer(turn,words)}catch{end('error');return false}
      if(!text||!valid())return false;
      enter('written',text);
      if(!closed){
        if(turn===2)end('complete');
        else {turn++;next()}
      }
      return true;
    }
    function requestVoice(index){
      if(keyboardOnly||skippedReadout||!typing||phaseName!=='typing'||index!==turn||!valid())return null;
      returnTicket=offer(turn,original,now,true);
      end('switch');
      return returnTicket.remaining()?returnTicket:null;
    }
    function start(){
      if(started||closed)return;
      started=true;begin=now(true);
      // A resumed first turn also has index zero. Preserve its original clock.
      if(original===undefined)original=issued=begin;
      const remaining=60000-(begin-original);
      if(!Number.isFinite(remaining)||begin<issued||remaining<=0){end('timeout');return}
      deadline=delay(()=>end('timeout'),remaining);
      next();
    }
    function stop(reason){
      if(closed){keyboard?.cancel();returnTicket?.cancel()}
      else end(interruptions.has(reason)?reason:'stopped');
    }
    return Object.freeze({start,stop,remainingMs,checkDeadline,
      writeInstead,typeBetweenTurns,continueTurn,submit,requestVoice,report:()=>report,retry:()=>retry,keyboard:()=>keyboard});
  }
  return Object.freeze({
    create:options=>open(options),
    createKeyboard:options=>open(options,0,undefined,undefined,true,true)
  });
});
