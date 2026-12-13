'use strict';
/* Preview file imports, replacements and recovery actions before applying them. */
globalThis.JarvisExtensionPanel=function({body,lang,node,button,store,getCounts,activate,visible}){
  const local=(tr,en)=>lang==='tr'?tr:en;
  const builtin=globalThis.JarvisReply;
  const box=node('section','pack-panel');
  const existing=store.items;
  let candidate=null,generation=0;
  const note=node('p','pack-note');
  note.setAttribute('role','status');
  const preview=node('div','pack-preview');
  const file=node('input','pack-file');
  file.hidden=true;file.type='file';file.accept='.json,application/json';
  const choose=button(local('JSON dosyası seç','Choose JSON file'),()=>{
    clear();file.click();
  },'secondary pack-choose');
  const approval=node('label','pack-approval');
  const agree=node('input','pack-agree');agree.type='checkbox';
  const explanation=node('span');
  approval.append(agree,explanation);
  const remember=node('label','pack-remember');
  const save=node('input','pack-save');save.type='checkbox';
  remember.append(save,node('span','',local('Bu tarayıcıda sakla ve açılışta etkinleştir','Save in this browser and enable on startup')));
  const apply=button('',()=>{
    if(!candidate||!visible()||apply.disabled||(!approval.hidden&&!agree.checked))return;
    execute({...candidate,save:!remember.hidden&&save.checked});
  },'primary pack-apply');
  agree.onchange=()=>{apply.disabled=!candidate||!agree.checked};
  save.onchange=()=>{
    if(candidate?.kind==='add')apply.textContent=save.checked?local('Kaydet ve etkinleştir','Save and enable'):
      local('Bu sekmede etkinleştir','Enable in this tab');
  };
  function clear(){
    generation++;
    candidate=null;
    preview.replaceChildren();
    note.textContent='';
    approval.hidden=remember.hidden=true;
    agree.checked=save.checked=false;
    apply.hidden=apply.disabled=true;
  }
  function describe(pack){
    const list=node('ul','pack-list');
    list.tabIndex=0;
    list.setAttribute('aria-label',local('Paket komutları','Pack commands')+' · '+pack.packs()[0].id);
    const counts=getCounts();
    for(const item of pack.entries(lang)){
      const row=node('li');
      row.append(node('small','',item.id),node('strong','',item.phrases.join(' · ')));
      const answer=pack(item.phrases[0],counts);
      row.append(node('span','',answer.join(' — ')));
      list.append(row);
    }
    return list;
  }
  function report(code){
    if(code==='conflict')return local('Komut kimliği veya ifadesi kullanımda. Etkin paketler korundu.','A command ID or phrase is taken. Active packs are unchanged.');
    if(code==='placeholder')return local('Yanıt şablonunda tanınmayan bir alan var.','The reply has an unknown placeholder.');
    if(code==='large')return local('Dosya sınırı 64 KiB.','The file limit is 64 KiB.');
    if(code==='limit')return local('Altı paket etkin. Önce birini kapat.','Six packs are active. Disable one first.');
    if(code==='capacity')return local('Altı paket kayıtlı. Bir kaydı sil veya yeni paketi yalnızca bu sekmede dene.','Six packs are saved. Forget one or try the new pack in this tab.');
    if(code==='corrupt')return local('Eklenti kaydı okunamadı. Kayıt korundu. Yalnızca geçici paketleri kullanabilirsin.','Saved packs could not be read. Their data is intact. Only temporary packs are available.');
    if(code==='unavailable')return local('Tarayıcı kayda izin vermiyor. Paketler bu sekmede çalışır.','Browser storage unavailable. Packs work in this tab.');
    if(code==='stale')return local('Eklenti kaydı değişti. Kayıtlı paketler için sayfayı yenile.','Saved packs changed. Reload to use the saved versions.');
    if(code==='storage')return local('Kayıt doğrulanamadı. Tarayıcı izinlerini ve boş alanı kontrol et. Sayfayı yenile.','Could not verify the save. Check browser permissions and free space, then reload.');
    return local('Dosya okunamadı. Community komut paketi seç.','Cannot read this file. Select a Community command pack.');
  }
  function fail(code){
    clear();note.textContent=report(code);
    note.scrollIntoView({block:'nearest'});
  }
  function execute(change){
    if(!visible())return;
    clear();
    const request=generation;
    const valid=()=>visible()&&request===generation;
    try{
      const plan=store.plan(change);
      const finish=()=>{if(valid())activate(plan,change)};
      const locks=globalThis.navigator?.locks;
      if(plan.writes&&locks?.request){
        note.textContent=local('Kaydediliyor…','Saving…');
        locks.request(globalThis.JarvisPackStore.key,finish).catch(e=>{if(valid())fail(e.message==='stale'?'stale':'storage')});
      }else finish();
    }catch(e){fail(e.message)}
  }
  function show(change,label,consent=''){
    store.plan(change);
    candidate=change;
    if(consent){
      explanation.textContent=consent;
      approval.hidden=false;
    }
    apply.textContent=label;
    apply.hidden=false;apply.disabled=!!consent;
    note.scrollIntoView({block:'start'});
  }
  function review(kind,item){
    if(!visible())return;
    clear();
    const id=item?.id;
    note.textContent=id||local('Eklenti kayıtları','Saved packs');
    try{
      if(kind==='reset'){
        show({kind},local('Eklenti kayıtlarını sıfırla','Reset saved packs'),local(
          'Okunamayan tüm eklenti kayıtlarını silmeyi onaylıyorum. Görevlerim ve sohbetlerim korunacak.',
          'Remove all unreadable pack records. Keep tasks and chats.'));
      }else if(kind==='forget'){
        show({kind,id},local('Kaydı sil','Forget pack'),local(
          id+' paketinin bu tarayıcıdaki tüm sürümlerini silmeyi onaylıyorum.',
          'Remove all saved versions of '+id+' from this browser.'));
      }else if(kind==='rollback'){
        note.textContent+=local(' · Önceki sürüm',' · Previous version');
        preview.append(describe(item.previous));
        show({kind,id},local('Önceki sürüme dön','Restore previous version'),local(
          'Önizlemedeki sürüme dönmeyi onaylıyorum. Şu anki sürüme tekrar dönebilirim.',
          'Restore the version shown here. I can switch back.'));
      }
      agree.focus();
    }catch(e){fail(e.message)}
  }
  file.onchange=async()=>{
    if(!visible())return;
    const selected=file.files?.[0];file.value='';
    clear();
    if(!selected)return;
    const request=generation;
    note.textContent=local('Dosya denetleniyor…','Checking file…');
    try {
      const pack=await builtin.readFile(selected);
      if(!visible()||generation!==request)return;
      const [{id,ids}]=pack.packs();
      const prior=existing.find(item=>item.id===id);
      preview.append(describe(pack));
      note.textContent=local('Önizleme','Preview')+' · '+id;
      remember.hidden=!!prior?.saved||!!store.problem;
      if(prior){
        const removed=prior.pack.packs()[0].ids.filter(name=>!ids.includes(name));
        if(removed.length)note.textContent+=local(' · Kaldırılacak komutlar ',' · Commands to remove ')+removed.join(', ');
        if(prior.saved)note.textContent+=local(' · Önceki sürüm saklanır.',' · Keeps one previous version.');
        if(!prior.enabled)note.textContent+=local(' Paket kapalı kalır.',' This pack stays disabled.');
        show({kind:'replace',id,pack},local('Paketi güncelle','Update pack'),
          local('Yalnızca '+id+' paketini değiştirmeyi onaylıyorum.','I agree to replace only the '+id+' pack.'));
      }else show({kind:'add',id,pack},local('Bu sekmede etkinleştir','Enable in this tab'));
    }catch(e){if(visible()&&generation===request)fail(e.message)}
  };
  box.append(node('p','',local(
    'Komutlar yalnızca sayıları okur. Kaydetmediğin paketler F5 ile kapanır.',
    'Commands read counts only. Unsaved packs close on reload.')));
  const build=node('a','pack-build',local('Komut oluştur ↗','Build a command ↗'));
  build.href='builder.html#'+lang;build.target='_blank';build.rel='noopener noreferrer';
  box.append(build,node('p','hint',local(
    'Örnekler · examples/workload.json ve examples/day-review.json',
    'Samples · examples/workload.json and examples/day-review.json')),
    node('p','pack-privacy',local('Paket metinleri bu profilde şifresiz saklanır. Özel bilgi ekleme.',
      'Saved pack text is unencrypted in this profile. Leave out private information.')));
  if(store.problem)box.append(node('p','pack-problem',report(store.problem)));
  if(store.problem==='corrupt')box.append(button(local('Sıfırlamayı incele','Review reset'),()=>review('reset'),'danger pack-reset'));
  box.append(file,choose,note,preview,remember,approval,apply);
  if(existing.length){
    const size=builtin.maxPacks;
    box.append(node('strong','pack-label',local('Etkin','Active')+' '+store.current.packs().length+' / '+size+
      local(' · Kayıtlı ',' · Saved ')+existing.filter(x=>x.saved).length+' / '+size));
    for(const item of existing){
      const {id,saved,enabled,pack,previous}=item;
      const status=saved?(enabled?local('Kayıtlı · Etkin','Saved · Active'):local('Kayıtlı · Kapalı','Saved · Disabled')):
        local('Bu sekmede','This tab');
      box.append(node('strong','pack-state',id+' · '+status),describe(pack));
      const action=(kind,label,inspect=false)=>box.append(button(label+' · '+id,
        ()=>inspect?review(kind,item):execute({kind,id}),'secondary pack-control pack-'+kind));
      if(enabled)action('disable',local('Paketi kapat','Disable pack'));
      else action('resume',local('Yeniden etkinleştir','Enable again'));
      if(!saved&&!store.problem)action('pin',local('Bu tarayıcıda sakla','Save in this browser'));
      if(previous)action('rollback',local('Önceki sürümü incele','Review previous version'),true);
      if(saved)action('forget',local('Kaydı sil…','Forget pack…'),true);
    }
  }
  clear();body.append(box);
  return ()=>{clear();body.replaceChildren()};
};
