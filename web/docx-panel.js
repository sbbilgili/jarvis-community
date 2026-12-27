(()=>{
  'use strict';
  const el=id=>document.getElementById(id),input=el('file'),read=el('read'),q=el('question'),output=el('answer');
  const api=globalThis.JarvisDocxFields;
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
    selected=lookup=null;name='';q.value='';output.replaceChildren();
    el('panel').hidden=true;read.disabled=true;
    if(!keep)input.value='';
    status(message);
  }
  function clear(){reset('Belge kapatıldı. Yeniden dosya seç.')}
  input.onchange=()=>{
    reset('Dosya seçilmedi.',true);
    const f=current();
    if(document.hidden||!f||f.webkitRelativePath||!f.size||f.size>JarvisDocxZip.maxBytes||
       !/^[^\\/:*?"<>|\x00-\x1f\u2028\u2029\u202a-\u202e\u2066-\u2069]{1,155}\.docx$/i.test(f.name)||
       (f.type&&f.type!=='application/vnd.openxmlformats-officedocument.wordprocessingml.document'))return reset('En fazla 5 MiB boyutunda tek bir DOCX seç.');
    selected=f;read.disabled=false;status('Dosya seçildi. Okumak için onay ver.');
  };
  input.oncancel=el('clear').onclick=clear;
  document.addEventListener('visibilitychange',()=>{if(document.hidden)clear()});
  window.addEventListener('pagehide',clear);
  const messages={limit:'Belge sınırları aşıldı.',empty:'Metin bulunamadı.',
    restricted:'Makro, bağlantı veya desteklenmeyen içerik nedeniyle belge açılmadı.'};
  read.onclick=async event=>{
    if(event?.isTrusted!==true)return;
    if(read.disabled||active)return;
    const file=selected;
    if(!file||file!==current()||document.hidden)return clear();
    read.disabled=true;status('DOCX yerel olarak okunuyor…');
    const job=active={reader:new FileReader(),controller:new AbortController()};
    job.timer=setTimeout(()=>{if(active===job)reset('Okuma süresi doldu. Belge kapatıldı.')},12000);
    try{
      const raw=await new Promise((resolve,reject)=>{
        const r=job.reader;
        r.onload=()=>resolve(r.result);r.onabort=r.onerror=()=>reject(Error('read'));r.readAsArrayBuffer(file);
      });
      if(job!==active)return;
      if(file!==current()||document.hidden||raw.byteLength!==file.size)return clear();
      const files=await JarvisDocxZip.unpack(new Uint8Array(raw),job.controller.signal);
      if(job!==active)return;
      if(file!==current()||document.hidden)return clear();
      const rows=api.inspect(files),index=api.index(rows);
      reset(rows.length+' paragraf okundu. Kaynak · '+file.name);
      lookup=index;name=file.name;el('panel').hidden=false;q.focus();
    }catch(e){
      if(active===job)reset(Object.hasOwn(messages,e.message)&&messages[e.message]||'DOCX okunamadı. Dosya bozuk veya desteklenmiyor.');
    }
  };
  function show(tag,text){
    const node=document.createElement(tag);node.textContent=text;output.append(node);
  }
  function ask(){
    output.replaceChildren();
    if(!lookup||document.hidden||el('panel').hidden)return;
    const result=lookup(q.value);
    show('strong',result.status==='ok'?result.value:result.status==='conflict'?'Çelişen değerler bulundu.':
      result.status==='missing'?'Bu alan için değer bulunamadı.':'Güvenilir bir kısa alıntı oluşturulamadı.');
    for(const row of result.sources||[]){
      show('p',name+' · Paragraf '+row.paragraph);
      show('blockquote',row.quote);
    }
  }
  el('ask').onclick=ask;
  q.oninput=()=>output.replaceChildren();
  q.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing&&!e.repeat)ask()};
})();
