const {test}=require('node:test');
const a=require('node:assert/strict');
const create=require('../web/reminder-alerts');

test('Only the first three titles enter the summary. All matching reminders count once',()=>{
  const items=[6,2,1,5,4,3].map(id=>Object.freeze({id,title:'Sample '+id,at:100}));
  const original=JSON.stringify(items);
  for(const lang of ['tr','en']){
    const alarms=create();
    a.equal(alarms.take([],500,lang),null);
    a.equal(alarms.take(items,99,lang),null);
    const batch=alarms.take(items,100,lang);
    a.equal(batch.count,6);
    a.equal(batch.info,'Sample 1 · Sample 2 · Sample 3 · '+(lang==='en'?'+3 more':'+3 tane daha'));
    a.equal(alarms.take(items,101,lang),null);
    a.equal(JSON.stringify(items),original);
  }
});
test('Remembering imported items, pruning removed IDs and isolating panels are independent',()=>{
  const alerts=create(),item={id:1,title:'One',at:2};
  alerts.remember(item);a.equal(alerts.take([item],10,'en'),null);
  a.equal(create().take([item],10,'en').info,'One');
  const moved={...item,at:20};
  a.equal(alerts.take([moved],19,'en'),null);
  a.equal(alerts.take([moved],20,'en').info,'One');
  alerts.prune([moved]);a.equal(alerts.take([moved],21,'en'),null);
  alerts.prune([]);a.equal(alerts.take([moved],21,'en').count,1);
});

test('A mixed summary keeps overdue titles off the readout, including the exact cutoff',()=>{
  for(const lang of ['tr','en']){
    const feed=create();
    const entries=[{id:2,at:3000,title:'New'},{id:1,at:2000,title:'Old'},{id:3,at:3001,title:'Later'}];
    const batch=feed.take(entries,3000,lang,2000);
    a.equal(batch.count,2);a.equal(batch.firstAt,2000);a.equal(batch.info,'Old · New');
    a.equal(batch.readout,(lang==='en'?'Reminder due':'Hatırlatma zamanı')+'. New');
    a.equal(feed.take(entries,3000,lang,2000),null);
    a.ok(feed.take(entries,3001,lang,3000).readout.endsWith('. Later'));
  }
});
test('Readout has its own bounded, sorted summary even if every visible title is old',()=>{
  const items=[9,1,4,7,6,2,5,3,8].map(id=>Object.freeze({id,title:'R'+id,at:id<=4?100:101}));
  const raw=JSON.stringify(items);
  for(const lang of ['tr','en']){
    const batch=create().take(items,101,lang,100);
    a.equal(batch.info,lang==='en'?'R1 · R2 · R3 · +6 more':'R1 · R2 · R3 · +6 tane daha');
    a.equal(batch.readout,lang==='en'?'5 reminders due. R5 · R6 · R7 · +2 more':
      '5 hatırlatıcının zamanı geldi. R5 · R6 · R7 · +2 tane daha');
  }
  a.equal(JSON.stringify(items),raw);
});
test('Without a valid earlier cutoff the visual summary stays compatible and silent',()=>{
  const items=[{id:1,title:'A',at:10}];
  const original={count:1,heading:'Reminder due',info:'A',firstAt:10};
  for(const cutoff of [undefined,null,false,NaN,Infinity,-Infinity,10,11,'9']){
    a.deepEqual(create().take(items,10,'en',cutoff),original);
  }
  a.equal(create().take(items,10,'en',9).readout,'Reminder due. A');
});
test('Remembered imports do not reappear in mixed speech and a new instant stays eligible',()=>{
  const old={id:1,title:'Old',at:100},seen={id:2,title:'Seen',at:200},fresh={id:3,title:'Fresh',at:201};
  const feed=create();feed.remember(seen);
  const batch=feed.take([old,seen,fresh],202,'en',150);
  a.equal(batch.info,'Old · Fresh');a.equal(batch.readout,'Reminder due. Fresh');
  a.equal(feed.take([old,seen,fresh],202,'en',150),null);
  a.equal(feed.take([{...seen,at:300},fresh],300,'en',202).readout,'Reminder due. Seen');
});
