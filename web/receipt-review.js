// Synthetic single-backup trial. Journal is recovery evidence, not authentication.
(function(root,build){
  if(typeof module==='object'&&module.exports)module.exports=build(require('./commands.js'));
  else root.JarvisReceiptReview=build(root.JarvisCommands);
})(globalThis,C=>{
  'use strict';
  function journal(scope,receipt){
    return {generation:scope.generation,backup:scope.backup,profile:'work',
      panel:receipt.panel,revision:receipt.revision};
  }
  function inspect(row,proof,scope){
    if(!row||!C.valid(row.state)||!scope?.generation||!scope.backup)return 'blocked';
    if(row.writes===0&&row.receipt===null&&proof===undefined)return 'new';
    if(row.writes!==1||!proof||!['A','B'].includes(proof.panel)||
       !Number.isSafeInteger(proof.revision)||proof.revision<=6||proof.revision>row.state.revision||
       JSON.stringify(proof)!==JSON.stringify(journal(scope,proof)))return 'blocked';
    const r=row.receipt;
    if(r==null)return 'missing';
    return r.panel===proof.panel&&r.revision===proof.revision&&
      Object.keys(r).length===2?'already':'damaged';
  }
  function review(row,proof,scope,incoming){
    const kind=inspect(row,proof,scope);
    const lines=[];
    if(kind==='new'||kind==='already')return {kind,lines};
    lines.push(kind==='blocked'?'İşlem doğrulanamadı. Geri yükleme ve onarım kapalı.':
      kind==='missing'?'Tamamlanma kaydı eksik.':'Tamamlanma kaydı bozuk veya uyuşmuyor.');
    if(C.valid(row?.state)){
      const s=row.state;
      for(const n of incoming.workNotes){
        const title=incoming.tasks.find(t=>t.id===n.id).title;
        const task=s.tasks.find(t=>t.title===title);
        const local=s.workNotes?.find(x=>x.id===task?.id);
        if(!local||local.text!==n.text)lines.push(title+' · Mevcut not — '+(local?.text??'yok')+' / Yedek — '+n.text);
      }
      const time=t=>new Date(t).toISOString().slice(11,16);
      for(const r of incoming.reminders){
        const local=s.reminders.find(x=>x.title===r.title);
        if(!local||local.at!==r.at)lines.push(r.title+' · Mevcut — '+(local?time(local.at):'yok')+' / Yedek — '+time(r.at)+' UTC');
      }
    }
    if(kind==='blocked')return {kind,lines};
    lines.push('Yalnız tamamlanma kaydı onarılır. Görevler, notlar ve hatırlatıcılar değişmez.');
    const base=JSON.stringify([row,proof,scope]);
    let valid=true;
    return {kind,lines,repair(latest,evidence,identity,explicit){
      if(!valid||explicit!==true)return null;
      valid=false;
      if(inspect(latest,evidence,identity)!==kind||JSON.stringify([latest,evidence,identity])!==base)return null;
      return {...latest,receipt:{panel:evidence.panel,revision:evidence.revision}};
    }};
  }
  return Object.freeze({inspect,review,journal});
});
