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
