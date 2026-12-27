// Each simulated utterance owns one callback. No transcript or event log is kept.
(function(root,build){
  if(typeof module==='object'&&module.exports)module.exports=build(require('./wake.js'));
  else root.JarvisWakeEvents=build(root.JarvisWake);
})(globalThis,detect=>{
  'use strict';
  return function create(notify){
    let active=null,enabled=true;
    function setEnabled(value){
      enabled=value===true;
      if(!enabled)cancel();
    }
    function cancel(){active=null}
    function begin(language){
      cancel();
      if(language!=='tr'&&language!=='en')throw TypeError('language');
      // A callback issued while off must remain inert after re-enabling.
      if(!enabled)return ()=>{};
      function receive(event){
        if(active!==receive||event?.final!==true)return;
        active=null;
        notify(detect({text:event.text,language,final:true}));
      }
      active=receive;
      return receive;
    }
    return Object.freeze({begin,cancel,setEnabled});
  };
});
