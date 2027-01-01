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
test.before(async()=>{
 const {s,map}=setup();
 for(const [name,branch] of [['alpha',false],['beta',true],['gamma','third']])await s.confirm(await s.preview(p,'save',branch?other:pw,row(name),branch),true);
 for(const entry of map)cache.set(...entry);
});
const t=(name,fn)=>test('A03 vault '+name,async()=>fn(setup()));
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
t('reuse restart two histories',async o=>{
 await twice(o);await link(o);const before=new Map(o.map),v=open(o);
 const id=await rotate(v);
 for(const key of [k,c,d])a.equal(o.map.get(key),before.get(key));
 a.ok(!o.map.has(src)&&!o.map.has(dst));
 a.ok(!JSON.stringify([...o.map]).includes('edited'));
 await link(o);const next=await rotate(open(o));a.notEqual(id,next);
 const restart=open(o);a.deepEqual(restart.list(p),[id,next]);
 a.equal((await restart.preview(p,pw,other,other,id)).edit.note,'edited');
 await back(o);a.equal((await back(o)).note,'alpha');
});
for(const [n,fn] of Object.entries({
 cancel:(o,v)=>v.cancel(),expiry:o=>o.state.time=60000,permission:o=>o.state.yes=false,quota:o=>o.cfg.local.setItem=()=>{throw Error('quota')},changed:o=>o.map.set(src,'new'),removed:o=>o.map.delete(dst),main:o=>o.map.delete(k),otherSlot:o=>o.map.set(c,'different')
}))t(n,async o=>{await link(o);const v=open(o),r=await review(v);fn(o,v);const before=new Map(o.map);await a.rejects(v.confirm(r,true));a.deepEqual(o.map,before)});
t('bad readback',async o=>{await link(o);const before=new Map(o.map);o.cfg.local.setItem=k=>o.map.set(k,'broken');await a.rejects(rotate(open(o)));for(const key of [src,dst])a.equal(o.map.get(key),before.get(key))});
for(const key of [dst,src])t('interrupt '+key,async o=>{await link(o);const remove=o.cfg.local.removeItem;o.cfg.local.removeItem=k=>{if(k===key)throw Error('stop');remove(k)};await a.rejects(rotate(open(o)));a.ok(o.map.has(src));o.cfg.local.removeItem=remove;await rotate(open(o));a.equal(open(o).list(p).length,1);a.ok(!o.map.has(src)&&!o.map.has(dst))});
t('race',async o=>{await link(o);const v=open(o),r=await review(v);await rotate(open(o));await a.rejects(v.confirm(r,true));a.equal(v.list(p).length,1)});
t('wrong password',async o=>{await link(o);await a.rejects(open(o).preview(p,pw,pw,other))});
t('profile',async o=>{await link(o);const id=await rotate(open(o));await a.rejects(open(o).preview('work',pw,other,other,id))});
t('different IDs',async o=>{const otherPair=setup();await link(o);await link(otherPair);o.map.set(dst,otherPair.map.get(dst));await a.rejects(review(open(o)),/mismatch/)});
t('no edited copy',async o=>{await send(o);await a.rejects(rotate(open(o)));a.ok(o.map.has(src))});
t('explicit consent',async o=>{await link(o);const v=open(o);await a.rejects(v.confirm(await review(v),false));a.ok(o.map.has(dst))});
