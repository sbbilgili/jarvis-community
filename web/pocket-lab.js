'use strict';
// Local fixtures use separate code ranges. Visible codes are for rehearsal only.
function createPocket(){return createTaskDisplay(320410);}
function createWatch(){return createTaskDisplay(720410);}
function createField(mode='standalone'){
  // Shared fixtures never expose the offline team catalogue or its editor.
  if(mode==='shared')return createTaskDisplay(520410);
  if(mode!=='standalone')throw new TypeError('Invalid Field mode');
  const jobs={
    home:[['tripod','Sehpa kontrolü','08.15 · Sehpayı kontrol et'],['battery','Güç kontrolü','08.30 · Yedek pili kontrol et']],
    work:[['mark','İşaret kontrolü','10.00 · P-07 işaretini incele'],['sheet','Form kontrolü','11.15 · Ölçü formunu denetle']]
  };
  const variants={
    home:[['Sehpa kilitlerini incele','Sehpa ayaklarını kontrol et'],
          ['Pil seviyesini kontrol et','Yedek pili çantaya koy']],
    work:[['P-08 işaretini incele','P-09 işaretini incele'],
          ['Form tarihini kontrol et','Form numarasını kontrol et']]
  };
  const terminal=createTaskDisplay(520410,jobs);
  // The offline fixture edits synthetic source rows, never the terminal screen.
  let serial=0,handles=new Map();
  function refresh(){
    handles.clear();
    const {profile,online}=terminal.state();
    if(!online)jobs[profile].forEach(([id,label],slot)=>{
      handles.set(Object.freeze({id,label}),slot);
    });
  }
  function update(handle,action){
    const {profile,online}=terminal.state();
    if(online||!handles.has(handle)||!['edit','replace'].includes(action))return false;
    const slot=handles.get(handle),[id,label]=jobs[profile][slot];
    const n=++serial;
    const next=action==='replace'?'field-'+n:id;
    const text=action==='replace'?'Yeni görev':'Güncelleme';
    jobs[profile][slot]=[next,label,text+' '+n+' · '+variants[profile][slot][action==='edit'?0:1]];
    refresh();
    return true;
  }
  function resetAfter(fn){
    return value=>{const ok=fn(value);if(ok)refresh();return ok;};
  }
  return Object.freeze({...terminal,link:resetAfter(terminal.link),change:resetAfter(terminal.change),
    revoke(){terminal.revoke();handles.clear();},
    source:()=>[...handles.keys()],update});
}
function createTaskDisplay(seed,jobs={
    home:[['walk','Yürüyüş','08.00 · Parkta yürüyüş'],['read','Okuma','20.00 · Kitap oku']],
    work:[['team','Ekip toplantısı','09.30 · Toplantıya katıl'],['plan','Planlama','14.00 · Planı incele']]
  }){
  let profile='home',online=true,sequence=seed,code=null,session=null;
  let selected=null,permit=null,shown=null,remaining=0;
  const token=()=>Object.freeze({});
  function erase(){
    selected=permit=shown=null;
    if(!code)remaining=0;
  }
  let locked=false,cycle=null,gesture=null;
  const owns=key=>!!session&&session===key;
  function revoke(){
    code=session=cycle=gesture=null;
    locked=false;
    erase();
  }
  function lock(key){
    if(!owns(key)||cycle)return false;
    erase();
    gesture=null;
    locked=true;
    return true;
  }
  function sleep(key){
    if(!lock(key))return null;
    return cycle=token();
  }
  // Wake only ends this sleep cycle. Unlock needs a new user gesture.
  function wake(key,handle){
    if(!owns(key)||!cycle||cycle!==handle)return false;
    cycle=null;
    return true;
  }
  function beginUnlock(key){
    if(!owns(key)||cycle||!locked)return null;
    return gesture=token();
  }
  function unlock(key,input,yes){
    if(!owns(key)||!locked||cycle||!gesture||gesture!==input)return false;
    gesture=null;
    if(yes!==true)return false;
    locked=false;
    return true;
  }
  function begin(){
    if(!online||session||sequence>=seed+99999)return null;
    revoke();
    remaining=30000;
    return code=String(++sequence);
  }
  function pair(input,yes){
    if(!online||!code)return null;
    const valid=yes===true&&input===code;
    revoke();
    return session=valid?token():null;
  }
  function list(key){
    return owns(key)&&!locked?jobs[profile].map(([id,label])=>({id,label})):[];
  }
  function choose(key,id){
    if(!owns(key)||locked)return null;
    erase();
    selected=jobs[profile].find(row=>row[0]===id);
    if(!selected)return null;
    remaining=15000;
    return permit=token();
  }
  function show(key,ticket,yes){
    if(!owns(key)||locked||!permit||permit!==ticket)return false;
    permit=null;
    if(yes!==true){erase();return false;}
    shown=selected[2];selected=null;remaining=5000;
    return true;
  }
  function advance(ms){
    if(!Number.isSafeInteger(ms)||ms<0)return false;
    if(remaining&&ms>=remaining){if(code)revoke();else erase();}
    else if(remaining)remaining-=ms;
    return true;
  }
  function link(up){
    if(typeof up!=='boolean'||online===up)return false;
    revoke();online=up;return true;
  }
  function change(next){
    if(!['home','work'].includes(next)||next===profile)return false;
    revoke();profile=next;return true;
  }
  const screen=Object.freeze({get summary(){return shown;}});
  const state=()=>({profile,online,locked,sleeping:!!cycle,paired:!!session,code,remaining,pending:!!permit});
  return Object.freeze({begin,pair,lock,sleep,wake,beginUnlock,unlock,list,choose,show,advance,link,change,revoke,screen,state});
}
if(typeof module!=='undefined')module.exports={createPocket,createWatch,createField};
