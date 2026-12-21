// A single encrypted snapshot per mode and language. Storage is supplied by the host.
(function(root,build){
  if(typeof module==='object'&&module.exports)module.exports=build(require('./chat.js'));
  else root.JarvisChatMemory=build(root.JarvisChat);
})(globalThis,Chat=>{
  'use strict';
  const fail=code=>{throw Error(code)};
  const encode=text=>new TextEncoder().encode(text);
  const check=signal=>{if(signal?.aborted)fail('cancelled')};
  const validate=pairs=>!!Chat.modelInput('check',pairs)&&Array.isArray(pairs);
  function base64(bytes){
    let raw='';
    for(const byte of bytes)raw+=String.fromCharCode(byte);
    return btoa(raw);
  }
  function unpack(value){
    if(typeof value!=='string'||value.length>128000||!value.startsWith('v1.'))fail('unlock');
    const raw=value.slice(3);
    const bytes=Uint8Array.from(atob(raw),ch=>ch.charCodeAt(0));
    if(bytes.length<=44||base64(bytes)!==raw)fail('unlock');
    return {salt:bytes.slice(0,16),iv:bytes.slice(16,28),cipher:bytes.slice(28)};
  }
  function create({language,mode,crypto,storage,locks}){
    if(!['tr','en'].includes(language)||!['sample','practice','live'].includes(mode))fail('scope');
    const slot='jarvis.community.v1.memory.'+mode+'.'+language;
    // Existing personal and standalone saves retain their original authenticated scope.
    const scope=typeof storage?.keyFor==='function'?storage.keyFor(slot):slot;
    const inspect=()=>{
      try{return storage.getItem(slot)}catch{fail('storage')}
    };
    function guard(expected,signal){
      check(signal);
      if(inspect()!==expected)fail('changed');
    }
    function commit(expected,value,signal){
      const write=()=>{
        guard(expected,signal);
        try{
          if(value===null)storage.removeItem(slot);
          else storage.setItem(slot,value);
        }catch{fail('storage')}
        if(inspect()!==value)fail('storage');
      };
      if(!locks?.request)return write();
      // Withdraw a closed panel from the queue. The guard inside write still
      // covers a grant racing with cancellation.
      check(signal);
      return signal?locks.request(scope,{signal},write):locks.request(scope,write);
    }
    function credentials(password){
      if(typeof password!=='string'||password.trim().length<12||password.length>128)fail('password');
      if(!crypto?.subtle||!crypto.getRandomValues)fail('crypto');
    }
    async function derive(password,salt){
      const material=await crypto.subtle.importKey('raw',encode(password),'PBKDF2',false,['deriveKey']);
      return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:600000,hash:'SHA-256'},
        material,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
    }
    const params=iv=>({name:'AES-GCM',iv,additionalData:encode(scope),tagLength:128});
    async function save({turns,password,expected,replace=false,signal}){
      guard(expected,signal);
      if(expected!==null&&replace!==true)fail('confirm');
      if(!validate(turns))fail('invalid');
      credentials(password);
      const plain=encode(JSON.stringify(turns.map(({question,answer})=>({question,answer}))));
      let value;
      try{
        const salt=crypto.getRandomValues(new Uint8Array(16));
        const iv=crypto.getRandomValues(new Uint8Array(12));
        const key=await derive(password,salt);
        const cipher=await crypto.subtle.encrypt(params(iv),key,plain);
        const bytes=new Uint8Array(28+cipher.byteLength);
        bytes.set(salt);bytes.set(iv,16);bytes.set(new Uint8Array(cipher),28);
        value='v1.'+base64(bytes);
      }catch{fail('crypto')}
      finally{plain.fill(0)}
      return commit(expected,value,signal);
    }
    async function open({expected,password,signal}){
      guard(expected,signal);
      credentials(password);
      let turns,plain;
      try{
        const {salt,iv,cipher}=unpack(expected);
        const key=await derive(password,salt);
        plain=new Uint8Array(await crypto.subtle.decrypt(params(iv),key,cipher));
        turns=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(plain));
        if(!validate(turns))fail('unlock');
      }catch{fail('unlock')}
      finally{plain?.fill(0)}
      guard(expected,signal);
      return turns;
    }
    async function erase({expected,confirm=false,signal}){
      if(confirm!==true||typeof expected!=='string')fail('confirm');
      return commit(expected,null,signal);
    }
    return Object.freeze({inspect,save,open,erase});
  }
  return Object.freeze({create});
});
