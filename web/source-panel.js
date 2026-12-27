(()=>{
  'use strict';
  const el=id=>document.getElementById(id),input=el('file'),read=el('read'),q=el('question'),output=el('answer');
  const reader=JarvisSourceReader.create();
  let selected=null,current=null,lookup=null,name='';
  const choice=()=>input.files?.length===1?input.files[0]:null;
  function reset(message,keep=false){
    current=null;reader.cancel();
    selected=lookup=null;name='';q.value='';output.replaceChildren();
    el('panel').hidden=true;read.disabled=true;
    if(!keep)input.value='';
    el('state').textContent=message;
  }
  function clear(){reset('Dosya kapatıldı. Yeniden seçim yap.')}
  input.onchange=()=>{
    reset('',true);
    const f=choice();
    if(document.hidden||!JarvisSourceReader.valid(f))return reset('Dosya adı, türü veya boyutu desteklenmiyor.');
    selected=f;read.disabled=false;el('state').textContent='Dosya seçildi. Okumak için onay ver.';
  };
  input.oncancel=el('clear').onclick=clear;
  document.addEventListener('visibilitychange',()=>{if(document.hidden)clear()});
  window.addEventListener('pagehide',clear);
  read.onclick=async event=>{
    if(!event.isTrusted)return;
    if(read.disabled||current)return;
    const file=selected;
    if(!file||choice()!==file||document.hidden)return clear();
    const job=current={};
    read.disabled=true;el('state').textContent='Dosya okunuyor…';
    const result=await reader.open(file,signal=>new Promise((resolve,reject)=>{
      const r=new FileReader();
      signal.addEventListener('abort',()=>r.abort(),{once:true});
      r.onload=()=>resolve(new Uint8Array(r.result));
      r.onabort=r.onerror=()=>reject(Error('read'));
      r.readAsArrayBuffer(file);
    }));
    if(job!==current)return;
    if(choice()!==file||document.hidden)return clear();
    if(result.status!=='ok')return reset(result.status==='blocked'?'Hassas veri veya görünmez karakter şüphesi. Dosya kapatıldı.':
      result.status==='timeout'?'Okuma süresi doldu.':'Dosya okunamadı. Boyutu ve UTF-8 kodlamasını kontrol et.');
    reset(result.lines+' satır okundu. Kaynak · '+file.name);
    name=file.name;lookup=result.lookup;el('panel').hidden=false;q.focus();
  };
  function show(tag,text){
    const node=document.createElement(tag);node.textContent=text;output.append(node);
  }
  function ask(){
    output.replaceChildren();
    if(!lookup||document.hidden||el('panel').hidden)return;
    const result=lookup(q.value);
    if(result.status!=='ok')return show('strong',result.status==='missing'?'Eşleşme bulunamadı.':
      result.status==='long'?'Satır alıntı için çok uzun.':'Bir ad veya en fazla 5 geçerli satır gir.');
    if(result.count>5)show('strong',result.count+' eşleşmenin ilk 5 satırı');
    for(const row of result.sources){
      show('p',name+' · Satır '+row.line);
      show('blockquote',row.quote);
    }
  }
  el('ask').onclick=ask;
  q.oninput=()=>output.replaceChildren();
  q.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing&&!e.repeat)ask()};
})();
