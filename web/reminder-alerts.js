// One in-memory delivery list per open panel. No storage writes or device access.
(function(root,build){
  if(typeof module==='object'&&module.exports)module.exports=build;
  else root.JarvisReminderAlerts=build;
})(globalThis,()=>{
  'use strict';
  const shown=new Map(),claims=new Map();
  // Coordinate only catch-up summaries. Hold no task write lock and never
  // include titles in lock names. The browser releases claims on tab close.
  function claim(locks,name){
    return new Promise(resolve=>{
      Promise.resolve().then(()=>locks.request(name,{ifAvailable:true},lock=>{
        if(!lock){resolve(null);return}
        return new Promise(release=>resolve(release));
      })).catch(()=>resolve(false));
    });
  }
  async function catchUp(locks,scope,items,valid,deliver){
    // Serialize selection so overlapping batches don't split a single summary.
    const group='jarvis.reminders.'+scope;
    await locks.request(group,async()=>{
      if(!valid())return;
      const acquired=await Promise.all(items.map(r=>claim(locks,group+'.'+r.id+'.'+r.at)));
      if(!valid()){
        for(const release of acquired)if(release)release();
        return;
      }
      items.forEach((r,i)=>{
        const release=acquired[i];
        if(release)claims.set(r.id,{at:r.at,release});
        else if(release===null)remember(r); // Another panel already delivered it.
        // On API failure retain per-panel delivery.
      });
      deliver();
    });
  }
  const pending=(r,now)=>r.at<=now&&shown.get(r.id)!==r.at;
  function remember(r){shown.set(r.id,r.at)}
  function prune(reminders){
    if(!shown.size)return;
    const ids=new Map(reminders.map(r=>[r.id,r.at]));
    for(const [id,held] of claims){
      if(ids.get(id)!==held.at){held.release();claims.delete(id)}
    }
    for(const id of shown.keys())if(!ids.has(id))shown.delete(id);
  }
  function summary(batch,lang,start=0){
    const count=batch.length-start;
    const titles=batch.slice(start,start+3).map(r=>r.title).join(' · ');
    const more=count>3?(lang==='en'?' · +'+(count-3)+' more':' · +'+(count-3)+' tane daha'):'';
    const heading=count===1?(lang==='en'?'Reminder due':'Hatırlatma zamanı'):
      lang==='en'?count+' reminders due':count+' hatırlatıcının zamanı geldi';
    return {count,heading,info:titles+more,firstAt:batch[start].at};
  }
  function take(reminders,now,lang,speakAfter){
    const batch=reminders.filter(r=>pending(r,now)).sort((a,b)=>a.at-b.at||a.id-b.id);
    if(!batch.length)return null;
    batch.forEach(remember);
    const visible=summary(batch,lang);
    // Catch-up entries belong on screen. Only the newly due suffix may be read aloud.
    if(Number.isFinite(speakAfter)&&speakAfter<now){
      const start=batch.findIndex(r=>r.at>speakAfter);
      if(start!==-1){
        const spoken=start===0?visible:summary(batch,lang,start);
        visible.readout=spoken.heading+'. '+spoken.info;
      }
    }
    return visible;
  }
  return Object.freeze({pending,remember,prune,take,catchUp});
});
