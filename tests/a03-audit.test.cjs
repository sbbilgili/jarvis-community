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
const t=(name,fn)=>test('A03 audit '+name,async()=>fn(setup()));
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
const scan=o=>open(o).audit(p,pw,other,other);
const change=(o,fields)=>o.map.set(record,JSON.stringify({...JSON.parse(o.map.get(record)),...fields}));
t('read only and two undo points',async o=>{
 const before=new Map(o.map);
 o.cfg.local.setItem=o.cfg.local.removeItem=()=>a.fail('write');
 a.deepEqual(await scan(o),[{id,index:1,status:'ok'}]);a.deepEqual(o.map,before);
 const next=setup();await scan(next);await back(next);a.equal((await back(next)).note,'alpha');
});
t('empty',async o=>{o.map.delete(record);a.deepEqual(await scan(o),[])});
t('scope',async o=>{o.state.yes=false;await a.rejects(scan(o))});
t('wrong main',async o=>a.rejects(open(o).audit(p,other,other,other)));
t('wrong edit password',async o=>a.equal((await open(o).audit(p,pw,pw,other))[0].status,'unverified'));
t('wrong source password',async o=>a.equal((await open(o).audit(p,pw,other,pw))[0].status,'unverified'));
for(const [label,fields,status] of [
 ['source',{source:null},'missing'],['edit',{edit:''},'missing'],['profile',{profile:'work'},'broken'],
 ['format',{version:2},'broken'],['link',{id:'x'},'broken'],['invalid encoding',{source:'v1.??'},'broken']
])t(label,async o=>{change(o,fields);a.equal((await scan(o))[0].status,status)});
t('other profile excluded',async o=>{o.map.set(record.replace('personal','work'),'bad');a.equal((await scan(o)).length,1)});
t('mixed and duplicate before original',async o=>{
 const root=base+'.archive.';
 o.map.set(root+'!',o.map.get(record));o.map.set(root+'?','{');o.map.set(root+'@','');
 const before=new Map(o.map),rows=await scan(o);
 a.equal(rows[0].duplicateOf,rows.find(r=>r.status==='ok').index);a.equal(rows.filter(r=>r.status==='broken').length,2);a.equal(rows.filter(r=>r.status==='missing').length,1);a.deepEqual(o.map,before);
});
t('tampered ciphertext',async o=>{
 const s=JSON.parse(o.map.get(record)).edit;
 change(o,{edit:s.slice(0,50)+(s[50]==='A'?'B':'A')+s.slice(51)});
 a.equal((await scan(o))[0].status,'unverified');
});
for(const [label,action] of [
 ['timeout',o=>o.state.time=60000],['revocation',o=>o.state.yes=false],
 ['tab removal',o=>o.map.delete(record)],['tab addition',o=>o.map.set(record+'x','bad')],
 ['cancel',(o,v)=>v.cancel()]
])t(label,async o=>{const v=open(o),pending=v.audit(p,pw,other,other);action(o,v);await a.rejects(pending)});
t('partial bridge match',async o=>{
 o.map.set(dst,JSON.parse(o.map.get(record)).edit);
 a.equal((await scan(o))[0].resume,true);
 o.map.set(dst,'unrelated');
 a.equal((await scan(o))[0].resume,undefined);
});
