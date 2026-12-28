// A single in-memory hub serializes simulated clients. No network adapters.
(function(root){
'use strict';
const lighting=typeof module==='object'?require('./motion-light.js'):root.JarvisMotionLight;
const modes=['valid','missing','corrupt','foreign','truncated','wrong-id','wrong-boot',
       'wrong-action','wrong-revision','wrong-time','wrong-type'];
function create(receiptMode='valid'){
  if(!modes.includes(receiptMode))
    throw new TypeError('Unknown receipt fixture');
  let hub=lighting.createRebinding(),owner=null,now=0,epoch=1;
  let unresolved=null,outcome=null;
  // Keep the original immutable expectation, never an old approval.
  const seen=new Set([receiptMode]);
  const waiting=()=>!!unresolved&&!outcome;
  let lateReady=false;
  const canRead=()=>waiting()||lateReady;
  function arrive(mode){
    if(outcome?.result!=='uncertain'||!unresolved||lateReady||!modes.includes(mode)||
       seen.has(mode)||mode==='missing'||!hub.signalLate())return false;
    seen.add(mode);
    receiptMode=mode;
    lateReady=true;
    retire();
    return true;
  }
  // Independent proofs are not read grants. Only the first authorized read
  // can enter the synchronous receiver operation for this delivery.
  const requests=new Map(),proofs=new Map();
  let lateReads=0,lastReader=null;
  function retire(){
    requests.clear();
    proofs.clear();
    owner=null;
    epoch++;
  }
  function client(name){
    // Each method is tied to the requesting client. Never infer ownership
    // from a display name, copied request fields or a previous winner.
    const owns=session=>!!owner&&owner.name===name&&owner.session===session;
    const proved=session=>!!session&&proofs.get(name)?.session===session;
    function begin(){
      const {scope,manual}=hub.view();
      if(name==='mobileB'&&!lateReady)return null;
      if(owner||proofs.has(name)||(outcome&&!lateReady)||(unresolved?name==='desktop':manual))return null;
      const request=Object.freeze({name,epoch,bulb:scope.bulb,room:scope.id,expires:now+15000});
      requests.set(name,request);
      return request;
    }
    function confirm(request,id,room,consent){
      if(!request||requests.get(name)!==request||owner)return null;
      requests.delete(name);
      if(lateReady&&consent!==true){retire();return null;}
      if(consent!==true||request.epoch!==epoch||now>=request.expires||
          request.bulb!==id||request.room!==room)return null;
      const session=Object.freeze({name,epoch,bulb:id});
      if(lateReady){
        const {scope}=hub.view();
        if(scope.bulb!==id||scope.id!==room||unresolved.bulb!==id||unresolved.room!==room)return null;
        proofs.set(name,{session,scope,expires:now+15000});
        return session;
      }
      // No asynchronous work between checking the slot and installing the owner.
      const challenge=hub.inspect(id);
      if(!challenge||!hub.verify(challenge,id,room,true))return null;
      owner={name,session,scope:challenge.scope,readUntil:unresolved?now+15000:null};
      requests.clear();
      return session;
    }
    function release(session){
      if(proved(session)){retire();return true;}
      if(!owns(session))return false;
      hub.change('stop');
      retire();
      return true;
    }
    // The disconnected desktop cannot retry. A fresh mobile session is
    // restricted to a single receipt read, with its own explicit consent.
    function sendWithoutReply(session,ticket,consent){
      if(name!=='desktop'||!owns(session)||unresolved||outcome)return false;
      const pending=hub.decide(ticket,owner.scope,consent,true);
      if(!pending)return false;
      unresolved=pending;
      hub.change('stop');
      retire();
      return 'disconnected';
    }
    function readReceipt(session,consent){
      return consume(session,consent,false);
    }
    function readWithoutReply(session,consent){
      return lateReady?consume(session,consent,true):null;
    }
    function consume(session,consent,dropReply){
      if(name==='desktop'||!canRead())return null;
      if(lateReady){
        if(!proved(session))return null;
        const proof=proofs.get(name);
        // Invalidate both proofs and pending challenges before opening the lamp.
        retire();
        if(consent!==true||now>=proof.expires||proof.scope!==hub.view().scope)return null;
        const challenge=hub.inspect(session.bulb);
        if(!challenge||!hub.verify(challenge,session.bulb,proof.scope.id,true))return null;
        owner={name,session,scope:proof.scope};
      }else if(!owns(session))return null;
      if(consent!==true){release(session);return null;}
      const read=hub.reconcile(owner.scope,unresolved,true,receiptMode);
      // The receiver already consumed this delivery. Crash before publishing
      // any fields or a success status to either phone. Keep only a tombstone.
      if(read&&dropReply){
        lateReads++;
        lastReader=null;
        lateReady=false;
        unresolved=null;
        outcome=Object.freeze({result:'uncertain',reason:'reply-lost'});
        restart();
        return null;
      }
      if(read){
        if(lateReady){lateReads++;lastReader=name;}
        lateReady=false;
        if(read.result!=='uncertain')unresolved=null;
        outcome=read;
      }
      release(session);
      return read;
    }
    return Object.freeze({begin,confirm,release,sendWithoutReply,readReceipt,readWithoutReply,
      grant:(session,source)=>owns(session)&&!unresolved?hub.grant(owner.scope,source):null,
      revoke:(session,channel)=>owns(session)&&hub.revoke(channel),
      preview:session=>owns(session)?hub.view().state?.proposal??null:null,
      decide:(session,ticket,consent)=>owns(session)&&!unresolved&&hub.decide(ticket,owner.scope,consent)
    });
  }
  function takeover(level){
    if(!hub.takeover(level))return false;
    retire();
    return true;
  }
  function restart(){
    hub=hub.restart();
    retire();
  }
  function advance(ms){
    if(!Number.isSafeInteger(ms)||ms<0||!Number.isSafeInteger(now+ms)||!hub.advance(ms))return false;
    now+=ms;
    if(owner&&unresolved&&now>=owner.readUntil){hub.change('stop');retire();}
    for(const proof of proofs.values())if(now>=proof.expires){retire();break;}
    for(const [name,r] of requests)if(now>=r.expires)requests.delete(name);
    return true;
  }
  function view(){
    const {scope,manual,sends,level,devices,boot}=hub.view();
    return {verified:[...proofs.keys()],lateReads,lastReader,awaitingRead:canRead(),lateReady,otherSeen:seen.has('wrong-id'),outcome,owner:owner?.name??null,pending:[...requests.keys()],epoch,boot,manual,
      bulb:scope.bulb,room:scope.id,level,sends,effects:devices[0].effects};
  }
  return Object.freeze({desktop:client('desktop'),mobile:client('mobile'),mobileB:client('mobileB'),arrive,advance,view,restart,takeover});
}
const api=Object.freeze({create});
if(typeof module==='object')module.exports=api;else root.JarvisPairRace=api;
})(globalThis);
