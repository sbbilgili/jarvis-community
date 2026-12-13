const {test}=require('node:test');
const a=require('node:assert/strict');
const C=require('../web/commands.js');

for (const [input,expected] of [
  ['Jarvis, görev ekle sunum hazırla.',{kind:'add',title:'sunum hazırla'}],
  ['Görev ekle:İŞ PLANI ✓',{kind:'add',title:'İŞ PLANI ✓'}],
  ['Jarvis add task Test A',{kind:'add',title:'Test A'}],
  ['Görev 2’yi tamamla',{kind:'done',id:2}],
  ['2. görevi tamamla',{kind:'done',id:2}],
  ['Görev iki adını Ölçü Çizimi olarak değiştir.',{kind:'rename',id:2,title:'Ölçü Çizimi'}],
  ['2. görevin adını Yeni proje olarak değiştir',{kind:'rename',id:2,title:'Yeni proje'}],
  ['Rename task one to English',{kind:'rename',id:1,title:'English'}],
  ['Görev 1 sil',{kind:'remove',id:1}],
  ['complete task 3',{kind:'done',id:3}],
  ['reopen task 2',{kind:'reopen',id:2}],
  ['Jarvis, bu ad değişikliğini onaylıyorum.',{kind:'confirm'}],
  ['İptal et!',{kind:'cancel'}],
  ['Cancel',{kind:'cancel'}],
  ['Görevlerimi göster',{kind:'list'}],
  ['What time is it?',{kind:'time'}],
  ['Bugün günlerden ne?',{kind:'date'}],
  ['On beş dakika sonra Su içmeyi hatırlat.',{kind:'remind',title:'Su içmeyi',seconds:900}],
  ['Remind me in 2 hours to Study',{kind:'remind',title:'Study',seconds:7200}],
  ['10 saniye sonra mola ver',{kind:'remind',seconds:10,title:'mola ver'}],
  ['onaylıyorum ama uygulama',{kind:'error',code:'unknown'}],
  ['onayla ve sil',{kind:'error',code:'unknown'}],
  ['yardım',{kind:'help'}],
]) test(input,()=>a.deepEqual(C.parse(input),expected));

const run=(s,cmd,now=1000)=>C.apply(s,C.preview(s,typeof cmd==='string'?C.parse(cmd):cmd),now);
const state=()=>run(C.initial(),'Add task Çalış').state;
test('Draft does not mutate state. A replay is rejected.',()=>{
  const s=state(),d=C.preview(s,C.parse('Complete task 1'));
  a.equal(s.tasks[0].done,false);
  const saved=C.apply(s,d);
  a.equal(saved.state.tasks[0].done,true);
  a.equal(C.apply(saved.state,d).code,'stale');
  a.equal(s.tasks[0].done,false);
});
test('Invalid and oversized commands fail safely',()=>{
  for (const bad of [null, undefined,'x'.repeat(301)])a.equal(C.parse(bad).code,'input');
  a.equal(C.preview(state(),{kind:'add',title:' '.repeat(8)}).code,'title');
  a.equal(C.preview(state(),{kind:'rename',id:1,title:'x'.repeat(101)}).code,'title');
  a.equal(C.preview(state(),{kind:'unknown'}).code,'unknown');
});
test('Names are unique after case folding',()=>{
  const s=state();a.equal(C.preview(s,C.parse('Add task ÇALIŞ')).code,'duplicate');
  a.equal(C.preview(s,C.parse('Görev 6 sil')).code,'missing');
});
test('Task number and status survive rename, reopen and delete',()=>{
  let s=run(state(),'complete task one').state;
  s=run(s,'rename task 1 to Sunum').state;
  a.deepEqual(s.tasks[0],{id:1,title:'Sunum',done:true});
  s=run(s,'1. görevi yeniden aç').state;a.equal(s.tasks[0].done,false);
  a.deepEqual(run(s,'delete task 1').state.tasks,[]);
});
test('Alarms have a bounded delay and a fixed due date after confirmation',()=>{
  const s=run(state(),'2 dakika sonra Mola ver').state;
  a.equal(s.reminders[0].at,121000);
  a.equal(run(s,{kind:'dismiss',id:2}).state.reminders.length,0);
  for(const seconds of [-1,0,NaN,604801,1.5])a.equal(C.preview(s,{kind:'remind',seconds,title:'OK'}).code,'duration');
});
test('Clearing needs a valid draft and never recycles numbers',()=>{
  const s=state();
  a.equal(C.apply(s,{kind:'clear'}).code,'stale');
  const next=run(s,{kind:'clear'}).state;
  a.equal(next.nextId,2);a.equal(next.tasks.length,0);
});
test('Reject broken state and repeated IDs',()=>{
  const s=state();s.tasks.push(s.tasks[0]);a.equal(C.valid(s),false);
  a.equal(C.preview(s,C.parse('add task work')).code,'invalid');
});
test('Reject a draft if another write happened first',()=>{
  const s=state();const pending=C.preview(s,C.parse('rename task 1 to report'));
  const other=run(s,'add task draw').state;
  a.equal(C.apply(other,pending).code,'stale');
});
for (const [input,expected] of [
  ['JARVİS, görev ekle Dönüş bileti al',{kind:'add',title:'Dönüş bileti al'}],
  ['Jarvis, bana beş dakika sonra mola vermeyi hatırlat.',{kind:'remind',seconds:300,title:'mola vermeyi'}],
  ['Görev 2’nin adını İkinci Prova olarak değiştir',{kind:'rename',id:2,title:'İkinci Prova'}],
  ["Görev 3'ün adını Çalışma notu olarak değiştir",{kind:'rename',id:3,title:'Çalışma notu'}],
  ['1. görevin adını Düzenle olarak değiştir',{kind:'rename',id:1,title:'Düzenle'}],
  ['Jarvis, görev #12’yi tamamla',{kind:'done',id:12}],
  ['Rename task #8 to New slides',{kind:'rename',id:8,title:'New slides'}],
  ['5 dakika sonra hatırlat',{kind:'error',code:'title'}],
  ['5 dakika sonra',{kind:'error',code:'title'}],
  ['Görev 1 adını değiştir',{kind:'error',code:'title'}],
  ['Görev 2 adını değiştirme',{kind:'error',code:'unknown'}],
  ['Görev 1 adını Rapor olarak değiştirme',{kind:'error',code:'unknown'}],
  ['Onaylamıyorum',{kind:'error',code:'unknown'}],
  ['Görev 2’yi silme',{kind:'error',code:'unknown'}],
  ['Tamamla veya sil',{kind:'error',code:'unknown'}],
  ['Remind me in 5 minutes to',{kind:'error',code:'title'}],
  ['Görev #3 kapat',{kind:'error',code:'unknown'}]
]) test('Command boundary / '+input,()=>a.deepEqual(C.parse(input),expected));
