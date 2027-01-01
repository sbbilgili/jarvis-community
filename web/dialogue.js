(function(root,build){
 if(typeof module==='object'&&module.exports)module.exports=build(require('./local-session.js'));
 else root.JarvisDialogue=build(root.JarvisLocalSession);
})(globalThis,Local=>{
 'use strict';
 // Only this offline exercise interprets these example follow-ups.
 function answer({language,question,history=[]}){
  const tr=language==='tr';
  const follow=tr?/^(örnek ver|bir örnek ver|özetle|daha kısa|neden|peki neden)[?.!]*$/iu:
    /^(give (me )?an example|example|summarize|shorter|why|why is that)[?.!]*$/i;
  const asking=follow.test(question);
  const subject=asking?[...history].reverse().find(x=>!follow.test(x.question))?.question:question;
  if(!subject)return tr?'Hangi konudan söz ediyorsun?':'Which topic do you mean?';
  const topic=subject.slice(0,160);
  if(!asking)return tr?'“'+topic+'” konusunu bir örnek ve bir sonuçla ele alalım.':'Let’s explore “'+topic+'” with an example and a conclusion.';
  if(/örnek|example/i.test(question))return tr?'Örnek: “'+topic+'” hakkında 30 saniyelik bir video hazırla.':'Example: make a 30-second video about “'+topic+'”.';
  if(/neden|why/i.test(question))return tr?'Çünkü kısa bir örnek “'+topic+'” konusunu somutlaştırır.':'A short example makes “'+topic+'” easier to understand.';
  return tr?'Kısaca: “'+topic+'” için tek bir örnek seç.':'In brief: pick one example for “'+topic+'”.';
 }
 function create({language='tr',profile='personal',respond,alternate=respond,timeout=6000,now=()=>performance.now()}){
  let session,active=null,reading=null,permit=null;
  const recent=()=>session.recent();
  function stop(){
   const busy=!!(active||reading||permit);
   active=null;reading=null;permit=null;
   session?.cancel();
   return busy;
  }
  function reset(nextProfile=profile,nextLanguage=language){
   if(!['personal','work'].includes(nextProfile)||!['tr','en'].includes(nextLanguage))return false;
   stop();session?.clear();profile=nextProfile;language=nextLanguage;
   session=Local.create({language,first:respond,second:alternate,timeout,now});
   return true;
  }
  if(!reset())throw TypeError('scope');
  function select(id){
   if(id!=='A'&&id!=='B')return false;
   if(id===session.model())return true;
   stop();
   return session.select(id);
  }
  function state(){
   if(permit&&now()>=permit.expires)permit=null;
   return active?'waiting':reading?'reading':permit?'listening':'idle';
  }
  async function send(text,include=false){
   if(state()!=='idle')return {status:'busy'};
   const token=active={};
   const result=await session.send(text,include);
   if(active!==token)return {status:'stale'};
   active=null;
   if(result.status!=='ok')return result;
   const ticket=reading=Object.freeze({});
   return {...result,ticket};
  }
  function finish(ticket){
   if(!reading||ticket!==reading)return false;
   reading=null;return true;
  }
  function listen(approved){
   if(approved!==true||state()!=='idle')return null;
   permit=Object.freeze({expires:now()+15000});
   return permit;
  }
  function draft(ticket,text){
   if(state()!=='listening'||ticket!==permit)return null;
   permit=null;
   if(typeof text!=='string'||text.length>1000||!text.trim())return null;
   return text.trim();
  }
  return Object.freeze({send,stop,reset,recent,finish,state,listen,draft,select,model:()=>session.model()});
 }
 return Object.freeze({create,answer});
});
