// Test-only virtual disk. Never reads a user profile or runs an installer.
'use strict';
const {valid}=require('../web/commands.js');
const {createHash}=require('node:crypto');
const digest=s=>createHash('sha256').update(s).digest('hex');
const key='jarvis.community.v1.work.tasks';
const receipts='jarvis.community.v1.work.reminder.receipts';
const sample=JSON.stringify({revision:6,nextId:5,
  tasks:[{id:3,title:'Saha kontrolü',done:false}],
  workNotes:[{id:3,text:'Ölçüm defteri',priority:'high',requires:null}],
  reminders:[{id:1,title:'Alpha',at:2000},{id:2,title:'Beta',at:2300},{id:4,title:'Gamma',at:3000}]});
function good(raw){
  try{return valid(JSON.parse(raw))}catch{return false}
}
function disk(){
  if(!good(sample))throw Error('Invalid fixture');
  return {active:'rc.201',profile:sample,archive:null,stage:null,full:false};
}
function write(d,k,v){
  if(d.full)throw Error('QuotaExceededError');
  d[k]=v;
}
function update(d,stop){
  if(!good(d.profile))throw Error('Invalid source');
  if(stop==='no-space')d.full=true;
  write(d,'archive',{raw:d.profile,hash:digest(d.profile)});
  if(stop==='backup')return;
  write(d,'stage','rc.202');
  if(stop==='stage')return;
  if(stop==='quota')d.full=true;
  write(d,'active',d.stage);
  if(stop==='switch')return;
  d.stage=null;
}
function restart(d){
  const b=d.archive;
  if(!b)return good(d.profile)?'original':'blocked';
  if(typeof b.raw!=='string'||digest(b.raw)!==b.hash||!good(b.raw))return 'blocked';
  if(d.profile!==b.raw){
    // Never roll a valid but changed workspace back over newer edits.
    if(good(d.profile))return 'conflict';
    if(d.full)return 'read-only';
    write(d,'profile',b.raw);
  }
  d.stage=null;
  d.archive=null;
  return 'ready';
}
module.exports={disk,update,restart,key,receipts,sample};
