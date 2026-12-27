(()=>{
  'use strict';
  const el=id=>document.getElementById(id),input=el('file'),read=el('read'),q=el('question'),output=el('answer');
  const api=globalThis.JarvisPdfFields,limits=api.limits;
  let selected=null,active=null,lookup=null,name='';
  const current=()=>input.files?.length===1?input.files[0]:null;
  const status=s=>{el('state').textContent=s};
  function dispose(job){
    clearTimeout(job.timer);
    if(job.reader.readyState===1)job.reader.abort();
    job.worker?.terminate();
    if(job.url)URL.revokeObjectURL(job.url);
    if(job.worker)pdfjsLib.GlobalWorkerOptions.workerPort=null;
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
    if(document.hidden||!f||f.webkitRelativePath||!f.size||f.size>limits.bytes||
       !/^[^\\/:*?"<>|\x00-\x1f\u2028\u2029\u202a-\u202e\u2066-\u2069]{1,155}\.pdf$/i.test(f.name)||
       (f.type&&f.type!=='application/pdf'))return reset('En fazla 5 MiB boyutunda tek bir PDF seç.');
    selected=f;read.disabled=false;status('Dosya seçildi. Okumak için onay ver.');
  };
  input.oncancel=el('clear').onclick=clear;
  document.addEventListener('visibilitychange',()=>{if(document.hidden)clear()});
  window.addEventListener('pagehide',clear);
  const messages={limit:'Belge sınırları aşıldı.',empty:'Metinsiz sayfa bulundu. Taranmış belgeler için OCR desteği yok.',
    active:'Eylem, ek veya form içeren PDF desteklenmiyor.',locked:'Şifreli PDF desteklenmiyor.'};
  async function parse(job,bytes){
    if(!api.validate(bytes))throw Error('invalid');
    const code=Uint8Array.from(atob(el('workerData').textContent),c=>c.charCodeAt(0));
    job.url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));
    job.worker=new Worker(job.url);
    job.worker.onerror=ev=>{ev.preventDefault();if(active===job)reset("PDF işlemcisi çalıştırılamadı.")};
    pdfjsLib.GlobalWorkerOptions.workerPort=job.worker;
    const task=pdfjsLib.getDocument({data:bytes,stopAtErrors:true,isEvalSupported:false,
      enableXfa:false,useWasm:false,disableFontFace:true,useSystemFonts:false,
      useWorkerFetch:false,disableAutoFetch:true,disableStream:true,verbosity:0});
    const doc=await task.promise;
    if(!doc.numPages||doc.numPages>limits.pages)throw Error('limit');
    if(doc.isPureXfa||await doc.getOpenAction()||await doc.hasJSActions()||
       await doc.getJSActions()||await doc.getAttachments()||await doc.getFieldObjects())throw Error('active');
    const pages=[];
    let size=0;
    for(let i=1;i<=doc.numPages;i++){
      const page=await doc.getPage(i);
      if(await page.getJSActions()||(await page.getAnnotations()).some(a=>a.url||a.unsafeUrl||a.action||a.attachment||a.actions))throw Error('active');
      const stream=page.streamTextContent().getReader();
      let text='';
      for(;;){
        const {done,value}=await stream.read();
        if(done)break;
        for(const item of value.items){
          if(typeof item.str!=='string')continue;
          size+=item.str.length+1;
          if(size>limits.chars)throw Error('limit');
          text+=item.str+(item.hasEOL?'\n':'');
        }
      }
      if(!text.trim())throw Error('empty');
      pages.push(text);page.cleanup();
    }
    return pages;
  }
  read.onclick=async event=>{
    if(event?.isTrusted!==true)return;
    if(read.disabled||active)return;
    const file=selected;
    if(!file||file!==current()||document.hidden)return clear();
    read.disabled=true;status('PDF yerel olarak okunuyor…');
    const job=active={reader:new FileReader()};
    job.timer=setTimeout(()=>{if(active===job)reset('Okuma süresi doldu. Belge kapatıldı.')},12000);
    try{
      const raw=await new Promise((resolve,reject)=>{
        const r=job.reader;
        r.onload=()=>resolve(r.result);r.onabort=r.onerror=()=>reject(Error('read'));r.readAsArrayBuffer(file);
      });
      if(job!==active)return;
      if(file!==current()||document.hidden||raw.byteLength!==file.size)return clear();
      const pages=await parse(job,new Uint8Array(raw));
      if(job!==active)return;
      if(file!==current()||document.hidden)return clear();
      const index=api.index(pages);
      reset(pages.length+' sayfa okundu. Kaynak · '+file.name);
      lookup=index;name=file.name;el('panel').hidden=false;q.focus();
    }catch(e){
      if(active===job)reset(messages[e.name==='PasswordException'?'locked':e.message]||'PDF okunamadı. Dosya bozuk veya desteklenmiyor.');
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
      show('p',name+' · Sayfa '+row.page);
      show('blockquote',row.quote);
    }
  }
  el('ask').onclick=ask;
  q.oninput=()=>output.replaceChildren();
  q.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing&&!e.repeat)ask()};
})();
