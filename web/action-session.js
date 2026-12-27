// Only two synthetic windows exist. No external tool, callback or command executor.
(function(root){
'use strict';
const target=typeof module==='object'?require('./window-target.js'):root.JarvisWindowTarget;
function fixture(){
  return ['A','B'].map((id,i)=>({app:'Jarvis.Fixture',start:'run-'+id,id,title:'Rapor',
    profile:'local',revision:0,scale:1,originX:i*400,originY:0,width:320,height:160,
    modal:false,visible:true,blocked:false,open:false,
    controls:[{id:'preview',name:'Önizle',intent:'preview',role:'button',enabled:true,visible:true,x:8,y:8,width:90,height:32}]}));
}
function create(now=()=>performance.now()){
  const windows=fixture();
  let focus='A',actor='tester',pending=null,receipt=null,uncertain=null,effects=0;
  let available=true,indicator=true,canStop=true,unreadable=false;
  function stop(reason='stopped'){pending=null;return reason}
  function observe(id){
    if(!['A','B'].includes(id)||id!==focus||!available||!indicator||!canStop||unreadable)return null;
    const v=target.inspect(windows,id);
    if(typeof v==='string')return null;
    const w=windows.find(w=>w.id===id);
    return {key:JSON.stringify([actor,v.key,w.open]),id,open:w.open,rev:w.revision};
  }
  function view(){
    return Object.freeze({focus,phase:uncertain?'uncertain':pending?.phase||'idle',effects,
      panels:windows.slice(0,2).map(w=>({id:w.id,open:w.open,revision:w.revision})),
      undo:receipt?.id||null,operation:pending?.operation||null});
  }
  function allow(id,operation){
    if(pending||uncertain||!['open','undo'].includes(operation))return null;
    const before=observe(id);
    if(!before)return null;
    if(operation==='open'?(before.open||receipt):(receipt?.key!==before.key||!before.open))return null;
    const token=Object.freeze({});
    pending={phase:'allowed',before,operation,token,issued:now()};
    return token;
  }
  function valid(token,phase){
    if(!pending||pending.token!==token||pending.phase!==phase)return false;
    const age=now()-pending.issued;
    if(!Number.isFinite(age)||age<0||age>=30000||observe(pending.before.id)?.key!==pending.before.key){
      stop();return false;
    }
    return true;
  }
  function preview(token){
    if(!valid(token,'allowed'))return null;
    const {before,operation}=pending;
    const plan=Object.freeze({id:before.id,revision:before.rev,operation,from:before.open,to:!before.open});
    pending.phase='preview';pending.token=plan;return plan;
  }
  function approve(plan,confirmed){
    if(!valid(plan,'preview'))return null;
    if(confirmed!==true){stop();return null}
    pending.phase='waiting';pending.token=Object.freeze({});
    return pending.token;
  }
  function verify(){
    if(!uncertain)return 'inactive';
    const {after,operation,other}=uncertain;
    const current=observe(after.id);
    if(!current||current.key!==after.key||JSON.stringify(windows.filter(w=>w.id!==after.id))!==other)return 'uncertain';
    receipt=operation==='open'?after:null;
    uncertain=null;
    return operation==='open'?'verified':'undone';
  }
  function apply(ticket){
    if(!valid(ticket,'waiting'))return 'denied';
    const {before,operation}=pending;
    stop(); // consume before the only synchronous mutation
    const w=windows.find(row=>row.id===before.id);
    const other=JSON.stringify(windows.filter(row=>row!==w));
    const expected={...w,open:!before.open,revision:before.rev+1};
    const post=target.inspect([expected],before.id);
    if(typeof post==='string')return 'denied';
    const after={id:w.id,key:JSON.stringify([actor,post.key,expected.open])};
    uncertain={after,operation,other};
    w.open=expected.open;w.revision++;effects++;
    if(fault){unreadable=true;fault=false}
    return verify();
  }
  let fault=false;
  // Closed set of perturbations for the lab. No caller-supplied input or handlers.
  function simulate(event){
    const w=windows.find(row=>row.id===focus);
    const c=w.controls[0];
    switch(event){
      case 'read-failure':fault=true;return;
      case 'restore-read':unreadable=false;return;
      case 'takeover':stop();return;
      case 'focus':focus=focus==='A'?'B':'A';break;
      case 'profile':w.profile+='2';break;
      case 'user':actor+='2';break;
      case 'reopen':
        w.start+='2';w.open=false;w.revision=0;
        if(receipt?.id===w.id)receipt=null;
        break;
      case 'revision':w.revision++;break;
      case 'duplicate':windows.push({...w});break;
      case 'role':c.role='link';break;
      case 'move':c.x++;break;
      case 'modal':w.modal=true;break;
      case 'sensitive':w.blocked=true;break;
      case 'permission':available=false;break;
      case 'indicator':indicator=false;break;
      case 'stop-lost':canStop=false;break;
      default:return false;
    }
    stop();return true;
  }
  function check(){
    if(!pending)return false;
    return valid(pending.token,pending.phase);
  }
  return Object.freeze({allow,preview,approve,apply,verify,view,simulate,stop,check});
}
const api=Object.freeze({create});
if(typeof module==='object')module.exports=api;else root.JarvisAction=api;
})(globalThis);
