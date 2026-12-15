// One in-memory delivery list per open panel. No storage writes or device access.
(function(root,build){
  if(typeof module==='object'&&module.exports)module.exports=build;
  else root.JarvisReminderAlerts=build;
})(globalThis,()=>{
  'use strict';
  const shown=new Map();
  const pending=(r,now)=>r.at<=now&&shown.get(r.id)!==r.at;
  function remember(r){shown.set(r.id,r.at)}
  function prune(reminders){
    if(!shown.size)return;
    const ids=new Set(reminders.map(r=>r.id));
    for(const id of shown.keys())if(!ids.has(id))shown.delete(id);
  }
  function take(reminders,now,lang){
    const batch=reminders.filter(r=>pending(r,now)).sort((a,b)=>a.at-b.at||a.id-b.id);
    if(!batch.length)return null;
    batch.forEach(remember);
    const count=batch.length;
    const titles=batch.slice(0,3).map(r=>r.title).join(' · ');
    const more=count>3?(lang==='en'?' · +'+(count-3)+' more':' · +'+(count-3)+' tane daha'):'';
    const heading=count===1?(lang==='en'?'Reminder due':'Hatırlatma zamanı'):
      lang==='en'?count+' reminders due':count+' hatırlatıcının zamanı geldi';
    return {count,heading,info:titles+more,firstAt:batch[0].at};
  }
  return Object.freeze({pending,remember,prune,take});
});
