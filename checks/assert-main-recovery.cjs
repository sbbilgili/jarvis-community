const a=require('node:assert/strict');
module.exports=async function checkPanel(page,record){
 if(!process.argv.includes('--main-panel'))return;
 const d=JSON.parse(record.raw),state=d.result?.state||d.base;
 await page.waitForSelector('#snapshot');
 const view=await page.evaluate(async()=>{
   const rows=id=>[...document.querySelectorAll('#'+id+'>div')].map(el=>({
     ...el.dataset,text:el.textContent,iso:el.querySelector('time')?.dateTime
   }));
   return {phase:document.querySelector('#snapshot').dataset.phase,
     tasks:rows('tasks'),notes:rows('notes'),alarms:rows('reminders'),
     db:(await indexedDB.databases()).map(x=>x.name),local:localStorage.length,session:sessionStorage.length};
 });
 a.deepEqual(view.db,['jarvis-isolated-main-217']);a.equal(view.local+view.session,0);
 a.equal(view.phase,d.result?'saved':record.attempt?'interrupted':'pending');
 for(const list of [view.tasks,view.notes,view.alarms]){
   a.equal(list.length,state.tasks.length);
   a.equal(new Set(list.map(x=>x.task)).size,state.tasks.length);
 }
 for(const t of state.tasks){
   const find=xs=>xs.find(x=>x.task===t.id);
   a.ok(find(view.tasks).text.includes(t.title));
   a.ok(find(view.tasks).text.includes(t.done?'Tamamlandı':'Açık'));
   const n=find(view.notes),r=find(view.alarms);
   a.equal(n.note,t.note.id);a.ok(n.text.endsWith(t.note.text));
   a.equal(r.reminder,t.reminder.id);a.equal(r.iso,new Date(t.reminder.at).toISOString());
   a.ok(r.text.includes(t.reminder.title)&&r.text.includes(r.iso.slice(11,16)));
 }
 await page.click('#alarmDue');
 a.equal(await page.locator('#reminders .row:visible').count(),state.tasks.filter(t=>t.reminder.at<=Date.UTC(2026,11,31,12)).length);
 await page.click('#alarmAll');
 a.equal(await page.locator('#reminders .row:visible').count(),state.tasks.length);
};
