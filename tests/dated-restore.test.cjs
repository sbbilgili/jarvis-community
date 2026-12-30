const test=require('node:test'),a=require('node:assert/strict');
const L=require('../web/dated-lab.js'),C=require('../web/commands.js');
const old=key=>({key,source:'old'}),recent=key=>({key,source:'recent'});
const choices=[old('plan'),recent('meeting'),recent('map'),recent('report'),old('call')];
test('dated snapshots compare to local edits without implicit selection',()=>{
 const r=L.initial(),s=L.session(),t=L.compare(r);
 a.equal(t.filter(x=>x.status==='deleted').length,3);a.equal(t.filter(x=>x.status==='conflict').length,2);
 a.match(t[0].current,/Güney.*Tamamlandı/);a.match(t[0].old,/Kuzey/);a.match(t[0].recent,/Batı/);
 for(const c of [[],[old('local')],[old('report')],[old('map'),recent('map')],[recent('bad')],[{key:'map',source:'invalid'}]])a.equal(s.preview(r,c),null);
 a.deepEqual(r,L.initial());
});
for(const key of ['map','report','call'])test('explicit separate approval for '+key,()=>{
 const s=L.session(),r=L.initial();
 for(const [confirm,extra] of [[true,false],[false,true],[true,'yes'],[1,true]]){
   const p=s.preview(r,[recent(key)]);a.ok(p.deleted);
   a.equal(s.commit(r,p.ticket,confirm,extra),null);a.equal(s.commit(r,p.ticket,true,true),null);
 }
 a.deepEqual(r,L.initial());
});
test('older task stays a separate copy with its own note and open status',()=>{
 const s=L.session(),r=L.initial(),p=s.preview(r,[old('plan')]);
 a.ok(!p.deleted);const n=s.commit(r,p.ticket,true);
 a.match(n.state.tasks.at(-1).title,/15 Ara/);a.equal(n.state.tasks.at(-1).done,false);
 a.equal(n.state.workNotes.at(-1).id,n.state.tasks.at(-1).id);a.equal(n.state.workNotes.at(-1).text,'Kuzey kapısı');
 a.deepEqual(n.state.tasks.slice(0,2),r.state.tasks);a.deepEqual(n.state.reminders,r.state.reminders);
});
test('cancel, reselect or new session invalidates stale approval',()=>{
 const r=L.initial(),s=L.session(),x=s.preview(r,[old('map')]);
 s.cancel();a.equal(s.commit(r,x.ticket,true,true),null);
 const y=s.preview(r,[old('map')]),z=s.preview(r,[recent('map')]);
 a.equal(s.commit(r,y.ticket,true,true),null);
 a.equal(L.session().commit(r,z.ticket,true,true),null);
 const n=s.commit(r,z.ticket,true,true);a.equal(n.state.workNotes.at(-1).text,'Ölçek 1/1000');
 a.equal(s.commit(n,z.ticket,true,true),null);a.equal(s.preview(n,[old('map')]),null);
});
test('concurrent edit blocks the whole batch even without a revision bump',()=>{
 const r=L.initial(),s=L.session(),p=s.preview(r,choices);
 r.state.workNotes[0].text='Son düzenleme';a.equal(s.commit(r,p.ticket,true,true),null);
 a.equal(r.writes,0);a.equal(r.state.workNotes[0].text,'Son düzenleme');
});
test('competing preview cannot replay a committed batch',()=>{
 const x=L.session(),y=L.session(),r=L.initial(),p=x.preview(r,choices),q=y.preview(r,choices);
 const n=x.commit(r,p.ticket,true,true);a.equal(y.commit(n,q.ticket,true,true),null);a.equal(n.writes,1);
});
for(let mask=1;mask<32;mask++)test('selection subset '+mask,()=>{
 const r=L.initial(),s=L.session(),picked=choices.filter((_,i)=>mask&(1<<i)),p=s.preview(r,picked);
 a.deepEqual(r,L.initial());a.equal(p.lines.length,picked.length);
 const n=s.commit(r,p.ticket,true,p.deleted);
 a.ok(C.valid(n.state));a.equal(n.writes,1);
 for(const key of ['tasks','workNotes','reminders'])a.deepEqual(n.state[key].slice(0,r.state[key].length),r.state[key]);
 a.equal(n.state.nextId,r.state.nextId+picked.length);
 for(const c of choices){
   const selected=picked.includes(c);a.equal(!!n.used[c.key],selected);
   if(selected){
     const id=n.used[c.key].id;
     if(['meeting','call'].includes(c.key)){
       const alarm=n.state.reminders.find(x=>x.id===id);
       a.equal(new Date(alarm.at).getUTCHours(),c.key==='meeting'?9:10);
     }else{
       a.ok(n.state.tasks.some(t=>t.id===id));a.ok(n.state.workNotes.some(t=>t.id===id));
     }
   }
 }
 a.equal(L.session().preview(JSON.parse(JSON.stringify(n)),picked),null);
});
