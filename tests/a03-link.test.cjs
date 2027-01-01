const test=require('node:test'),a=require('node:assert/strict'),P=require('../web/persistent.js'),crypto=require('node:crypto').webcrypto;
const p='personal',pw='main-password',other='peer-password',k='jarvis.lab.draft.v1.personal',c=k+'.conflict',d=k+'.third';
const row=name=>({task:name,note:name,text:'',at:'',rem:''});
const picks={task:'main',note:'third',at:'main',rem:'main',text:'main'};
const cache=new Map();
function setup(){
 const map=new Map(cache),state={time:0,yes:true};
 const cfg={crypto,local:{getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)},locks:{request:(k,f)=>f()},fresh:()=>state.yes,clock:()=>state.time,liveKey:()=> 'list'};
 const m=P.merger(cfg),s=P.create(cfg);
 return {map,state,cfg,m,s,pair:()=>m.compare(p,pw,other,other),ready:async()=>m.preview(await m.compare(p,pw,other,other),picks)};
}
test.before(async()=>{
 const {s,map}=setup();
 for(const [name,branch] of [['alpha',false],['beta',true],['gamma','third']])await s.confirm(await s.preview(p,'save',branch?other:pw,row(name),branch),true);
 for(const entry of map)cache.set(...entry);
});
const t=(name,fn)=>test('A03 link '+name,async()=>fn(setup()));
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
const read=o=>o.m.readLinked(p,pw,other,other);
const ready=async o=>o.m.preview(await read(o),{...picks,note:'copy'});
t('filled slots',async o=>{await link(o);for(const [key,val] of cache)a.equal(o.map.get(key),val);a.equal((await read(o)).copy.note,'edited')});
t('both undo points',async o=>{await twice(o);await link(o);await o.m.confirm(await ready(o),true);await back(o);a.equal((await back(o)).note,'edited')});
t('wrong pair',async o=>{const b=setup();await link(o);await link(b);o.map.set(dst,b.map.get(dst));await a.rejects(read(o),/mismatch/)});
t('blocked overwrite',async o=>{await link(o);await a.rejects(send(o))});
t('missing origin',async o=>a.rejects(B.create(o.cfg).preview(p,'save',other,row('foreign'),true)));
t('wrong password',async o=>{await link(o);await a.rejects(o.m.readLinked(p,pw,pw,other))});
t('other profile',async o=>{await link(o);await a.rejects(o.m.readLinked('work',pw,other,other))});
for(const [name,change] of Object.entries({cancel:o=>o.m.cancel(),permission:o=>o.state.yes=false,expiry:o=>o.state.time=60000,source:o=>o.map.delete(src),copy:o=>o.map.delete(dst),main:o=>o.map.delete(k),quota:o=>o.cfg.local.setItem=()=>{throw Error('quota')}}))t(name,async o=>{
 await link(o);const r=await ready(o);change(o);const saved=new Map(o.map);await a.rejects(o.m.confirm(r,true));a.deepEqual(o.map,saved)
});
t('race',async o=>{await link(o);const b={...o,m:P.merger(o.cfg)},r=await ready(b);await o.m.confirm(await ready(o),true);await a.rejects(b.m.confirm(r,true))});
