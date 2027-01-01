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
const t=(name,fn)=>test('A03 scale '+name,async()=>fn(setup()));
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
const root=base+'.archive.',item=i=>root+'!'+String(i).padStart(4,'0');
function fill(o,n=9){for(let i=0;i<n;i++)o.map.set(item(i),'broken-'+i)}
t('bounded archive reads',async o=>{
 fill(o,304);let reads=0;const get=o.cfg.local.getItem;
 o.cfg.local.getItem=key=>{if(key.startsWith(root))reads++;return get(key)};
 const v=open(o);let r=await start(v);
 for(let i=0;i<60;i++){reads=0;r=await more(v,r);a.ok(reads<=2*305+64)}
 a.equal(r.rows.at(-1).status,'ok');
});
t('no repeated structural decode',async o=>{
 fill(o);const v=open(o),first=await start(v);
 a.ok(first.rows[0]=== (await more(v,first)).rows[0]);
});
t('snapshot preserved on resume',async o=>{
 fill(o);const v=open(o),first=await start(v),last=await more(v,first);
 a.equal(first.rows.at(-1).status,'pending');a.equal(last.rows.at(-1).status,'ok');
});
t('remote profile writes unrelated',async o=>{
 fill(o);const v=open(o),first=await start(v);
 o.map.set(record.replace('personal','work'),'foreign');
 a.equal((await more(v,first)).total,10);
});
t('different profile blocked',async o=>{
 fill(o);const v=open(o),first=await start(v);
 await a.rejects(v.audit('work',pw,other,other,{action:'next',token:first.token}),/stale/);
});
for(const [label,from,to] of [
 ['lone surrogate','\uD800','\uD801'],['separator','a|b','a|c'],['empty','',null],
 ['block boundary','a'.repeat(65536),'a'.repeat(65535)+'b'],['end of inventory','ab','ba']
])t(label,async o=>{
 fill(o,130);o.map.set(item(129),from);
 const v=open(o),r=await start(v);
 if(to===null)o.map.delete(item(129));else o.map.set(item(129),to);
 await a.rejects(more(v,r),/changed/);
});
t('changed during digest',async o=>{
 fill(o);const promise=start(open(o));o.map.set(item(7),'replaced');await a.rejects(promise,/changed/);
});
t('new archive in flight',async o=>{
 fill(o);const promise=start(open(o));o.map.set(item(11),'new');await a.rejects(promise,/changed/);
});
t('cancel during hash',async o=>{
 fill(o);const v=open(o),promise=start(v);v.cancel();await a.rejects(promise,/expired/);
});
t('digest refusal no writes',async o=>{
 const before=new Map(o.map);o.cfg.crypto={subtle:{digest:async()=>{throw Error('unavailable')}}};
 await a.rejects(start(open(o)),/unavailable/);a.deepEqual(o.map,before);
});
t('duplicate leader survives retry',async o=>{
 fill(o,4);o.map.set(item(4),o.map.get(record));
 const v=open(o),r=await more(v,await start(v),pw),last=await retry(v,r,6);
 a.equal(last.rows[4].duplicateOf,6);a.equal(last.rows[5].status,'ok');
});
t('both undo points after next',async o=>{
 fill(o);const before=new Map(o.map),v=open(o);
 await more(v,await start(v));a.deepEqual(o.map,before);
 await back(o);a.equal((await back(o)).note,'alpha');
});
for(const phase of ['snapshot','digest','main','final']){
 t('R299 deadline restart '+phase,async o=>{
  fill(o,500);for(let i=0;i<7;i++)o.map.set(item(i),'x'.repeat(70000));const before=new Map(o.map);
  let hit=false;
  o.cfg.yieldTask=async name=>{if(name===phase&&!hit){hit=true;o.state.time+=60000}};
  const v=open(o);
  await a.rejects(start(v),/expired/);
  a.ok(hit);const fresh=await start(v);
  a.equal((await more(v,fresh)).cursor,10);
  a.deepEqual(o.map,before);
 });
}
t('R299 stale digest after restart',async o=>{
 fill(o,500);for(let i=0;i<7;i++)o.map.set(item(i),'x'.repeat(70000));let release,entered;
 const wait=new Promise(r=>release=r),ready=new Promise(r=>entered=r);
 let first=true;
 o.cfg.yieldTask=async name=>{if(first&&name==='digest'){first=false;entered();await wait}};
 const v=open(o),late=start(v);await ready;v.cancel();
 const next=await start(v);release();await a.rejects(late,/expired/);
 a.equal((await more(v,next)).cursor,10);
});
for(const length of [127,128,129])t('R300 ASCII exact '+length,async o=>{
 fill(o,10);o.map.set(item(8),'a'.repeat(length));
 const v=open(o),r=await start(v);
 o.map.set(item(8),'a'.repeat(length-1)+'b');
 await a.rejects(more(v,r),/changed/);
});
