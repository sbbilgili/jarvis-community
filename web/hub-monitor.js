// Read-only projection over local fixtures. Connection changes belong to the test harness.
(function(root){
'use strict';
const bulbs=typeof module==='object'?require('./bulb-lab.js'):root.JarvisBulbs;
const sensors=typeof module==='object'?require('./sensor-hub.js'):root.JarvisSensors;
function create(initial='home'){
  let active=null,profile=null;
  function restart(){
    active?.dispose();
    active=null;
    profile=null;
  }
  function select(next){
    if(!['home','work'].includes(next)||profile===next)return false;
    restart();
    active=makeSession(next);
    profile=next;
    return true;
  }
  if(initial!==null&&!select(initial))throw new TypeError('profile');
  const panel=Object.freeze({
    view:()=>active?.view()??[],
    grant:(target,consent)=>active?.grant(target,consent)??false,
    revoke:target=>active?.revoke(target)??false,
    refresh:target=>active?.refresh(target)??false,
    stop:()=>active?.stop()
  });
  const fixture=Object.freeze({
    link:(target,online)=>active?.link(target,online)??false,
    advance:ms=>active?.advance(ms)??false,
    diagnostics:()=>active?.diagnostics()??{sends:0,effects:0,pending:false},
    queue:target=>active?.queue(target)??null,
    deliver:ticket=>active?.deliver(ticket)??false
  });
  return Object.freeze({panel,fixture,profiles:Object.freeze({select,restart,current:()=>profile})});
}
function makeSession(profile){
  const work=profile==='work';
  let live=true;
  function identity(id,name,zone){
    return Object.freeze({
      get id(){return live?id:null;},get name(){return live?name:null;},get zone(){return live?zone:null;}
    });
  }
  const lamps=work?bulbs.fixture(3,'ground',45):bulbs.create(),inputs=sensors.create(),plugs=sensors.createPlugPair();
  const devices=(work?[
    ['W-A','Ofis lambası','Atölye','lamp','SIM-3'],
    ['W-T','Ortam sıcaklığı','Atölye','temperature','T1'],
    ['W-P','Tezgâh prizi','Atölye','plug','P2']
  ]:[
    ['A','Ampul','Giriş katı','lamp'],['B','Ampul','Üst kat','lamp'],
    ['T1','Sıcaklık','Giriş katı','temperature'],['M1','Hareket','Giriş katı','motion'],
    ['L1','Işık','Giriş katı','light'],['P1','Masa prizi','Giriş katı','plug'],
    ['P2','Masa prizi','Üst kat','plug']
  ]).map(([id,name,zone,kind,source=id])=>({target:identity(id,name,zone),kind,source,
      online:true,session:null,reading:null}));
  let now=0;
  const find=target=>devices.find(d=>d.target===target);
  const meter=d=>plugs.view().meters.find(m=>m.target.id===d.source);
  function close(d){
    if(d.session){
      if(d.kind==='plug')plugs.revoke(meter(d).target);
      else if(d.kind!=='lamp')inputs.revoke(d.kind);
    }
    d.reading=null;
    d.session=null;
    d.target=identity(d.target.id,d.target.name,d.target.zone);
  }
  function revoke(target){
    const d=find(target);
    if(!d?.session)return false;
    close(d);
    return true;
  }
  function link(target,online){
    const d=find(target);
    if(!d||typeof online!=='boolean'||d.online===online)return false;
    close(d);
    if(d.kind==='plug')plugs.link(meter(d).target,online);
    if(d.kind==='lamp')lamps.online(d.source,online);
    d.online=online;
    return true;
  }
  // One pending sample per grant. The caller receives only an opaque handle.
  function queue(target){
    const d=find(target);
    if(!d?.online||!d.session)return null;
    const {stream}=d.session;
    let packet;
    if(d.kind==='lamp'){
      const b=lamps.view().bulbs.find(b=>b.id===d.source);
      if(!b?.online)return null;
      packet={lit:b.lit,level:b.level};
    }else if(d.kind==='plug')packet=stream.capture();
    else{
      const value={temperature:work?19.5:22.5,motion:true,light:15}[d.kind];
      packet=stream.capture({seq:++d.session.seq,value});
    }
    const ticket=Object.freeze({});
    d.session.pending={ticket,packet,at:now};
    return ticket;
  }
  function deliver(ticket){
    if(!ticket)return false;
    const d=devices.find(item=>item.session?.pending?.ticket===ticket);
    if(!d?.online)return false;
    const {packet,at}=d.session.pending;
    d.session.pending=null;
    if(now-at>=5000)return false;
    const {stream}=d.session;
    if(d.kind==='lamp'){
      d.reading=packet.lit?'Açık · %'+packet.level:'Kapalı';
    }else if(d.kind==='plug'){
      if(stream.deliver(packet)!=='accepted')return false;
      const {watts,mWh}=meter(d).sample.value;
      d.reading=watts+' W · '+(mWh/1e6).toFixed(6).replace('.',',')+' kWh';
    }else{
      if(stream(packet)!=='accepted')return false;
      const v=inputs.view().readings[d.kind].sample.value;
      d.reading=d.kind==='motion'?(v?'Hareket var':'Hareket yok'):
        d.kind==='light'?v+' lx':String(v).replace('.',',')+' °C';
    }
    d.session.at=at;
    return true;
  }
  function refresh(target){return deliver(queue(target));}
  function grant(target,consent){
    const d=find(target);
    if(!d?.online||d.session||consent!==true)return false;
    const stream=d.kind==='plug'?plugs.grant(meter(d).target,true):
      d.kind==='lamp'?null:inputs.grant(d.kind);
    if(d.kind!=='lamp'&&!stream)return false;
    d.session={stream,seq:0};
    if(refresh(target))return true;
    close(d);
    return false;
  }
  function advance(ms){
    if(!Number.isSafeInteger(ms)||ms<0||!Number.isSafeInteger(now+ms+10000))return false;
    inputs.advance(ms);plugs.advance(ms);now+=ms;
    for(const d of devices){
      if(d.session&&now-d.session.at>=5000)d.reading=null;
      if(d.session?.pending&&now-d.session.pending.at>=5000)d.session.pending=null;
    }
    return true;
  }
  function view(){
    return devices.map(d=>{
      const target=d.target,authorized=!!d.session;
      return Object.freeze({target,
        get online(){return live&&target===d.target&&d.online;},
        get enabled(){return live&&authorized&&target===d.target&&!!d.session;},
        get value(){return authorized&&d.target===target&&d.online&&d.session?d.reading:null;}});
    });
  }
  function stop(){devices.forEach(close);}
  function diagnostics(){
    const state=lamps.view();
    return {sends:inputs.view().sends+plugs.view().sends,
      effects:state.bulbs.reduce((n,b)=>n+b.effects,0),pending:!!state.command};
  }
  function dispose(){stop();live=false;}
  return {view,grant,revoke,refresh,stop,link,advance,diagnostics,queue,deliver,dispose};
}
const api=Object.freeze({create});
if(typeof module==='object')module.exports=api;else root.JarvisMonitor=api;
})(globalThis);
