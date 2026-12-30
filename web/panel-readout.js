'use strict';
// A voice becoming available never grants permission to speak a previous reply.
globalThis.JarvisPanelReadout=({engine,Utterance,select,notify})=>{
  let enabled=false,current=null,timer=null,waiting=false;

  function state(on,key){
    enabled=on;
    waiting=key==='noVoice'||key==='voiceReady';
    notify(on,key);
  }
  function local(){
    try{return Utterance&&engine&&select(engine)}
    catch{return null}
  }
  // Retire callbacks before cancel(), which can synchronously deliver an error.
  function stop(){
    if(!current)return true;
    current=null;
    clearTimeout(timer);
    try{engine.cancel();return true}
    catch{state(false,'voiceError');return false}
  }
  function failed(line){
    if(current!==line)return;
    if(stop())state(false,'voiceError');
  }
  function play(text,voice){
    let line,started=false;
    try{
      line=new Utterance(text.slice(0,650));
      line.voice=voice;line.lang=voice.lang;
      line.onstart=()=>{
        if(current!==line||started)return;
        started=true;
        clearTimeout(timer);
        // A stalled synthesizer may never emit end or error. Allow longer
        // replies more time, without renewing the deadline on repeated starts.
        timer=setTimeout(()=>failed(line),Math.max(15000,line.text.length*150));
      };
      line.onend=()=>{if(current===line){clearTimeout(timer);current=null}};
      line.onerror=()=>failed(line);
      current=line;
      timer=setTimeout(()=>{if(!started)failed(line)},5000);
      engine.speak(line);
    }catch{
      if(current)failed(line);
      else state(false,'voiceError');
    }
  }
  function say(text){
    if(!enabled||!stop())return;
    const voice=local();
    if(!voice)return state(false,'noVoice');
    play(text,voice);
  }
  function toggle(confirmation){
    if(!stop())return;
    if(enabled)return state(false,'mute');
    const voice=local();
    if(!voice)return state(false,'noVoice');
    state(true,'speak');
    play(confirmation,voice);
  }
  function interrupt(){
    if(!current)return false;
    failed(current);
    return true;
  }
  function reset(){
    stop();state(false,'');
  }
  function voicesChanged(){
    if(!waiting&&!enabled)return;
    if(!local()){
      stop();state(false,'noVoice');
    }else if(waiting)state(false,'voiceReady');
  }
  // A manual press also checks the list on browsers without this event.
  try{engine?.addEventListener?.('voiceschanged',voicesChanged)}
  catch{ /* Voice discovery can still run on demand. */ }
  return Object.freeze({say,toggle,stop,interrupt,reset,get enabled(){return enabled}});
};
