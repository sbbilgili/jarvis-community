'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const S=require('../web/schedule.js'),C=require('../web/commands.js'),K=require('../web/calendar.js');
const B=require('../web/backup.js'),R=require('../web/recurrence.js'),W=require('../web/work.js');
const today='2028-01-31';
const parse=(text,day=today)=>S.parse(text,day);
const instant=Date.parse(today+'T09:00:00');
const plan=(phrase,state=C.initial(),now=instant)=>{
  const draft=S.parse(phrase,W.day(new Date(now)));
  return R.plan(state,{...draft,frequency:draft.frequency==='once'?'daily':draft.frequency,project:'Studio'},{now});
};
test('A single Turkish request preserves original title offsets, accents and punctuation',()=>{
  const expected={start:'2028-02-01',end:'2028-02-01',weekdays:[],title:'İş, Ölçüm & Çizim!',time:'09:05',frequency:'once'};
  for(const text of ['Jarvis, YARIN saat 9.05’te İş, Ölçüm & Çizim!','Tomorrow at 9:05 AM İş, Ölçüm & Çizim!',
    'yarın 09:05 İş, Ölçüm & Çizim!','1 ŞUBAT 2028 09:05 İş, Ölçüm & Çizim!'])
    assert.deepEqual(parse(text),expected);
});
test('Today and tomorrow resolve to local dates across year, leap and century boundaries',()=>{
  assert.equal(parse('Bugün Test').start,today);
  for(const [base,next] of [['2028-02-28','2028-02-29'],['2028-02-29','2028-03-01'],
    ['2100-02-28','2100-03-01'],['2027-12-31','2028-01-01']]){
    assert.equal(parse('Tomorrow Ship',base).end,next);
  }
  assert.throws(()=>parse('tomorrow abc','9999-12-31'),/range/);
  assert.throws(()=>parse('Today abc','invalid'),/date/);
});
test('Only real dates with explicit years are accepted. Past dates and ambiguous formats fail',()=>{
  for(const date of ['29.2.2028','29.02.2028','29 February 2028','2028-02-29','29 Şubat 2028'])
    assert.equal(parse(date+' Test').start,'2028-02-29');
  for(const date of ['31.04.2028','2029-02-29','30 Ocak 2028','03/04/2028','2 Şubat','03-04-2028'])
    assert.throws(()=>parse(date+' Sunum'),/date|syntax/);
});
test('Standalone weekdays use the nearest matching day including today in both languages',()=>{
  const tr=['Pazartesi','Salı','ÇARŞAMBA','Perşembe','Cuma','Cumartesi','Pazar'];
  const en=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
  for(let i=0;i<7;i++)for(let j=0;j<7;j++){
    const day=K.shift(today,i),target=K.shift(day,(j-i+7)%7);
    for(const word of [tr[j],en[j]]){
      const d=parse(word+' Test',day);
      assert.equal(d.start,target);assert.equal(d.end,target);assert.equal(d.frequency,'once');
    }
  }
});
test('Multiple weekdays keep their exact set with commas, Turkish conjunctions and Oxford commas',()=>{
  const ref=parse('Her pazartesi, çarşamba ve cuma saat 16:00 Rapor');
  assert.deepEqual(ref.weekdays,[1,3,5]);assert.equal(ref.end,'2028-02-13');
  assert.deepEqual(ref,parse('Every Monday, Wednesday, and Friday at 4pm Rapor'));
  assert.deepEqual(ref,parse('HER PAZARTESI,CARSAMBA,CUMA 16:00 Rapor'));
  assert.deepEqual(parse('her hafta içi Test').weekdays,[1,2,3,4,5]);
  assert.deepEqual(parse('every weekday Test').weekdays,[1,2,3,4,5]);
  assert.deepEqual(parse('her hafta sonu Test').weekdays,[6,7]);
  assert.deepEqual(parse('every weekend Test').weekdays,[6,7]);
  assert.throws(()=>ref.weekdays.push(7),TypeError);
  assert.throws(()=>{ref.title='overwrite'},TypeError);
});
test('Clock forms round-trip midnight, noon, 24-hour notation and Turkish suffixes',()=>{
  for(const [w,time] of [['at 12 am','00:00'],['12pm','12:00'],["saat 9'da",'09:00'],
    ['saat 23.59','23:59'],['at 1:20PM','13:20'],['at 15','15:00'],['00:00','00:00']])
    assert.equal(parse('Yarın '+w+' toplantı').time,time);
  for(const w of ['saat 24:00','at 12:60','at noon','at 23 pm','09:0','at 4:20pm pm','at 0am','saat 08:30-09:30'])
    assert.throws(()=>parse('Tomorrow '+w+' Test'),/time/);
});
test('Default horizons yield seven daily tasks, two weeks or three anchored monthly dates',()=>{
  assert.equal(plan('Every day Review').rows.length,7);
  assert.equal(plan('Her pazartesi ve cuma Proje').rows.length,4);
  assert.deepEqual(plan('Her ay Ay sonu kontrolü').rows.map(r=>r.due),['2028-01-31','2028-02-29','2028-03-31']);
  assert.equal(parse('Every month Bills','2028-12-31').end,'2029-02-28');
  assert.throws(()=>parse('Her ay Rapor','9999-11-01'),/range/);
});
test('Explicit periods have the same inclusive boundaries and never silently exceed limits',()=>{
  assert.deepEqual(parse('4 hafta boyunca her cuma Review'),parse('Every Friday Review for 4 weeks'));
  assert.equal(plan('For 28 days every day Review').rows.length,28);
  assert.equal(plan('1 gün boyunca her gün Rapor').rows.length,1);
  for(const text of ['29 gün boyunca her gün Rapor','Every day Review for 0 days','5 hafta boyunca her cuma Rapor',
    'Tomorrow Work for 2 weeks','Every month Plan for 7 days','For 2 weeks every day Run for 1 week','Every day Report for two weeks'])
    assert.throws(()=>parse(text),/duration/);
});
test('Reject repeated or conflicting days and clocks, missing pieces and unsupported phrases',()=>{
  for(const text of ['Her salı ve salı Rapor','Every Monday and Work','Every Monday through Friday Test',
    'Her pazartesi veya salı Rapor','Today tomorrow Test','Yarın saat 12:00 13:00 Rapor','Tomorrow Test at 15:30',
    'Today 09:30 and 11:00 Review','Yarın saat 10:00 Rapor ve cuma Sunum','Yarın 2028-03-12 test',
    'Every Monday except Tuesday Review','Her gün saat 10:00','Jarvis,','onayla','delete task 3','Yarın !!!'])
    assert.throws(()=>parse(text),/title|syntax|days|ambiguous/);
});
test('Control characters, direction overrides, multiple lines and oversized requests are refused',()=>{
  for(const value of [null,{},undefined,'Yarın A\nB','Yarın Rapor\u202ex','Tomorrow a\u0000b','x'.repeat(241)])
    assert.throws(()=>parse(value),/input/);
  assert.equal(parse('Bugün '+'A'.repeat(87)).title.length,87);
  assert.throws(()=>parse('Bugün '+'A'.repeat(88)),/title/);
});
test('A phrase only drafts. The shared planner checks duplicates, expired reminders and concurrent edits',()=>{
  const s=C.initial(),d=plan('Bugün saat 8:00 Teklif',s);
  assert.equal(d.elapsed,1);assert.equal(d.count,0);assert.deepEqual(s,C.initial());
  assert.throws(()=>d.apply({...s,revision:1},instant),/stale/);
  const next=d.apply(s,instant);
  assert.equal(next.tasks.length,1);assert.equal(next.reminders.length,0);
  assert.equal(plan('Today at 8:00 Teklif',next).rows.length,0);
  const alarm=plan('Tomorrow at 9:00 Call',next);
  assert.equal(alarm.count,1);
  assert.throws(()=>alarm.apply(next,instant+86400000),/stale/);
});
test('Calendar, v3 backup and earlier task grammar stay consistent after a scheduled approval',()=>{
  const s=C.initial(),p=plan('Her pazartesi ve cuma saat 10:00 Deneme',s),next=p.apply(s,instant);
  assert.equal(K.agenda(next,today).today.length,1);
  assert.equal(next.reminders.length,4);
  const file=B.encode(next,instant,'work');
  const restored=B.preview(s,file,'work').apply(s);
  assert.equal(B.encode(restored,instant,'work'),file);
  assert.deepEqual(C.parse('Görev ekle Yarın kontrol'),{kind:'add',title:'Yarın kontrol'});
  assert.deepEqual(C.parse('Tomorrow at 10:00 Review'),{kind:'error',code:'unknown'});
});
test('Schedule demo shares the board and runs offline without storage, network or microphone',async()=>{
  const {buildSchedule,buildWork}=await import('../checks/build-pilot.mjs');
  const html=await buildSchedule();
  assert.equal(html.replace('<body data-demo="schedule">','<body>'),await buildWork());
  const {Script}=require('node:vm');
  for(const [,source] of html.matchAll(/<script>([\s\S]*?)<\/script>/g))new Script(source);
  assert.match(html,/connect-src 'none'/);
  assert.doesNotMatch(html,/sessionStorage|localStorage|fetch\(|getUserMedia|innerHTML|requestPermission|<script src=/);
});
