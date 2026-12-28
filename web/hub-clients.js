// The two in-memory readers share one authoritative hub. The mobile link can fail independently.
// A notice has no device data and never grants read access.
(function(root){
'use strict';
const monitor=typeof module==='object'?require('./hub-monitor.js'):root.JarvisMonitor;
// One local, synthetic source per profile. No image bytes or reusable grant
// leave the view. The opaque ticket belongs to one client and one request.
function singleFrame(clock,profile){
  let ticket=null,visible=false,until=0;
  function clear(){ticket=null;visible=false;until=0;}
  function state(){
    const source=profile();
    if(!source||clock()>=until)clear();
    return Object.freeze({source,phase:visible?'visible':ticket?'pending':'closed',
      remaining:Math.max(0,until-clock())});
  }
  function request(){
    const s=state();
    if(!s.source||s.phase!=='closed')return null;
    until=clock()+5000;
    ticket=Object.freeze({});
    return ticket;
  }
  function approve(key,consent){
    if(state().phase!=='pending'||key!==ticket||consent!==true)return false;
    ticket=null;visible=true;until=clock()+5000;
    return true;
  }
  return Object.freeze({request,approve,state,clear});
}
// Separate, image-free permission. Fixture tickets carry no public fields.
// A new grant gets a new ticket namespace even on the same profile.
function motionEvents(clock,profile){
  const lifetime=5000;
  let tickets=null,issued=0,accepted=0,until=0;
  function revoke(){
    tickets=null;issued=accepted=until=0;
  }
  function state(){
    const source=profile();
    if(!source)revoke();
    if(clock()>=until)until=0;
    return Object.freeze({enabled:!!tickets,active:until>0,remaining:Math.max(0,until-clock())});
  }
  function grant(consent){
    if(!profile()||consent!==true||tickets)return false;
    tickets=new WeakMap();
    return true;
  }
  // Only the in-memory fixture creates events. A delayed sample cannot
  // predate this grant and become visible: the stale fixture always expires.
  function simulate(stale=false){
    if(!state().enabled||typeof stale!=='boolean')return null;
    const key=Object.freeze({});
    tickets.set(key,{sequence:++issued,expires:clock()+(stale?0:lifetime)});
    return key;
  }
  function receive(key){
    if(!state().enabled)return false;
    const event=tickets.get(key);
    if(!event)return false;
    tickets.delete(key);
    if(event.sequence<=accepted||clock()>=event.expires)return false;
    accepted=event.sequence;
    until=event.expires;
    return true;
  }
  return Object.freeze({grant,revoke,state,simulate,receive});
}
function create(){
  const {panel,profiles,fixture}=monitor.create(null);
  const sides=[0,1].map(()=>({handles:new Map(),allowed:new Set(),pending:null,locked:false,online:true}));
  // Synthetic firmware/protocol pairs. Only explicitly supported, complete
  // read operations are eligible. No partial meter or lamp projection exists.
  const models=new Map([
    ['A','lamp'],['B','lamp'],['W-A','lamp'],['K1','camera'],['K2','camera'],
    ['T1','temperature'],['W-T','temperature'],['M1','motion'],['L1','light'],
    ['P1','meter'],['P2','meter'],['W-P','meter']
  ]);
  // A slot (P1, K1...) is a location, never proof of device identity.
  // Serial labels are local rehearsal data, not hardware credentials.
  let sequence=100;
  const devices=new Map([...models.keys()].map(slot=>[slot,{serial:'SIM-'+(++sequence),verified:true}]));
  const verified=id=>devices.get(id)?.verified===true;
  const versions=new Map();
  const cameraId=()=>profiles.current()==='home'?'K1':'K2';
  function version(id){return versions.has(id)?versions.get(id):'2.0';}
  function supports(id,operation){
    const kind=models.get(id),v=version(id);
    if(!kind||!verified(id))return false;
    if(kind==='camera')return operation==='frame'?v==='2.0':
      operation==='event'&&(v==='2.0'||v==='1.0');
    return operation==='read'&&(v==='2.0'||(v==='1.0'&&kind==='temperature'));
  }
  // Version selection belongs only to the local rehearsal. Rotate the
  // selected device's identity on both clients, including on upgrade.
  let catalog=new Map();
  function inventory(){
    if(!profiles.current()||sides[0].locked)return [];
    const list=panel.view().map(r=>[r.target.id,r.target.name,r.target.zone]);
    list.splice(1,0,[cameraId(),'Kamera',profiles.current()==='home'?'Ev':'Atölye']);
    return list.map(([id,name,zone])=>{
      if(!catalog.has(id)){
        const current=()=>catalog.get(id)===entry;
        const entry=Object.freeze({
          get id(){return current()?id:null;},
          get name(){return current()?name:null;},
          get zone(){return current()?zone:null;},
          get kind(){return current()?models.get(id):null;},
          get serial(){return current()?devices.get(id).serial:null;},
          get verified(){return current()&&verified(id);},
          get version(){return current()?version(id):null;},
          supports:op=>current()&&supports(id,op)
        });
        catalog.set(id,entry);
      }
      return catalog.get(id);
    });
  }
  function simulateVersion(entry,next){
    const id=entry?.id;
    if(!id||catalog.get(id)!==entry||!['1.0','2.0','3.0','unknown'].includes(next)||version(id)===next)return false;
    if(!retire(id))return false;
    versions.set(id,next);
    return true;
  }
  function replaceDevice(entry){
    const id=entry?.id;
    if(!id||catalog.get(id)!==entry||!retire(id))return false;
    devices.set(id,{serial:'SIM-'+(++sequence),verified:false});
    return true;
  }
  function verifyDevice(entry,serial){
    const id=entry?.id;
    if(!id||catalog.get(id)!==entry||verified(id)||serial!==devices.get(id).serial)return false;
    // Handles obtained during verification cannot become live grants.
    if(!retire(id))return false;
    devices.get(id).verified=true;
    return true;
  }
  function retire(id){
    if(models.get(id)==='camera'){
      for(const s of sides)s.resetCamera();
    }else{
      const row=panel.view().find(r=>r.target.id===id);
      if(!row||(row.enabled&&!panel.revoke(row.target)))return false;
      for(const s of sides){
        const token=s.handles.get(row.target);
        mobileReadings.delete(token);s.allowed.delete(token);s.handles.delete(row.target);
      }
    }
    catalog.delete(id);
    return true;
  }
  // Synthetic liveness only. A heartbeat cannot authorize a measurement.
  const timeout=3000,mobileReadings=new Map();
  let now=0,lastSeen=0,mode='live',expired=false,probe=null;
  const waitingForReply=()=>mode!=='live';
  const remaining=()=>waitingForReply()?Math.max(0,timeout-(now-lastSeen)):0;
  function challenge(){
    if(!sides[1].online||mode==='lost')return null;
    // Superseding a probe must not move the original deadline.
    sides[1].camera.clear();
    sides[1].motion.revoke();
    mode='delayed';
    probe=Object.freeze({});
    return probe;
  }
  function reply(ticket){
    if(!ticket||ticket!==probe||mode!=='delayed'||!sides[1].online||!remaining())return false;
    probe=null;lastSeen=now;mode='live';
    return true;
  }
  function silence(){
    if(!sides[1].online||waitingForReply())return null;
    const dropped=challenge();
    mode='lost';probe=null;
    return dropped;
  }
  function advance(ms){
    if(!Number.isSafeInteger(ms)||ms<0||!Number.isSafeInteger(now+ms+10000))return false;
    if(profiles.current()&&!fixture.advance(ms))return false;
    now+=ms;
    for(const s of sides){s.camera.state();s.motion.state();}
    for(const [key,reading] of mobileReadings)if(now-reading.at>=5000)mobileReadings.delete(key);
    if(sides[1].online){
      // Healthy fixture supplies continuous contact, independent of UI ticks.
      if(!waitingForReply())lastSeen=now;
      else if(now-lastSeen>=timeout){linkMobile(false);expired=true;}
    }
    return true;
  }
  const invalidate=s=>{
    // Detach old client references, including delayed grant callbacks.
    s.resetCamera();
    if(s===sides[1]){mobileReadings.clear();probe=null;}
    s.handles.clear();s.allowed.clear();s.pending=null;s.locked=false;
  };
  function notify(s,lock){
    if(!s.online)return;
    if(s===sides[1])probe=null;
    s.pending=Object.freeze({});
    s.locked=lock;
  }
  function linkMobile(up){
    const [desktop,mobile]=sides;
    if(typeof up!=='boolean'||up===mobile.online)return false;
    // Drop every local handle immediately. Release a source only when no
    // desktop reader remains. No offline notifications or values are queued.
    mobile.online=up;
    mode='live';expired=false;lastSeen=now;
    invalidate(mobile);
    if(!up){
      for(const {target,enabled} of panel.view()){
        if(enabled&&!desktop.allowed.has(desktop.handles.get(target))){
          panel.revoke(target);
          desktop.handles.delete(target);
        }
      }
    }else if(profiles.current()){
      // New, empty handshake. A later profile switch supersedes this ticket.
      notify(mobile,true);
    }
    return true;
  }
  function client(index){
    const self=sides[index],peer=sides[1-index];
    const waiting=()=>index===1&&waitingForReply();
    const source=()=>!self.online||self.locked||waiting()?null:profiles.current();
    self.resetCamera=()=>{
      self.camera?.clear();self.motion?.revoke();
      const frame=singleFrame(()=>now,()=>self.camera===frame&&supports(cameraId(),'frame')?source():null);
      const events=motionEvents(()=>now,()=>self.motion===events&&supports(cameraId(),'event')?source():null);
      self.camera=frame;self.motion=events;
    };
    self.resetCamera();
    function remember(token,target){
      if(index===1){
        const value=panel.view().find(row=>row.target===target)?.value;
        mobileReadings.set(token,{value,at:now});
      }
    }
    function select(name){
      if(waiting()||!self.online||self.locked||!profiles.select(name))return false;
      catalog.clear();sides.forEach(invalidate);
      notify(peer,true);
      return true;
    }
    function handle(target){
      if(!self.handles.has(target)){
        const current=()=>self.handles.get(target)===token;
        const token=Object.freeze({
          get id(){return current()?target.id:null;},
          get serial(){return current()?devices.get(target.id).serial:null;},
          get verified(){return current()&&verified(target.id);},
          get name(){return current()?target.name:null;},
          get zone(){return current()?target.zone:null;}
        });
        self.handles.set(target,token);
      }
      return self.handles.get(target);
    }
    function resolve(token){
      if(!self.online||self.locked||!token)return null;
      return panel.view().find(row=>self.handles.get(row.target)===token)??null;
    }
    function view(){
      if(!self.online||self.locked)return [];
      return panel.view().map(row=>{
        const target=handle(row.target);
        const permitted=self.allowed.has(target);
        const valid=()=>permitted&&supports(target.id,"read")&&self.allowed.has(target)&&row.enabled;
        return Object.freeze({target,
          get supported(){return supports(target.id,"read");},
          get enabled(){return valid();},
          get value(){
            if(!valid())return null;
            return index===1?mobileReadings.get(target)?.value??null:row.value;
          }
        });
      });
    }
    function grant(token,consent){
      const row=resolve(token);
      if(waiting()||!row||!supports(row.target.id,"read")||consent!==true||self.allowed.has(token)||self.pending)return false;
      if(!(row.enabled?panel.refresh(row.target):panel.grant(row.target,true)))return false;
      self.allowed.add(token);remember(token,row.target);
      return true;
    }
    function revoke(token){
      const row=resolve(token);
      if(!row||!self.allowed.has(token)||!panel.revoke(row.target))return false;
      probe=null;
      for(const s of sides){
        mobileReadings.delete(s.handles.get(row.target));
        s.allowed.delete(s.handles.get(row.target));
        s.handles.delete(row.target);
      }
      if(!peer.locked)notify(peer,false);
      return true;
    }
    function refresh(token){
      const row=resolve(token);
      if(waiting()||!row||!supports(row.target.id,"read")||!self.allowed.has(token)||!panel.refresh(row.target))return false;
      remember(token,row.target);
      return true;
    }
    function acknowledge(ticket){
      if(waiting()||!self.online||!ticket||self.pending!==ticket)return false;
      self.pending=null;self.locked=false;
      return true;
    }
    return Object.freeze({
      get camera(){return self.camera;},get motion(){return self.motion;},
      cameraSerial:()=>source()?devices.get(cameraId()).serial:null,
      cameraSupports:op=>!!source()&&supports(cameraId(),op),select,view,grant,revoke,refresh,acknowledge,
      online:()=>self.online,notice:()=>self.pending,profile:()=>!self.online||self.locked?null:profiles.current()});
  }
  function restart(){
    if(waitingForReply())linkMobile(false);
    catalog.clear();profiles.restart();sides.forEach(invalidate);
  }
  return Object.freeze({desktop:client(0),mobile:client(1),restart,linkMobile,
    inventory,simulateVersion,replaceDevice,verifyDevice,advance,challenge,reply,silence,waiting:waitingForReply,remaining,timedOut:()=>expired,
    diagnostics:fixture.diagnostics});
}
const api=Object.freeze({create});
if(typeof module==='object')module.exports=api;else root.JarvisHubClients=api;
})(globalThis);
