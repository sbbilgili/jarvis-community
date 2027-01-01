// Offline practice uses the C03 codec and profile permissions, isolated from production slots.
(function(root,build){
 if(typeof module==='object'&&module.exports)module.exports=build(require('./profiles.js'),require('./task-context.js'));
 else root.JarvisTransfer=build(root.JarvisProfiles,root.JarvisTaskContext);
})(globalThis,(Profiles,Context)=>{
 'use strict';
 const prefix='jarvis.lab.conversation.',fail=code=>{throw Error(code)};
 function fromTurn(turn,side,field,current){
  if(!['question','answer'].includes(side)||!['task','note','reminder'].includes(field)||typeof turn?.[side]!=='string')fail('selection');
  return {...current,[field]:turn[side]};
 }
 function create({profile,local,locks,crypto,fresh,clock=()=>Date.now()}){
  if(!['personal','work'].includes(profile)||typeof fresh!=='function')fail('scope');
  const tab={getItem:k=>k===Profiles.key?profile+':editor':null};
  const store={getItem:k=>local.getItem(prefix+k),setItem:(k,v)=>local.setItem(prefix+k,v),removeItem:k=>{local.removeItem(prefix+k);local.removeItem(prefix+k+'.seen')}};
  const session=Profiles.open(tab,store),ctrl=Context.create({session,locks,crypto,fresh});
  const key=prefix+ctrl.key;
  let closed=false,pending=null,revision=null,opened=null,seq=0,writing=false;
  const valid=()=>!closed&&fresh();
  function check(){if(!valid())fail('stale')}
  function cancel(){pending=null;seq++;ctrl.cancel()}
  function close(){closed=true;cancel();ctrl.close();opened=revision=null}
  function decode(data){
   if(!data.reminder)return {...data,at:null};
   const [at,reminder]=JSON.parse(data.reminder);
   if(!Number.isSafeInteger(at)||at<1||typeof reminder!=='string'||!reminder.trim())fail('invalid');
   return {...data,reminder,at};
  }
  async function recall(password){
   check();if(writing)fail('busy');cancel();opened=revision=null;
   const id=seq,raw=local.getItem(key);
   const data=decode(await ctrl.recall(password));check();
   if(id!==seq||!raw||raw!==local.getItem(key))fail('changed');
   opened=Object.freeze(data);revision=raw;return opened;
  }
  function preview(kind,input){
   check();if(writing)fail('busy');cancel();
   if(kind==='forget'&&!opened)fail('locked');
   if(kind==='save'&&ctrl.exists()&&!opened)fail('locked');
   let data;
   if(kind==='save'){
    const {task,note,reminder,at}=input;
    if(typeof reminder!=='string'||(!reminder.trim()&&at!=null))fail('time');
    if(reminder.trim()&&(!Number.isSafeInteger(at)||at<=clock()||!Number.isFinite(new Date(at).getTime())))fail('time');
    data={task,note,reminder:reminder.trim()?JSON.stringify([at,reminder.trim()]):''};
   }
   const ticket=ctrl.preview(kind,data);
   const review=Object.freeze({kind,profile,replace:ticket.replace,data:Object.freeze(decode(ticket.data))});
   pending={ticket,review};return review;
  }
  async function confirm(review,approved,password){
   check();if(!pending||pending.review!==review||writing)fail('stale');
   const {ticket}=pending;pending=null;
   if(approved!==true){cancel();fail('denied')}
   if(review.kind==='save'&&review.data.at&&review.data.at<=clock()){cancel();fail('time')}
   if(!locks?.request)fail('locks');
   const id=seq;writing=true;
   try{
    await ctrl.confirm(ticket,true,password);check();
    if(id!==seq)fail('stale');
    const raw=local.getItem(key);
    if(review.kind==='forget'){if(raw!==null)fail('changed');revision=opened=null;return null}
    // Never attach a pending alarm to a competing tab's replacement.
    const checked=decode(await ctrl.recall(password));check();
    if(id!==seq||!raw||raw!==local.getItem(key)||JSON.stringify(checked)!==JSON.stringify(review.data))fail('changed');
    revision=raw;opened=review.data;return opened;
   }finally{writing=false}
  }
  async function due(){
   if(!valid()||writing||!opened?.at||opened.at>clock()||!locks?.request)return null;
   const raw=revision,record=opened;
   return locks.request(ctrl.key,()=>{
    if(!valid()||writing||revision!==raw||local.getItem(key)!==raw||clock()<record.at)return null;
    const tag=raw.slice(0,27),receipt=key+'.seen';
    if(local.getItem(receipt)===tag)return null;
    local.setItem(receipt,tag);
    if(local.getItem(receipt)!==tag||local.getItem(key)!==raw)return null;
    return record.reminder;
   });
  }
  return Object.freeze({key,preview,confirm,recall,close,cancel,due,exists:()=>{check();return ctrl.exists()}});
 }
 return Object.freeze({create,fromTurn});
});
