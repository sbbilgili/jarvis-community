// Synthetic state only. No injected device API or arbitrary text/action interface.
(function(root){
'use strict';
const guard=typeof module==='object'?require('./window-target.js'):root.JarvisWindowTarget;
const keymap=typeof module==='object'?require('./keymap.js'):root.JarvisKeys;
const modes=['mouse','keyboard','window'];
const ids=['A','B'];
const actions={
  mouse:{role:'button',control:'preview',off:false,on:true,keys:['MouseLeft']},
  keyboard:{role:'textbox',control:'draft',off:'',on:'A',keys:['Shift','A']},
  window:{role:'window',control:'layout',off:'normal',on:'wide',keys:[]}
};
function fixture(id){
  return {id,app:'Jarvis.Fixture',start:'instance-'+id,title:'Rapor',profile:'local',revision:0,
    scale:1,originX:id==='A'?0:420,originY:0,width:360,height:180,modal:false,visible:true,blocked:false,
    controls:modes.map(mode=>({id:actions[mode].control,role:actions[mode].role,name:mode==='mouse'?'Önizle':mode,
      intent:actions[mode].control,enabled:true,visible:true,sensitive:false,submit:false,
      x:10,y:20,width:120,height:36,value:actions[mode].off,version:0}))};
}
function create(now=()=>performance.now()){
  const windows=ids.map(fixture),history=new Map(),user=new Set(),held=[],released=[];
  // null keeps the rc.121 single-key exercise unchanged.
  let typing=null;
  function configure(layout,field,text){
    stop();
    typing={layout,field,compiled:keymap.compile(layout,text)};
    return field==='draft'&&!!typing.compiled;
  }
  function rejectEnter(){
    stop();
    return 'blocked';
  }
  let pending=null,focus='A',actor='tester',power=true,effects=0,fault=false,unverified=null,latch=false;
  const current=()=>windows.find(w=>w.id===focus);
  function observe(mode,id){
    if(!power||latch||!modes.includes(mode)||!ids.includes(id)||id!==focus)return null;
    if(mode==='keyboard'&&typing&&typing.field!=='draft')return null;
    const target=guard.inspect(windows,id);
    if(typeof target==='string')return null;
    const action=actions[mode],matches=current().controls.filter(c=>c.id===action.control);
    if(matches.length!==1)return null;
    const c=matches[0];
    if(c.role!==action.role||c.intent!==action.control||!c.enabled||!c.visible||
       c.sensitive!==false||c.submit!==false)return null;
    return {key:JSON.stringify([target.key,actor,mode,c]),value:c.value,version:c.version};
  }
  function windowKey(id){
    const target=guard.inspect(windows,id);
    return power&&!latch&&typeof target==='object'?JSON.stringify([target.key,actor]):null;
  }
  function stop(){
    pending=null;
    while(held.length)released.push(held.pop());
    return 'stopped';
  }
  function emergency(){stop();latch=true;return 'emergency'}
  function grant(mode,id,op){
    if(pending||unverified||!['apply','undo'].includes(op))return null;
    const input=mode==='keyboard'&&typing&&op==='apply'?typing.compiled:null;
    if(mode==='keyboard'&&typing&&!input&&op==='apply')return null;
    const state=observe(mode,id);
    if(!state||actions[mode].keys.some(k=>user.has(k)))return null;
    const previous=history.get(id+mode);
    if(op==='undo'?previous!==state.key:state.value!==actions[mode].off||previous)return null;
    const token=Object.freeze({});
    pending={input,layout:mode==='keyboard'?typing?.layout:null,phase:'granted',token,mode,id,op,state,at:now()};
    return token;
  }
  function valid(token,phase,mode){
    if(!pending||token!==pending.token)return false;
    if(phase!==pending.phase||pending.mode!==mode||(mode==='keyboard'&&pending.layout!==typing?.layout)){stop();return false}
    const age=now()-pending.at;
    if(!Number.isFinite(age)||age<0||age>=30000||observe(mode,pending.id)?.key!==pending.state.key||
        actions[mode].keys.some(k=>user.has(k))){stop();return false}
    return true;
  }
  function preview(token,mode){
    if(!valid(token,'granted',mode))return null;
    const {state,id,op}=pending;
    pending.phase='preview';
    return pending.token=Object.freeze({mode,id,op,version:state.version,from:state.value,
      layout:pending.layout,field:actions[mode].control,
      to:op==='undo'?actions[mode].off:(pending.input?.text??actions[mode].on)});
  }
  function confirm(plan,mode,consent){
    if(!valid(plan,'preview',mode))return null;
    if(consent!==true){stop();return null}
    pending.phase='active';
    released.length=0;
    // Only simulated inputs owned by this transaction can be released by stop().
    if(pending.input){
      pending.offset=0;pending.buffer='';
      press(pending.input.strokes[0]);
      return pending.token=Object.freeze({});
    }
    const keys=mode==='keyboard'&&plan.op==='undo'?['Backspace']:actions[mode].keys;
    if(keys.some(k=>user.has(k))){stop();return null}
    held.push(...keys);
    return pending.token=Object.freeze({});
  }
  function press(stroke){
    if(stroke.code==='LineBreak')return;
    if(stroke.modifier)held.push(stroke.modifier);
    held.push(stroke.code);
  }
  function step(ticket){
    if(!valid(ticket,'active','keyboard')||!pending.input)return 'blocked';
    const {input,offset}=pending,stroke=input.strokes[offset];
    if(!stroke){stop();return 'blocked'}
    const char=stroke.code==='LineBreak'?'\n':keymap.decode(input.layout,stroke.code,stroke.modifier);
    while(held.length)released.push(held.pop());
    if(!char||char!==input.text[offset]){stop();return 'blocked'}
    pending.buffer+=char;
    pending.offset++;
    if(pending.offset===input.strokes.length)return 'ready';
    press(input.strokes[pending.offset]);
    return 'pending';
  }
  function verify(){
    if(!unverified||latch)return 'blocked';
    const {id,mode,op,expected}=unverified;
    const state=observe(mode,id);
    if(!state||JSON.stringify(windows)!==expected)return 'uncertain';
    if(op==='apply')history.set(id+mode,state.key);
    else history.delete(id+mode);
    unverified=null;
    return op==='apply'?'verified':'undone';
  }
  function finish(ticket,mode,defer=false){
    if(!valid(ticket,'active',mode))return 'blocked';
    const {id,op,input}=pending;
    if(input&&(pending.offset!==input.strokes.length||pending.buffer!==input.text)){
      stop();return 'blocked';
    }
    const idx=windows.indexOf(current()),field=actions[mode].control;
    const expected=JSON.parse(JSON.stringify(windows));
    const goal=expected[idx].controls.find(c=>c.id===field);
    goal.version++;goal.value=op==='apply'?(input?pending.buffer:actions[mode].on):actions[mode].off;
    const c=current().controls.find(c=>c.id===field);
    stop(); // invalidate the ticket and release before publishing the simulated result
    unverified={id,op,mode,expected:JSON.stringify(expected)};
    c.value=goal.value;c.version++;effects++;
    if(fault){fault=false;return 'uncertain'}
    return defer?'awaiting-read':verify();
  }
  function simulate(kind,mode='mouse'){
    if(!modes.includes(mode))return false;
    const w=current(),c=w.controls.find(v=>v.id===actions[mode].control);
    if(kind==='read-failure'){fault=true;return true}
    if(kind==='emergency')return emergency();
    stop();
    switch(kind){
      case 'takeover':case 'blur':break;
      case 'user-shift':user.add('Shift');break;
      case 'user-button':user.add('MouseLeft');break;
      case 'user-up':user.clear();break;
      case 'switch':focus=focus==='A'?'B':'A';break;
      case 'reopen':w.start+='2';break;
      case 'profile':w.profile+='2';break;
      case 'actor':actor+='2';break;
      case 'duplicate':windows.push({...w});break;
      case 'duplicate-control':w.controls.push({...c});break;
      case 'role':c.role='link';break;
      case 'modal':w.modal=true;break;
      case 'sensitive':c.sensitive=true;break;
      case 'submit':c.submit=true;break;
      case 'move':c.x++;break;
      case 'user-draft':if(mode!=='keyboard')return false;c.value='Kullanıcı notu';c.version++;break;
      case 'external-edit':c.version++;break;
      case 'revoked':case 'stop-lost':case 'indicator-lost':power=false;break;
      default:return false;
    }
    return true;
  }
  function view(){
    const phase=latch?'emergency':unverified?'uncertain':pending?.phase||'idle';
    return {focus,phase,effects,held:[...held],released:[...released],user:[...user],
      panels:windows.slice(0,2).map(w=>({id:w.id,...Object.fromEntries(modes.map((m,i)=>[m,w.controls[i].value]))})),
      undo:modes.filter(m=>history.has(focus+m)&&history.get(focus+m)===observe(m,focus)?.key)};
  }
  return Object.freeze({windowKey,draftState:id=>observe('keyboard',id),configure,rejectEnter,step,grant,preview,confirm,finish,verify,stop,emergency,simulate,view});
}
const api=Object.freeze({create});
if(typeof module==='object')module.exports=api;else root.JarvisInputs=api;
})(globalThis);
