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
const t=(name,fn)=>test('A03 return '+name,async()=>fn(setup()));
async function merged(o){await o.m.confirm(await o.ready(),true)}
async function twice(o){
 await merged(o);await o.m.confirm(await o.m.preview(await o.pair(),{...picks,note:'copy',task:'third'}),true);
}
async function back(o){const m=P.merger(o.cfg);await m.confirm(await m.undo(p,pw),true);return (await o.pair()).main}
async function edit(o,changes){
 const s=P.create(o.cfg),v=await s.confirm(await s.preview(p,'load',pw),true);
 await s.confirm(await s.preview(p,'save',pw,{...v,...changes}),true);
}
const choices={...picks,note:'copy'};
const pair=o=>o.m.returnCopy(p,pw,other,other);
const ready=async o=>o.m.preview(await pair(o),choices);
t('no write',async o=>{await ready(o);a.deepEqual(o.map,cache)});
t('history',async o=>{await twice(o);await edit(o,{note:'changed',task:'later'});const r=await ready(o);await o.m.confirm(r,true);await back(o);const v=await back(o);a.equal(v.note,'beta');a.equal(v.task,'later');for(const n of [c,d])a.equal(o.map.get(n),cache.get(n))});
t('snapshot excluded',async o=>a.rejects(o.m.preview(await pair(o),picks)));
t('schedule',async o=>a.rejects(o.m.preview(await pair(o),{...choices,at:'copy'})));
t('noop',async o=>a.rejects(o.m.preview(await pair(o),{...choices,note:'main'})));
t('password',o=>a.rejects(o.m.returnCopy(p,pw,pw,other)));
t('profile',o=>a.rejects(o.m.returnCopy('work',pw,other,other)));
for(const [name,change] of Object.entries({cancel:o=>o.m.cancel(),revoked:o=>o.state.yes=false,expired:o=>o.state.time=60000,main:o=>o.map.delete(k),third:o=>o.map.delete(d),copy:o=>o.map.delete(c),quota:o=>o.cfg.local.setItem=()=>{throw Error('quota')}}))t(name,async o=>{
 const r=await ready(o);change(o);const saved=new Map(o.map);await a.rejects(o.m.confirm(r,true));a.deepEqual(o.map,saved)
});
t('two tabs',async o=>{const b={...o,m:P.merger(o.cfg)},r=await ready(b);await o.m.confirm(await ready(o),true);await a.rejects(b.m.confirm(r,true))});
