(() => {
  'use strict';
  const C=globalThis.JarvisCommands, root=document.getElementById('board');
  const ctx=globalThis.JarvisProfiles.open({
    getItem:k=>sessionStorage.getItem(k),setItem:(k,v)=>sessionStorage.setItem(k,v)
  },{
    keys:()=>Array.from({length:localStorage.length},(_,i)=>localStorage.key(i)).filter(k=>k!==null),getItem:k=>localStorage.getItem(k),setItem:(k,v)=>localStorage.setItem(k,v)
  });
  const key='jarvis.community.v1.tasks', db=ctx.storage;
  let lang='tr';
  try{if(db.getItem('jarvis.community.lang')==='en')lang='en'}catch{}
  const t=(tr,en)=>lang==='tr'?tr:en;
  document.documentElement.lang=lang;
  document.title=t('İş paneli','Work board')+' · Jarvis Community';
  function gate(reason,switchable=false){
    const title=document.createElement('h1'),info=document.createElement('p'),back=document.createElement('a');
    title.textContent=document.title;
    info.textContent=reason;
    back.href=location.protocol==='file:'?'index.html':'./';
    back.textContent=t('Ana ekran','Home');
    root.replaceChildren(title,info,back);
    if(switchable){
      const choose=document.createElement('button');
      choose.id='chooseWork';
      choose.textContent=t('İş profiline geç','Switch to Work');
      choose.onclick=()=>{
        try{ctx.choose('work',ctx.mode,true);location.reload()}catch{failed()}
      };
      root.append(choose);
    }
  }
  function failed(){
    gate(t('İş kayıtları okunamadı. Profil ve tarayıcı ayarlarını kontrol et.',
      'Work data unavailable. Check your profile and browser settings.'));
  }
  if(location.protocol==='file:')return gate(t('BASLAT.cmd ile yerel sunucuyu aç.','Start the local server with BASLAT.cmd.'));
  if(!ctx.can('read'))return failed();
  if(ctx.id!=='work')return gate(t('Bu sekmede Kişisel profili açık. İş paneline geçmek için profili değiştir.',
    'This tab uses Personal. Switch profiles to open the work board.'),true);
  function read(){
    if(!ctx.can('read'))throw Error('stale');
    const raw=db.getItem(key);
    const state=raw===null?C.initial():JSON.parse(raw);
    if(!C.valid(state))throw Error('invalid');
    return state;
  }
  function save(plan){
    return ctx.withTaskLock(()=>{
      if(!ctx.can('edit'))throw Error('readonly');
      const next=plan.apply(read());
      if(next.workNotes||next.workChecklists)globalThis.JarvisBackup.encode(next,Date.now(),'work',ctx.space);
      const raw=JSON.stringify(next);
      db.setItem(key,raw);
      if(db.getItem(key)!==raw)throw Error('storage');
    });
  }
  let ui,provider;
  try{if(ctx.can('alerts')&&window.isSecureContext)provider=window.Notification}catch{}
  const alerts=ctx.can('alerts')?globalThis.JarvisDeadlineAlerts.create({
    provider,read,lang,allowed:()=>ctx.can('alerts'),onChange:()=>ui?.updateAlerts()
  }):null;
  ui=globalThis.JarvisWorkPanel({root,lang,read,save,alerts,space:ctx.space,canExport:()=>ctx.can('csv'),editable:ctx.can('edit')});
  window.addEventListener('pagehide',()=>alerts?.stop());
  window.addEventListener('storage',e=>{
    if(e.key===db.keyFor(key)||e.key===null)ui.refresh();
  });
  window.addEventListener('pageshow',e=>{
    if(!ctx.current()||e.persisted&&!ctx.modules.current()){location.reload();return}
    if(e.persisted)ui.refresh();
  });
})();
