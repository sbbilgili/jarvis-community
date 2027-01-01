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
const t=(name,fn)=>test('A03 triple '+name,async()=>fn(setup()));
async function merged(o){await o.m.confirm(await o.ready(),true)}
t('third',async o=>a.equal((await o.ready()).note,'gamma'));
t('password',o=>a.rejects(o.m.compare(p,pw,other,pw)));
t('third stale',async o=>{const r=await o.ready();o.map.delete(d);await a.rejects(o.m.confirm(r,true));a.equal(o.map.get(k),cache.get(k))});
t('no undo',o=>a.rejects(o.m.undo(p,pw)));
t('undo once',async o=>{await merged(o);const r=await o.m.undo(p,pw);a.deepEqual(r,row('alpha'));await o.m.confirm(r,true);await a.rejects(o.m.undo(p,pw));for(const n of [c,d])a.equal(o.map.get(n),cache.get(n))});
for(const field of ['note','task','text'])t('later '+field,async o=>{
 await merged(o);const main=(await o.pair()).main;
 await o.s.confirm(await o.s.preview(p,'load',pw),true);
 await o.s.confirm(await o.s.preview(p,'save',pw,{...main,[field]:'later'}),true);
 const m=P.merger(o.cfg);await m.confirm(await m.undo(p,pw),true);
 a.deepEqual((await o.pair()).main,{...row('alpha'),[field]:'later'});
});
for(const [key,fn] of Object.entries({cancel:o=>o.m.cancel(),expired:o=>o.state.time=61000,permission:o=>o.state.yes=false,deleted:o=>o.map.delete(k),changed:o=>o.map.set(d,'new'),quota:o=>o.cfg.local.setItem=()=>{throw Error()}}))t(key,async o=>{
 await merged(o);const r=await o.m.undo(p,pw);fn(o);const before=new Map(o.map);await a.rejects(o.m.confirm(r,true));a.deepEqual(o.map,before)
});
