/* Local calendar days enter as ISO strings. UTC arithmetic on those fields avoids
   skipping or repeating a day at a daylight-saving transition. */
(function(root,build){
  if(typeof module==='object'&&module.exports)module.exports=build(require('./commands.js'),require('./work.js'));
  else root.JarvisCalendar=build(root.JarvisCommands,root.JarvisWork);
})(globalThis,(C,W)=>{
  'use strict';
  function date(key){
    if(!C.validDate(key))throw Error('date');
    return new Date(key+'T00:00:00Z');
  }
  function key(d){
    return d.getUTCFullYear()<1000||d.getUTCFullYear()>9999?null:d.toISOString().slice(0,10);
  }
  function shift(day,count){
    if(!Number.isInteger(count)||Math.abs(count)>31)throw Error('offset');
    const d=date(day);
    d.setUTCDate(d.getUTCDate()+count);
    return key(d);
  }
  function changeMonth(day,count){
    if(count!==1&&count!==-1)throw Error('offset');
    const d=date(day),wanted=d.getUTCDate();
    d.setUTCMonth(d.getUTCMonth()+count,1);
    const last=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).getUTCDate();
    d.setUTCDate(Math.min(last,wanted));
    return key(d);
  }
  function month(day){
    const d=date(day);
    d.setUTCDate(1);
    const start=(d.getUTCDay()+6)%7;
    const length=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).getUTCDate();
    const cells=Array(start).fill(null);
    for(let i=1;i<=length;i++){
      d.setUTCDate(i);
      cells.push(key(d));
    }
    while(cells.length%7)cells.push(null);
    return cells;
  }
  function agenda(state,today=W.day(),project=null){
    if(!C.valid(state))throw Error('invalid');
    const end=shift(today,7)||'9999-12-31';
    const byDate=new Map(),late=[],due=[],soon=[],undated=[];
    for(const task of state.tasks){
      if(project!==null&&C.titleKey(task.work?.project||'')!==project)continue;
      const date=task.work?.due;
      if(!date){if(!task.done)undated.push(task);continue}
      if(!byDate.has(date))byDate.set(date,[]);
      byDate.get(date).push(task);
      if(task.done)continue;
      if(date<today)late.push(task);
      else if(date===today)due.push(task);
      else if(date<=end)soon.push(task);
    }
    const order=(a,b)=>a.work.due.localeCompare(b.work.due)||a.id-b.id;
    late.sort(order);soon.sort(order);
    for(const items of byDate.values())items.sort((a,b)=>Number(a.done)-Number(b.done)||a.id-b.id);
    return {byDate,late,today:due,soon,undated};
  }
  return Object.freeze({shift,changeMonth,month,agenda});
});
