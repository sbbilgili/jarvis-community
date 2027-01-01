const test=require('node:test'),a=require('node:assert/strict');
const T=require('../web/transfer.js'),{webcrypto:crypto}=require('node:crypto');
const password='example-only-269';
function setup(){
 const map=new Map(),ops=[];let now=1000,active=true;
 const local={getItem:k=>map.get(k)??null,setItem(k,v){ops.push(k);map.set(k,v)},removeItem:k=>map.delete(k)};
 const locks={request:async(k,options,fn)=>(fn||options)()};
 const open=(profile='personal',extra={})=>T.create({profile,local,locks,crypto,clock:()=>now,fresh:()=>active,...extra});
 return {map,ops,open,local,advance:t=>now=t,revoke:()=>active=false};
}
const data={task:'Survey',note:'Sample note',reminder:'Review',at:9000};
for(const field of ['task','note','reminder'])for(const side of ['question','answer']){
 test('C03 transfer only '+side+' into '+field,()=>{
  const turn={question:'Q',answer:'A'},copy=T.fromTurn(turn,side,field,data);
  a.deepEqual(copy,{...data,[field]:turn[side]});a.notEqual(copy,data);
 });
}
test('C03 transfer unsafe fields and roles denied',()=>{
 for(const key of ['__proto__','scope','at'])a.throws(()=>T.fromTurn({question:'a'},'question',key,{}));
 a.throws(()=>T.fromTurn({role:'test'},'role','note',data));
});
test('C03 transfer requires exact ticket, explicit approval and nonexpired time',async()=>{
 const {open,advance,ops}=setup(),s=open();
 const first=s.preview('save',data);await a.rejects(s.confirm({...first},true,password));
 await a.rejects(s.confirm(first,1,password));await a.rejects(s.confirm(first,true,password));
 const next=s.preview('save',data);advance(9000);await a.rejects(s.confirm(next,true,password));a.equal(ops.length,0);
});
test('C03 transfer cancel, revocation and close block stale writes',async()=>{
 const {open,revoke,ops}=setup(),s=open();const t=s.preview('save',data);s.cancel();
 await a.rejects(s.confirm(t,true,password));const v=s.preview('save',data);revoke();
 await a.rejects(s.confirm(v,true,password));s.close();a.throws(()=>s.preview('save',data));a.equal(ops.length,0);
});
test('C03 transfer rejects invalid deadline, missing title and empty drafts',()=>{
 const s=setup().open();
 for(const at of [null,1000,NaN,Infinity,1e18])a.throws(()=>s.preview('save',{...data,at}));
 a.throws(()=>s.preview('save',{...data,reminder:''}));a.throws(()=>s.preview('save',{task:'',note:'',reminder:'',at:null}));
});
test('C03 transfer lock unavailable and wrong password format fail closed',async()=>{
 const {open,ops}=setup();for(const s of [open('personal',{locks:null}),open()])await a.rejects(s.confirm(s.preview('save',data),true,'x'));
 a.equal(ops.length,0);
});
test('C03 transfer two tabs, encrypted readback, one alarm, correction and forget',async()=>{
 const {open,advance,map,ops}=setup(),s=open(),p=open(),w=open('work');
 const t=s.preview('save',data),u=p.preview('save',data);
 const result=await Promise.allSettled([s.confirm(t,true,password),p.confirm(u,true,password),s.confirm(t,true,password)]);
 a.equal(result.filter(v=>v.status==='fulfilled').length,1);a.equal(ops.length,1);
 a.ok(!map.get(s.key).includes(data.task));a.equal(w.exists(),false);
 const r=open();await a.rejects(r.recall(password+'?'));a.deepEqual(await r.recall(password),data);
 a.deepEqual(await p.recall(password),data);advance(8999);a.equal(await p.due(),null);
 advance(9000);a.equal((await Promise.all([r.due(),p.due()])).filter(Boolean).length,1);
 const again=open();await again.recall(password);a.equal(await again.due(),null);
 const revised={...data,task:'New',at:10000};
 const old=p.preview('forget');await r.confirm(r.preview('save',revised),true,password);
 await a.rejects(p.confirm(old,true,password));advance(10000);a.equal(await p.due(),null);
 a.equal(await r.due(),'Review');await r.confirm(r.preview('forget'),true,password);
 a.equal(map.size,0);
});
test('C03 transfer storage failure after commit never retries',async()=>{
 const {open,local,ops}=setup(),put=local.setItem;local.setItem=(k,v)=>{put(k,v);throw Error('lost acknowledgement')};
 const s=open(),t=s.preview('save',data);await a.rejects(s.confirm(t,true,password));await a.rejects(s.confirm(t,true,password));
 a.equal(ops.length,1);a.deepEqual(await open().recall(password),data);
});
test('C03 transfer task, note and reminder can each stand alone',async()=>{
 for(const field of ['task','note','reminder']){
  const {open}=setup(),s=open(),d={task:'',note:'',reminder:'',at:field==='reminder'?9000:null,[field]:data[field]};
  a.deepEqual(await s.confirm(s.preview('save',d),true,password),d);
 }
});
