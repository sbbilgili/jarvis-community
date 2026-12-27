(()=>{
  'use strict';
  const el=id=>document.getElementById(id),input=el('file'),read=el('read'),q=el('question'),output=el('answer');
  const api=globalThis.JarvisXlsxFields,sheet=el('sheet');
  let selected=null,active=null,lookup=null,name='';
  const current=()=>input.files?.length===1?input.files[0]:null;
  const status=s=>{el('state').textContent=s};
  function dispose(job){
    clearTimeout(job.timer);
    if(job.reader.readyState===1)job.reader.abort();
    job.controller.abort();
  }
  function reset(message,keep=false){
    const prior=active;active=null;
    if(prior)dispose(prior);
    selected=lookup=null;name='';sheet.replaceChildren();q.value='';output.replaceChildren();
    el('panel').hidden=true;read.disabled=true;
    if(!keep)input.value='';
    status(message);
  }
  function clear(){reset('Belge kapatıldı. Yeniden dosya seç.')}
  input.onchange=()=>{
    reset('Dosya seçilmedi.',true);
    const f=current();
    if(document.hidden||!f||f.webkitRelativePath||!f.size||f.size>JarvisDocxZip.maxBytes||
       !/^[^\\/:*?"<>|\x00-\x1f\u2028\u2029\u202a-\u202e\u2066-\u2069]{1,155}\.xlsx$/i.test(f.name)||
       (f.type&&f.type!=='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'))return reset('En fazla 5 MiB boyutunda tek bir XLSX seç.');
    selected=f;read.disabled=false;status('Dosya seçildi. Okumak için onay ver.');
  };
  input.oncancel=el('clear').onclick=clear;
  document.addEventListener('visibilitychange',()=>{if(document.hidden)clear()});
  window.addEventListener('pagehide',clear);
  const messages={limit:'Belge sınırları aşıldı.',empty:'Hücre bulunamadı.',formula:'Formül bulundu. Dosya açılmadı.',
    hidden:'Gizli sayfa içeren dosya açılmadı.',protected:'Korumalı dosya açılmadı.',
    restricted:'Makro, bağlantı veya desteklenmeyen içerik nedeniyle belge açılmadı.'};
  read.onclick=async event=>{
    if(event?.isTrusted!==true)return;
    if(read.disabled||active)return;
    const file=selected;
    if(!file||file!==current()||document.hidden)return clear();
    read.disabled=true;status('XLSX yerel olarak okunuyor…');
    const job=active={reader:new FileReader(),controller:new AbortController()};
    job.timer=setTimeout(()=>{if(active===job)reset('Okuma süresi doldu. Belge kapatıldı.')},12000);
    try{
      const raw=await new Promise((resolve,reject)=>{
        const r=job.reader;
        r.onload=()=>resolve(r.result);r.onabort=r.onerror=()=>reject(Error('read'));r.readAsArrayBuffer(file);
      });
      if(job!==active)return;
      if(file!==current()||document.hidden||raw.byteLength!==file.size)return clear();
      const files=await JarvisDocxZip.unpackXlsx(new Uint8Array(raw),job.controller.signal);
      if(job!==active)return;
      if(file!==current()||document.hidden)return clear();
      const book=api.inspect(files);
      reset(book.size+' sayfa okundu. Kaynak · '+file.name);
      for(const key of book.keys())sheet.add(new Option(key,key));
      lookup=book;name=file.name;el('panel').hidden=false;sheet.focus();
    }catch(e){
      if(active===job)reset(Object.hasOwn(messages,e.message)&&messages[e.message]||'XLSX okunamadı. Dosya bozuk veya desteklenmiyor.');
    }
  };
  function show(tag,text){
    const node=document.createElement(tag);node.textContent=text;output.append(node);
  }
  function ask(){
    output.replaceChildren();
    if(!lookup||document.hidden||el('panel').hidden)return;
    const key=sheet.value,ref=api.address(q.value);
    if(!ref||!lookup.has(key))return show('strong','Geçerli bir hücre adresi gir.');
    const value=lookup.get(key).get(ref);
    if(value===undefined||value==='')return show('strong','Bu hücre boş veya kayıtlı değil.');
    show('strong',value);
    show('p',name+' · '+key+'!'+ref);
  }
  sheet.onchange=()=>output.replaceChildren();
  el('ask').onclick=ask;
  q.oninput=()=>output.replaceChildren();
  q.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing&&!e.repeat)ask()};
})();
