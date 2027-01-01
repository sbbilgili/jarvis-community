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
const t=(name,fn)=>test('A03 loss '+name,async()=>fn(setup()));
async function merged(o){await o.m.confirm(await o.ready(),true)}
async function twice(o){
 await merged(o);await o.m.confirm(await o.m.preview(await o.pair(),{...picks,note:'copy',task:'third'}),true);
}
async function back(o){const m=P.merger(o.cfg);await m.confirm(await m.undo(p,pw),true);return (await o.pair()).main}
async function edit(o,changes){
 const s=P.create(o.cfg),v=await s.confirm(await s.preview(p,'load',pw),true);
 await s.confirm(await s.preview(p,'save',pw,{...v,...changes}),true);
}
t('first',async o=>a.equal(o.m.drops(await o.ready()),false));
t('no consent',async o=>{await twice(o);const r=await o.ready(),raw=o.map.get(k);a.ok(o.m.drops(r));await a.rejects(o.m.confirm(r,true));a.equal(o.map.get(k),raw);await back(o);a.equal((await back(o)).note,'alpha')});
t('rotate',async o=>{await twice(o);await o.m.confirm(await o.ready(),true,true);a.equal((await back(o)).note,'beta');a.equal((await back(o)).note,'gamma');await a.rejects(o.m.undo(p,pw))});
t('occupied',o=>a.rejects(o.m.transfer(p,pw,other)));
t('separate password',async o=>{o.map.delete(d);await a.rejects(o.m.transfer(p,pw,pw))});
t('copy history intact',async o=>{await twice(o);o.map.delete(d);const raw=o.map.get(k);await o.m.confirm(await o.m.transfer(p,pw,other),true);a.equal(o.map.get(k),raw);a.deepEqual((await o.pair()).third,(await o.pair()).main);await back(o);a.equal((await back(o)).note,'alpha')});
t('maximum',async o=>{const data={task:'A'.repeat(100),note:'B'.repeat(500),text:'C'.repeat(1000),rem:'D'.repeat(160),at:'E'.repeat(40)};await edit(o,data);o.map.delete(d);await o.m.confirm(await o.m.transfer(p,pw,other),true);a.deepEqual((await o.pair()).third,data)});
for(const [name,change] of Object.entries({cancel:o=>o.m.cancel(),revoked:o=>o.state.yes=false,expired:o=>o.state.time=60000,main:o=>o.map.delete(k),third:o=>o.map.set(d,'new'),quota:o=>o.cfg.local.setItem=()=>{throw Error('quota')}}))t(name,async o=>{
 o.map.delete(d);const r=await o.m.transfer(p,pw,other);change(o);const saved=new Map(o.map);await a.rejects(o.m.confirm(r,true));a.deepEqual(o.map,saved);
});
t('two tabs',async o=>{o.map.delete(d);const m2=P.merger(o.cfg),r=await m2.transfer(p,pw,other);await o.m.confirm(await o.m.transfer(p,pw,other),true);await a.rejects(m2.confirm(r,true))});
