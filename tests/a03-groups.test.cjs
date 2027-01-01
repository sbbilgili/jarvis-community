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
const t=(name,fn)=>test('A03 groups '+name,async()=>fn(setup()));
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
function pad(o,n=5){for(let i=0;i<n;i++)o.map.set(base+'.archive.!'+i,'{}')}
t('two genuine password sets',async o=>{
 const alt='second-source',editPass='different-edit';
 await o.m.confirm(await o.m.sendLinked(p,pw,alt),true);
 const b=B.create(o.cfg),data=await b.confirm(await b.preview(p,'load',alt,null,'third'),true);
 await b.confirm(await b.preview(p,'save',editPass,{...data,note:'second'},true),true);
 const v=open(o);
 await v.confirm(await v.preview(p,pw,editPass,alt),true);
 const before=new Map(o.map),page=await start(v);
 a.equal(page.rows.filter(r=>r.status==='ok').length,1);
 const index=page.rows.find(r=>r.status==='unverified').index;
 const result=await v.audit(p,pw,editPass,alt,{action:'retry',index,token:page.token});
 a.deepEqual(result.rows.map(r=>r.status),['ok','ok']);a.deepEqual(o.map,before);
 await back(o);a.equal((await back(o)).note,'alpha');
});
t('large list boundaries',async o=>{
 pad(o,100);const v=open(o);let page=await start(v);
 for(let i=5;i<=100;i+=5){
  a.equal(page.cursor,i);a.equal(page.rows.at(-1).status,'pending');
  page=await more(v,page);
 }
 a.equal(page.cursor,101);a.equal(page.rows.at(-1).status,'ok');
});
t('wrong then right',async o=>{
 const v=open(o),r=await start(v,pw),again=await retry(v,r,1,pw);
 a.equal(again.rows[0].status,'unverified');a.equal((await retry(v,again,1)).rows[0].status,'ok');
});
t('empty end',async o=>{o.map.delete(record);const v=open(o),r=await start(v);a.equal(r.total,0);await a.rejects(more(v,r))});
t('verified not retryable',async o=>{const v=open(o);await a.rejects(retry(v,await start(v),1))});
t('pending not retryable',async o=>{pad(o);const v=open(o);await a.rejects(retry(v,await start(v),6))});
t('private immutable result',async o=>{
 const r=await start(open(o));a.ok(Object.isFrozen(r.rows[0]));
 for(const value of [pw,other,'edited','v1.'])a.ok(!JSON.stringify(r).includes(value));
});
t('single use',async o=>{pad(o);const v=open(o),r=await start(v);await more(v,r);await a.rejects(more(v,r))});
t('foreign token',async o=>{pad(o);await a.rejects(more(open(o),await start(open(o))))});
t('duplicate across pages',async o=>{
 pad(o,4);o.map.set(base+'.archive.!copy',o.map.get(record));
 const v=open(o),r=await more(v,await start(v));a.equal(r.rows[4].duplicateOf,6);
});
for(const [name,mutate] of [
 ['cancel',(o,v)=>v.cancel()],['timeout',o=>o.state.time=60000],['permission',o=>o.state.yes=false],
 ['changed',o=>o.map.set(record,'{}')],['new key',o=>pad(o,6)],['removed',o=>o.map.delete(record)],
 ['main',o=>o.map.delete(k)],['bridge',o=>o.map.set(dst,'new')],['replacement',o=>{o.map.delete(record);o.map.set(record+'x','')}]
])t(name,async o=>{pad(o);const v=open(o),r=await start(v);mutate(o,v);const before=new Map(o.map);await a.rejects(more(v,r));a.deepEqual(o.map,before)});
t('interrupted retry',async o=>{const v=open(o),r=await start(v,pw),task=retry(v,r,1);v.cancel();await a.rejects(task)});
t('six authenticated pairs and bounded decryption',async o=>{
 for(let i=0;i<5;i++){
  await link(o);await rotate(open(o));
 }
 const before=new Map(o.map);
 let count=0;
 const subtle=new Proxy(crypto.subtle,{get(target,key){
  return (...args)=>{if(key==='decrypt')count++;return target[key](...args)};
 }});
 o.cfg.crypto={subtle,getRandomValues:crypto.getRandomValues.bind(crypto)};
 const v=open(o),r=await start(v);
 a.equal(r.total,6);a.equal(r.rows.filter(row=>row.status==='ok').length,5);
 a.equal(count,11);
 const last=await more(v,r);
 a.equal(count,14);
 a.ok(last.rows.every(row=>row.status==='ok'));a.deepEqual(o.map,before);
});
