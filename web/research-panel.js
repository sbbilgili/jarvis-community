(()=>{
  const el=id=>document.getElementById(id),field=el('query'),examples=el('examples'),box=el('result');
  const demo=JarvisResearch.create();
  let ticket=null,revision=0,timer;
  const status=text=>{el('state').textContent=text};
  function hide(){
    clearTimeout(timer);ticket=null;el('review').hidden=true;el('payload').textContent='';
  }
  function reset(clear=false){
    revision++;demo.cancel();hide();el('preview').disabled=false;
    box.replaceChildren();box.hidden=true;status('');
    if(clear){field.value='';examples.value=''}
  }
  function cancel(){reset(true);status('İptal edildi. Yeni arama için yeniden onay gerekir.')}
  function add(parent,tag,text){
    const n=document.createElement(tag);n.textContent=text;parent.append(n);return n;
  }
  JarvisResearch.examples.forEach(q=>examples.add(new Option(q,q)));
  examples.onchange=()=>{reset();field.value=examples.value};
  field.oninput=()=>{reset();examples.value=''};
  el('cancel').onclick=cancel;
  el('preview').onclick=()=>{
    reset();
    if(document.hidden)return;
    ticket=demo.preview(field.value);
    if(!ticket)return status('Görünür karakterlerden oluşan bir soru yaz.');
    el('receiver').textContent=ticket.receiver;
    el('payload').textContent=ticket.query;
    el('review').hidden=false;
    timer=setTimeout(()=>{reset();status('Onay süresi doldu. Yeniden önizle.')},30000);
  };
  el('approve').onclick=async e=>{
    if(!e.isTrusted||!ticket)return;
    if(document.hidden||field.value.trim()!==ticket.query)return cancel();
    const approved=ticket,id=revision;hide();el('preview').disabled=true;
    status('Yapay kaynaklar taranıyor…');
    const work=demo.confirm(approved,true);
    await Promise.resolve();
    el('count').textContent=demo.count()+' çağrı';
    const result=await work;
    if(revision!==id||document.hidden)return;
    el('preview').disabled=false;
    if(!result.sources)return status(result.status==='missing'?'Örnek kaynaklarda yanıt yok.':'Yanıt alınamadı. Yeniden önizle.');
    status('Yapay kaynaklar · '+result.sources.length+' alıntı');
    add(box,'h2',result.status==='ok'?result.answer:'Kaynaklar çelişiyor. Tek bir saat doğrulanamadı.');
    for(const src of result.sources){
      const card=add(box,'article','');
      add(card,'strong',src.title);add(card,'p',src.url+' · Satır '+src.line);
      add(card,'blockquote',src.quote);
      const details=add(card,'details','');
      add(details,'summary','Yapay sayfanın tamamı');add(details,'pre',src.text);
    }
    box.hidden=false;
  };
  document.addEventListener('visibilitychange',()=>{if(document.hidden)cancel()});
  window.addEventListener('pagehide',()=>reset(true));
})();
