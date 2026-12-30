// Two synthetic identities. No access to live profiles, files or storage.
(function(root,build){
  if(typeof module==='object'&&module.exports)module.exports=build(require('./backup.js'),require('./receipt-review.js'));
  else root.JarvisProfileTrial=build(root.JarvisBackup,root.JarvisReceiptReview);
})(globalThis,(B,R)=>{
  'use strict';
  const stamp=Date.UTC(2026,11,29,9);
  function fixture(id){
    if(id!=='A'&&id!=='B')throw Error('profile');
    const tag=id==='A'?'Atlas':'Mercan';
    const space={name:'Proje',id:(id==='A'?'11111111':'22222222')+'-1111-4111-8111-111111111111'};
    const sample=(title,note,alarm,h)=>({revision:6,nextId:3,
      tasks:[{id:1,title:tag+' '+title,done:false}],
      workNotes:[{id:1,text:tag+' '+note,priority:'normal',requires:null}],
      reminders:[{id:2,title:tag+' '+alarm,at:stamp+h*3600000}]});
    const local=sample('planı','yerel not','buluşma',1);
    const incoming=sample('ölçümü','yedek notu','teslim',3);
    return {space,local,incoming,file:B.encode(incoming,stamp,'work',space)};
  }
  async function create(generation){
    if(typeof generation!=='string'||!generation)throw Error('generation');
    const data={A:fixture('A'),B:fixture('B')};
    for(const id of ['A','B']){
      const file=data[id].file;
      const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(file));
      data[id].digest=Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('');
    }
    function identity(id){
      if(id!=='A'&&id!=='B')throw Error('profile');
      return {generation:generation+'/'+data[id].space.id,backup:data[id].digest};
    }
    function initial(id){
      return {owner:identity(id).generation,state:structuredClone(data[id].local),writes:0,receipt:null};
    }
    function session(){
      let selection=null,pending=null;
      function cancel(){pending=null}
      function select(id,source,proofSource){
        cancel();selection=null;
        identity(id);identity(source);identity(proofSource);
        selection={id,source,proofSource};
      }
      function view(row){
        if(!selection)return 'blocked';
        const {id,source,proofSource}=selection,scope=identity(id);
        if(row?.owner!==scope.generation||id!==source)return 'wrong-file';
        if(scope.backup!==identity(proofSource).backup)return 'wrong-proof';
        if(row.proof!==undefined&&row.proof?.panel!==id)return 'wrong-proof';
        const kind=R.inspect(row,row.proof,scope);
        if(kind==='blocked')return 'wrong-proof';
        if(kind==='new'&&row.state.revision!==6)return 'blocked';
        return kind;
      }
      function preview(row){
        cancel();
        const kind=view(row);
        if(!['new','missing','damaged'].includes(kind))return {kind};
        const {id,source}=selection,{space}=data[id],scope=identity(id);
        const {file,incoming}=data[source];
        let plan,items;
        if(kind==='new'){
          const diff=B.compare(row.state,file,'work',space);
          if(diff.counts.conflict||diff.optionalCount||!diff.counts.add)return {kind:'blocked'};
          plan=diff.reviewSelected([]);
          items=[...incoming.tasks.map(t=>t.title),...incoming.workNotes.map(n=>n.text),...incoming.reminders.map(r=>r.title)];
        }else{
          plan=R.review(row,row.proof,scope,incoming);
          if(!plan.repair)return {kind:'blocked'};
          items=['Yalnız tamamlanma kaydı onarılacak.'];
        }
        const ticket=Object.freeze({});
        pending={ticket,plan,kind,base:JSON.stringify(row)};
        return {kind,items,ticket};
      }
      // Revalidate against the latest profile row inside the caller's write transaction.
      function commit(row,ticket,explicit){
        if(!pending||pending.ticket!==ticket||explicit!==true)return {kind:'denied'};
        const {kind,plan,base}=pending;cancel();
        if(view(row)!==kind||JSON.stringify(row)!==base)return {kind:'stale'};
        const {id}=selection,scope=identity(id);
        if(kind!=='new'){
          const next=plan.repair(row,row.proof,scope,true);
          return next?{kind:'repaired',row:next}:{kind:'stale'};
        }
        const state=plan.apply(row.state),receipt={panel:id,revision:state.revision};
        return {kind:'saved',row:{owner:row.owner,state,writes:1,receipt,proof:R.journal(scope,receipt)}};
      }
      return Object.freeze({select,cancel,preview,commit});
    }
    return Object.freeze({session,initial});
  }
  return Object.freeze({create,fixture});
});
