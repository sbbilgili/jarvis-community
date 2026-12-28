// Fixed room bindings on one synthetic lamp pair. No transport, persistence or automatic approval.
(function(root){
'use strict';
const sensors=typeof module==='object'?require('./sensor-hub.js'):root.JarvisSensors;
const bulbs=typeof module==='object'?require('./bulb-lab.js'):root.JarvisBulbs;
const darkLimit=30;
const rooms=[
  Object.freeze({id:'ground',motion:'M1',light:'L1',bulb:'A',goal:70}),
  Object.freeze({id:'upper',motion:'M2',light:'L2',bulb:'B',goal:90})
];
function create(){return controller(rooms[0],bulbs.create());}
function controller(room,lab){
  const hub=sensors.create(room.id);
  const lamp=()=>lab.view().bulbs.find(b=>b.id===room.bulb);
  let stream=null,proposal=null,active=false,manual=false,sends=0,reason='idle';
  let sequence=0,previous=null;
  let light=null,lastLight=null,luxSeq=0,waiting=false,usable=false;
  function invalidate(code){
    waiting=false;
    proposal=null;
    reason=code;
  }
  function grant(){
    if(stream)return false;
    stream=hub.grant('motion');
    if(!stream)return false;
    active=false;
    previous=null;
    sequence=0;
    invalidate('ready');
    return true;
  }
  function revoke(){
    hub.revoke('motion');
    stream=null;
    previous=null;
    invalidate('revoked');
  }
  function grantLight(){
    if(light)return false;
    light=hub.grant('light');
    if(!light)return false;
    luxSeq=0;
    invalidate('ready');
    return true;
  }
  function revokeLight(){
    hub.revoke('light');
    light=lastLight=null;
    usable=false;
    invalidate('revoked');
  }
  function illuminate(value,age=0,repeat=false){
    if(!light)return 'denied';
    const packet=repeat?lastLight:light.capture({seq:++luxSeq,value,age});
    const result=light(packet);
    usable=result==='accepted';
    if(!usable){
      invalidate(result);
      return reason;
    }
    lastLight=packet;
    if(value>darkLimit)invalidate('daylight');
    else if(waiting)return suggest();
    else if(!proposal)reason=manual?'manual':active?'repeat':'dark';
    return reason;
  }
  function link(up){
    if(!hub.link(up))return false;
    revoke();revokeLight();
    lab.online(room.bulb,up);
    invalidate(up?'idle':'offline');
    return true;
  }
  function measure(value,age=0,repeat=false){
    if(!stream)return 'denied';
    const packet=repeat?previous:stream.capture({seq:++sequence,value,age});
    const result=stream(packet);
    if(result!=='accepted'){
      invalidate(result);
      return result;
    }
    previous=packet;
    const repeated=active&&value;
    active=value;
    if(!value||repeated||manual){
      invalidate(manual?'manual':repeated?'repeat':'clear');
      return reason;
    }
    if(!light){
      invalidate('needLight');
      return reason;
    }
    const lux=hub.view().readings.light.sample;
    if(!usable||!lux){
      waiting=true;
      reason='waiting';
      return reason;
    }
    return suggest();
  }
  // At most one suggestion per motion episode. Crossing back below the
  // threshold cannot re-arm a rejected or previously shown suggestion.
  function suggest(){
    waiting=false;
    const {motion,light:ambient}=hub.view().readings;
    const packet=motion.sample,lux=ambient.sample;
    if(!packet?.value||!lux||!usable||manual||lux.value>darkLimit){
      invalidate(manual?'manual':lux?.value>darkLimit?'daylight':'expired');
      return reason;
    }
    const b=lamp();
    if(b.level>=room.goal){
      invalidate('bright');
      return reason;
    }
    proposal=Object.freeze({room:room.id,source:room.motion,seq:packet.seq,at:packet.at,expires:Math.min(packet.at,lux.at)+5000,
      lightSource:room.light,lux:lux.value,lightSeq:lux.seq,lightAt:lux.at,
      target:b.id,zone:b.zone,from:b.level,level:room.goal,revision:b.revision});
    reason='pending';
    return reason;
  }
  function advance(ms){
    if(!hub.advance(ms))return false;
    const {now,readings}=hub.view();
    if((proposal&&now>=proposal.expires)||(waiting&&!readings.motion.sample))invalidate('expired');
    return true;
  }
  function decide(ticket,consent,loseReply=false){
    if(!proposal||ticket!==proposal)return false;
    invalidate('cancelled');
    if(consent!==true||ticket.room!==room.id||ticket.target!==room.bulb||
       ticket.source!==room.motion||ticket.lightSource!==room.light||ticket.level!==room.goal)return false;
    const {online,now,readings}=hub.view(),sample=readings.motion.sample,b=lamp();
    const lux=readings.light.sample;
    if(!light||!usable||!lux||lux.value>darkLimit||lux.seq<ticket.lightSeq||
       lux.at<ticket.lightAt)return false;
    if(!online||!stream||manual||now>=ticket.expires||sample?.value!==true||
       sample.seq!==ticket.seq||sample.at!==ticket.at||b.id!==ticket.target||
       b.level!==ticket.from||b.revision!==ticket.revision||!b.online)return false;
    lab.select(ticket.target);
    const scope=lab.previewAction('brightness',ticket.level);
    if(!scope||scope.bulb!==ticket.target||scope.from!==ticket.from)return false;
    const command=lab.approve(scope,true);
    if(!command)return false;
    sends++;
    const applied=lab.deliver(command,ticket.target)==='accepted'&&lab.apply(command);
    if(applied&&loseReply===true){
      // Only the sender's request metadata survives. Never retain the permit.
      lab.stop();
      reason='unconfirmed';
      return Object.freeze({id:command.id,bulb:command.bulb,room:ticket.room,at:command.created,
        boot:command.boot,revision:command.revision+1,action:command.action,value:command.value});
    }
    const ok=applied&&lab.report(command,ticket.target,lamp().level);
    reason=ok?'done':'unconfirmed';
    return ok;
  }
  function takeover(level){
    if(!lab.manual(room.bulb,level))return false;
    manual=true;
    invalidate('manual');
    return true;
  }
  function view(){
    const {online,now,readings}=hub.view();
    return {online,now,lightEnabled:!!light,lux:usable?readings.light.sample?.value??null:null,
      moving:readings.motion.sample?.value??null,enabled:!!stream,proposal,reason,manual,sends,level:lamp().level,
      other:lab.view().bulbs.find(b=>b.id!==room.bulb).level};
  }
  return Object.freeze({grant,revoke,grantLight,revokeLight,illuminate,link,measure,advance,decide,takeover,view});
}
// A source callback belongs to a specific selection and read grant.
// Neither the display name nor a caller-supplied bulb can route a reading.
function createRooms(){
  const lab=bulbs.create();
  const controllers=new Map(rooms.map(r=>[r.id,controller(r,lab)]));
  const readers=new Map();
  let selected=null;
  const current=()=>controllers.get(selected?.id);
  function stop(){
    readers.clear();
    current()?.revoke();
    current()?.revokeLight();
  }
  function select(id){
    stop();
    selected=rooms.find(r=>r.id===id)||null;
    return !!selected;
  }
  function kind(source){
    if(!selected)return null;
    if(source===selected.motion)return 'motion';
    if(source===selected.light)return 'light';
    return null;
  }
  function grant(source){
    const type=kind(source),c=current();
    if(!type||readers.has(source))return null;
    if(!(type==='motion'?c.grant():c.grantLight()))return null;
    function receive(value,age=0,repeat=false){
      if(readers.get(source)!==receive)return 'denied';
      return type==='motion'?c.measure(value,age,repeat):c.illuminate(value,age,repeat);
    }
    readers.set(source,receive);
    return receive;
  }
  function revoke(source){
    if(!readers.delete(source))return false;
    if(kind(source)==='motion')current().revoke();else current().revokeLight();
    return true;
  }
  function decide(ticket,target,consent){
    const c=current();
    if(!c||!ticket||ticket!==c.view().proposal)return false;
    return c.decide(ticket,target===selected.bulb&&consent===true);
  }
  function takeover(target,level){
    const room=rooms.find(r=>r.bulb===target);
    return !!room&&controllers.get(room.id).takeover(level);
  }
  function link(up){
    if(typeof up!=='boolean'||!current()||current().view().online===up)return false;
    stop();
    return current().link(up);
  }
  function advance(ms){
    for(const c of controllers.values())if(!c.advance(ms))return false;
    return true;
  }
  function view(){
    const lamps=lab.view().bulbs.map(({id,room,zone,level})=>({id,room,zone,level}));
    const sends=[...controllers.values()].reduce((n,c)=>n+c.view().sends,0);
    return {selected,lamps,sends,state:current()?.view()??null};
  }
  return Object.freeze({select,grant,revoke,stop,decide,takeover,link,advance,view});
}
// The reassignment fixture never exposes its lamp driver or accepts raw queued data.
function createRebinding(){return pairingSession();}
function pairingSession(saved={}){
  let {serial=1,room=rooms[0],generation=0,total=0,manual=false,lab,retired=null,boot=1}=saved;
  let now=0,scope,challenge,control,closed=false;
  const readers=new Map();
  const lamp=()=>lab.view().bulbs[0];
  function detach(){
    readers.clear();
    if(control){
      control.revoke();control.revokeLight();
      total+=control.view().sends;
      control=null;
    }
    challenge=null;
  }
  function bind(level){
    if(level!==undefined)lab=bulbs.fixture(serial,room.id,level);
    scope=Object.freeze({...room,bulb:lamp().id,generation:++generation,
      zone:lamp().zone,name:'Masa lambası'});
  }
  bind(lab?undefined:60);
  // These events simulate an external change, never a device command.
  function change(action){
    if(!['move','replace','stop'].includes(action))return false;
    const level=lamp().level;
    detach();
    if(action==='move')room=room===rooms[0]?rooms[1]:rooms[0];
    if(action==='replace'){retired=lab;serial++;manual=false;}
    // Retiring permissions does not replace the receiver or erase applied effects.
    if(action==='stop')bind();
    else bind(action==='replace'?60:level);
    return true;
  }
  // Keep only the simulated receivers and their inventory. No controller,
  // approval, read capability, partial challenge or clock crosses this boundary.
  function restart(){
    detach();
    closed=true;
    return pairingSession({serial,room,generation,total,manual,lab,retired,boot:boot+1});
  }
  function inspect(id){
    if(control)return null;
    challenge=null;
    if((boot>1||id!==undefined)&&id!==lamp().id)return null;
    return challenge=Object.freeze({scope,expires:now+15000});
  }
  function verify(request,id,roomId,consent){
    if(!request||request!==challenge)return false;
    challenge=null;
    if(consent!==true||request.scope!==scope||now>=request.expires||
       id!==lamp().id||roomId!==scope.id||lamp().zone!==scope.zone)return false;
    control=controller(scope,lab);
    return true;
  }
  function grant(binding,source){
    if(!control||manual||binding!==scope||readers.has(source))return null;
    const motion=source===scope.motion;
    if(!motion&&source!==scope.light)return null;
    if(!(motion?control.grant():control.grantLight()))return null;
    const packets=new WeakMap();
    let seq=0,latest=0;
    function capture(value){
      if(readers.get(source)!==channel)return null;
      if(motion?typeof value!=='boolean':!Number.isFinite(value)||value<0||value>200000)return null;
      const packet=Object.freeze({source,value,at:now,seq:++seq});
      packets.set(packet,true);
      return packet;
    }
    function deliver(packet){
      if(readers.get(source)!==channel||!packets.has(packet))return 'denied';
      const repeat=packet.seq<=latest;
      latest=Math.max(latest,packet.seq);
      const age=Math.min(5000,now-packet.at);
      return motion?control.measure(packet.value,age,repeat):control.illuminate(packet.value,age,repeat);
    }
    const channel=Object.freeze({capture,deliver});
    readers.set(source,channel);
    return channel;
  }
  function revoke(channel){
    for(const [source,reader] of readers){
      if(reader!==channel)continue;
      readers.delete(source);
      if(source===scope.motion)control.revoke();else control.revokeLight();
      return true;
    }
    return false;
  }
  function advance(ms){
    if(!Number.isSafeInteger(ms)||ms<0||!Number.isSafeInteger(now+ms))return false;
    if(control&&!control.advance(ms))return false;
    now+=ms;
    if(challenge&&now>=challenge.expires)challenge=null;
    return true;
  }
  function decide(ticket,binding,consent,loseReply=false){
    if(!control||manual||!ticket||ticket!==control.view().proposal)return false;
    return control.decide(ticket,binding===scope&&ticket.target===lamp().id&&consent===true,loseReply);
  }
  function reconcile(binding,expected,consent,mode='valid'){
    if(!control||scope!==binding||!expected||consent!==true)return null;
    const b=lamp();
    const uncertain=reason=>Object.freeze({result:'uncertain',reason});
    if(b.id!==expected.bulb||scope.id!==expected.room||b.boot!==expected.boot)
      return uncertain('corrupt');
    const read=lab.review(b.id,true,mode),r=read?.receipt;
    // Never infer a past operation from the current brightness alone.
    if(r==null)return uncertain('missing');
    if(typeof r.bulb!=='string'||!r.bulb)return uncertain('corrupt');
    if(r.bulb!==expected.bulb)return uncertain('foreign');
    if(r.id!==expected.id||r.boot!==expected.boot||r.action!==expected.action||
       r.at!==expected.at||r.revision!==expected.revision||r.value!==expected.value||
       r.level!==expected.value||read.current!==b.level)return uncertain('corrupt');
    if(!manual&&(b.revision!==expected.revision||read.current!==r.level))
      return uncertain('corrupt');
    return Object.freeze({result:manual?'manual':'confirmed',id:r.id,bulb:b.id,
      applied:r.value,current:read.current});
  }
  function takeover(level){
    if(!lab.manual(scope.bulb,level))return false;
    manual=true;
    change('stop');
    return true;
  }
  function view(){
    const state=control?.view();
    const devices=[retired,lab].filter(Boolean).map(receiver=>{
      const b=receiver.view().bulbs[0];
      return {id:b.id,name:scope.name,zone:b.zone,level:b.level,effects:b.effects,retired:receiver!==lab};
    });
    return {scope,boot,devices,manual,verified:!!control,checking:!!challenge,level:lamp().level,
      other:lab.view().bulbs[1].level,sends:total+(state?.sends||0),state:state||null};
  }
  const signalLate=()=>!control&&lab.signalLate(scope.bulb);
  const api={restart,change,inspect,verify,grant,revoke,advance,decide,reconcile,signalLate,takeover,view};
  return Object.freeze(Object.fromEntries(Object.entries(api).map(([key,fn])=>[
    key,(...args)=>closed?null:fn(...args)
  ])));
}
const api=Object.freeze({create,createRooms,createRebinding});
if(typeof module==='object')module.exports=api;else root.JarvisMotionLight=api;
})(globalThis);
