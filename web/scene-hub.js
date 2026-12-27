// Two synthetic receivers share one scene. No device transport or persistent storage.
(function(root){
'use strict';
const bulbs=typeof module==='object'?require('./bulb-lab.js'):root.JarvisBulbs;
const presets={reading:{level:70,color:'#FFE1AB'},cinema:{level:20,color:'#8899FF'}};
function create(name='reading'){
  if(!Object.hasOwn(presets,name)||typeof name!=='string')throw new TypeError('scene');
  return session(bulbs.create(),name);
}
function session(lab,name,journal=null){
  const goal=presets[name],boot=journal?journal.boot+1:1;
  let closed=false,drop=null;
  const get=id=>lab.view().bulbs.find(b=>b.id===id);
  const links={A:0,B:0},manual=new Set();
  let plan=null,last=null,active=null,attempt=0,duplicates=0,reason='ready';
  const tasks=[];
  if(journal){
    for(const id of journal.manual)manual.add(id);
    tasks.push(...journal.tasks);
    reason='restarted';
  }else for(const b of lab.view().bulbs){
    const supports=k=>b.product.capabilities.includes(k);
    const add=(action,value)=>tasks.push({key:name+'/'+b.id+'/'+action,id:b.id,action,value,
      state:'waiting',sends:0,observed:null});
    if(supports('color'))add('color',goal.color);
    if(supports('transition'))add('transition',goal.level);
    else if(supports('brightness'))add('brightness',goal.level);
  }
  // Execute immediate changes first. Never retarget a bulb while its fade is live.
  tasks.sort((a,b)=>Number(a.action==='transition')-Number(b.action==='transition'));
  const read=(b,action)=>action==='color'?b.color:b.level;
  function pending(t){
    const b=get(t.id);
    return t.state==='waiting'&&!manual.has(t.id)&&b.online&&b.paired&&!b.review&&
      !tasks.some(x=>x.id===t.id&&x.state==='uncertain')&&
      b.product.capabilities.includes(t.action);
  }
  function preview(){
    if(plan||active)return null;
    const items=tasks.filter(pending).map(t=>{
      const b=get(t.id);
      return Object.freeze({key:t.key,id:t.id,zone:b.zone,action:t.action,value:t.value,
        from:read(b,t.action),boot:b.boot,revision:b.revision,link:links[t.id]});
    });
    if(!items.length)return null;
    reason='preview';
    return plan=Object.freeze({name,boot,attempt:++attempt,expires:lab.view().time+10,items:Object.freeze(items)});
  }
  // Drop a single synthetic reply after the receiver has committed the effect.
  function loseNext(key){
    if(active||!tasks.some(t=>t.key===key&&pending(t)))return false;
    drop=key;
    return true;
  }
  function verify(t,packet){
    if(drop===t.key){
      drop=null;
      t.state='uncertain';
      t.observed=null;
      lab.select(null);
      return;
    }
    const value=read(get(t.id),t.action);
    const ok=lab.report(packet,t.id,value);
    t.observed=value;
    t.state=ok&&lab.view().command.phase==='matched'?'confirmed':'uncertain';
  }
  function approve(candidate,consent){
    if(!candidate||candidate!==plan){
      if(candidate&&candidate===last)duplicates++;
      return false;
    }
    plan=null;
    if(consent!==true){reason='denied';return false}
    if(lab.view().time>=candidate.expires){reason='expired';return false}
    last=candidate;
    const revisions=new Map();
    let sent=false;
    for(const item of candidate.items){
      const t=tasks.find(x=>x.key===item.key),b=get(item.id);
      if(!pending(t)||links[t.id]!==item.link||b.boot!==item.boot||
         b.revision!==(revisions.get(t.id)??item.revision)||read(b,t.action)!==item.from)continue;
      lab.select(t.id);
      const scope=lab.previewAction(t.action,t.value);
      if(!scope||scope.bulb!==item.id||scope.from!==item.from||scope.value!==item.value)continue;
      const packet=lab.approve(scope,true);
      if(!packet)continue;
      t.requestId=packet.id;
      t.deviceBoot=packet.boot;
      t.expectedRevision=packet.revision+(t.action==='transition'?packet.duration:1);
      sent=true;t.sends++;
      if(lab.deliver(packet,t.id)!=='accepted'||!lab.apply(packet)){t.state='uncertain';continue}
      revisions.set(t.id,get(t.id).revision);
      if(t.action==='transition'){
        t.state='running';active={t,packet};
      }else verify(t,packet);
    }
    reason=sent?'sent':'changed';
    return sent;
  }
  function tick(){
    if(!lab.advance(1))return false;
    if(plan&&lab.view().time>=plan.expires){plan=null;reason='expired'}
    if(!active)return false;
    const {t,packet}=active;
    const phase=lab.view().command?.phase;
    if(phase==='transitioning')return true;
    active=null;
    if(phase==='applied')verify(t,packet);
    else t.state='uncertain';
    return true;
  }
  function interrupt(id){
    if(active?.t.id===id){active.t.state='waiting';active=null}
    if(plan?.items.some(x=>x.id===id))plan=null;
  }
  function online(id,on){
    const b=get(id);
    if(!b||b.online===on||!lab.online(id,on))return false;
    links[id]++;
    if(!on)interrupt(id);
    reason=on?'connected':'offline';
    return true;
  }
  function takeover(id,level=75){
    if(!lab.manual(id,level))return false;
    manual.add(id);interrupt(id);
    reason='manual';return true;
  }
  function revoke(id){
    if(!lab.revoke(id))return false;
    interrupt(id);reason='revoked';return true;
  }
  function stop(){
    plan=null;
    if(active){lab.stop();active.t.state='waiting';active=null}
    reason='stopped';
  }
  function restart(){
    // Bulbs keep their own state. Discard hub permissions, transport and timers.
    // A known interrupted fade can only continue from its present level on new consent.
    if(active){
      const {t,packet}=active;
      t.state='uncertain';
      t.interrupted={steps:lab.view().command.steps,from:packet.from,revision:packet.revision};
    }
    lab.select(null);
    const journal=JSON.parse(JSON.stringify({boot,manual:[...manual],tasks}));
    closed=true;
    plan=last=active=drop=null;
    return session(lab,name,journal);
  }
  function reconcile(id,consent){
    if(consent!==true||active||plan||manual.has(id))return false;
    const t=tasks.find(x=>x.id===id&&x.state==='uncertain');
    if(!t)return false;
    const b=get(id);
    if(!b.online||!b.paired||b.boot!==t.deviceBoot)return false;
    if(t.interrupted){
      const {steps,from,revision}=t.interrupted;
      if(b.review||b.revision!==revision+steps||b.lastId!==t.requestId)return false;
      if(steps===0?b.level!==from:
         b.receipt?.id!==t.requestId||b.receipt.boot!==b.boot||
         b.receipt.action!=='transition'||b.receipt.value!==b.level)return false;
      // A stopped fade has a known partial effect. Offer only the remaining change.
      t.observed=b.level;
      t.state=b.level===t.value?'confirmed':'waiting';
      delete t.interrupted;
      reason='checked';
      return true;
    }
    if(b.revision!==t.expectedRevision||
       b.receipt?.id!==t.requestId||b.receipt.boot!==t.deviceBoot||
       b.receipt.action!==t.action||b.receipt.value!==t.value||read(b,t.action)!==t.value)return false;
    lab.select(id);
    const result=lab.review(id,true);
    if(!result||result.receipt.id!==t.requestId)return false;
    t.observed=read(b,t.action);
    t.state='confirmed';
    reason='checked';
    return true;
  }
  function view(){
    const {bulbs,time}=lab.view();
    const rows=bulbs.map(b=>{
      const own=tasks.filter(t=>t.id===b.id),confirmed=own.filter(t=>t.state==='confirmed').length;
      const status=!b.paired?'revoked':manual.has(b.id)?'manual':
        confirmed===own.length?'confirmed':!b.online?'offline':own.some(t=>t.state==='uncertain')?'uncertain':
        own.some(t=>t.state==='running')?'running':'waiting';
      return {...b,status,confirmed,total:own.length,sends:own.reduce((n,t)=>n+t.sends,0)};
    });
    const complete=rows.filter(b=>b.status==='confirmed').length;
    const outcome=active?'running':complete===rows.length?'complete':
      complete||rows.some(b=>b.confirmed||b.effects)?'partial':'none';
    return {name,boot,time,rows,outcome,reason,duplicates,complete,canPreview:!active&&!plan&&tasks.some(pending),
      tasks:tasks.map(({interrupted,...t})=>({...t,interrupted:!!interrupted})),physicalVerified:false};
  }
  // References held by a delayed callback must not operate the next session.
  const api={view,preview,approve,online,takeover,revoke,tick,stop,loseNext,restart,reconcile};
  return Object.freeze(Object.fromEntries(Object.entries(api).map(([key,fn])=>[
    key,(...args)=>closed?null:fn(...args)
  ])));
}
const api=Object.freeze({create});
if(typeof module==='object')module.exports=api;else root.JarvisScenes=api;
})(globalThis);
