// Two pre-paired synthetic fixtures. No discovery, clocks, network or device drivers.
(function(root){
'use strict';
const product=Object.freeze({vendor:'Jarvis Fixture',model:'Light',hardware:'sim-1',firmware:'1.0',
  protocol:1,capabilities:Object.freeze(['on','off','brightness','color','transition'])});
const basic=Object.freeze({...product,model:'Light Basic',capabilities:Object.freeze(['on','off','brightness'])});
const rgb=value=>typeof value==='string'&&/^#[0-9a-f]{6}$/i.test(value);
const room='Çalışma odası';
const integer=n=>Number.isInteger(n)&&n>=1&&n<=100;
function create(){return makeLab('A','Giriş katı',60);}
function fixture(serial,roomId,level){
  if(!Number.isSafeInteger(serial)||serial<1||!['ground','upper'].includes(roomId)||!integer(level))
    throw new TypeError('fixture');
  return makeLab('SIM-'+serial,roomId==='ground'?'Giriş katı':'Üst kat',level);
}
function makeLab(first,zone,level){
  const bulbs=[first,'B'].map((id,i)=>({id,room,zone:i?'Üst kat':zone,product:i?basic:product,lit:true,color:i?null:'#FFD580',
    level:i?80:level,online:true,paired:true,revision:0,effects:0,lastId:0,boot:1,power:'running',receipt:null,review:false}));
  let time=0,serial=0,selected=null,job=null,reason='choose';
  const find=id=>bulbs.find(b=>b.id===id);
  const open=()=>['preview','queued','accepted','transitioning','applied'].includes(job?.phase);
  // Synthetic A/B slots. No file, updater, device transport or executable payload.
  const slots=new Map(bulbs.map(b=>[b,{stable:0,images:[b.product,null],event:'idle'}]));
  const fixtures=['good','corrupt','incompatible','old','untrusted','boot-failure','write-fault'];
  let update=null;
  function clearCandidate(b,event){
    const store=slots.get(b);
    store.images[1-store.stable]=null;
    store.event=event;
    b.product=store.images[store.stable];
    update=null;
  }
  function rollback(event){
    const b=update.b;
    clearCandidate(b,event);
    restart(b.id);
    reason=event;
    return false;
  }
  function propose(id,fixture){
    const b=find(id);
    if(!b||b!==selected||!b.paired||b.power!=='running'||update||!fixtures.includes(fixture))return null;
    // Enter isolated maintenance before checking even a damaged package.
    restart(id);
    const store=slots.get(b);
    const version=Number(b.product.firmware.split('.')[1]);
    const next=fixture==='old'?version:version+1;
    const firmware='1.'+next;
    const plan=Object.freeze({id,boot:b.boot,revision:b.revision,fixture,from:b.product.firmware,
      firmware,expires:time+30});
    const image={...b.product,firmware,hardware:fixture==='incompatible'?'sim-2':product.hardware,
      bytes:'fixture/'+firmware+(fixture==='corrupt'?'!':''),trusted:fixture!=='untrusted'};
    update={b,plan,image,phase:'preview'};
    store.event='preview';
    return plan;
  }
  function checkImage(u,image){
    if(!image.trusted)return 'untrusted';
    if(image.hardware!==u.b.product.hardware||image.model!==u.b.product.model||
       image.protocol!==u.b.product.protocol)return 'incompatible';
    if(image.firmware!==u.plan.firmware||image.bytes!=='fixture/'+u.plan.firmware)return 'corrupt';
    if(Number(image.firmware.split('.')[1])<=Number(u.plan.from.split('.')[1]))return 'old';
    return null;
  }
  function authorizeUpdate(plan,consent){
    if(!update||update.phase!=='preview'||update.plan!==plan)return null;
    if(consent!==true){rollback('denied');return null}
    const fault=checkImage(update,update.image);
    if(fault){rollback(fault);return null}
    update.phase='writing';
    return update.ticket=Object.freeze({});
  }
  function progress(ticket){
    if(!ticket||ticket!==update?.ticket)return false;
    const {b,plan,image,phase}=update,store=slots.get(b);
    if(phase==='writing'){
      store.images[1-store.stable]={...image};
      if(plan.fixture==='write-fault')store.images[1-store.stable].bytes='';
      update.phase='staged';
    }else if(phase==='staged'){
      const staged=store.images[1-store.stable];
      const fault=checkImage(update,staged);
      if(fault)return rollback(fault);
      // Trial boot cannot accept brightness commands or establish a connection.
      b.boot++;
      b.product=Object.freeze({...b.product,firmware:staged.firmware});
      update.phase='trial';
    }else return false;
    return true;
  }
  function health(ticket,passed){
    if(!ticket||ticket!==update?.ticket||update.phase!=='trial')return false;
    const {b,plan}=update,store=slots.get(b);
    if(passed!==true||plan.fixture==='boot-failure')return rollback('failed');
    // Commit only the version, never a previous session, authorization or queue.
    store.stable=1-store.stable;
    store.images[store.stable]=b.product;
    store.event=reason='confirmed';
    update=null;
    return true;
  }
  function firmwareState(id){
    const b=find(id),store=slots.get(b);
    if(!store)return null;
    const u=update?.b===b?update:null;
    return {stable:store.images[store.stable].firmware,slot:store.stable,
      phase:u?.phase||store.event,candidate:u?.plan.firmware??null,
      running:b.power==='running'?b.product.firmware:null};
  }
  function stop(code='stopped'){
    if(update)rollback('cancelled');
    if(open())job.phase=job.applied?'uncertain':code;
    reason=code;
  }
  function select(id){
    stop('changed');
    selected=find(id)||null;
    job=null;
    reason=selected?'selected':id===room?'ambiguous':'choose';
    return !!selected;
  }
  function preview(level){
    if(update||open()||!selected?.paired||selected.power!=='running'||selected.review||(!selected.lit&&selected.level>0)||!integer(level))return null;
    const plan=Object.freeze({id:++serial,bulb:selected.id,room,zone:selected.zone,
      actor:'demo',boot:selected.boot,protocol:1,action:'brightness',level,revision:selected.revision,
      from:selected.level,created:time,expires:time+10});
    job={plan,phase:'preview',accepted:false,applied:false,reported:null};
    reason='preview';
    return plan;
  }
  // Live commands are never queued across a link loss. The earlier offline
  // brightness exercise uses preview() and retains its bounded queue.
  function previewAction(action,value){
    const b=selected;
    if(update||open()||!b?.paired||!b.online||b.power!=='running'||b.review||
       !b.product.capabilities.includes(action))return null;
    if(action==='on'||action==='off'){
      if(value!==undefined||b.lit===(action==='on'))return null;
      value=action==='on';
    }else{
      if(!b.lit)return null;
      if(action==='color'){
        if(!rgb(value))return null;
        value=value.toUpperCase();
      }else if(!integer(value))return null;
    }
    const from=action==='color'?b.color:typeof value==='boolean'?b.lit:b.level;
    if(from===value)return null;
    const plan=Object.freeze({id:++serial,bulb:b.id,room,zone:b.zone,actor:'demo',boot:b.boot,
      protocol:1,action,value,from,duration:action==='transition'?4:0,revision:b.revision,
      created:time,expires:time+10,live:true});
    job={plan,phase:'preview',accepted:false,applied:false,reported:null,steps:0};
    reason='preview';
    return plan;
  }
  function valid(){
    if(!open())return false;
    const p=job.plan;
    if(time>=p.expires){stop('expired');return false}
    if(p.live&&(!selected?.online||!selected.product.capabilities.includes(p.action))){stop('disconnected');return false}
    if(!selected?.paired||selected.power!=='running'||selected.boot!==p.boot||selected.id!==p.bulb||selected.revision!==p.revision+(p.live?job.steps:Number(job.applied))){
      stop('changed');return false;
    }
    return true;
  }
  function approve(plan,consent){
    if(!plan||plan!==job?.plan||job.phase!=='preview'||!valid())return null;
    if(consent!==true){stop('denied');return null}
    job.packet=Object.freeze({...plan,permit:Object.freeze({})});
    job.phase=reason='queued';
    return job.packet;
  }
  function matches(packet){
    // Explicit scope and opaque local permission. A copied envelope cannot change the request.
    const expected=job?.packet;
    if(!expected||!packet)return false;
    const fields=Object.getOwnPropertyDescriptors(packet);
    return Reflect.ownKeys(fields).length===Object.keys(expected).length&&
      Object.keys(expected).every(k=>fields[k]?.value===expected[k]);
  }
  function deliver(packet,id){
    const b=find(id);
    if(!b||!b.paired||b.power!=='running'||!matches(packet)||job.plan.bulb!==id)return 'blocked';
    if(b.lastId>=job.plan.id)return 'duplicate';
    if(job.phase!=='queued'||!valid())return 'blocked';
    if(!b.online)return 'queued';
    b.lastId=job.plan.id;
    job.accepted=true;
    job.phase=reason='accepted';
    return reason;
  }
  function apply(packet){
    if(!matches(packet)||job.phase!=='accepted'||!valid())return false;
    if(!selected.online){stop('disconnected');return false}
    if(job.plan.live){
      if(job.plan.action==='transition'){
        job.started=time;
        job.phase=reason='transitioning';
      }else commitLive(job.plan.value,true);
      return true;
    }
    // One synchronous fixture transition. Persist facts only, never the permit.
    selected.receipt=Object.freeze({id:job.plan.id,boot:selected.boot,level:job.plan.level,at:time});
    selected.review=true;
    selected.level=job.plan.level;
    selected.lit=true;
    selected.revision++;
    selected.effects++;
    job.applied=true;
    job.phase=reason='applied';
    return true;
  }
  function commitLive(value,final){
    const p=job.plan,b=selected;
    if(p.action==='on'||p.action==='off'){
      b.lit=value;
      if(value&&b.level===0)b.level=100;
    }else if(p.action==='color')b.color=value;
    else b.level=value;
    if(job.steps===0)b.effects++;
    job.steps++;
    b.revision++;
    b.receipt=Object.freeze({bulb:b.id,id:p.id,boot:b.boot,revision:b.revision,action:p.action,value,level:b.level,at:time});
    if(final){
      job.applied=true;
      b.review=true;
      job.phase=reason='applied';
    }
  }
  function manual(id,level){
    const b=find(id);
    if(!b||b.power!=='running'||update?.b===b||!integer(level))return false;
    if(b===selected)stop('manual');
    b.revision++;
    b.level=level;
    b.lit=true;
    return true;
  }
  function report(packet,id,level){
    if(!matches(packet)||job.phase!=='applied'||!valid()||id!==selected.id||
       !selected.online)return false;
    const p=job.plan;
    if(p.action==='color'){
      if(!rgb(level))return false;
      level=level.toUpperCase();
    }else if(p.action==='on'||p.action==='off'){
      if(typeof level!=='boolean')return false;
    }else if(!integer(level))return false;
    selected.review=false;
    job.reported=level;
    job.phase=reason=level===(p.live?p.value:p.level)?'matched':'mismatch';
    return true;
  }
  function online(id,on){
    const b=find(id);
    if(!b||update?.b===b||!b.paired||b.power!=='running'||typeof on!=='boolean')return false;
    b.online=on;
    if(b===selected&&on&&job?.phase==='queued')deliver(job.packet,id);
    if(b===selected&&!on&&open()&&(job.plan.live||['accepted','applied'].includes(job.phase)))stop('disconnected');
    return true;
  }
  // A cold boot has no queued work or restored brightness. The simulated device
  // ledger and pairing revocation outlive a boot, unlike its command capability.
  function powerDown(id,mode){
    const b=find(id);
    if(!b||b.power!=='running'||!['loss','shutdown'].includes(mode))return false;
    if(update?.b===b)clearCandidate(b,'interrupted');
    b.power=mode;
    b.online=false;
    b.level=0;
    b.lit=false;
    b.revision++;
    if(selected===b){job=null;reason=mode}
    return true;
  }
  function start(id){
    const b=find(id);
    if(!b||b.power==='running')return false;
    b.boot++;
    b.power='running';
    if(selected===b)reason='started';
    return true;
  }
  function restart(id){
    const b=find(id);
    if(!b||b.power!=='running')return false;
    return powerDown(id,'shutdown')&&start(id);
  }
  // Faults affect only the simulated read response, never the receiver state.
  function receiptForRead(r,mode){
    if(mode==='valid'||!r)return r;
    if(mode==='missing')return null;
    const copy={...r};
    switch(mode){
      case 'foreign':copy.bulb='SIM-2';break;
      case 'truncated':delete copy.bulb;break;
      case 'wrong-id':copy.id++;break;
      case 'wrong-boot':copy.boot++;break;
      case 'wrong-action':copy.action='off';break;
      case 'wrong-revision':copy.revision++;break;
      case 'wrong-time':copy.at=-1;break;
      case 'wrong-type':copy.value=String(copy.value);break;
      case 'corrupt':copy.level=0;break;
      default:throw new TypeError('Unknown receipt fixture');
    }
    return Object.freeze(copy);
  }
  // Synthetic delivery signal only. No receipt data leaves the lamp here.
  let delayedFor=null;
  function signalLate(id){
    const b=find(id);
    if(!b||b!==selected||b.review||!b.receipt||delayedFor!==b.receipt)return false;
    delayedFor=null;
    b.review=true;
    return true;
  }
  function review(id,consent,mode='valid'){
    const b=find(id);
    if(!b||b!==selected||!b.online||!b.paired||!b.review||open()||consent!==true)return null;
    b.review=false;
    delayedFor=mode==='valid'?null:b.receipt;
    return Object.freeze({receipt:receiptForRead(b.receipt,mode),current:b.level,physicalVerified:false});
  }
  function revoke(id){
    const b=find(id);
    if(!b)return false;
    if(update?.b===b)rollback('revoked');
    b.paired=false;b.revision++;
    if(b===selected)stop('revoked');
    return true;
  }
  function advance(seconds){
    if(!Number.isSafeInteger(seconds)||seconds<0||time+seconds>1000000)return false;
    time+=seconds;
    if(update&&time>=update.plan.expires)rollback('timeout');
    if(open()&&valid()&&job.phase==='transitioning'){
      const p=job.plan,elapsed=Math.min(p.duration,time-job.started);
      // Only the simulated clock can progress a transition. Replaying a packet
      // or advancing by zero cannot produce a second write.
      while(job.steps<elapsed&&valid()){
        const n=job.steps+1;
        commitLive(Math.round(p.from+(p.value-p.from)*n/p.duration),n===p.duration);
      }
    }
    return true;
  }
  function view(){
    return {time,selected:selected?.id??null,reason,bulbs:bulbs.map(b=>({...b})),
      command:job?{...job.plan,steps:job.steps,phase:job.phase,accepted:job.accepted,applied:job.applied,
        reported:job.reported,physicalVerified:false}:null};
  }
  return Object.freeze({previewAction,manual,propose,authorizeUpdate,progress,health,firmwareState,powerDown,start,restart,review,signalLate,select,preview,approve,deliver,apply,report,online,revoke,advance,stop:()=>stop(),view});
}
const api=Object.freeze({create,fixture});
if(typeof module==='object')module.exports=api;else root.JarvisBulbs=api;
})(globalThis);
