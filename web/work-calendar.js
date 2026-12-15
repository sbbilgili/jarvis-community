/* Calendar settings belong to a single Work state. Task backup formats stay unchanged. */
(function(root,build){
  if(typeof module==='object'&&module.exports)module.exports=build(require('./commands.js'),
    require('./spaces.js'),require('./task-history.js'));
  else root.JarvisWorkCalendar=build(root.JarvisCommands,root.JarvisSpaces,root.JarvisTaskHistory);
})(globalThis,(C,S,H)=>{
  'use strict';
  const maxClosed=366,maxBytes=8192,format='jarvis-community-work-calendar';
  const exact=(item,keys)=>!!item&&typeof item==='object'&&!Array.isArray(item)&&
    Object.keys(item).length===keys.length&&keys.every(k=>Object.hasOwn(item,k));
  const freeze=(week,closed)=>Object.freeze({week:Object.freeze([...week]),closed:Object.freeze([...closed])});
  // ISO weekdays 1–7. No setting means that all seven days remain available.
  const defaults=freeze([1,2,3,4,5,6,7],[]);
  function ordered(list,max,valid){
    if(!Array.isArray(list)||list.length>max)return false;
    for(let i=0;i<list.length;i++){
      if(!valid(list[i])||(i>0&&list[i]<=list[i-1]))return false;
    }
    return true;
  }
  function settings(value){
    if(!exact(value,['week','closed'])||!ordered(value.week,7,n=>Number.isInteger(n)&&n>=1&&n<=7)||
      !value.week.length||!ordered(value.closed,maxClosed,C.validDate))throw Error('calendar');
    return freeze(value.week,value.closed);
  }
  function read(state){
    if(!Object.hasOwn(state,'workCalendar'))return defaults;
    // A damaged preference cannot hide tasks or silently enable suggestions on closed days.
    try{return settings(state.workCalendar)}catch{return null}
  }
  function closure(calendar,date){
    if(!calendar||!C.validDate(date))throw Error('calendar');
    const weekday=new Date(date+'T00:00:00Z').getUTCDay()||7;
    if(calendar.closed.includes(date))return 'date';
    return calendar.week.includes(weekday)?null:'weekly';
  }
  function isClosed(calendar,date){
    return closure(calendar,date)!==null;
  }
  function conflicts(state,calendar){
    return state.tasks.filter(t=>!t.done&&t.work?.due&&isClosed(calendar,t.work.due)).length;
  }
  function plan(state,value){
    if(!C.valid(state)||!Number.isSafeInteger(state.revision+1))throw Error('invalid');
    if(H.inspect(state)==='damaged')throw Error('history');
    const before=read(state),after=settings(value);
    if(JSON.stringify(before)===JSON.stringify(after))throw Error('same');
    const snapshot=JSON.stringify(state);
    return Object.freeze({before,after,affected:conflicts(state,after),
      apply(latest){
        if(!C.valid(latest)||JSON.stringify(latest)!==snapshot)throw Error('stale');
        const next={...latest,revision:latest.revision+1};
        if(after.week.length===7&&!after.closed.length)delete next.workCalendar;
        else next.workCalendar=after;
        return next;
      }});
  }
  function identity(space){
    if(space!==null&&!S.valid(space))throw Error('workspace');
    return space?.id??null;
  }
  function encode(state,space=null){
    if(!C.valid(state))throw Error('invalid');
    const calendar=read(state);
    if(!calendar)throw Error('calendar');
    return JSON.stringify({format,version:1,workspace:identity(space),calendar});
  }
  function decode(text,space=null){
    if(typeof text!=='string'||text.length>maxBytes||new TextEncoder().encode(text).length>maxBytes)throw Error('size');
    let file;
    try{file=JSON.parse(text)}catch{throw Error('file')}
    if(!exact(file,['format','version','workspace','calendar'])||file.format!==format||file.version!==1)throw Error('file');
    if(file.workspace!==identity(space))throw Error('workspace');
    return settings(file.calendar);
  }
  async function fromFile(file,space=null){
    if(!file||!Number.isSafeInteger(file.size)||file.size<=0||file.size>maxBytes)throw Error('size');
    const bytes=await file.arrayBuffer();
    if(bytes.byteLength!==file.size)throw Error('size');
    return decode(new TextDecoder('utf-8',{fatal:true}).decode(bytes),space);
  }
  return Object.freeze({defaults,maxClosed,maxBytes,read,closure,isClosed,conflicts,plan,encode,decode,fromFile});
});
