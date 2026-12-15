/* Same workspace and task logic as Home, backed by disposable maps. */
(()=>{
  'use strict';
  const P=globalThis.JarvisProfiles,C=globalThis.JarvisCommands,W=globalThis.JarvisWork;
  const $=id=>document.getElementById(id);
  const lang=location.hash==='#en'?'en':'tr',t=(tr,en)=>lang==='tr'?tr:en;
  function memory(){
    const map=new Map();
    return {keys:()=>[...map.keys()],getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};
  }
  const tab=memory(),local=memory(),tasks='jarvis.community.v1.tasks';
  const open=()=>P.open(tab,local);
  tab.setItem(P.key,'work:editor');
  const studio={name:t('Stüdyo','Studio'),id:'1b2a33e7-3da6-4491-8fcb-6a7d15140910'};
  const office={name:t('Ofis','Office'),id:'5d518b28-354d-4b60-b771-cb77f04b561a'};
  function task(state,title){
    return W.plan(state,{title,status:'todo',due:'',project:''});
  }
  function seed(space,names){
    let state=C.initial();
    for(const name of names)state=task(state,name).apply(state);
    local.setItem(globalThis.JarvisSpaces.scope(space)+'tasks',JSON.stringify(state));
  }
  seed(studio,[t('Kurguya başla','Start editing'),t('Ses seviyesini kontrol et','Check audio levels')]);
  seed(office,[t('Toplantıyı planla','Plan a meeting')]);
  open().choose('work','editor',true,studio.id);
  document.documentElement.lang=lang;
  $('language').textContent=t('English','Türkçe');
  $('language').href=t('#en','#tr');
  window.addEventListener('hashchange',()=>location.reload());
  $('title').textContent=t('Çalışma alanları','Workspaces');
  document.title=$('title').textContent+' · Jarvis Community';
  $('example').textContent=t('ÇEVRİMDIŞI DENEME','OFFLINE PRACTICE');
  $('lead').textContent=t('Stüdyoya bir örnek görev ekle. Ofis alanına geç ve listeyi karşılaştır. Stüdyoya döndüğünde görevin orada kalır.',
    'Add a sample task to Studio. Switch to Office to compare lists. Switch back to see your task in Studio.');
  $('manager').textContent=t('Alan değiştir veya oluştur','Switch or create a workspace');
  function button(id,title,fn){
    const el=document.createElement('button');el.type='button';el.id=id;el.textContent=title;el.onclick=fn;return el;
  }
  function render(message=''){
    const session=open(),host=$('body');
    const read=()=>JSON.parse(session.storage.getItem(tasks))||C.initial();
    const state=read();
    $('active').textContent=session.space?.name||t('Ana alan','Default workspace');
    $('total').textContent=state.tasks.length+t(' görev',state.tasks.length===1?' task':' tasks');
    $('items').replaceChildren();$('feedback').textContent=message;
    for(const row of state.tasks){
      const item=document.createElement('li');item.textContent=row.title;$('items').append(item);
    }
    if(!state.tasks.length){
      const item=document.createElement('li');item.textContent=t('Bu alanda görev yok.','No tasks in this workspace.');
      $('items').append(item);
    }
    const change=$('sampleChange');
    change.replaceChildren(button('sampleAdd',t('Örnek görev ekle','Add sample task'),()=>{
      const next=task(read(),t('Teslim kontrolü ','Delivery check ')+state.nextId);
      const summary=document.createElement('p');
      summary.textContent=$('active').textContent+' · '+next.item.title;
      change.replaceChildren(summary,button('sampleCancel',t('İptal','Cancel'),()=>render()),
        button('sampleConfirm',t('Onayla','Confirm'),()=>{
          session.storage.setItem(tasks,JSON.stringify(next.apply(read())));
          render(t('Görev bu alana eklendi.','Task added to this workspace.'));
          $('sampleAdd').focus();
        }));
      $('sampleCancel').focus();
    }));
    globalThis.JarvisSpacePanel({host,session,lang,demo:true,visible:panel=>host.contains(panel),
      close:()=>render(t('Taslaklar iptal edildi.','Drafts cancelled.')),
      saved:()=>render(t('Alan açıldı.','Workspace opened.'))});
  }
  render();
})();
