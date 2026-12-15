/* Local wall-clock rules shared by recurring plans and saved task reminders. */
(function(root,build){
  if(typeof module==='object'&&module.exports)module.exports=build(require('./work.js'));
  else root.JarvisReminderTimes=build(root.JarvisWork);
})(globalThis,W=>{
  'use strict';
  const valid=time=>typeof time==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(time);
  function alarm(day,time){
    const d=new Date(day+'T'+time+':00');
    // Reject a local time in a DST gap instead of silently rolling it forward.
    if(W.day(d)!==day||d.getHours()!==Number(time.slice(0,2))||
      d.getMinutes()!==Number(time.slice(3)))throw Error('gap');
    return d.getTime();
  }
  // Search local wall time, then check actual minutes. Never roll into another date.
  function alternatives(rows,time,reminders,now){
    const choices=new Map();
    if(!time||!reminders.length)return choices;
    const occupied=new Set(reminders.map(r=>Math.floor(r.at/60000)));
    const [hour,minute]=time.split(':').map(Number),start=hour*60+minute;
    const pad=n=>String(n).padStart(2,'0');
    for(const {due,at} of rows){
      if(at===null||!occupied.has(Math.floor(at/60000)))continue;
      const options=new Map();
      for(let step=1;step<=16&&options.size<3;step++){
        // For equal distances prefer the later time.
        const offset=Math.ceil(step/2)*15*(step%2?1:-1);
        const value=start+offset;
        if(value<0||value>=1440)continue;
        const label=pad(Math.floor(value/60))+':'+pad(value%60);
        let target;
        try{target=alarm(due,label)}catch(err){if(err.message==='gap')continue;throw err}
        if(target>now&&!occupied.has(Math.floor(target/60000)))options.set(label,target);
      }
      choices.set(due,options);
    }
    return choices;
  }
  return Object.freeze({valid,alarm,alternatives});
});
