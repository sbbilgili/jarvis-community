// One isolated scenario. No callbacks to an application, OS or input device.
(function(root){
'use strict';
const inputs=typeof module==='object'?require('./input-lab.js'):root.JarvisInputs;
const sample='İzmir 35\nÖlçüm: 25';
const checks=['verify','verifyUndo'];
function create(id,now=()=>performance.now()){
  if(!['A','B'].includes(id))throw new TypeError('window');
  return build(id,now,inputs.create(now),sample);
}
function build(id,now,lab,text){

  let stage='select',pending=null,windowKey=lab.windowKey(id),key=null,reason='',count=0,readFault=false;
  function stop(cause='stop'){
    if(pending?.inner)lab.stop();
    pending=null;
    reason=cause;
    if(!checks.includes(stage)&&!['undo','done'].includes(stage))stage='stopped';
    return 'stopped';
  }
  function preview(action){
    if(action!==stage||pending||['stopped','done'].includes(stage))return null;
    const at=now();
    if(!Number.isFinite(at))return null;
    const plan=Object.freeze({action,id,field:stage==='select'?null:'draft',
      text:['write','undo'].includes(stage)?text:null,expires:at+30000});
    pending={plan,at};
    reason='';
    return plan;
  }
  function valid(){
    const age=now()-pending.at;
    if(!Number.isFinite(age)||age<0||age>=30000){stop('expired');return false}
    if(!windowKey||lab.windowKey(id)!==windowKey){stop('target');return false}
    if(key!==null&&lab.draftState(id)?.key!==key){stop('target');return false}
    return true;
  }
  function approve(plan,consent){
    if(!pending||pending.plan!==plan||pending.ticket||!valid())return null;
    if(consent!==true){stop('denied');return null}
    if(stage==='write'||stage==='undo'){
      if(stage==='write'&&!lab.configure('tr-Q','draft',text))return null;
      const grant=lab.grant('keyboard',id,stage==='write'?'apply':'undo');
      const change=lab.preview(grant,'keyboard');
      if(!change||change.from!==(stage==='write'?'':text)||change.to!==(stage==='write'?text:'')){
        stop('target');return null;
      }
      pending.inner=lab.confirm(change,'keyboard',true);
      if(!pending.inner){stop('target');return null}
    }
    return pending.ticket=Object.freeze({});
  }
  function advance(ticket){
    if(!ticket||ticket!==pending?.ticket||!valid())return 'blocked';
    if(stage==='select'){
      if(lab.view().focus!==id)lab.simulate('switch');
      if(lab.view().focus!==id)return stop('target');
      stage='field';
    }else if(stage==='field'){
      const state=lab.draftState(id);
      if(!state||state.value!==''||state.version!==0)return stop('target');
      key=state.key;
      stage='write';
    }else if(stage==='write'||stage==='undo'){
      if(stage==='write'){
        const step=lab.step(pending.inner);
        if(step==='blocked')return stop('target');
        count++;
        if(step==='pending')return 'pending';
      }
      if(lab.finish(pending.inner,'keyboard',true)!=='awaiting-read')return stop('target');
      key=null;
      stage=stage==='write'?'verify':'verifyUndo';
    }else{
      if(readFault){readFault=false;return stop('uncertain')}
      if(lab.verify()!==(stage==='verify'?'verified':'undone'))return stop('uncertain');
      key=lab.draftState(id).key;
      stage=stage==='verify'?'undo':'done';
    }
    pending=null;
    return stage;
  }
  function interrupt(kind){
    // Fixture faults discovered only at the next authorized inspection.
    if(stage==='field'&&['sensitive','role','submit','duplicate-control'].includes(kind)){lab.simulate(kind,'keyboard');return}
    if(checks.includes(stage)&&kind==='external-edit'){lab.simulate(kind,'keyboard');return}
    if(kind==='read-failure'&&checks.includes(stage)){readFault=true;return}
    stop(kind);
    lab.simulate(kind,'keyboard');
    if(!['stop','takeover','blur'].includes(kind))stage='stopped';
  }
  function view(){
    const {effects,held,panels}=lab.view();
    return {id,stage,count,reason,effects,held,active:!!pending?.ticket,
      values:['undo','done'].includes(stage)?panels.map(p=>p.keyboard):null};
  }
  return Object.freeze({preview,approve,advance,stop,interrupt,view});
}
// Both jobs share one fixture. Only the coordinator can expose a write ticket.
function createPair(now=()=>performance.now()){
  const lab=inputs.create(now),ids=['A','B'];
  const fresh=()=>[build('A',now,lab,sample),build('A',now,lab,'Ankara 06\nÖlçüm: 40')];
  let jobs=fresh(),owner=null,locked=false,reason='',revision=0,writes=0;
  const get=id=>jobs[ids.indexOf(id)];
  function stop(cause='stop'){
    for(const job of jobs)job.stop(cause);
    lab.stop();
    reason=cause;
    if(!locked&&!lab.view().effects){
      // A released reservation never revives a waiting plan.
      jobs=fresh();
      owner=null;
    }
  }
  function interrupt(kind){
    if(kind==='read-failure'&&owner&&['verify','verifyUndo'].includes(get(owner).view().stage)){
      get(owner).interrupt(kind);return;
    }
    if(['stop','blur','takeover'].includes(kind)){stop(kind);return}
    locked=true;
    stop(kind);
    lab.simulate(kind,'keyboard');
    if(kind==='user-draft')revision++;
  }
  function allowed(id){
    return !locked&&ids.includes(id)&&(!owner||owner===id);
  }
  function preview(id,stage){
    if(!allowed(id))return null;
    const plan=get(id).preview(stage);
    if(!plan)return null;
    const scoped=Object.freeze({...plan,job:id,revision});
    plans.set(scoped,plan);
    return scoped;
  }
  const plans=new WeakMap();
  function approve(id,plan,consent){
    if(!allowed(id)||!plans.has(plan)||plan.job!==id||plan.revision!==revision)return null;
    const job=get(id);
    const ticket=job.approve(plans.get(plan),consent);
    plans.delete(plan);
    if(!ticket)return null;
    if(plan.action==='write'){
      // Synchronous reservation and invalidation, without yielding to another task.
      owner=id;
      get(id==='A'?'B':'A').stop('conflict');
    }
    reason='';
    return ticket;
  }
  function advance(id,ticket){
    if(!allowed(id))return 'blocked';
    const job=get(id),before=lab.view().effects;
    const result=job.advance(ticket);
    if(lab.view().effects!==before){revision++;if(result==='verify')writes++}
    if(owner===id&&job.view().stage==='stopped'&&!lab.view().effects)stop('expired');
    return result;
  }
  function view(){
    const {effects,held,panels}=lab.view();
    const verified=owner&&['undo','done'].includes(get(owner).view().stage);
    return {owner,locked,reason,revision,held,writes,effects,
      value:locked&&panels[0].keyboard==='Kullanıcı notu'||(!locked&&verified)?panels[0].keyboard:null,
      jobs:jobs.map((job,i)=>{
        const {stage,reason,active,count}=job.view();
        return {id:ids[i],stage,reason,active,count};
      })};
  }
  return Object.freeze({preview,approve,advance,interrupt,view});
}
const api=Object.freeze({create,createPair});
if(typeof module==='object')module.exports=api;else root.JarvisFlow=api;
})(globalThis);
