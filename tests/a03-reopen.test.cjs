const V=require('../web/versions.js'),a=require('node:assert/strict'),test=require('node:test');
const check=(name,fn)=>test('A03 reopen '+name,fn);
const k=V.key('personal'),w=V.key('work'),yes=()=>true,read=r=>r.raw?1:0;
function setup(){
 const map=new Map([[k,'m3.example'],[k+'.seen','["example"]'],[w,'m2.v1.test']]);
 map.set(V.slot,JSON.stringify({schema:1,active:274,previous:276,backup:[]}));map.set(k,'m2.v1.example');let now=0,enabled=true,writes=0;
 const local={getItem:key=>map.get(key)??null,setItem(key,v){writes++;map.set(key,v)}};
 const locks={request:async(name,fn)=>fn()};
 const open=()=>V.create({local,locks,latest:277,fresh:()=>enabled,clock:()=>now});
 return {map,local,locks,open,s:open(),time:v=>now=v,disable:()=>enabled=false,count:()=>writes};
}
const ticket=s=>s.preview(274,read,true);
check('two profiles no archive rotation',async()=>{
 const e=setup(),before=new Map(e.map),r=await ticket(e.s);a.equal(r.items.length,2);a.equal(await e.s.commit(r,true,yes),274);a.deepEqual(e.map,before);a.equal(e.count(),0);
});
for(const key of [k,w,k+'.seen',w+'.seen',V.slot])check('invalidate '+key,async()=>{
 const e=setup(),r=await ticket(e.s);e.map.set(key,'changed');await a.rejects(e.s.commit(r,true,yes));a.equal(e.count(),0);
});
for(const op of ['cancel','expire','revoke','deny','removed'])check(op,async()=>{
 const e=setup(),r=await ticket(e.s);
 if(op==='cancel')e.s.cancel();if(op==='expire')e.time(60000);if(op==='revoke')e.disable();
 await a.rejects(e.s.commit(r,op!=='deny',()=>op!=='removed'));a.equal(e.count(),0);
});
check('no silent switch',async()=>{const e=setup();await a.rejects(e.s.preview(277,read,true));await a.rejects(e.s.preview(274,read));a.equal(e.count(),0)});
check('second profile rejects',async()=>{const e=setup();await a.rejects(e.s.preview(274,r=>{if(r.profile==='work')throw Error('locked');return 1},true));a.equal(e.count(),0)});
check('quota cannot rotate backup',async()=>{const e=setup(),before=new Map(e.map);e.local.setItem=()=>{throw Error('quota')};await a.rejects(e.s.commit(await e.s.preview(277,read),true,yes),/quota/);a.deepEqual(e.map,before)});
check('two tabs one switches',async()=>{const e=setup(),q=e.open(),r=await ticket(e.s);await q.commit(await q.preview(277,read),true,yes);await a.rejects(e.s.commit(r,true,yes));a.equal(e.count(),1)});
check('no replay',async()=>{const e=setup(),r=await ticket(e.s);await e.s.commit(r,true,yes);await a.rejects(e.s.commit(r,true,yes));a.equal(e.count(),0)});
