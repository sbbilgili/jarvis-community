// A separate, authenticated slot for a single task context. Never a chat turn or an action.
(function(root,build){
  if(typeof module==='object'&&module.exports)module.exports=build(require('./chat-memory.js'));
  else root.JarvisTaskContext=build(root.JarvisChatMemory);
})(globalThis,Memory=>{
  'use strict';
  const slot='jarvis.community.v1.memory.task-context',schema='task-context-v1';
  const fail=code=>{throw Error(code)};
  function clean(data){
    const out={};
    if(!data||Object.keys(data).length!==3)fail('invalid');
    for(const [k,n] of [['task',100],['note',500],['reminder',200]]){
      const v=data[k];
      if(!Object.hasOwn(data,k)||typeof v!=='string'||v.length>n||/[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/.test(v))fail('invalid');
      out[k]=v.trim();
    }
    if(!out.task&&!out.note&&!out.reminder)fail('invalid');
    return Object.freeze(out);
  }
  function create({session,crypto,locks,clock=()=>performance.now(),fresh=()=>true}){
    const store=session.storage,key=store.keyFor(slot);
    let pending=null,running=null,opened=null,previous=null,closed=false;
    function guard(){
      if(closed||!session.can('edit')||!session.can('chat')||!fresh())fail('stale');
    }
    function validTime(start){
      const delta=clock()-start;
      if(!Number.isFinite(delta)||delta<0||delta>=60000)fail('expired');
    }
    function writing(kind){
      guard();
      if(!running||running.signal.aborted||running.kind!==kind)fail('denied');
      validTime(running.start);
    }
    // Reuse the existing protected snapshot codec. The adapter never accepts a caller-supplied key.
    const vault=Memory.create({language:'tr',mode:'practice',crypto,locks,storage:{
      keyFor:()=>key,
      getItem:()=>{guard();return store.getItem(slot)},
      setItem:(_,v)=>{writing('save');store.setItem(slot,v)},
      removeItem:()=>{writing('forget');store.removeItem(slot)}
    }});
    function cancel(){
      pending=null;
      running?.controller.abort();running=null;
    }
    function close(){closed=true;cancel();opened=previous=null}
    function start(kind,time=clock()){
      const controller=new AbortController();
      running={kind,start:time,controller,signal:controller.signal};
      return running;
    }
    async function recall(password){
      cancel();guard();opened=previous=null;
      const expected=vault.inspect();
      if(expected===null)fail('empty');
      const job=start('read');
      try{
        const pairs=await vault.open({password,expected,signal:job.signal});
        guard();
        if(job!==running||pairs.length!==1||pairs[0].question!==schema)fail('stale');
        const data=clean(JSON.parse(pairs[0].answer));
        opened=expected;previous=data;
        return data;
      }finally{if(job===running)running=null}
    }
    function preview(kind,input){
      if(running)fail('busy');
      pending=null;guard();
      if(!['save','forget'].includes(kind))fail('denied');
      const expected=vault.inspect();
      if(expected!==opened)fail('changed');
      if(kind==='forget'&&expected===null)fail('empty');
      const data=kind==='save'?clean(input):previous;
      if(kind==='save'&&JSON.stringify(data)===JSON.stringify(previous))fail('same');
      const ticket=Object.freeze({kind,data,replace:expected!==null});
      pending={ticket,expected,start:clock()};
      return ticket;
    }
    async function confirm(ticket,approved,password){
      const plan=pending;
      if(!plan||plan.ticket!==ticket)fail('stale');
      pending=null;
      if(approved!==true||!locks?.request)fail('denied');
      guard();validTime(plan.start);
      const job=start(ticket.kind,plan.start),expected=plan.expected,signal=job.signal;
      try{
        if(ticket.kind==='forget')await vault.erase({expected,confirm:true,signal});
        else await vault.save({expected,password,turns:[{question:schema,answer:JSON.stringify(ticket.data)}],
          replace:ticket.replace,signal});
        opened=previous=null;
      }finally{if(job===running)running=null}
    }
    return Object.freeze({key,close,cancel,recall,preview,confirm,exists:()=>vault.inspect()!==null});
  }
  return Object.freeze({create,slot});
});
