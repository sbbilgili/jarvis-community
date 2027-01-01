const test=require('node:test'),a=require('node:assert/strict'),P=require('../web/persistent.js'),crypto=require('node:crypto').webcrypto;
const p='personal',pw='main-password',other='peer-password',k='jarvis.lab.draft.v1.personal',c=k+'.conflict',d=k+'.third';
const row=name=>({task:name,note:name,text:'',at:'',rem:''});
const picks={task:'main',note:'third',at:'main',rem:'main',text:'main'};
const cache=new Map();
function setup(){
 const map=new Map(cache),state={time:0,yes:true};
 const cfg={crypto,local:{get length(){return map.size},key:i=>[...map.keys()][i],removeItem:k=>map.delete(k),getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)},locks:{request:(k,f)=>f()},fresh:()=>state.yes,clock:()=>state.time,liveKey:()=> 'list'};
 const m=P.merger(cfg),s=P.create(cfg);
 return {map,state,cfg,m,s,pair:()=>m.compare(p,pw,other,other),ready:async()=>m.preview(await m.compare(p,pw,other,other),picks)};
}
async function seed(){
 const {s,map}=setup();
 for(const [name,branch] of [['alpha',false],['beta',true],['gamma','third']])await s.confirm(await s.preview(p,'save',branch?other:pw,row(name),branch),true);
 for(const entry of map)cache.set(...entry);
}
const t=(name,fn)=>test('A03 responsive '+name,async()=>fn(setup()));
async function merged(o){await o.m.confirm(await o.ready(),true)}
async function twice(o){
 await merged(o);await o.m.confirm(await o.m.preview(await o.pair(),{...picks,note:'copy',task:'third'}),true);
}
async function back(o){const m=P.merger(o.cfg);await m.confirm(await m.undo(p,pw),true);return (await o.pair()).main}
async function edit(o,changes){
 const s=P.create(o.cfg),v=await s.confirm(await s.preview(p,'load',pw),true);
 await s.confirm(await s.preview(p,'save',pw,{...v,...changes}),true);
}
const B=require('../bridge282/persistent.js'),base='jarvis.lab.exchange.v1.personal',src=base+'.third',dst=base+'.conflict';
async function send(o){await o.m.confirm(await o.m.sendLinked(p,pw,other),true)}
async function link(o){
 await send(o);const b=B.create(o.cfg);
 const data=await b.confirm(await b.preview(p,'load',other,null,'third'),true);
 await b.confirm(await b.preview(p,'save',other,{...data,note:'edited'},true),true);
}
const open=o=>P.vault(o.cfg),review=v=>v.preview(p,pw,other,other);
async function rotate(v){return v.confirm(await review(v),true)}
let id,record,original;
test.before(async()=>{
 await seed();const o=setup();await twice(o);await link(o);original=new Map(o.map);
 id=await rotate(open(o));record=base+'.archive.'+id;
 cache.clear();for(const pair of o.map)cache.set(...pair);
});
const start=(v,pass=other)=>v.audit(p,pw,pass,pass,{action:'start'});
const more=(v,page,pass=other)=>v.audit(p,pw,pass,pass,{action:'next',token:page.token});
const retry=(v,page,index,pass=other)=>v.audit(p,pw,pass,pass,{action:'retry',index,token:page.token});
const root=base+'.archive.';
function pad(o,n=200){for(let i=0;i<n;i++)o.map.set(root+'z'+i,'{')}
for(const phase of ['snapshot','digest','main','scan','pair','final']){
 t('cancel '+phase,async o=>{
  pad(o,1000);const before=new Map(o.map);
  let hit=false;
  o.cfg.yieldTask=async stage=>{if(stage===phase){hit=true;v.cancel()}};
  const v=open(o);
  await a.rejects(start(v),/expired/);a.ok(hit);a.deepEqual(o.map,before);
 });
}
for(const phase of ['snapshot','main','scan','pair','final']){
 t('revoke '+phase,async o=>{
  pad(o);o.cfg.yieldTask=async stage=>{if(stage===phase)o.state.yes=false};
  await a.rejects(start(open(o)),/expired/);
 });
}
t('expiry before publication',async o=>{
 o.cfg.yieldTask=async phase=>{if(phase==='final')o.state.time=60000};
 await a.rejects(start(open(o)),/expired/);
});
t('unrelated row edited while paused',async o=>{
 pad(o);o.cfg.yieldTask=async phase=>{if(phase==='final')o.map.set(root+'z99','new')};
 await a.rejects(start(open(o)),/changed/);
});
t('late work cannot clear next token',async o=>{
 pad(o);let release,first=true;
 o.cfg.yieldTask=()=>{if(first){first=false;return new Promise(resolve=>release=resolve)}};
 const v=open(o),late=start(v);v.cancel();const page=await start(v);
 release();await a.rejects(late,/expired/);a.equal((await more(v,page)).cursor,10);
});
t('retry interrupted',async o=>{
 let stop=false;o.cfg.yieldTask=async phase=>{if(stop&&phase==='pair')v.cancel()};
 const v=open(o),r=await start(v,pw);stop=true;
 await a.rejects(retry(v,r,1),/expired/);await a.rejects(retry(v,r,1),/stale/);
});
t('scan slices and ordered completion',async o=>{
 pad(o);const phases=[];o.cfg.yieldTask=async phase=>phases.push(phase);
 const r=await start(open(o));a.equal(r.total,201);a.equal(phases.at(-1),'final');
 a.ok(phases.filter(x=>x==='scan').length>=3);a.equal(r.rows[0].status,'ok');
});
t('foreign profile rejected while paused',async o=>{
 pad(o);o.cfg.yieldTask=async()=>{};const v=open(o),r=await start(v);
 await a.rejects(v.audit('work',pw,other,other,{action:'next',token:r.token}),/stale/);
});
t('both checkpoints after cancellation',async o=>{
 const before=new Map(o.map);o.cfg.yieldTask=async phase=>{if(phase==='final')v.cancel()};
 const v=open(o);await a.rejects(start(v));a.deepEqual(o.map,before);
 await back(o);a.equal((await back(o)).note,'alpha');
});
for(const [before,after] of [['\ud800','\ud801'],['a\0b','a\0c'],['x'.repeat(70000),'x'.repeat(69999)+'y']]){
 t('exact continuation '+before.length,async o=>{
  pad(o);o.map.set(root+'zz',before);
  const v=open(o),page=await start(v);
  o.map.set(root+'zz',after);
  await a.rejects(more(v,page),/changed/);
 });
}
for(const mode of ['success','cancel','revoke','mutation','failure']){
 t('paired read '+mode,async o=>{
  let enter,release,count=0;
  const waiting=new Promise(f=>enter=f),gate=new Promise(f=>release=f);
  o.cfg.crypto={getRandomValues:crypto.getRandomValues.bind(crypto),subtle:new Proxy(crypto.subtle,{get(target,k){
   if(k!=='decrypt')return target[k].bind(target);
   return async(...args)=>{
    const current=++count;
    if(current===2)await gate;
    if(current===3){enter();if(mode==='failure')throw Error('synthetic');}
    return target.decrypt(...args);
   };
  }})};
  const v=open(o);let settled=false;
  const run=start(v).finally(()=>settled=true);
  let timer;
  try{
   await Promise.race([waiting,new Promise((_,reject)=>timer=setTimeout(()=>reject(Error('pair timeout')),15000))]);
   await new Promise(f=>setImmediate(f));a.equal(settled,false);
   if(mode==='cancel')v.cancel();
   if(mode==='revoke')o.state.yes=false;
   if(mode==='mutation')o.map.delete(record);
  }finally{clearTimeout(timer);release()}
  if(mode==='success'||mode==='failure')a.equal((await run).rows[0].status,mode==='success'?'ok':'unverified');
  else await a.rejects(run,mode==='mutation'?/changed/:/expired/);
 });
}
for(const [label,left,right] of [['wide','İstanbul','Istanbul'],['emoji','😀','😁'],['mixed','x'.repeat(72000)+'ğ','x'.repeat(72000)+'g'],['normalization','é','e\u0301']]){
 t('serial exact '+label,async o=>{
  o.cfg.serialAudit=true;pad(o);o.map.set(root+'zz',left);
  const v=open(o),first=await start(v);
  a.equal(first.rows[0].status,'ok');
  o.map.set(root+'zz',right);await a.rejects(more(v,first),/changed/);
 });
}
t('serial failure no publication after permission loss',async o=>{
 o.cfg.serialAudit=true;o.cfg.yieldTask=async phase=>{if(phase==='pair')o.state.yes=false};
 await a.rejects(start(open(o)),/expired/);
});
t('immutable unchanged batch advances without cloning',async o=>{
 pad(o,27);const v=open(o),first=await start(v),second=await more(v,first);
 a.equal(second.rows,first.rows);a.equal(second.cursor,10);a.notEqual(first.token,second.token);
 a.ok(Object.isFrozen(second.rows)&&second.rows.every(Object.isFrozen));
});
t('immutable retry preserves old result',async o=>{
 pad(o,15);const v=open(o),first=await start(v,pw);
 const second=await retry(v,first,1);
 a.notEqual(first.rows,second.rows);a.equal(first.rows[0].status,'unverified');
 a.equal(second.rows[0].status,'ok');a.equal(first.rows[1],second.rows[1]);
});
for(const size of [131071,131072,131073])t('exact block boundary '+size,async o=>{
 pad(o,13);const key=root+'zz';o.map.set(key,'a'.repeat(size));
 const v=open(o),first=await start(v);o.map.set(key,'a'.repeat(size-1)+'b');
 await a.rejects(more(v,first),/changed/);
});
for(const mode of ['success','cancel','error']){
 t('cleared digest scratch '+mode,async o=>{
  const seen=[];let v;
  const subtle=new Proxy(crypto.subtle,{get(target,key){
   if(key!=='digest')return target[key].bind(target);
   return async (algo,data)=>{
    seen.push(data);
    if(mode==='error')throw Error('test-digest');
    if(mode==='cancel')v.cancel();
    return target.digest(algo,data);
   };
  }});
  o.cfg.crypto={subtle,getRandomValues:crypto.getRandomValues.bind(crypto)};
  pad(o,13);v=open(o);
  if(mode==='success'){
   const first=await start(v),buf=seen[0].buffer;seen.length=0;
   await more(v,first);a.equal(seen[0].buffer,buf);
  }else await a.rejects(start(v),mode==='cancel'?/expired/:/test-digest/);
  a.ok(seen.length);a.ok(new Uint8Array(seen[0].buffer).every(x=>x===0));
 });
}
for(const n of [98303,98304,98305])t('wide digest boundary '+n,async o=>{
 pad(o,20);const key=root+'zz';o.map.set(key,'ş'.repeat(n));
 const v=open(o),r=await start(v);o.map.set(key,'ş'.repeat(n-1)+'ğ');await a.rejects(more(v,r),/changed/);
});
for(const size of [256,257]){
 t('digest allocation '+size,async o=>{
  pad(o,size-1);const lengths=[];
  const subtle=new Proxy(crypto.subtle,{get(target,key){
   if(key!=='digest')return target[key].bind(target);
   return (algo,data)=>{lengths.push(data.buffer.byteLength);return target.digest(algo,data)};
  }});
  o.cfg.crypto={subtle,getRandomValues:crypto.getRandomValues.bind(crypto)};
  const v=open(o),first=await start(v);a.equal(first.total,size);
  a.equal(lengths[0],size===256?106496:73728);
  const next=await more(v,first);a.equal(next.cursor,10);
 });
}
