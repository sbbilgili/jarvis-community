/* In-memory exercise. Changing profile or mode discards a pending review. */
(()=>{
  'use strict';
  const $=id=>document.getElementById(id);
  const memory=new Map();
  const tab={getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v)};
  let lang=location.hash==='#en'?'en':'tr';
  const t=(tr,en)=>lang==='tr'?tr:en;
  function mount(status=''){
    const id=$('profile').value,mode=$('mode').value,host=$('body');
    const active=()=>$('profile').value===id&&$('mode').value===mode;
    const modules=globalThis.JarvisModules.open(tab,id,mode,active);
    const session={id,mode,modules,can:modules.can};
    document.documentElement.lang=lang;
    $('language').textContent=t('English','Türkçe');
    $('demoMark').textContent=t('ÇEVRİMDIŞI DENEME','OFFLINE PRACTICE');
    $('title').textContent=t('Modül izinleri','Module permissions');
    document.title=$('title').textContent+' · Jarvis Community';
    $('lead').textContent=t('İş profilinde CSV indirmeyi kapat. Önizle ve onayla. Aşağıdaki listede raporu görüntüleme izninin korunduğunu kontrol et.',
      'Turn off CSV download for Work. Preview and confirm. Check below that you can still view reports.');
    $('profileLabel').textContent=t('Profil','Profile');
    $('modeLabel').textContent=t('Kullanım modu','Mode');
    $('profile').options[0].textContent=t('İş','Work');
    $('profile').options[1].textContent=t('Kişisel','Personal');
    $('mode').options[0].textContent=t('Düzenleme','Edit');
    $('mode').options[1].textContent=t('Salt okunur','Read only');
    $('resultTitle').textContent=t('Geçerli işlemler','Current actions');
    const results=$('results');
    results.replaceChildren();
    function item(name,allowed){
      const row=document.createElement('li'),state=document.createElement('b');
      state.textContent=allowed?t('Açık','On'):t('Kapalı','Off');
      state.className=allowed?'module-yes':'module-no';
      row.append(name,state);results.append(row);
    }
    item(t('Görev düzenleme','Edit tasks'),mode==='editor');
    item(t('Sohbet','Chat'),modules.can('chat'));
    item(t('Eklenti yönetimi','Pack management'),modules.can('extensions'));
    if(id==='work'){
      item(t('Rapor görüntüleme','View reports'),true);
      item(t('CSV indirme','CSV download'),modules.can('csv'));
      item(t('Uyarı seçeneği','Alert option'),modules.can('alerts'));
    }
    $('scope').textContent=t('Gerçek verilere erişilmez. Seçim değişirse onaylanmamış ayarlar iptal edilir. F5 ile örnek sıfırlanır.',
      'No real data is accessed. Switching discards unconfirmed changes. Reload to reset.');
    $('resultNote').textContent=status;
    globalThis.JarvisModulePanel({host,session,lang,demo:true,visible:panel=>host.contains(panel),
      close:()=>mount(t('Değişiklikler iptal edildi.','Changes cancelled.')),
      saved:()=>mount(t('Örnek ayarlar güncellendi.','Example settings updated.'))});
    if(status)host.querySelector('input:not(:disabled)')?.focus();
  }
  $('profile').onchange=$('mode').onchange=()=>mount();
  $('language').onclick=()=>{lang=lang==='en'?'tr':'en';mount()};
  mount();
})();
