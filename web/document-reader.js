// Only the trusted host supplies the read function. No file paths or command APIs.
(function(root,create){
  if(typeof module==='object'&&module.exports)module.exports=create;
  else root.JarvisDocumentReader=create;
})(globalThis,(now)=>{
  'use strict';
  now ??= ()=>performance.now();
  const limit=65536,deadline=3000;
  let active=null;
  function cancel(){active?.('cancelled')}
  async function open(selection){
    cancel();
    if(!Array.isArray(selection)||selection.length!==1)return {status:'invalid'};
    const source=selection[0];
    const fields=['kind','name','type','size','read'];
    if(!source||Reflect.ownKeys(Object(source)).length!==fields.length||
       !fields.every(k=>Object.hasOwn(source,k)))return {status:'invalid'};
    const {kind,name,type,size,read}=source;
    if(kind!=='file'||typeof name!=='string'||name.length>160||
       !/^[^\\/:*?"<>|\x00-\x1f]+\.txt$/i.test(name)||type!=='text/plain'||
       !Number.isSafeInteger(size)||size<=0||typeof read!=='function')return {status:'invalid'};
    if(size>limit)return {status:'large'};
    const controller=new AbortController(),start=now();
    return new Promise(resolve=>{
      function finish(status,text){
        if(active!==finish)return;
        active=null;
        clearTimeout(timer);
        if(status==='cancelled'||status==='timeout')controller.abort();
        resolve(status==='ok'?{status,text}:{status});
      }
      const timer=setTimeout(()=>finish('timeout'),deadline);
      active=finish;
      function accept(bytes){
        if(active!==finish)return;
        const elapsed=now()-start;
        if(!Number.isFinite(elapsed)||elapsed<0||elapsed>=deadline)return finish('timeout');
        if(!(bytes instanceof Uint8Array)||bytes.byteLength!==size)return finish('invalid');
        let text;
        try{text=new TextDecoder('utf-8',{fatal:true}).decode(bytes)}
        catch{return finish('encoding')}
        if(!text.trim()||/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(text))return finish('encoding');
        finish('ok',text);
      }
      try{Promise.resolve(read(controller.signal)).then(accept).catch(()=>finish('error'))}
      catch{finish('error')}
    });
  }
  return Object.freeze({open,cancel});
});
