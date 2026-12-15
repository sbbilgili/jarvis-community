const {test}=require('node:test');
const a=require('node:assert/strict');
const C=require('../web/commands.js'),W=require('../web/work.js'),H=require('../web/task-history.js');
const R=require('../web/project-report.js'),B=require('../web/backup.js');
const day='2028-02-29';
const item=(id,project,status='todo',due='')=>({id,title:'Task '+id,done:status==='done',work:{project,due,started:status==='doing'}});
const state=tasks=>({revision:3,nextId:tasks.length+1,tasks,reminders:[]});
const sample=()=>state([item(1,'Şehir','done','2028-01-01'),item(2,'SEHIR','doing','2028-02-28'),
  item(3,'Şehir','todo',day),item(4,'Proje B','done'),item(5,'Proje B','done'),
  item(6,'','doing','2028-03-01'),{id:7,title:'Legacy task',done:false}]);

test('Totals use the actual number of tasks, with no project averaging or rounding of intermediate results',()=>{
  const s=sample(),before=structuredClone(s),report=R.build(s,day);
  a.deepEqual(report.summary,{total:7,todo:2,doing:2,done:3,open:4,late:1,today:1,later:1,undated:1,earliest:'2028-02-28'});
  a.equal(R.percentage(report.summary,'en'),'42.9%');
  a.equal(R.percentage(report.summary,'tr'),'%42,9');
  a.equal(report.projectCount,2);a.equal(report.rows.length,3);
  a.equal(report.rows[0].name,'Şehir');a.equal(report.rows[0].total,3);
  a.equal(report.rows.find(r=>!r.key).total,2);
  a.deepEqual(s,before);
});
test('An empty list, missing deadlines and completed work have distinct results',()=>{
  const empty=R.build(C.initial(),day);
  a.equal(empty.rows.length,0);a.equal(R.percentage(empty.summary),'—');
  a.equal(empty.projectCount,0);a.equal(empty.summary.earliest,'');
  const s=R.build(state([item(1,'Video','done','2021-01-01'),item(2,'Other')]),day);
  a.equal(s.summary.late,0);a.equal(s.summary.undated,1);a.equal(s.summary.earliest,'');
  a.equal(R.percentage(s.rows.find(r=>r.name==='Video'),'en'),'100%');
  a.equal(R.percentage(s.rows.find(r=>r.name==='Other'),'en'),'0%');
});
test('Partial completion never appears as zero or 100 percent at the limit of a backup',()=>{
  a.equal(R.percentage({done:4999,total:5000},'en'),'>99.9%');
  a.equal(R.percentage({done:1,total:5000},'en'),'<0.1%');
  a.equal(R.percentage({done:5000,total:5000},'tr'),'%100');
});
test('Every report count matches the corresponding Work filter across local day boundaries',()=>{
  const s=sample();
  for(const today of ['2028-02-28',day,'2028-03-01']){
    const report=R.build(s,today);
    for(const row of [{key:null,...report.summary},...report.rows]){
      const {counts,lanes}=W.board(s,{today,project:row.key});
      a.deepEqual(counts,{all:row.total,open:row.open,late:row.late,today:row.today});
      for(const lane of W.columns)a.equal(row[lane],lanes[lane].length);
      a.equal(row.open,row.late+row.today+row.later+row.undated);
    }
  }
  a.throws(()=>R.build(s,'2027-02-29'),/invalid/);
  const bad=sample();bad.tasks[1].work.due='not a day';
  a.throws(()=>R.build(bad,day),/invalid/);
});
test('Unassigned stays separate even when a real project has the same display name',()=>{
  const s=state([item(1,''),item(2,'Projesiz'),item(3,'__proto__'),item(4,'constructor')]);
  const report=R.build(s,day);
  a.equal(report.projectCount,3);a.equal(report.rows.length,4);
  a.equal(report.rows.find(r=>r.key==='').total,1);
  a.equal(report.rows.find(r=>r.key==='projesiz').total,1);
  a.equal(report.rows.find(r=>r.key==='__proto__').total,1);
});
test('Undo, removal, project reassignment and restore update totals without any report cache',()=>{
  const s=sample(),enabled=H.configure(s,true).apply(s);
  const changed=W.plan(enabled,{id:2,title:'Revised',project:'New',status:'done',due:day}).apply(enabled);
  a.equal(R.build(changed,day).projectCount,3);
  a.equal(R.build(changed,day).summary.done,4);
  a.equal(R.build(changed,day).summary.late,0);
  const deleted=W.remove(changed,2).apply(changed);
  a.equal(R.build(deleted,day).projectCount,2);a.equal(R.build(deleted,day).summary.total,6);
  const undo=H.undo(deleted,deleted.revision).apply(deleted);
  a.deepEqual(R.build(undo,day),R.build(changed,day));
  const again=H.undo(undo,changed.revision).apply(undo);
  a.deepEqual(R.build(again,day),R.build(s,day));
  const exportText=B.encode(again,0,'work'),empty=C.initial();
  const imported=B.preview(empty,exportText,'work').apply(empty);
  a.deepEqual(R.build(imported,day),R.build(s,day));
});
test('CSV exports only project aggregates and safely quotes localized delimiters and formula-like names',()=>{
  const s=sample();
  s.tasks[0].work.project='Stüdyo, "A";B';
  s.tasks[1].work.project='=1+2';
  s.tasks[2].work.project='\u200b@flag';
  s.tasks[3].work.project='＋10';
  s.tasks[4].work.project='-20';
  s.tasks[5].work.project='+30';
  s.reminders=[{id:s.nextId++,title:'Secret reminder',at:123}];
  s.tasks[1].title='Hidden title';
  const active=H.configure(s,true).apply(s);
  const removed=W.remove(active,5).apply(active);
  const published=R.build(removed,day);
  a.doesNotMatch(JSON.stringify(published),/Hidden title|Secret reminder|Legacy task|Task 5|-20|workHistory/);
  const report=R.build(active,day);
  for(const lang of ['en','tr']){
    const csv=R.csv(report,lang);
    a.equal(csv.charCodeAt(0),0xfeff);
    a.ok(csv.includes('"Stüdyo, ""A"";B"'));
    for(const name of ['=1+2','\u200b@flag','＋10','-20','+30'])a.ok(csv.includes('"'+String.fromCharCode(39)+name+'"'));
    a.equal(csv.trimEnd().split('\r\n').length,report.rows.length+1);
    a.doesNotMatch(csv,/Hidden title|Secret reminder|workHistory|Task 5/);
  }
  a.match(R.csv(R.build(sample(),day),'tr'),/"33,3333";/);
  a.match(R.csv(R.build(sample(),day),'en'),/"33.3333",/);
  a.throws(()=>R.csv(report,'bad'),/language/);
});
test('Report entry point shares the offline board code and its network restrictions',async()=>{
  const {buildReport,buildWork}=await import('../checks/build-pilot.mjs');
  const html=await buildReport();
  a.equal(html.replace('<body data-start="report">','<body>'),await buildWork());
  a.match(html,/data-start="report"/);a.match(html,/connect-src 'none'/);a.match(html,/MIT License/);
  a.doesNotMatch(html,/localStorage|sessionStorage|fetch\(|getUserMedia|<script src=|innerHTML/);
});
