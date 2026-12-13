'use strict';
/* Build an immutable candidate first. Only explicit approval can replace a registry. */
globalThis.JarvisExtensionPanel=function({body,lang,node,button,current,getCounts,activate,visible}){
  const local=(tr,en)=>lang==='tr'?tr:en;
  const builtin=globalThis.JarvisReply;
  const box=node('section','pack-panel');
  const existing=current.packs();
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
  agree.onchange=()=>{apply.disabled=!candidate||(candidate.replace&&!agree.checked)};
  const apply=button('',()=>{
    if(!candidate||!visible()||apply.disabled||(candidate.replace&&!agree.checked))return;
    const {next,id,replace,phrase}=candidate;
    clear();
    activate(next,{id,phrase,kind:replace?'replace':'add'});
  },'primary pack-apply');
  function clear(){
    generation++;
    candidate=null;
    preview.replaceChildren();
    note.textContent='';
    approval.hidden=true;
    agree.checked=false;
    apply.hidden=apply.disabled=true;
  }
  function describe(pack,ids){
    const list=node('ul','pack-list');
    list.tabIndex=0;
    list.setAttribute('aria-label',local('Paket komutları','Pack commands')+' · '+ids[0]);
    const counts=getCounts();
    for(const item of pack.entries(lang)){
      if(!ids.includes(item.id))continue;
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
    if(code==='limit')return local('Altı paket etkin. Yeni bir paket eklemek için birini kapat.','Six packs are active. Disable one to add another.');
    return local('Dosya okunamadı. Community komut paketi seç.','Cannot read this file. Select a Community command pack.');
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
      const replace=!!prior;
      const next=current.addPack(pack,{replace});
      const phrase=pack.entries(lang)[0].phrases[0];
      preview.append(describe(pack,ids));
      candidate={next,id,replace,phrase};
      note.textContent=local('Önizleme','Preview')+' · '+id;
      if(replace){
        const removed=prior.ids.filter(name=>!ids.includes(name));
        if(removed.length)note.textContent+=local(' · Kaldırılacak komutlar ',' · Commands to remove ')+removed.join(', ');
        explanation.textContent=local('Yalnızca '+id+' paketini değiştirmeyi onaylıyorum.',
          'I agree to replace only the '+id+' pack.');
        approval.hidden=false;
      }
      apply.textContent=replace?local('Paketi güncelle','Update pack'):local('Bu sekmede etkinleştir','Enable in this tab');
      apply.hidden=false;apply.disabled=replace;
      preview.scrollIntoView({block:'nearest'});
    } catch(e){
      if(visible()&&generation===request){clear();note.textContent=report(e.message)}
    }
  };
  box.append(node('p','',local(
    'En fazla altı paketi birlikte kullan. Komutlar yalnızca sayıları okur. Sayfayı yenileyince paketler kapanır.',
    'Use up to six packs together. Commands read counts only. Reloading disables all packs.')));
  const build=node('a','pack-build',local('Komut oluştur ↗','Build a command ↗'));
  build.href='builder.html#'+lang;build.target='_blank';build.rel='noopener noreferrer';
  box.append(build,node('p','hint',local(
    'Örnek dosyalar · examples/workload.json ve examples/day-review.json',
    'Sample files · examples/workload.json and examples/day-review.json')),
    file,choose,note,preview,approval,apply);
  if(existing.length){
    box.append(node('strong','pack-label',local('Etkin paketler','Active packs')+' · '+existing.length+' / '+builtin.maxPacks));
    for(const {id,ids} of existing){
      const remove=button(local('Paketi kapat','Disable pack')+' · '+id,()=>{
        if(!visible())return;
        clear();activate(current.withoutPack(id),{id,kind:'remove'});
      },'secondary pack-disable');
      box.append(describe(current,ids),remove);
    }
  }
  clear();body.append(box);
  return ()=>{clear();body.replaceChildren()};
};
