// Tab-only. No credentials, DOM references, storage writes or automatic replay.
(function(root,build){
 if(typeof module==='object'&&module.exports)module.exports=build();
 else root.JarvisDrafts=build();
})(globalThis,()=>{
 const fields=Object.freeze(['task','note','rem','at','text']);
 function create(){
  const slots=new Map();
  function check(p){if(!['personal','work'].includes(p))throw Error('profile')}
  function capture(p,data,bound){
   check(p);
   const row={};
   for(const k of fields){
    if(typeof data[k]!=='string')throw Error('invalid');
    row[k]=data[k];
   }
   if(!fields.some(k=>row[k]))return;
   slots.set(p,Object.freeze({row:Object.freeze(row),bound:!!bound}));
  }
  function review(p){check(p);return slots.get(p)}
  function take(p,ticket,allowed,unlocked,empty){
   if(!ticket||review(p)!==ticket||allowed!==true||!empty||(ticket.bound&&!unlocked))throw Error('locked');
   slots.delete(p);return ticket.row;
  }
  function clear(p){check(p);slots.delete(p)}
  return {capture,review,take,clear,dirty:()=>slots.size>0};
 }
 return {fields,create};
});
