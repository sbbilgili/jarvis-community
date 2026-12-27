// Synthetic hub. An endpoint is a capability for one pairing, never a caller-supplied user ID.
(function(root){
'use strict';
const targets=Object.freeze(['desktop','mobile','device']);
const samples={A:['İzmir · Ölçüm notu','İzmir · Kontrol saati'],B:['Ankara · Toplantı notu','Ankara · Teslim saati']};
// Synthetic source only. Both profiles deliberately reuse the same task IDs.
const tasks={
 A:[
  {id:'01',title:'Saha ölçümü',summary:'İzmir ölçüm krokisini kontrol et.',date:'2026-12-27',privateNote:'A-01-GİZLİ'},
  {id:'02',title:'Teslim listesi',summary:'Didim teslim listesini hazırla.',date:'2026-12-26',privateNote:'A-02-GİZLİ'}
 ],
 B:[
  {id:'01',title:'Proje toplantısı',summary:'Ankara toplantı gündemini düzenle.',date:'2026-12-25',privateNote:'B-01-GİZLİ'},
  {id:'02',title:'Arşiv',summary:'Bursa dosya dizinini gözden geçir.',date:'2026-12-24',privateNote:'B-02-GİZLİ'}
 ]
};
function projection(profile,task){
  return Object.freeze({summary:task.summary,date:task.date,source:'Jarvis Masaüstü · '+profile});
}
// A single pending delivery per pairing. No summary enters the notification queue.
function sharing(profile,valid,online,now){
  let plan=null,delivery=null,card=null;
  function cancel(){plan=null;delivery=null}
  function revoke(){cancel();card=null}
  function select(id){
    revoke();
    if(!valid()||!online())return null;
    const task=tasks[profile].find(row=>row.id===id);
    if(!task)return null;
    return plan=Object.freeze({id,target:'mobile',expires:now()+30,preview:projection(profile,task)});
  }
  function approve(candidate,consent){
    if(!valid()||!plan||plan!==candidate)return null;
    plan=null;
    if(consent!==true||!online()||now()>=candidate.expires)return null;
    // The delayed transport gets an opaque ticket, never a reusable copy of the payload.
    const ticket=Object.freeze({});
    delivery={ticket,data:candidate.preview,expires:candidate.expires};
    return ticket;
  }
  function receive(ticket){
    if(!valid()||!delivery||delivery.ticket!==ticket)return false;
    const pending=delivery;
    delivery=null;
    if(!online()||now()>=pending.expires)return false;
    card=pending.data;
    return true;
  }
  function view(){
    if(!valid())return null;
    return {offline:!online(),card};
  }
  return {cancel,revoke,api:Object.freeze({select,approve,receive,view,revoke})};
}
let nextHub=0;
function create(){
  const hubId=++nextHub;
  let profile='A',time=0;
  // Only the synthetic authority survives a client restart. Snapshots carry no grants.
  const grants=new Map(),backups=new Map();
  let session=0,serial=0;
  const fresh=()=>({links:new Map(),requests:new Map(),records:new WeakMap()});
  let {links,requests,records}=fresh();
  // Two users, three receivers and three fixed event IDs bound memory use.
  const applied=new Set();
  function advance(seconds){
    if(!Number.isSafeInteger(seconds)||seconds<0||time+seconds>1000000)return false;
    time+=seconds;
    return true;
  }
  function revoke(target){
    grants.delete(target);
    backups.delete(target);
    requests.delete(target);
    const link=links.get(target);
    if(link){
      link.sharing?.revoke();
      link.queue.clear();
      link.last=null;
      link.note=null;
      link.permit=null;
      links.delete(target);
    }
  }
  function switchUser(){
    for(const target of targets)revoke(target);
    profile=profile==='A'?'B':'A';
  }
  function request(target){
    if(!targets.includes(target)||links.has(target))return null;
    const offer=Object.freeze({target,profile,expires:time+30,protocol:1});
    requests.set(target,offer);
    return offer;
  }
  function pair(offer,consent){
    if(!offer||requests.get(offer.target)!==offer)return null;
    requests.delete(offer.target);
    if(consent!==true||offer.profile!==profile||time>=offer.expires)return null;
    const {target}=offer;
    grants.set(target,++serial);
    return attach(offer,true);
  }
  function restart(){
    // Invalidate the whole transport, including unconfirmed offers and old packet handles.
    for(const link of links.values())link.sharing?.revoke();
    session++;
    ({links,requests,records}=fresh());
    const endpoints=new Map();
    for(const target of grants.keys())endpoints.set(target,attach({target,profile},false));
    return endpoints;
  }
  function attach(offer,online){
    const {target}=offer;
    const link={online,queue:new Map(),permit:null,note:null,last:null,
      shown:0,actions:0,expired:0,duplicates:0};
    links.set(target,link);
    const valid=()=>links.get(target)===link&&profile===offer.profile;
    if(target==='mobile')link.sharing=sharing(profile,valid,()=>link.online,()=>time);
    function receive(packet){
      const record=records.get(packet);
      if(!valid()||!link.online||record?.link!==link)return 'blocked';
      const {kind,key,expires,created,event}=record;
      link.queue.delete(key);
      link.last=packet;
      if(applied.has(key)){link.duplicates++;return 'duplicate'}
      if(time>=expires){
        if(!record.expired){record.expired=true;link.expired++}
        return 'expired';
      }
      applied.add(key);
      if(kind==='notice'){
        link.note=Object.freeze({source:'Jarvis · '+profile,created,event,text:samples[profile][event==='01'?0:1]});
        link.shown++;
        return 'shown';
      }
      link.actions++;
      return 'applied';
    }
    function send(kind,created,expires,event='01'){
      const key=[profile,target,kind,event].join('/');
      if(link.queue.has(key))return link.queue.get(key);
      const packet=Object.freeze({});
      records.set(packet,{link,kind,key,created,expires,event});
      if(link.online)receive(packet);
      else link.queue.set(key,packet);
      return packet;
    }
    function notify(event='01'){
      return valid()&&['01','02'].includes(event)?send('notice',time,Infinity,event):null;
    }
    function preview(){
      if(!valid()||link.permit||link.queue.has([profile,target,'action','01'].join('/'))||
         applied.has([profile,target,'action','01'].join('/')))return null;
      return link.permit=Object.freeze({profile,target,created:time,expires:time+10});
    }
    function authorize(plan,consent){
      if(!valid()||!plan||plan!==link.permit)return null;
      link.permit=null;
      if(consent!==true||time>=plan.expires)return null;
      return send('action',plan.created,plan.expires);
    }
    function disconnect(){
      if(!valid())return false;
      link.sharing?.cancel();
      link.online=false;
      return true;
    }
    function reconnect(){
      if(!valid())return null;
      link.online=true;
      return [...link.queue.values()].map(receive);
    }
    function retry(){return receive(link.last)}
    function view(){
      if(!valid())return null;
      const {online,note,shown,actions,expired,duplicates}=link;
      return {target,online,note,shown,actions,expired,duplicates,queued:link.queue.size};
    }
    function snapshot(){
      if(!valid()||link.online)return null;
      const items=Array.from(link.queue.values(),packet=>{
        const {kind,event,created,expires}=records.get(packet);
        return {kind,event,created,expires:kind==='action'?expires:null};
      });
      const bytes=JSON.stringify({version:1,hubId,target,serial:++serial,session,items});
      // One trusted in-memory reference per pairing, outside the rollback domain.
      backups.set(target,{bytes,grant:grants.get(target),session});
      return bytes;
    }
    function restore(bytes){
      if(!valid()||link.online)return null;
      const source=backups.get(target);
      if(!source||source.bytes!==bytes||source.grant!==grants.get(target)||source.session>=session)return null;
      // Only our exact bounded serialization can reach parsing. Never import the
      // old clock, profile, delivery ledger, authorization or pending approvals.
      const result={queued:0,duplicate:0,expired:0,needsApproval:0};
      for(const item of JSON.parse(bytes).items){
        const {kind,event,created,expires}=item;
        const key=[profile,target,kind,event].join('/');
        if(applied.has(key)||link.queue.has(key)){result.duplicate++;continue}
        if(kind==='action'){
          if(time>=expires)result.expired++;
          else result.needsApproval++;
          continue;
        }
        send('notice',created,Infinity,event);
        result.queued++;
      }
      return result;
    }
    return Object.freeze({summary:link.sharing?.api,notify,preview,authorize,disconnect,reconnect,receive,retry,view,snapshot,restore});
  }
  function choices(){return tasks[profile].map(({id,title})=>({id,title}))}
  return Object.freeze({choices,request,pair,revoke,switchUser,advance,restart,state:()=>({profile,time})});
}
const api=Object.freeze({create,targets});
if(typeof module==='object')module.exports=api;else root.JarvisClients=api;
})(globalThis);
