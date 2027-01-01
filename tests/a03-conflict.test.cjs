const test=require('node:test'),a=require('node:assert/strict'),P=require('../web/persistent'),crypto=require('node:crypto').webcrypto;
const profile='personal',pw='demo-draft-279',key='jarvis.lab.draft.v1.personal',row={task:'secret task',note:'bir\niki',at:'',rem:'',text:'test'};
const t=(name,fn)=>test('A03 conflict '+name,async()=>{
 let now=0,ok=true;const map=new Map(),local={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
 const make=()=>P.create({crypto,local,liveKey:p=>'list.'+p,locks:{request:(k,f)=>f()},fresh:()=>ok,clock:()=>now});
 const s=make(),preview=(action='save',pass=pw)=>s.preview(profile,action,pass,row),commit=async(action)=>s.confirm(await preview(action),true);
 await fn({map,s,make,preview,commit,local,expire:()=>now=60000,revoke:()=>ok=false});
});
const copy=key+'.conflict',list='list.personal',plan=(s,action='save',note='edit',branch=false)=>s.preview(profile,action,pw,{...row,note},branch);
const run=async(s,...args)=>s.confirm(await plan(s,...args),true);
async function pair(e){await e.commit();const q=e.make();await run(q,'load');return q}
for(const action of ['save','delete']){
 t(action+' after opening',async e=>{
  const q=await pair(e);await run(e.s,action);const old=e.map.get(key);
  const r=await plan(q);a.equal(r.reason,action==='save'?'changed':'deleted');await q.confirm(r,true);
  a.equal(e.map.get(key),old);a.deepEqual(await run(e.make(),'load','',true),{...row,note:'edit'});
 });
 t(action+' after preview',async e=>{const q=await pair(e),r=await plan(q);await run(e.s,action);await a.rejects(q.confirm(r,true));a.ok(!e.map.has(copy))});
 t(action+' stale delete',async e=>{const q=await pair(e);await run(e.s,action);await a.rejects(plan(q,'delete'),/stale-delete/)});
}
t('live changed',async e=>{e.s.observe(profile);e.map.set(list,'new');const r=await plan(e.s);a.equal(r.reason,'live');await e.s.confirm(r,true);a.equal(e.map.get(list),'new');a.ok(!e.map.has(key))});
t('live after preview',async e=>{const r=await plan(e.s);e.map.set(list,'new');await a.rejects(e.s.confirm(r,true));a.ok(!e.map.has(key))});
t('simultaneous first write',async e=>{const q=e.make();q.observe(profile);await e.commit();a.equal((await plan(q)).reason,'changed')});
t('occupied copy',async e=>{await run(e.s,'save','one',true);const old=e.map.get(copy);await a.rejects(plan(e.s,'save','two',true),/occupied/);a.equal(e.map.get(copy),old)});
t('encrypted branch scope',async e=>{await run(e.s,'save','hidden',true);a.ok(!e.map.get(copy).includes('hidden'));e.map.set(key,e.map.get(copy));await a.rejects(run(e.s,'load'))});
t('copy deletion leaves primary',async e=>{await e.commit();const old=e.map.get(key);await run(e.s,'save','two',true);await run(e.s,'delete','',true);a.equal(e.map.get(key),old);a.ok(!e.map.has(copy))});
t('cancellation',async e=>{const r=await plan(e.s,'save','X',true);e.s.cancel();await a.rejects(e.s.confirm(r,true));a.equal(e.map.size,0)});
t('quota',async e=>{await e.commit();const before=new Map(e.map);e.local.setItem=()=>{throw Error('quota')};await a.rejects(run(e.s,'save','two',true));a.deepEqual(e.map,before)});
t('unloaded main',async e=>{await e.commit();a.equal((await plan(e.make())).reason,'unloaded')});
t('frozen decision',async e=>{a.ok(Object.isFrozen(await plan(e.s)))});
t('replaced copy blocks stale deletion',async e=>{await run(e.s,'save','one',true);const q=e.make();await run(q,'load','',true);await run(e.s,'delete','',true);await run(e.s,'save','two',true);await a.rejects(plan(q,'delete','',true),/stale-delete/)});
t('no touches outside draft',async e=>{e.map.set('archive','a');e.map.set('seen','b');await run(e.s,'save','one',true);a.equal(e.map.get('archive'),'a');a.equal(e.map.get('seen'),'b')});
