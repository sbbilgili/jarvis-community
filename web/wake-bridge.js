(function(root,build){
 if(typeof module==='object'&&module.exports)module.exports=build(require('./wake.js'));
 else root.JarvisWakeBridge=build(root.JarvisWake);
})(globalThis,detect=>{
'use strict';
function createWakeBridge(dialogue, initialLanguage='tr', now=()=>performance.now()) {

  let language=initialLanguage, profile='personal', epoch={}, pending=null;
  let enabled=true;
  let mode='asleep', until=0, last=-Infinity, turn=0, ticket=null, buffer='';
  let lastTime=-Infinity;
  const metrics={wakes:0,duplicates:0,misses:0,interrupts:0,approvals:0};
  function invalidate() {
    epoch={}; pending=null; ticket=null; buffer=''; until=0;
    turn++; mode='asleep'; dialogue.stop();
  }
  function time() {
    const t=now();
    if(!Number.isFinite(t)||t<lastTime){invalidate();throw Error('clock');}
    lastTime=t;
    if(until && t>=until) {
      if(mode==='ready'||mode==='listening') metrics.misses++;
      invalidate();
    }
    return t;
  }
  function change(p,l) {
    if(!['personal','work'].includes(p)||!['tr','en'].includes(l)) return false;
    invalidate();dialogue.reset(p,l);profile=p;language=l;last=-Infinity;for(const key of Object.keys(metrics))metrics[key]=0;return true;
  }
  if(!change(profile,language))throw Error('scope');
  // The producer captures the callback before any asynchronous processing.
  function capture() {
    if(!enabled)return ()=>'disabled';
    const here=epoch;
    let used=false;
    return (text,final=true)=>{
      const t=time();
      if(used||here!==epoch) return 'stale';
      if(final!==true)return 'partial';
      used=true;
      if(!detect({language,text,final}))return 'ignored';
      if(mode!=='asleep'||t-last<1200){metrics.duplicates++;return 'duplicate';}
      last=t;mode='ready';until=t+10000;metrics.wakes++;epoch={};return 'wake';
    };
  }
  function approve(yes) {
    const t=time();
    if(yes!==true||mode!=='ready')return null;
    const permit=dialogue.listen(true);
    if(!permit)return null;
    metrics.approvals++;mode='listening';until=t+15000;
    const identity=pending={};
    return text=>{
      time();
      if(pending!==identity||mode!=='listening')return false;
      pending=null;
      const value=dialogue.draft(permit,text);
      if(!value){invalidate();return false;}
      buffer=value;mode='draft';until=0;return true;
    };
  }
  async function send(include=false) {
    time();if(mode!=='draft')return 'blocked';
    const id=++turn, text=buffer;buffer='';mode='waiting';
    let result;
    try{result=await dialogue.send(text,include===true);}
    catch{result={status:'error'};}
    if(id!==turn)return 'stale';
    if(result.status!=='ok'){invalidate();return result.status==='timeout'?'timeout':'error';}
    mode='reading';ticket=result.ticket;
    return 'reading';
  }
  function completion(){
    const id=turn, active=ticket;
    return ()=>{
      if(!active||turn!==id||mode!=='reading'||!dialogue.finish(active))return false;
      invalidate();return true;
    };
  }
  function interrupt(){
    const t=time();
    if(!['waiting','reading'].includes(mode))return false;
    invalidate();mode='ready';until=t+10000;metrics.interrupts++;return true;
  }
  // A switch retires the entire pending turn, including unused input and playback callbacks.
  function select(id){
    if(!['A','B'].includes(id))return false;
    if(id===dialogue.model())return true;
    invalidate();
    return dialogue.select(id);
  }
  function view(){
    time();return {model:dialogue.model(),enabled,mode,profile,language,buffer,history:dialogue.recent(),metrics:{...metrics}};
  }
  function enable(value){enabled=value===true;invalidate()}
  return Object.freeze({select,enable,capture,approve,send,completion,interrupt,sleep:invalidate,change,view});
}


return createWakeBridge;
});
