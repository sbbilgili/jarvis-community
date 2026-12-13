'use strict';
/* The preview has no ability to apply task edits. Loading a file does not activate it. */
globalThis.JarvisExtensionPanel=function({body,lang,node,button,current,getCounts,activate,visible}){
  const local=(tr,en)=>lang==='tr'?tr:en;
  const builtin=globalThis.JarvisReply;
  const box=node('section','pack-panel');
  const existing=current.entries(lang);
  let candidate=null,generation=0;
  const note=node('p','pack-note');
  note.setAttribute('role','status');
  const preview=node('div','pack-preview');
  const file=node('input','pack-file');
  file.hidden=true;file.type='file';file.accept='.json,application/json';
  const choose=button(local('JSON dosyası seç','Choose JSON file'),()=>{
    clear();
    file.click();
  },'secondary pack-choose');
  const apply=button(local('Bu sekmede etkinleştir','Enable in this tab'),()=>{
    if(!candidate||!visible()||apply.disabled)return;
    const next=candidate;
    clear();
    activate(next);
  },'primary pack-apply');
  function clear(){
    generation++;
    candidate=null;
    preview.replaceChildren();
    note.textContent='';
    apply.hidden=apply.disabled=true;
  }
  function describe(pack){
    const list=node('ul','pack-list');
    list.tabIndex=0;
    list.setAttribute('aria-label',local('Paket komutları','Pack commands'));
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
    if(code==='conflict')return local('Komut adı veya ifadesi kullanımda. Farklı bir ifade seç.','A command ID or phrase is taken. Try a different one.');
    if(code==='placeholder')return local('Yanıt şablonunda tanınmayan bir alan var.','The reply has an unknown placeholder.');
    if(code==='large')return local('Dosya sınırı 64 KiB.','The file limit is 64 KiB.');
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
      if(!visible() || generation!==request)return;
      preview.append(describe(pack));
      note.textContent=existing.length?
        local('Önizleme · Etkinleştirince önceki paketin yerini alır.','Preview · Enabling replaces the current pack.'):
        local('Önizleme · Komutlar henüz etkin değil.','Preview · Commands are not enabled yet.');
      candidate=pack;
      apply.hidden=apply.disabled=false;
      preview.scrollIntoView({block:'nearest'});
    } catch(e){
      if(visible() && generation===request){clear();note.textContent=report(e.message)}
    }
  };
  box.append(node('p','',local(
    'Kendi komutlarını JSON dosyasıyla ekle. Yanıtlar yalnızca sayıları kullanır. Sayfayı yenileyince paket kapanır.',
    'Add commands from JSON. Replies use counts only. Reloading the page disables the pack.')));
  if(existing.length){
    box.append(node('strong','pack-label',local('Etkin komutlar','Active commands')),describe(current));
    box.append(button(local('Paketi devre dışı bırak','Disable pack'),()=>{
      if(visible()){clear();activate(builtin)}
    },'secondary pack-disable'));
  }
  box.append(node('p','hint',local(
    'Denemek için indirdiğin klasörden examples/workload.json dosyasını seç.',
    'To try the example, select examples/workload.json in the extracted folder.')),
    file,choose,note,preview,apply);
  clear();
  body.append(box);
  return ()=>{clear();body.replaceChildren()};
};
