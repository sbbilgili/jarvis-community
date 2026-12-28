// Jarvis Desk: in-memory fixture only. No radio, driver, media or persistence.
(function(root){
'use strict';
const serial='SIM-D01';
const fixture=(firmware,protocol,...features)=>Object.freeze({
  serial,firmware,protocol,features:Object.freeze(features)
});
const samples=Object.freeze({
  current:fixture('2.0',2,'status','display'),
  legacy:fixture('1.0',1,'status'),
  mismatch:fixture('2.0',1,'status'),
  extra:fixture('2.0',2,'status','display','microphone'),
  foreign:Object.freeze({...fixture('2.0',2,'status'),serial:'SIM-D02'})
});
// D02 remains the untrusted identity fixture.
const desks=Object.freeze([serial,'SIM-D03']);
function validate(d,target){
  if(!d||d.serial!==target)return 'identity';
  const known=[samples.current,samples.legacy].find(x=>x.firmware===d.firmware&&x.protocol===d.protocol);
  if(!known)return 'version';
  const features=d.features;
  if(!Array.isArray(features)||features.length!==known.features.length||
      !known.features.every(f=>Array.prototype.includes.call(features,f)))return 'features';
  return 'ok';
}
const originals=new Map([
  ['plan','10.00 · Planı gözden geçir'],
  ['report','14.30 · Raporu hazırla'],
  ['plants','18.00 · Çiçekleri sula']
]);
const variants=new Map([
  ['plan','11.00 · Planı güncelle'],
  ['report','16.00 · Raporu gözden geçir'],
  ['plants','19.00 · Toprağı kontrol et']
]);
function create(){return makeDesk(serial);}
function makeDesk(initial,catalog=null){
  // Synthetic source controls are available only on the harness.
  const slots=new Map([...originals.keys()].map(id=>[id,id]));
  const tasks=new Map(originals);
  const source=catalog||(()=>tasks);
  let generation=0;
  function fixtureList(){
    return [...slots].map(([id,slot])=>({id,slot}));
  }
  function replaceOffline(id){
    if(online||!slots.has(id)||!Number.isSafeInteger(generation+1))return null;
    const slot=slots.get(id);
    const next=slot+'-'+(++generation);
    tasks.delete(id);
    slots.delete(id);
    slots.set(next,slot);
    tasks.set(next,variants.get(slot));
    return next;
  }
  let target=initial;
  const idlePreferences=new Map();
  let task=null,locked=false,sleepCycle=null;
  const pending=new Map();
  let now=0,online=true,boot=1,attempt=0,session=null,reading=null;
  let firmware,protocol,check,features;
  const idleMs=10000;
  let idle=false,deadline=0,gesture=null;
  function seal(){
    locked=true;
    task=reading=gesture=null;
    deadline=0;
  }
  function freezeDisplay(){
    if(session?.key&&features.includes('display'))seal();
  }
  function clear(){
    sleepCycle=gesture=null;
    if(idle)seal();
    pending.clear();session=reading=task=null;
  }
  function leaveProfile(){
    pending.clear();
    sleepCycle=null;
    if(session?.key)seal();
    else clear();
  }
  function configure(d){
    clear();
    check=validate(d,target);
    firmware=typeof d?.firmware==='string'?d.firmware:null;
    protocol=Number.isSafeInteger(d?.protocol)?d.protocol:null;
    features=Object.freeze(check==='ok'?(protocol===2?samples.current.features:samples.legacy.features):[]);
    return check;
  }
  function profile(name){
    if(!Object.hasOwn(samples,name))return null;
    return name==='foreign'?samples.foreign:{...samples[name],serial:target};
  }
  function switchDesk(next){
    if(!desks.includes(next)||next===target)return false;
    idlePreferences.set(target,idle);
    seal();
    clear();
    target=next;
    idle=idlePreferences.get(target)??false;
    configure(profile('current'));
    return true;
  }
  configure(profile('current'));
  function link(up){
    if(typeof up!=='boolean'||online===up)return false;
    clear();online=up;return true;
  }
  function restart(){clear();online=false;boot++;}
  function advance(ms){
    if(!Number.isSafeInteger(ms)||ms<0||!Number.isSafeInteger(now+ms+30000))return false;
    now+=ms;
    if(deadline&&now>=deadline)seal();
    if(task&&now>=task.until)task=null;
    for(const [id,p] of pending)if(now>=p.until)pending.delete(id);
    if(session?.challenge&&now>=session.challenge.until)session.challenge=null;
    if(reading&&now>=reading.until)reading=null;
    return true;
  }
  // Each endpoint is bound to one client. Callers cannot override its identity.
  function client(id){
    const owns=()=>session?.id===id;
    function begin(){
      if(!online||check!=='ok'||session||pending.has(id))return null;
      const ticket=Object.freeze({});
      pending.set(id,{ticket,code:target.slice(4)+'-'+boot+'-'+String(++attempt).padStart(3,'0'),until:now+30000});
      return ticket;
    }
    function prepare(ticket,code,consent){
      const p=pending.get(id);
      if(!online||session||!p||p.approval||p.ticket!==ticket)return null;
      if(consent!==true||code!==p.code||check!=='ok'){
        pending.delete(id);return null;
      }
      p.code=null;
      p.approval=Object.freeze({});
      return p.approval;
    }
    function commit(approval){
      const p=pending.get(id);
      if(!online||session||check!=='ok'||!approval||p?.approval!==approval||now>=p.until)return null;
      // Single synchronous commit point for both clients, with no queued fallback.
      session={id,request:p.ticket,response:Object.freeze({}),key:null,challenge:null};
      pending.clear();
      return session.response;
    }
    // A response can be consumed only in the original delivery window.
    // Losing it closes that window, but does not undo the device-side commit.
    function receive(packet){
      if(!online||!owns()||!packet||packet!==session.response)return null;
      session.response=null;
      session.key=Object.freeze({});
      return session.key;
    }
    function deliver(approval){return receive(commit(approval));}
    function loseResponse(approval){
      const packet=commit(approval);
      if(packet)session.response=null;
      return packet;
    }
    function recover(request){
      if(!online||!owns()||session.key||session.request!==request||session.challenge)return null;
      const ticket=Object.freeze({});
      session.challenge={ticket,code:'R'+target.slice(5)+'-'+boot+'-'+String(++attempt).padStart(3,'0'),until:now+30000};
      return ticket;
    }
    function verify(ticket,code,consent){
      if(!online||!owns()||session.key||!ticket||session.challenge?.ticket!==ticket)return null;
      const challenge=session.challenge;
      session.challenge=null;
      if(consent!==true||code!==challenge.code||now>=challenge.until||check!=='ok')return null;
      // Revalidate the existing owner only. No second pairing operation.
      session.request=null;
      session.key=Object.freeze({});
      return session.key;
    }
    function confirm(ticket,code,consent){return deliver(prepare(ticket,code,consent));}
    function cancel(handle){
      if(!handle)return false;
      if(owns()&&handle===(session.key||session.request)){clear();return true;}
      const p=pending.get(id);
      if(!p||p.ticket!==handle)return false;
      return pending.delete(id);
    }
    function inspect(key,feature,consent){
      if(locked||!online||!owns()||!key||key!==session.key||consent!==true||!features.includes(feature))return false;
      reading={feature,until:now+5000};
      return true;
    }
    // The selected fixture stays in this session. No arbitrary content, queue
    // or reusable permission is accepted by the display.
    const ownsDisplay=key=>online&&owns()&&!!key&&key===session.key&&features.includes('display');
    // Resume never restores an approval or opens the privacy lock.
    function sleep(key){
      if(!ownsDisplay(key)||sleepCycle)return null;
      seal();
      sleepCycle=Object.freeze({});
      return sleepCycle;
    }
    function wake(key,cycle){
      if(!ownsDisplay(key)||!sleepCycle||cycle!==sleepCycle)return false;
      seal();
      sleepCycle=null;
      return true;
    }
    const controlsDisplay=key=>!sleepCycle&&ownsDisplay(key);
    const canShow=key=>!locked&&controlsDisplay(key);
    // A lock survives session resets. Unlocking only enables fresh selections.
    function lockDesk(key){
      if(!canShow(key))return false;
      seal();
      return true;
    }
    // Only the UI input boundary issues a gesture. Device events never do.
    function beginInput(key,kind){
      if(!controlsDisplay(key)||!['pointer','keyboard'].includes(kind))return null;
      const token=Object.freeze({});
      gesture={token,until:now+1500};
      return token;
    }
    function consume(key,token){
      if(!controlsDisplay(key)||!gesture||gesture.token!==token||now>=gesture.until)return false;
      gesture=null;
      return true;
    }
    function setIdle(key,enabled,token){
      if(locked||typeof enabled!=='boolean'||!consume(key,token))return false;
      idle=enabled;
      deadline=idle?now+idleMs:0;
      return true;
    }
    function renew(key,token){
      if(!idle||locked||!consume(key,token))return false;
      deadline=now+idleMs;
      return true;
    }
    function unlockDesk(key,consent,token){
      if(!locked||!consume(key,token)||consent!==true)return false;
      locked=false;
      deadline=idle?now+idleMs:0;
      return true;
    }
    function selectTask(key,taskId){
      if(!canShow(key))return null;
      if(taskId==='')task=null;
      if(!source().has(taskId))return null;
      const ticket=Object.freeze({});
      task={taskId,ticket,until:now+15000,visible:false};
      return ticket;
    }
    function showTask(key,ticket,consent){
      if(!canShow(key)||!ticket||ticket!==task?.ticket)return false;
      task.ticket=null;
      if(consent!==true){task=null;return false;}
      task.visible=true;
      task.until=now+5000;
      return true;
    }
    function eraseTask(key){
      if(!canShow(key)||!task)return false;
      task=null;return true;
    }
    function taskView(key){
      if(!canShow(key)||!task)return null;
      const selected=task;
      const live=()=>selected===task&&canShow(key);
      return selected.view??=Object.freeze({
        get id(){return live()?selected.taskId:null;},
        get remaining(){return live()?selected.until-now:0;},
        get summary(){return live()&&selected.visible?source().get(selected.taskId):null;}
      });
    }
    // Simulated source changes only. A delayed event cannot target a later selection.
    function changeFixture(key,view,action){
      if(!canShow(key)||!task||!view||view!==task.view)return false;
      if(action!=='edit'&&action!=='delete')return false;
      const id=task.taskId;
      task=null;
      const slot=slots.get(id);
      if(action==='delete'){tasks.delete(id);slots.delete(id);}
      else tasks.set(id,tasks.get(id)===originals.get(slot)?variants.get(slot):originals.get(slot));
      return true;
    }
    function state(){
      const p=pending.get(id)||(owns()?session.challenge:null);
      return Object.freeze({serial:target,name:'Jarvis Desk',online,locked,sleeping:!!sleepCycle,idle,idleRemaining:deadline?deadline-now:0,boot,firmware,protocol,check,features,owner:session?.id??null,
        paired:owns()&&!!session.key,uncertain:owns()&&!session.key,code:p?.code??null,held:!!p?.approval,remaining:p?p.until-now:0,
        readingRemaining:owns()&&reading?reading.until-now:0,reading:owns()?reading?.feature??null:null});
    }
    return Object.freeze({begin,prepare,deliver,loseResponse,receive,recover,verify,confirm,cancel,inspect,canList:canShow,ownsDisplay,sleep,wake,beginInput,setIdle,renew,lockDesk,unlockDesk,selectTask,showTask,eraseTask,taskView,changeFixture,state});
  }
  const desktop=client('desktop'),mobile=client('mobile');
  // Preserve the original one-client rehearsal API on the desk harness.
  return Object.freeze({...desktop,desktop,mobile,switchDesk,profile,configure,link,restart,advance,clear,freezeDisplay,leaveProfile,fixtureList,replaceOffline});
}
// Two independent links and pairings. The task source grants one screen at a time.
const profiles={
  home:[['walk','Yürüyüş','08.00 · Parkta yürüyüş'],['book','Okuma','20.00 · Kitap oku']],
  work:[['brief','Ekip toplantısı','09.30 · Ekip toplantısına katıl'],['review','Dosya kontrolü','16.00 · Sunumu incele']],
  shared:[['plan','Günlük plan'],['report','Haftalık rapor'],['plants','Bitki bakımı']]
};
function createDual(initial='shared'){
  const valid=name=>typeof name==='string'&&Object.hasOwn(profiles,name);
  if(!valid(initial))throw new TypeError('Unknown Desk profile');
  let active=initial,selected=null;
  let owners=['home','work'],swap=null,unresolved=null;
  // In-memory device facts survive a simulated centre restart. They contain
  // no pairing handles, grants, gestures or task contents.
  let applied=0,receipts=[],awaiting=null,centreBoot=1;
  const catalogs={shared:originals};
  for(const name of owners)catalogs[name]=new Map(profiles[name].map(([id,,summary])=>[id,summary]));
  const units=desks.map((id,i)=>makeDesk(id,()=>catalogs[active==='shared'?'shared':owners[i]]));
  const ready=keys=>units.every((u,i)=>u.ownsDisplay(keys[i])&&!u.state().sleeping);
  function previewSwap(first,second){
    const keys=[first,second];
    if(unresolved||swap||active==='shared'||!ready(keys))return null;
    selected=null;
    for(const u of units)u.leaveProfile();
    const next=[owners[1],owners[0]];
    const preview=Object.freeze(desks.map((serial,i)=>Object.freeze({serial,from:owners[i],to:next[i]})));
    swap={keys,next,preview,remaining:15000};
    return preview;
  }
  function finishSwap(preview,consent){
    if(!swap||swap.preview!==preview)return false;
    const pending=swap;
    swap=null;
    if(consent!==true||!ready(pending.keys))return false;
    // Both assignments change in one synchronous step after retiring both keys.
    for(const u of units)u.clear();
    owners=pending.next;
    applied++;
    receipts=desks.map((serial,i)=>Object.freeze({serial,profile:owners[i],operation:applied}));
    return true;
  }
  // Drop the acknowledgement after the single commit. The original request
  // identifies the result but cannot authorize another change or a task read.
  function loseSwapResponse(preview,consent){
    if(finishSwap(preview,consent)){
      awaiting={operation:applied,targets:preview.map(row=>row.to)};
      unresolved=preview;
    }
    return null;
  }
  // Faults affect only the simulated reply, never the applied device state.
  let fault=null,problem=null;
  function simulateReport(serial,kind){
    if(!unresolved||!desks.includes(serial)||!['current','missing','stale','different','foreign'].includes(kind))return false;
    fault=kind==='current'?null:{serial,kind};
    return true;
  }
  function reportAt(i){
    const r=receipts[i];
    if(!r||fault?.serial!==desks[i])return r;
    switch(fault.kind){
      case 'missing':return null;
      case 'stale':return {...r,operation:r.operation-1};
      case 'different':return {...r,profile:r.profile==='home'?'work':'home'};
      case 'foreign':return {...r,serial:desks[1-i]};
      default:return null;
    }
  }
  // Each explicit check supersedes the prior round, even for the same swap
  // and the same paired devices. Opaque handles carry no task or profile.
  const checkLimit=15000;
  let round=null;
  function checkRemaining(){return round?.remaining??0;}
  function startCheck(request,first,second,consent){
    const keys=[first,second];
    if(!unresolved||request!==unresolved||!awaiting||consent!==true||!ready(keys))return null;
    const tokens=Object.freeze(units.map(()=>Object.freeze({})));
    round={request,keys,tokens,remaining:checkLimit,replies:units.map((_,i)=>reportAt(i)),seen:new Set()};
    return tokens;
  }
  function receiveCheck(token){
    if(!round||round.request!==unresolved||!awaiting||!ready(round.keys))return false;
    if(!round.tokens.includes(token)||round.seen.has(token))return false;
    round.seen.add(token);
    if(round.seen.size!==units.length)return false;
    const {replies}=round;
    round=null;
    for(const [i,r] of replies.entries()){
      const serial=units[i].state().serial;
      const reason=!r?'missing':r.serial!==serial?'foreign':
        r.operation!==awaiting.operation?'stale':
        r.profile!==owners[i]||r.profile!==awaiting.targets[i]?'different':null;
      if(reason){
        problem=Object.freeze({serial,reason});
        clear();
        return false;
      }
    }
    fault=problem=null;
    // Read back only. No call to finishSwap and no new task permission.
    awaiting=unresolved=null;
    return true;
  }
  function verifySwap(...args){
    const tokens=startCheck(...args);
    if(!tokens)return false;
    receiveCheck(tokens[0]);
    return receiveCheck(tokens[1]);
  }
  function restartCenter(){
    // No retries. Discard even a fully paired but not yet checked readback.
    for(const u of units)u.leaveProfile();
    clear();
    centreBoot++;
    unresolved=awaiting?Object.freeze({}):null;
    return unresolved;
  }
  function swapRemaining(){return swap?.remaining??0;}
  const endpoints=units.map((unit,index)=>{
    const {begin,confirm}=unit;
    const showTask=(key,ticket,consent)=>enabled()&&unit.showTask(key,ticket,consent);
    function cancel(handle){
      const ok=unit.cancel(handle);
      if(ok){
        swap=null;
        if(unresolved)clear();
      }
      return ok;
    }
    function link(up){
      const ok=unit.link(up);
      if(ok){
        swap=null;
        if(unresolved)clear();
      }
      return ok;
    }
    const owner=()=>active==='shared'?'shared':owners[index];
    const enabled=()=>!unresolved&&!swap&&owner()===active;
    const state=()=>Object.freeze({...unit.state(),centreBoot,profile:unresolved?null:owner(),unverified:!!unresolved,active:enabled()});
    const taskView=key=>enabled()?unit.taskView(key):null;
    const beginInput=(key,kind)=>enabled()?unit.beginInput(key,kind):null;
    const unlockDesk=(key,consent,token)=>enabled()&&unit.unlockDesk(key,consent,token);
    function sleep(key){
      if(!enabled()&&!swap)return null;
      const cycle=unit.sleep(key);
      if(cycle)swap=null;
      return cycle;
    }
    const wake=(key,cycle)=>enabled()&&unit.wake(key,cycle);
    function taskList(key){
      if(!enabled()||!unit.canList(key))return [];
      return profiles[active].map(([id,label])=>({id,label}));
    }
    function selectTask(key,id){
      if(!enabled()||!(id===''||taskList(key).some(t=>t.id===id)))return null;
      const ticket=unit.selectTask(key,id);
      if(!ticket)return null;
      if(selected&&selected.unit!==unit)selected.unit.eraseTask(selected.key);
      selected={unit,key};
      return ticket;
    }
    function eraseTask(key,view){
      return !!view&&view===taskView(key)&&unit.eraseTask(key);
    }
    return Object.freeze({state,begin,confirm,cancel,link,sleep,wake,unlockDesk,beginInput,
      taskList,taskView,showTask,selectTask,eraseTask});
  });
  function advance(ms){
    if(!units.every(u=>u.advance(ms)))return false;
    if(swap&&(swap.remaining-=ms)<=0)swap=null;
    // Only an explicit new round starts a deadline. Partial replies never renew it.
    if(round&&(round.remaining-=ms)<=0){
      const missing=desks.filter((_,i)=>!round.seen.has(round.tokens[i]));
      problem=Object.freeze({serial:missing.join(' / '),reason:'timeout'});
      clear();
    }
    return true;
  }
  function clear(){round=swap=selected=null;for(const u of units)u.clear();}
  function switchProfile(next){
    if(unresolved||!valid(next)||next===active)return false;
    swap=selected=null;
    for(const u of units){
      if(active==='shared'||next==='shared')u.clear();
      else u.leaveProfile();
    }
    active=next;
    return true;
  }
  return Object.freeze({endpoints:Object.freeze(endpoints),advance,clear,switchProfile,previewSwap,finishSwap,loseSwapResponse,verifySwap,startCheck,receiveCheck,checkRemaining,swapRemaining,restartCenter,simulateReport,lastProblem:()=>problem,appliedCount:()=>applied});
}
const createHome=()=>makeDesk(serial,()=>new Map(profiles.home.map(([id,,text])=>[id,text])));
const api=Object.freeze({create,createHome,createDual,samples,serial});
if(typeof module==='object')module.exports=api;else root.JarvisDesk=api;
})(globalThis);
