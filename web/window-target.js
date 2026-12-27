// Pure synthetic observations only. No OS adapter or input actions.
(function(root){
  'use strict';
  const fields=['app','start','id','title','profile','revision','scale','originX','originY','width','height'];
  const validId=v=>typeof v==='string' && v.trim().length>0;
  function inspect(scene,id){
    if(!validId(id))return 'choose';
    if(!Array.isArray(scene))return 'invalid';
    const matches=scene.filter(w=>w?.id===id);
    if(matches.length!==1)return 'ambiguous';
    const w=matches[0];
    if(w.app!=='Jarvis.Fixture'||!validId(w.start)||!validId(w.profile)||!validId(w.title)||
       !Number.isSafeInteger(w.revision)||w.revision<0)return 'invalid';
    if(w.modal!==false||w.visible!==true||w.blocked!==false)return 'blocked';
    if(!Array.isArray(w.controls))return 'invalid';
    const buttons=w.controls.filter(c=>c?.id==='preview');
    if(buttons.length!==1)return 'ambiguous';
    const c=buttons[0];
    if(c.role!=='button'||c.name!=='Önizle'||c.intent!=='preview'||c.enabled!==true||c.visible!==true)return 'role';
    const {x,y,width,height}=c;
    if(![1,1.25,1.5].includes(w.scale)||
       ![x,y,width,height,w.width,w.height,w.originX,w.originY].every(v=>Number.isSafeInteger(v)&&Math.abs(v)<=100000)||
       x<0||y<0||width<=0||height<=0||x+width>w.width||y+height>w.height)return 'bounds';
    const key=JSON.stringify([...fields.map(k=>w[k]),x,y,width,height]);
    // Logical window units to physical monitor coordinates. Keep fractional edges.
    return {key,rect:Object.freeze({left:w.originX+x*w.scale,top:w.originY+y*w.scale,
      width:width*w.scale,height:height*w.scale})};
  }
  function create(now=()=>performance.now()){
    let grant=null,pending=null,mark=null;
    function stop(reason='revoked'){
      grant=pending=mark=null;
      return reason;
    }
    function begin(scene,id){
      stop();
      const target=inspect(scene,id);
      if(typeof target==='string')return target;
      grant={id,key:target.key,time:now()};
      pending=Object.freeze({});
      return pending;
    }
    function check(scene){
      if(!grant)return 'revoked';
      const age=now()-grant.time;
      if(!Number.isFinite(age)||age<0||age>=(pending?1000:12000))return stop('expired');
      const t=inspect(scene,grant.id);
      if(typeof t==='string')return stop(t);
      if(t.key!==grant.key)return stop('changed');
      return t;
    }
    function accept(ticket,observation,current){
      if(!pending||ticket!==pending)return 'stale';
      const t=check(observation);
      if(typeof t==='string')return t;
      const live=check(current);
      if(typeof live==='string')return live;
      pending=null;
      mark=Object.freeze({id:grant.id,rect:live.rect});
      return 'shown';
    }
    function read(scene){
      const result=check(scene);
      return typeof result==='string'?result:mark||'pending';
    }
    return Object.freeze({begin,accept,read,stop});
  }
  const api=Object.freeze({create,inspect});
  if(typeof module==='object')module.exports=api;
  else root.JarvisWindowTarget=api;
})(globalThis);
