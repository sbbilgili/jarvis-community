// One in-memory synthetic volume. The only commit is a single serialized replacement.
(function(root,build){
  if(typeof module==='object'&&module.exports)module.exports=build(require('./backup.js'));
  else root.JarvisRestoreSession=build(root.JarvisBackup);
})(globalThis,B=>{
  'use strict';
  const stamp=Date.UTC(2026,11,29,9);
  const task=(id,title)=>({id,title,done:false});
  const note=(id,text)=>({id,text,priority:'normal',requires:null});
  const alarm=(id,title,h)=>({id,title,at:stamp+h*3600000});
  function fixture(mode='time'){
    const current={revision:6,nextId:5,tasks:[task(1,'Saha planı'),task(2,'Ekip listesi')],
      workNotes:[note(1,'Giriş kuzey kapısından')],reminders:[alarm(3,'Buluşma',1),alarm(4,'Ara kontrol',2)]};
    const incoming={revision:4,nextId:6,tasks:[task(1,'Saha planı'),task(2,'Kroki kontrolü')],
      workNotes:[note(1,mode==='notes'?'Giriş batı kapısından':current.workNotes[0].text),note(2,'Ölçeği doğrula')],
      reminders:[alarm(3,'Buluşma',1),alarm(4,'Ara kontrol',3),alarm(5,'Rapor teslimi',4)]};
    const file=mode==='broken'?'{':B.encode(incoming,stamp,'work');
    return {current,incoming,file};
  }
  function pair(mode='time'){
    const {current,incoming,file}=fixture(mode);
    // One backup, two independent clients. State and completion share one commit.
    let volume=JSON.stringify({state:current,receipt:null,writes:0}),full=false;
    const read=()=>JSON.parse(volume).state;
    function panel(name){
      let pending=null,online=true;
      function cancel(){pending=null}
      function preview(){
        cancel();
        if(!online)return {error:'offline'};
        try{
          const {state:base,receipt}=JSON.parse(volume);
          const diff=B.compare(base,file,'work');
          const plan=receipt||!diff.counts.add?null:
            diff.counts.conflict?diff.reviewIndependent():diff.reviewSelected([]);
          const next=plan?plan.apply(base):base;
          const ticket=next.revision===base.revision?null:Object.freeze({});
          if(ticket)pending={ticket,plan,queued:false};
          return {ticket,rows:diff.rows,next,source:JSON.parse(JSON.stringify(incoming))};
        }catch{return {error:'invalid'}}
      }
      // Requests may arrive in either order. A queued request is not a commit.
      function queue(ticket,explicit){
        if(!online||!pending||pending.queued||ticket!==pending.ticket||explicit!==true)
          return ()=> 'denied';
        const request=pending;
        request.queued=true;
        return function deliver(loseReply=false){
          if(!online||pending!==request)return 'denied';
          cancel();
          // Synchronous critical section. No callbacks between validation and swap.
          const {state,receipt,writes}=JSON.parse(volume);
          if(receipt)return 'already';
          let next;
          try{next=request.plan.apply(state)}catch{return 'stale'}
          if(full)return 'full';
          volume=JSON.stringify({state:next,writes:writes+1,receipt:{name,revision:next.revision}});
          if(loseReply===true){online=false;return 'unknown'}
          return 'saved';
        };
      }
      function restart(){cancel();online=true}
      return Object.freeze({read:()=>online?read():null,preview,queue,cancel,online:()=>online,
        confirm:(ticket,explicit)=>queue(ticket,explicit)(),
        disconnect(){cancel();online=false},reconnect:restart,
        restart:reboot,quota(value){full=value===true},
        edit(){
          if(!online||full)return false;
          const data=JSON.parse(volume);
          data.state.workNotes[0].text='Giriş güney kapısından';
          data.state.revision++;
          volume=JSON.stringify(data);
          return true;
        }});
    }
    const A=panel('A'),Bpanel=panel('B');
    function reboot(){
      A.reconnect();Bpanel.reconnect();
      volume=JSON.stringify(JSON.parse(volume));
    }
    return Object.freeze({A,B:Bpanel,read,restart:reboot,writes:()=>JSON.parse(volume).writes,receipt:()=>JSON.parse(volume).receipt});
  }
  return Object.freeze({create:(mode='notes')=>pair(mode).A,pair,fixture});
});
