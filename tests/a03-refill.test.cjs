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
const t=(name,fn)=>test('A03 refill '+name,async()=>fn(setup()));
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
const preview=v=>v.restore(p,pw,other,other,id);
async function restore(v){return v.confirm(await preview(v),true)}
t('exact pair history restart',async o=>{
 const v=open(o),ticket=await preview(v);a.deepEqual(o.map,cache);a.equal(ticket.edit.note,'edited');
 await v.confirm(ticket,true);
 for(const [key,value] of original)a.equal(o.map.get(key),value);
 a.equal(o.map.get(record),cache.get(record));await back(o);a.equal((await back(o)).note,'alpha');
});
t('rearchive no duplicate',async o=>{await restore(open(o));a.equal(await rotate(open(o)),id);a.deepEqual(o.map,cache)});
t('already restored',async o=>{await restore(open(o));const before=new Map(o.map);await a.rejects(preview(open(o)),/occupied/);a.deepEqual(o.map,before)});
for(const key of [src,dst])t('occupied '+key,async o=>{o.map.set(key,'different');await a.rejects(preview(open(o)),/occupied/);a.equal(o.map.get(key),'different')});
for(const key of [src,dst])t('interrupt '+key,async o=>{
 const set=o.cfg.local.setItem;
 o.cfg.local.setItem=(k,v)=>{if(k===key)throw Error('quota');set(k,v)};
 await a.rejects(restore(open(o)),/quota/);a.ok(!o.map.has(src));a.equal(o.map.get(record),cache.get(record));
 const writes=[];o.cfg.local.setItem=(k,v)=>{writes.push(k);set(k,v)};
 const v=open(o),r=await preview(v);a.equal(r.resume,key===src);await v.confirm(r,true);
 a.deepEqual(writes,key===src?[src]:[dst,src]);
});
t('lost acknowledgement',async o=>{const set=o.cfg.local.setItem;o.cfg.local.setItem=(key,v)=>{set(key,v);if(key===src)throw Error()};await a.rejects(restore(open(o)));await a.rejects(preview(open(o)),/occupied/);for(const key of [src,dst])a.equal(o.map.get(key),original.get(key))});
t('profile',o=>a.rejects(open(o).restore('work',pw,other,other,id)));
t('password',o=>a.rejects(open(o).restore(p,pw,pw,other,id)));
t('corrupt',async o=>{const r=JSON.parse(o.map.get(record));r.edit+='x';o.map.set(record,JSON.stringify(r));await a.rejects(preview(open(o)));a.ok(!o.map.has(src)&&!o.map.has(dst))});
t('race',async o=>{const v=open(o),r=await preview(v);await restore(open(o));await a.rejects(v.confirm(r,true));a.equal(o.map.get(src),original.get(src))});
for(const [name,change] of Object.entries({cancel:(o,v)=>v.cancel(),expiry:o=>o.state.time=60000,permission:o=>o.state.yes=false,archive:o=>o.map.delete(record),slot:o=>o.map.set(dst,'other'),main:o=>o.map.delete(k)}))t(name,async o=>{
 const v=open(o),r=await preview(v);change(o,v);const before=new Map(o.map);await a.rejects(v.confirm(r,true));a.deepEqual(o.map,before)
});
t('no consent',async o=>{const v=open(o);await a.rejects(v.confirm(await preview(v),false));a.deepEqual(o.map,cache)});
t('replay ticket',async o=>{const v=open(o),r=await preview(v);await v.confirm(r,true);await a.rejects(v.confirm(r,true))});
