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
const t=(name,fn)=>test('A03 chain '+name,async()=>fn(setup()));
async function merged(o){await o.m.confirm(await o.ready(),true)}
async function twice(o){
 await merged(o);await o.m.confirm(await o.m.preview(await o.pair(),{...picks,note:'copy',task:'third'}),true);
}
async function back(o){const m=P.merger(o.cfg);await m.confirm(await m.undo(p,pw),true);return (await o.pair()).main}
async function edit(o,changes){
 const s=P.create(o.cfg),v=await s.confirm(await s.preview(p,'load',pw),true);
 await s.confirm(await s.preview(p,'save',pw,{...v,...changes}),true);
}
t('two stages',async o=>{await twice(o);a.equal((await back(o)).note,'gamma');a.deepEqual(await back(o),row('alpha'));await a.rejects(o.m.undo(p,pw))});
for(const key of ['note','task','text','at'])t('later '+key,async o=>{await twice(o);const v=key==='at'?{at:'2035-01-01T10:00',rem:'later'}:{[key]:'later'};await edit(o,v);await back(o);a.deepEqual(await back(o),{...row('alpha'),...v})});
t('edit and revert',async o=>{await twice(o);await edit(o,{note:'later'});await edit(o,{note:'beta'});await back(o);a.equal((await back(o)).note,'beta')});
t('legacy snapshot',async o=>{await merged(o);await edit(o,{text:'legacy'});a.equal((await back(o)).text,'legacy')});
t('large',async o=>{await edit(o,{text:'a'.repeat(1000),note:'b'.repeat(500)});await twice(o);await back(o);a.equal((await back(o)).text.length,1000)});
for(const key of [d,k,c])t('remove '+key,async o=>{await twice(o);const v=await o.m.undo(p,pw);o.map.delete(key);const saved=new Map(o.map);await a.rejects(o.m.confirm(v,true));a.deepEqual(o.map,saved)});
t('race',async o=>{await twice(o);const a2=P.merger(o.cfg),r=await a2.undo(p,pw);await back(o);await a.rejects(a2.confirm(r,true));a.equal((await back(o)).note,'alpha')});
