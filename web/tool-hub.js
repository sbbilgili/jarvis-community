// One disposable, opaque-origin frame. No message bus, parent data or shared storage.
globalThis.JarvisToolHub=function({host,allowed,profile,lang='tr',close,change,memory,embedded}){
  const text=(tr,en)=>lang==='en'?en:tr;
  const tools=[
    ['txt','TXT'],['pdf','PDF'],['docx','DOCX'],['xlsx','XLSX'],
    ['source',text('Kod','Code')],['research',text('Araştırma','Research')]
  ];
  const make=(tag,cls,label,parent=host)=>{
    const node=document.createElement(tag);
    node.className=cls;node.textContent=label;parent.append(node);return node;
  };
  const root=make('section','tool-hub','');
  const top=make('div','hub-top','',root);
  make('strong','hub-scope',profile,top);
  const button=(cls,label,fn,parent)=>{
    const b=make('button',cls,label,parent);
    b.type='button';b.onclick=e=>{if(e.isTrusted&&!disposed)fn()};return b;
  };
  let disposed=false;
  if(change)button('hub-profile',text('Profil değiştir','Switch profile'),change,top);
  if(memory)button('hub-memory',text('Görev hafızası','Task memory'),memory,top);
  const bar=make('div','hub-bar','',root);
  bar.setAttribute('role','group');bar.setAttribute('aria-label',text('Araç seç','Choose tool'));
  const state=make('p','hub-state','',root);state.setAttribute('role','status');
  const stage=make('div','hub-stage','',root);
  function reset(){
    stage.replaceChildren();
    for(const b of bar.children)b.setAttribute('aria-pressed','false');
    state.textContent=text('Bir araç seç. Araç değişince açık dosya ve onaylar temizlenir.',
      'Select a tool. Switching clears the open file and pending approvals.');
  }
  function choose(id,title,b){
    reset();
    if(!allowed()||document.hidden)return close();
    const frame=document.createElement('iframe');
    frame.title=title;frame.setAttribute('sandbox','allow-scripts');
    frame.setAttribute('referrerpolicy','no-referrer');
    frame.setAttribute('allow',"camera 'none'; microphone 'none'; geolocation 'none'; clipboard-read 'none'; clipboard-write 'none'");
    if(embedded){
      const bytes=Uint8Array.from(atob(embedded[id]),c=>c.charCodeAt(0));
      frame.srcdoc=new TextDecoder('utf-8',{fatal:true}).decode(bytes);
    }else frame.src='/tools/'+id;
    b.setAttribute('aria-pressed','true');
    state.textContent=id==='research'?text('Yapay kaynaklar · Sadece onaylanan sorgu · İnternet kapalı',
      'Mock sources · Approved question only · Offline'):text('Yalnız seçtiğin dosya okunur. Araştırmaya veya hafızaya gönderilmez.',
      'Only the selected file is read. Nothing is sent to research or memory.');
    stage.append(frame);
  }
  for(const [id,label] of tools){
    const b=button('hub-'+id,label,()=>choose(id,label,b),bar);
  }
  reset();
  function hide(){if(document.hidden)close()}
  document.addEventListener('visibilitychange',hide);
  window.addEventListener('pagehide',close);
  return ()=>{
    disposed=true;reset();root.remove();
    document.removeEventListener('visibilitychange',hide);
    window.removeEventListener('pagehide',close);
  };
};
