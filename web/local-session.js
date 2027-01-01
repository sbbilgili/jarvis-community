// Local-only provider contract. The caller supplies two trusted in-process fixtures.
// No URL, provider supplied by a message, network client or fallback is accepted.
(function(root,build){
  if(typeof module==='object' && module.exports)module.exports=build(require('./chat.js'));
  else root.JarvisLocalSession=build(root.JarvisChat);
})(globalThis,Chat=>{
  'use strict';
  function create({language='tr',first,second,timeout=3000,now=()=>performance.now()}){
    if(!['tr','en'].includes(language)||typeof first!=='function'||typeof second!=='function'||
       !Number.isInteger(timeout)||timeout<1||timeout>120000||typeof now!=='function')throw TypeError('local options');
    const models=new Map([['A',first],['B',second]]);
    let model='A',active=null,history=[],connected=true;
    const recent=()=>history.map(row=>({...row}));
    function stop(status){
      if(!active)return false;
      const ticket=active;
      active=null;
      clearTimeout(ticket.timer);
      ticket.resolve({status});
      ticket.chat.clear();
      return true;
    }
    function select(id){
      if(!models.has(id))return false;
      if(id!==model){model=id;stop('switched')}
      return true;
    }
    function send(question,include=false){
      if(active)return Promise.resolve({status:'busy'});
      if(!connected)return Promise.resolve({status:'offline'});
      if(!Chat.modelInput(question))return Promise.resolve({status:'invalid'});
      const chat=Chat.create(language,models.get(model));
      if(include===true&&history.length)chat.restore(recent());
      const deadline=now()+timeout;
      return new Promise(resolve=>{
        const ticket={chat,resolve};
        active=ticket;
        ticket.timer=setTimeout(()=>{if(active===ticket)stop('timeout')},timeout);
        chat.send(question,include===true).then(result=>{
          if(active!==ticket)return;
          if(now()>=deadline){stop('timeout');return}
          clearTimeout(ticket.timer);
          active=null;
          if(result.status==='ok')history=chat.recent();
          resolve(result);
        });
      });
    }
    return Object.freeze({send,select,recent,model:()=>model,cancel:()=>stop('cancelled'),
      clear(){history=[];stop('cleared')},
      disconnect(){connected=false;stop('offline')},
      reconnect(){connected=true}});
  }
  return Object.freeze({create});
});
