(function(root,build){
 if(typeof module==='object'&&module.exports)module.exports=build(require('../web/chat-memory.js'));
 else root.JarvisPersistent=build(root.JarvisChatMemory);
})(globalThis,Memory=>{
 const fail=m=>{throw Error(m)};
 const keys={task:100,note:500,at:40,rem:160,text:1000};
 function clean(row){
  const out={};
  for(const [k,n] of Object.entries(keys)){
   if(typeof row?.[k]!=='string'||row[k].length>n)fail('invalid');
   out[k]=row[k];
  }
  if(!Object.values(out).some(x=>x.trim()))fail('empty');
  return Object.freeze(out);
 }
 const checkpoint=Symbol();
 function create({local,crypto,locks,fresh,liveKey=()=>null,clock=()=>performance.now()}){
  let epoch=0,pending;
  const origins=new Map(),bases=new Map(),copies=new Map();
  const primary=p=>'jarvis.lab.exchange.v1.'+p;
  const live=p=>liveKey(p)?local.getItem(liveKey(p)):null;
  function observe(p){
   if(!bases.has(p))bases.set(p,{raw:local.getItem(primary(p)),live:live(p)});
  }
  function cancel(){epoch++;pending=null}
  function guard(x){
   if(x.origin&&local.getItem(x.main+'.third')!==x.origin)fail('changed');
   const age=clock()-x.time;
   if(x.id!==epoch||!fresh(x.profile)||!Number.isFinite(age)||age<0||age>=60000)fail('expired');
   if(local.getItem(x.main)!==x.base||live(x.profile)!==x.live||local.getItem(x.key)!==x.before)fail('changed');
  }
  async function preview(profile,action,password,row,copy=false,mode){
   cancel();
   if(!['personal','work'].includes(profile)||!['save','load','delete'].includes(action)||!locks?.request)fail('scope');
   const main=primary(profile),base=local.getItem(main),history=bases.get(profile),current=live(profile);
   const stale=history&&(history.raw!==base||history.deleted||history.copy);
   if(!copy&&action==='delete'&&stale)fail('stale-delete');
   const reason=action!=='save'?'':stale?(base===null?'deleted':'changed'):
    history&&history.live!==current?'live':!history&&base!==null?'unloaded':'';
   const branch=copy||!!reason;
   const key=main+(branch==='third'?'.third':branch?'.conflict':''),before=local.getItem(key);
   if(branch&&action==='delete'&&copies.has(key)&&copies.get(key)!==before)fail('stale-delete');
   if(branch&&action==='save'&&before!==null)fail('occupied');
   const x={id:epoch,key,before,profile,time:clock(),main,base,live:current,branch};guard(x);
   const codec=raw=>Memory.create({crypto,language:'tr',mode:'practice',storage:{keyFor:()=>key,getItem:()=>raw,setItem:(_,value)=>raw=x.value=value}});
   async function decode(raw){
    const chunks=await codec(raw).open({password,expected:raw});
    if(chunks.length!==1||chunks[0].question!=='draft-v1')fail('schema');
    const decoded=JSON.parse(chunks[0].answer);
    x.link=decoded.link;x.history=decoded.undo&&{before:clean(decoded.undo.before),after:clean(decoded.undo.after)};
    return clean(decoded);
   }
   const data=action==='save'?clean(row):null;
   const prior=before===null?null:await decode(before);guard(x);
   if(data){
    const origin=origins.get(profile);
    if(branch!==true||!origin||!origin.id||local.getItem(main+'.third')!==origin.raw)fail('origin');
    x.origin=origin.raw;
    const undo=mode===checkpoint?{before:prior,after:data}:mode==='undo'?null:x.history;
    await codec(null).save({password,expected:null,turns:[{question:'draft-v1',answer:JSON.stringify({...data,undo,link:origin.id})}]});
    if(JSON.stringify(await decode(x.value))!==JSON.stringify(data))fail('verify');
   }else if(!prior)fail('missing');
   guard(x);const ticket=Object.freeze({profile,action,branch,reason,replace:!!prior&&!!data});
   pending={x,ticket,prior,historyRequest:mode==='history'};return ticket;
  }
  async function confirm(ticket,yes){
   const job=pending;pending=null;
   if(!job||ticket!==job.ticket||yes!==true)fail('denied');
   const {x,prior}=job;guard(x);
   return locks.request(x.key,()=>{
    guard(x);
    if(ticket.action==='load'){
     origins.delete(x.profile);
     if(x.branch==='third')origins.set(x.profile,{id:x.link,raw:x.before});
     if(x.branch)copies.set(x.key,x.before);
     bases.set(x.profile,{raw:x.base,live:x.live,copy:x.branch});
     return yes===true&&job.historyRequest?{prior,undo:x.history}:prior;
    }
    const next=x.value??null;
    try{if(next===null)local.removeItem(x.key);else local.setItem(x.key,next)}
    catch(e){if(local.getItem(x.key)!==next)throw e}
    if(local.getItem(x.key)!==next)fail('uncertain');
    if(x.branch)copies.set(x.key,next);
    if(!x.branch)bases.set(x.profile,{raw:next,live:x.live,deleted:next===null});
    else if(next)bases.set(x.profile,{raw:x.base,live:x.live,copy:true});
   });
  }
  return {preview,confirm,cancel,observe};
 }
 function merger(cfg){
  const {local,locks,fresh,clock=()=>performance.now(),liveKey=()=>null}=cfg;
  let active;
  function cancel(){active?.store.cancel();active=null}
  function check(x){
   const age=clock()-x.start;
   if(x!==active||!fresh(x.p)||!(age>=0&&age<60000)||x.keys.some((k,i)=>local.getItem(k)!==x.raw[i]))fail('changed');
  }
  async function compare(p,password,peer,third,undoOnly=false){
   cancel();
   if(!['personal','work'].includes(p)||!locks?.request)fail('scope');
   const k='jarvis.lab.exchange.v1.'+p;
   const names=[k,k+'.conflict',k+'.third',liveKey(p)].filter(Boolean);
   const x=active={p,password,keys:names,raw:names.map(n=>local.getItem(n)),start:clock(),store:create({...cfg,fresh:()=>{check(x);return true}})};
   check(x);
   async function read(store,pw,branch){
    const ticket=await store.preview(p,'load',pw,null,branch);
    check(x);return store.confirm(ticket,true);
   }
   if(undoOnly){
    const source=await x.store.preview(p,'load',password,null,false,'history');
    const {prior,undo}=await x.store.confirm(source,true);
    check(x);if(!undo)fail('missing');
    const row={...prior};
    for(const group of [['task'],['note'],['text'],['rem','at']]){
     if(group.every(k=>prior[k]===undo.after[k]))for(const k of group)row[k]=undo.before[k];
    }
    x.ticket=await x.store.preview(p,'save',password,row,false,'undo');
    check(x);if(x.ticket.branch)fail('changed');
    return x.result=clean(row);
   }
   const main=await read(x.store,password,false),copy=await read(create(cfg),peer,true);
   const pair={main,copy};
   if(third)pair.third=await read(create(cfg),third,'third');
   check(x);return x.pair=Object.freeze(pair);
  }
  async function preview(pair,choice){
   const x=active;
   if(!pair||pair!==x?.pair)fail('invalid');
   check(x);x.result=null;
   const row={};
   for(const name of Object.keys(keys)){
    const side=choice[name];
    if(!Object.hasOwn(pair,side))fail('selection');
    row[name]=pair[side][name];
   }
   if(!!row.rem.trim()!==!!row.at.trim())fail('date');
   const ticket=await x.store.preview(x.p,'save',x.password,row,false,checkpoint);
   check(x);if(ticket.branch||!ticket.replace)fail('changed');
   x.ticket=ticket;return x.result=clean(row);
  }
  async function confirm(result,yes){
   const x=active;
   if(!result||x?.result!==result||yes!==true){cancel();fail('denied')}
   x.result=null;
   try{return await locks.request(x.keys[1],()=>{
    check(x);
    return x.store.confirm(x.ticket,true);
   })}finally{if(active===x)cancel()}
  }
  return {compare,preview,confirm,cancel,undo:(p,pw)=>compare(p,pw,null,null,true)};
 }
 return {create,merger};
});
