'use strict';
// Local profiles. Device sessions and task grants never leave this closure.
function createDisplays(initial='shared'){
  const profiles=['shared','home','work'];
  if(!profiles.includes(initial))throw new TypeError('Invalid profile');
  let profile=initial,epoch=1;
  const owners={desk:'home',watch:'home',pocket:'work',field:'work'};
  const allowed=id=>profile==='shared'||owners[id]===profile;
  const tasks=()=>profile==='work'?[['team','Ekip toplantısı'],['plan','Planlama']]:
    [['walk','Yürüyüş'],['read','Okuma']];
  const node=typeof module!=='undefined';
  const d=(node?require('./desk-lab.js'):JarvisDesk).createHome();
  const p=(node?require('./pocket-lab.js').createPocket:createPocket)();
  const watch=(node?require('./pocket-lab.js').createWatch:createWatch)();
  const field=(node?require('./pocket-lab.js').createField:createField)('shared');
  const devices={desk:d,pocket:p,watch,field};
  function configureWorkDevices(){
    for(const id of Object.keys(devices)){
      if(owners[id]==='work')devices[id].change(profile==='shared'?'home':'work');
    }
  }
  configureWorkDevices();
  const ids=Object.keys(devices),keys={},cycles={};
  let challenge=null,selection=null,displayCount=0;
  // Only a recovery handle survives a dropped acknowledgement. It cannot
  // identify a task, reproduce its grant, or extend the display lifetime.
  let loss=null,boot=1,mobileOnline=true,mobileSession=1;
  // The simulated transport carries only a link or profile observation.
  // It cannot issue commands or restore a selection, packet or handoff.
  const observed=new Map();
  let issued=new WeakSet();
  let sequence=0;
  function notice(kind){
    if(kind!=='link'&&kind!=='profile')return null;
    const n=Object.freeze({kind,sequence:++sequence,epoch,connection:mobileSession,
      value:kind==='link'?mobileOnline:profile});
    issued.add(n);
    return n;
  }
  function deliverNotice(n){
    if(!issued.has(n)||n.epoch!==epoch||n.connection!==mobileSession)return false;
    if(n.sequence<=(observed.get(n.kind)?.sequence??0))return false;
    observed.set(n.kind,n);
    return true;
  }
  function syncNotices(){
    observed.clear();
    deliverNotice(notice('link'));
    deliverNotice(notice('profile'));
  }
  syncNotices();
  // A selection owns the only live approvals. Replacing it also retires
  // packets for an identical task and target from an earlier selection.
  function client(name){
    const issuedAt=epoch,connection=mobileSession;
    const valid=()=>issuedAt===epoch&&(name!=='mobile'||(mobileOnline&&connection===mobileSession));
    const current=()=>valid()&&(name!=='mobile'||selection?.mobileSession===connection);
    function view(){
      if(!valid())return null;
      if(name==='mobile'&&(!observed.get('link')?.value||observed.get('profile')?.value!==profile))return null;
      return {profile,target:current()?selection?.id??null:null,
        task:current()?selection?.task??null:null,pending:current()&&!!selection?.grant,
        takeover:loss?.next===name?loss:null};
    }
    function prepare(id,grant,yes){
      if(!current()||yes!==true||!grant||selection?.grant!==grant||selection.id!==id||!active(id))return null;
      if(selection.packets.has(name))return null;
      const packet=Object.freeze({});
      selection.packets.set(name,packet);
      return packet;
    }
    function receive(packet){
      if(!current()||!packet||!selection?.grant||selection.packets.get(name)!==packet)return false;
      return approve(selection.id,selection.grant,true);
    }
    function loseReply(packet){
      if(!loss&&mobileOnline&&selection?.mobileSession===mobileSession&&receive(packet)){
        loss=Object.freeze({next:name==='desktop'?'mobile':'desktop'});
      }
      return null;
    }
    function takeOver(handle,yes){
      if(!valid()||!loss||loss!==handle||loss.next!==name||yes!==true)return false;
      clear();
      loss=null;
      return true;
    }
    const endpoint=Object.freeze({prepare,receive,loseReply,takeOver,view});
    return endpoint;
  }
  const newClients=()=>Object.freeze({desktop:client('desktop'),mobile:client('mobile')});
  let clients=newClients();
  // Invalidate only the mobile endpoint. Desktop can change profiles offline.
  function mobileLink(up){
    if(typeof up!=='boolean'||mobileOnline===up)return false;
    if(!up){clear();loss=null;}
    mobileOnline=up;
    mobileSession++;syncNotices();
    clients=Object.freeze({desktop:clients.desktop,mobile:client('mobile')});
    return true;
  }
  // Device code sequences and the test counter survive in the harness.
  // No approval, pending delivery or displayed task is restored.
  function restartCenter(){
    // Late messages can still exist in the simulated transport. Retire their
    // issuer before stop() publishes the new boot's initial observations.
    issued=new WeakSet();
    stop();
    boot++;
    return boot;
  }
  function switchProfile(next){
    if(!profiles.includes(next)||next===profile)return false;
    // Paired devices keep their own connection, never a selection or approval.
    // The shared rehearsal uses another catalogue and starts unpaired.
    if(next==='shared'||profile==='shared'){
      clearDevices();
    }else{
      clear();loss=null;challenge=null;
      if(!keys.desk)d.clear();
      for(const id of ids)if(id!=='desk'&&!keys[id])devices[id].revoke();
    }
    profile=next;configureWorkDevices();displayCount=0;epoch++;
    syncNotices();clients=newClients();
    return true;
  }
  const active=id=>ids.includes(id)&&allowed(id)&&!!keys[id]&&!state(id).locked&&!state(id).sleeping;
  function state(id){
    if(!ids.includes(id)||!allowed(id))return null;
    const {online,paired,locked,sleeping,code,remaining}=devices[id].state();
    return {online,paired,locked,sleeping,code,codeTime:code?remaining:0};
  }
  function begin(id){
    if(!ids.includes(id)||!allowed(id)||keys[id]||state(id).code)return false;
    if(id==='desk')return !!(challenge=d.begin());
    return !!devices[id].begin();
  }
  function pair(id,code,yes){
    if(!ids.includes(id)||!allowed(id)||keys[id]||!state(id).code)return false;
    keys[id]=id==='desk'?d.confirm(challenge,code,yes):devices[id].pair(code,yes);
    if(id==='desk')challenge=null;
    return !!keys[id];
  }
  function clear(){
    if(selection){
      if(selection.id==='desk')d.selectTask(keys.desk,'');
      else devices[selection.id].choose(keys[selection.id],'');
    }
    selection=null;
  }
  function select(id,task,targetClient=clients.mobile){
    // Reject retired connections before touching a current selection.
    // A target chosen by desktop offline remains desktop-only on reconnect.
    if(loss||(targetClient!==clients.mobile&&targetClient!==clients.desktop))return null;
    clear();
    if(!active(id)||!tasks().some(([key])=>key===task))return null;
    const grant=id==='desk'?d.selectTask(keys.desk,task==='read'?'book':'walk'):devices[id].choose(keys[id],task);
    if(!grant)return null;
    selection={id,task,grant,mobileSession:mobileOnline&&targetClient===clients.mobile?mobileSession:null,remaining:15000,packets:new Map()};
    return grant;
  }
  function approve(id,grant,yes){
    if(!grant||!active(id)||selection?.id!==id||selection.grant!==grant)return false;
    if(yes!==true){clear();return false;}
    // Consume before display, without yielding to another client.
    selection.grant=null;
    selection.packets.clear();
    const ok=id==='desk'?d.showTask(keys.desk,grant,true):devices[id].show(keys[id],grant,true);
    if(!ok){clear();return false;}
    displayCount++;
    selection.remaining=5000;
    return true;
  }
  function summary(id){
    if(!active(id))return null;
    return id==='desk'?d.taskView(keys.desk)?.summary??null:devices[id].screen.summary;
  }
  function interrupt(id,kind){
    if(!ids.includes(id)||!allowed(id)||!['lock','sleep','disconnect'].includes(kind))return false;
    const key=keys[id],desk=id==='desk';
    if(kind!=='disconnect'&&!active(id))return false;
    if(selection?.id===id)clear();
    if(kind==='disconnect'){
      keys[id]=cycles[id]=null;
      if(desk)challenge=null;
      return devices[id].link(false);
    }
    if(kind==='lock')return desk?d.lockDesk(key):devices[id].lock(key);
    return !!(cycles[id]=devices[id].sleep(key));
  }
  function resume(id,yes){
    if(!ids.includes(id)||!allowed(id)||yes!==true)return false;
    const s=state(id),key=keys[id],device=devices[id];
    if(!s.online)return device.link(true);
    if(s.sleeping)return device.wake(key,cycles[id]);
    if(!s.paired||!s.locked)return false;
    return id==='desk'?d.unlockDesk(key,true,d.beginInput(key,'pointer')):device.unlock(key,device.beginUnlock(key),true);
  }
  function advance(ms){
    if(!ids.every(id=>devices[id].advance(ms)))return false;
    if(selection&&(selection.remaining-=ms)<=0)clear();
    return true;
  }
  function stop(){
    clearDevices();
    // A new pairing must never authorize a client from the closed session.
    epoch++;
    syncNotices();
    clients=newClients();
  }
  function clearDevices(){
    loss=null;clear();d.clear();p.revoke();watch.revoke();field.revoke();challenge=null;
    for(const id of ids)keys[id]=cycles[id]=null;
  }
  function status(){
    return {target:selection?.id??null,task:selection?.task??null,pending:!!selection?.grant,remaining:selection?.remaining??0};
  }
  return Object.freeze({notice,deliverNotice,mobileLink,mobileOnline:()=>mobileOnline,profile:()=>profile,switchProfile,tasks,get clients(){return clients;},restartCenter,boot:()=>boot,recovery:()=>loss,displayCount:()=>displayCount,state,begin,pair,active,select,approve,summary,interrupt,resume,advance,clear,stop,status});
}
if(typeof module!=='undefined')module.exports={createDisplays};
