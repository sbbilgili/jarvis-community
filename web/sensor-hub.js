// Synthetic clock and in-memory channels only. The scene exposes no actuator to a sensor.
(function(root){
'use strict';
const scenes=typeof module==='object'?require('./scene-hub.js'):root.JarvisScenes;
const defaults={
  // Synthetic meter limits. W and cumulative mWh are one atomic reading.
  plug:{id:'P1',unit:'W/mWh',valid:v=>Number.isFinite(v.watts)&&v.watts>=0&&
    v.watts<=3600&&Number.isSafeInteger(v.mWh)&&v.mWh>=0},
  light:{id:'L1',unit:'lx',valid:v=>Number.isFinite(v)&&v>=0&&v<=200000},
  temperature:{id:'T1',unit:'°C',valid:v=>Number.isFinite(v)&&v>=-40&&v<=85},
  motion:{id:'M1',unit:'bool',valid:v=>typeof v==='boolean'}
};
const ttl=5000;
function create(room='ground'){
  if(room!=='ground'&&room!=='upper')throw new TypeError('room');
  const rules=room==='ground'?defaults:{
    light:{...defaults.light,id:'L2'},motion:{...defaults.motion,id:'M2'}
  };
  return makeHub(rules);
}
function makeHub(rules){
  let scene=scenes.create(), now=10000;
  let online=true, requireStamp=false;
  const stamps=new WeakMap();
  function link(up){
    if(typeof up!=='boolean'||online===up)return false;
    online=up;
    if(!online){
      requireStamp=true;
      for(const key of channels.keys())revoke(key);
    }
    return true;
  }
  const channels=new Map(Object.keys(rules).map(k=>[k,{stream:null,last:null,count:0}]));
  function grant(key,consent){
    const meter=key==='plug'||key==='plug2';
    if(meter&&consent!==true)return null;
    const c=channels.get(key);
    if(!online||!c||c.stream)return null;
    const rule=rules[key];
    // Each synthetic producer gets one receiver. Queued events retain this exact receiver.
    function receive(packet){
      if(c.stream!==receive)return 'denied';
      if(!packet||typeof packet!=='object'||Array.isArray(packet))return 'invalid';
      if(meter&&stamps.get(packet)?.owner!==receive)return 'buffer';
      const {id,unit,value,seq,at}=packet;
      if(c.stream!==receive)return 'denied';
      const stamp=stamps.get(packet);
      if(stamp?stamp.owner!==receive:requireStamp)return 'buffer';
      if(id!==rule.id)return 'source';
      if(unit!==rule.unit)return 'unit';
      if(!rule.valid(value)||!Number.isSafeInteger(seq)||seq<1||
         !Number.isSafeInteger(at)||at<0)return 'invalid';
      // Compare at acquisition. A delivery delay must never hide a fast sensor clock.
      if(stamp&&stamp.at!==at)return 'skew';
      if(at<start||now-at>=ttl)return 'stale';
      if(at>now)return 'future';
      if(c.last){
        if(seq===c.last.seq)return 'duplicate';
        if(seq<c.last.seq||at<c.last.at)return 'order';
        if(meter){
          // At the fixture maximum of 3600 W the meter adds 1 mWh per ms.
          const delta=value.mWh-c.last.value.mWh;
          if(delta<0||delta>at-c.last.at)return 'energy';
        }
      }
      c.last={seq,at,value};
      c.count++;
      return 'accepted';
    }
    const start=now;
    c.stream=receive;
    receive.capture=({value,seq,offset=0,age=0,unit=rule.unit,source=rule.id})=>{
      if(c.stream!==receive||!Number.isSafeInteger(offset)||
         !Number.isSafeInteger(age)||age<0||age>now)return null;
      const capturedAt=now-age;
      if(meter){
        value=Object.freeze({watts:value?.watts,mWh:value?.mWh});
        if(c.stream!==receive)return null;
      }
      const packet=Object.freeze({id:meter?source:rule.id,unit,value,seq,at:capturedAt+offset});
      stamps.set(packet,{owner:receive,at:capturedAt});
      return packet;
    };
    return Object.freeze(receive);
  }
  function revoke(key){
    const c=channels.get(key);
    if(!c||!c.stream)return false;
    c.stream=null;
    c.last=null;
    c.count=0;
    return true;
  }
  function advance(ms){
    if(!Number.isSafeInteger(ms)||ms<0||!Number.isSafeInteger(now+ms))return false;
    now+=ms;
    return true;
  }
  function view(){
    const readings={};
    for(const [key,c] of channels){
      const expired=!!c.last&&now-c.last.at>=ttl;
      readings[key]={enabled:!!c.stream,count:c.count,expired,
        sample:c.last&&!expired?{...c.last}:null};
    }
    const {boot,rows}=scene.view();
    return {online,now,readings,boot,sends:rows.reduce((n,b)=>n+b.sends,0)};
  }
  function restart(){
    for(const key of channels.keys())revoke(key);
    scene=scene.restart();
  }
  return Object.freeze({grant,revoke,link,advance,view,restart});
}
// The two meters share the hub clock but never a receiver or a grant.
// Target handles expire on revoke, disconnect and simulated meter reset.
function createPlugPair(){
  const hub=makeHub({plug:defaults.plug,plug2:{...defaults.plug,id:'P2'}});
  const devices=[['P1','ground','plug',360,1250000],['P2','upper','plug2',720,2750000]]
    .map(([id,room,key,watts,base])=>({id,room,key,watts,base,zeroAt:10000,
      target:Object.freeze({id,room,name:'Masa prizi'}),online:true,stream:null}));
  const find=target=>devices.find(d=>d.target===target);
  function retire(d){
    hub.revoke(d.key);
    d.stream=null;
    d.session=null;
    d.target=Object.freeze({...d.target});
  }
  function grant(target,consent,limitMWh){
    const d=find(target);
    if(!d||!d.online||d.stream||consent!==true)return null;
    if(limitMWh===undefined)limitMWh=d.id==='P1'?500:1600;
    if(!Number.isSafeInteger(limitMWh)||limitMWh<=0)return null;
    const receive=hub.grant(d.key,true);
    if(!receive)return null;
    let seq=0;
    d.session={previous:null,mWh:0,ms:0,gaps:0,limitMWh,warning:null};
    // Calculate only on a permitted sample. No background measurement log.
    function capture(){
      if(d.stream!==stream)return null;
      const elapsed=hub.view().now-d.zeroAt;
      const mWh=d.base+Math.floor(elapsed/(3600/d.watts));
      return receive.capture({seq:++seq,value:{watts:d.watts,mWh}});
    }
    function deliver(packet){
      const status=receive(packet);
      if(status!=='accepted')return status;
      // Only consecutive accepted captures in this grant can add consumption.
      const session=d.session,prev=session.previous;
      if(prev){
        const ms=packet.at-prev.at;
        if(ms>=ttl||packet.seq!==prev.seq+1)session.gaps++;
        else{
          session.mWh+=packet.value.mWh-prev.value.mWh;
          session.ms+=ms;
          // Latch the first strict crossing only. No notification or actuator.
          if(!session.warning&&session.mWh>session.limitMWh){
            session.warning=Object.freeze({id:d.id,limitMWh:session.limitMWh,
              measuredMWh:session.mWh,at:packet.at});
          }
        }
      }
      session.previous=packet;
      return status;
    }
    const stream=Object.freeze({capture,deliver});
    d.stream=stream;
    return stream;
  }
  function revoke(target){
    const d=find(target);
    if(!d?.stream)return false;
    retire(d);
    return true;
  }
  function link(target,online){
    const d=find(target);
    if(!d||typeof online!=='boolean'||d.online===online)return false;
    retire(d);d.online=online;
    return true;
  }
  // External fixture event. No write capability is exposed to the reader.
  function simulateReset(target){
    const d=find(target);
    if(!d||!d.online||!d.stream)return false;
    retire(d);
    d.base=0;d.zeroAt=hub.view().now;
    return true;
  }
  function view(){
    const {readings,sends}=hub.view();
    const entries=devices.filter(d=>d.stream&&d.session.previous).map(d=>{
      const {ms,mWh,gaps}=d.session;
      return {id:d.id,ms,mWh,gaps};
    });
    const summary={entries,totalMWh:entries.reduce((sum,row)=>sum+row.mWh,0)};
    return {sends,summary,meters:devices.map(d=>({target:d.target,online:d.online,
      limitMWh:d.session?.limitMWh??null,warning:d.session?.warning??null,...readings[d.key]}))};
  }
  function restart(){devices.forEach(retire);hub.restart();}
  return Object.freeze({view,grant,revoke,link,simulateReset,advance:hub.advance,restart});
}
const api=Object.freeze({create,createPlugPair});
if(typeof module==='object')module.exports=api;else root.JarvisSensors=api;
})(globalThis);
