const test=require('node:test'),a=require('node:assert/strict'),P=require('../web/persistent.js'),crypto=require('node:crypto').webcrypto;
const p='personal',pw='main-password',other='peer-password',k='jarvis.lab.draft.v1.personal',c=k+'.conflict',d=k+'.third';
const row=name=>({task:name,note:name,text:'',at:'',rem:''});
const picks={task:'main',note:'copy',at:'main',rem:'main',text:'main'};
const cache=new Map();
function setup(){
 const map=new Map(cache),state={time:0,yes:true};
 const cfg={crypto,local:{getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)},locks:{request:(k,f)=>f()},fresh:()=>state.yes,clock:()=>state.time,liveKey:()=> 'list'};
 const m=P.merger(cfg),s=P.create(cfg);
 return {map,state,cfg,m,s,pair:()=>m.compare(p,pw,other),ready:async()=>m.preview(await m.compare(p,pw,other),picks)};
}
test.before(async()=>{
 const {s,map}=setup();
 for(const [name,branch] of [['alpha',false],['beta',true],['gamma','third']])await s.confirm(await s.preview(p,'save',branch?other:pw,row(name),branch),true);
 for(const entry of map)cache.set(...entry);
});
const t=(name,fn)=>test('A03 merge '+name,async()=>fn(setup()));
t('field selection',async({ready,map})=>{a.deepEqual(await ready(),{...row('alpha'),note:'beta'});a.deepEqual(map,cache)});
t('commit once',async({m,ready,map,pair})=>{const r=await ready();await m.confirm(r,true);await a.rejects(m.confirm(r,true));a.deepEqual((await pair()).main,r);for(const key of [c,d])a.equal(map.get(key),cache.get(key))});
for(const [name,change] of Object.entries({
 main:({map})=>map.set(k,'other'),peer:({map})=>map.set(c,'other'),deleted:({map})=>map.delete(k),removed:({map})=>map.delete(c),list:({map})=>map.set('list','updated'),timeout:({state})=>state.time=60000,revoked:({state})=>state.yes=false,cancel:({m})=>m.cancel(),quota:({cfg})=>cfg.local.setItem=()=>{throw Error('quota')},interruption:({cfg})=>cfg.locks.request=()=>Promise.reject(Error('stop'))
}))t(name,async o=>{const r=await o.ready();change(o);const snapshot=new Map(o.map);await a.rejects(o.m.confirm(r,true));a.deepEqual(o.map,snapshot)});
t('wrong main',({m})=>a.rejects(m.compare(p,other,other)));
t('wrong peer',({m})=>a.rejects(m.compare(p,pw,pw)));
t('profile',({m})=>a.rejects(m.compare('work',pw,other)));
t('partial',async({m,pair})=>a.rejects(m.preview(await pair(),{})));
t('third occupied',({s})=>a.rejects(s.preview(p,'save',other,row('four'),'third'),/occupied/));
t('explicit consent',async({m,ready,map})=>{await a.rejects(m.confirm(await ready(),false));a.deepEqual(map,cache)});
