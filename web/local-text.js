(()=>{
  'use strict';
  const el=id=>document.getElementById(id);
  const input=el('file'),reader=JarvisDocumentReader();
  let selected=null,turn=0;
  let source='',find=null,hits=[],index=0;
  const query=el('query'),preview=el('text');
  const context=el('context');
  function setContext(value){
    context.textContent=value;
    context.hidden=!value;
    context.scrollTop=0;
    if(!value||value.startsWith('›')||!context.firstChild)return;
    // Only one preceding row is possible. Its text may itself contain ›.
    const start=value.indexOf('\n')+1;
    const marker=document.createRange();
    marker.setStart(context.firstChild,start);
    marker.setEnd(context.firstChild,start+1);
    const row=marker.getBoundingClientRect();
    const top=context.getBoundingClientRect().top+context.clientTop;
    if(row.bottom>top+context.clientHeight)
      context.scrollTop=Math.ceil(row.top-top-context.clientHeight/3);
  }
  const quote=el('quote'),quoteState=el('quoteState');
  let pending=null;
  const draft=el('draftBox'),title=el('draftTitle'),makeDraft=el('makeDraft');
  const demoTitle='Sabah ışık düzeyini ölç',result=el('checkResult');
  const addDemo=el('addDemo'),demoList=el('demoList');
  const undoDemo=el('undoDemo');
  let demo,approval=null,lastAdded=null;
  function updateUndo(){
    undoDemo.disabled=!lastAdded||draft.hidden;
    undoDemo.onclick=null;
    undoDemo.textContent=undoDemo.disabled?'Son eklemeyi geri al':
      'Son eklemeyi geri al ('+lastAdded.id+'. görev)';
    if(undoDemo.disabled)return;
    // A new handler belongs to this draft and this addition, even if IDs are reused.
    undoDemo.onclick=function undo(){
      if(undoDemo.onclick!==undo||!activeDraft()||!lastAdded||
         demo.tasks.length<2||demo.tasks.at(-1)!==lastAdded)return;
      invalidateCheck();
      const removal=JarvisCommands.preview(demo,{kind:'remove',id:lastAdded.id});
      const applied=JarvisCommands.apply(demo,removal);
      if(applied.kind!=='saved'){
        result.textContent='Geri alınamadı. Liste değişmedi.';
        return;
      }
      demo=applied.state;
      lastAdded=null;
      if(document.activeElement===undoDemo)title.focus();
      updateUndo();renderDemo();
      result.textContent='Son ekleme geri alındı. Eklemeden önce başlığı yeniden kontrol et.';
    };
  }
  function invalidateCheck(){
    approval=null;addDemo.disabled=true;addDemo.onclick=null;
    result.textContent='';
  }
  function renderDemo(){
    demoList.textContent=demo.tasks.map(t=>t.id+'. '+t.title).join('\n');
  }
  function resetDemo(){
    invalidateCheck();
    demo={...JarvisCommands.initial(),nextId:2,tasks:[{id:1,title:demoTitle,done:false}]};
    lastAdded=null;updateUndo();
    renderDemo();demoList.scrollTop=0;
  }
  el('resetDemo').onclick=()=>{
    resetDemo();result.textContent='Deneme listesi sıfırlandı. Başlığı yeniden kontrol et.';
  };
  const activeDraft=()=>!document.hidden&&source&&!quote.hidden&&!draft.hidden;
  function confirmDemo(ticket){
    if(approval!==ticket)return;
    const focused=document.activeElement===addDemo;
    invalidateCheck();
    if(!activeDraft())return;
    if(ticket.list!==demo||ticket.input!==title.value){
      result.textContent='Başlık veya liste değişti. Yeniden kontrol et.';
      if(focused)title.focus();
      return;
    }
    const applied=JarvisCommands.apply(demo,ticket.check);
    if(applied.kind!=='saved'){
      result.textContent='Eklenmedi. Başlığı yeniden kontrol et.';
      if(focused)title.focus();
      return;
    }
    demo=applied.state;
    lastAdded=demo.tasks.at(-1);updateUndo();
    renderDemo();demoList.scrollTop=demoList.scrollHeight;
    // Keep a repeated Enter away from the newly enabled undo button.
    if(focused)demoList.focus();
    result.textContent='Yalnızca deneme listesine eklendi. Kalıcı kayıt yapılmadı.';
  }
  el('checkDraft').onclick=()=>{
    invalidateCheck();
    if(!activeDraft())return;
    const check=JarvisCommands.preview(demo,{kind:'add',title:title.value});
    if(check.kind==='draft'){
      const ticket={list:demo,input:title.value,check};
      approval=ticket;addDemo.disabled=false;
      addDemo.onclick=()=>confirmDemo(ticket);
      result.textContent='Başlık geçerli. Henüz eklenmedi. “'+check.title+'”';
      return;
    }
    result.textContent=check.code==='duplicate'?'Bu başlık deneme listesinde zaten var.':
      check.code==='title'?'Başlık geçersiz. Yukarıdaki uyarıyı kontrol et.':'Kontrol tamamlanamadı.';
  };
  function discardDraft(){
    invalidateCheck();
    draft.hidden=true;updateUndo();title.value='';el('draftHint').textContent='';
    title.setAttribute('aria-invalid','false');
    makeDraft.hidden=quote.hidden;
  }
  function checkTitle(){
    invalidateCheck();
    const value=title.value.trim();
    const error=!value?'Başlık boş olamaz.':value.length>100?'Başlığı kısalt.':
      /[\u0000-\u001F\u007F]/.test(value)?'Kontrol karakterlerini kaldır.':'';
    title.setAttribute('aria-invalid',String(Boolean(error)));
    el('draftHint').textContent=value.length+' / 100 · '+(error||'Esc ile iptal et.');
  }
  makeDraft.onclick=()=>{
    if(document.hidden||!source||quote.hidden||!draft.hidden)return;
    title.value=quote.textContent.replace(/[\r\n\t\u2028\u2029]+/g,' ').trim();
    makeDraft.hidden=true;draft.hidden=false;
    updateUndo();checkTitle();title.focus();
  };
  title.oninput=checkTitle;
  el('cancelDraft').onclick=()=>{
    discardDraft();
    if(!makeDraft.hidden)makeDraft.focus();
  };
  title.onkeydown=event=>{
    if(event.key==='Escape'&&!event.isComposing){
      event.preventDefault();el('cancelDraft').onclick();
    }
  };
  function clearQuote(){
    pending=null;
    el('lineError').textContent='';
    quote.textContent='';quote.hidden=true;quoteState.textContent='';
    discardDraft();
  }
  function liveRange(){
    if(!source||document.hidden)return null;
    const selection=document.getSelection();
    if(selection.rangeCount!==1)return null;
    const range=selection.getRangeAt(0);
    return !range.collapsed&&preview.contains(range.startContainer)&&
      preview.contains(range.endContainer)?range:null;
  }
  // Keep only the boundaries until the user explicitly requests the excerpt.
  document.addEventListener('selectionchange',()=>{
    const range=liveRange();
    if(!range){pending=null;return}
    const {startContainer,startOffset,endContainer,endOffset}=range;
    if(pending?.range===range&&pending.startOffset===startOffset&&pending.endOffset===endOffset&&
      pending.startContainer===startContainer&&pending.endContainer===endContainer)return;
    pending={range,startContainer,startOffset,endContainer,endOffset,until:performance.now()+30000};
  });
  function displayQuote(value,message){
    quote.textContent=value;quote.hidden=false;quote.scrollTop=0;
    quoteState.textContent=message;
    makeDraft.hidden=false;
  }
  function previewLine(){
    clearQuote();
    if(document.hidden||!find||!hits[index])return;
    const offset=hits[index][0],value=find.rowAt(offset);
    if(Array.from(value).length>500){
      el('lineError').textContent='Satır 500 karakteri aşıyor. Belgeden daha kısa bir bölüm seç.';
      return;
    }
    displayQuote(value,'Satır '+find.lineAt(offset)+' · Esc ile aramaya dön.');
    quote.focus();
  }
  el('quoteLine').onclick=previewLine;
  quote.onkeydown=event=>{
    if(event.key!=='Escape'||event.isComposing)return;
    event.preventDefault();clearQuote();query.focus();
  };
  el('showQuote').onmousedown=event=>event.preventDefault();
  el('showQuote').onclick=()=>{
    const choice=pending,range=liveRange();
    clearQuote();
    if(!choice||!range||choice.range!==range||performance.now()>=choice.until||
      ['startContainer','startOffset','endContainer','endOffset'].some(key=>choice[key]!==range[key])){
      quoteState.textContent='Belge metninden yeniden seçim yap.';
      return;
    }
    const value=range.toString();
    document.getSelection().removeAllRanges();
    if(!value.trim()||!source.includes(value)||Array.from(value).length>500){
      quoteState.textContent='Boş olmayan, en fazla 500 karakterlik bir bölüm seç.';
      return;
    }
    displayQuote(value,'Alıntı hazır.');
  };
  el('dismissQuote').onclick=()=>{
    if(liveRange())document.getSelection().removeAllRanges();
    clearQuote();
  };
  const question=el('question');
  let sourceName='';
  function forgetAnswer(){
    el('evidence').hidden=true;
    for(const id of ['answerStatus','fieldValue','citation'])el(id).textContent='';
  }
  function askField(){
    forgetAnswer();
    if(document.hidden||!find||!sourceName||el('searchBox').hidden)return;
    const result=find.answer(question.value);
    el('answerStatus').textContent={
      ok:'Belgeden alıntı',missing:'Bu alan için dolu bir değer bulunamadı.',
      conflict:'Değerler farklı. Tek bir yanıt verilemiyor.',
      invalid:'Tek satırda bir alan adı yaz.',
      unsafe:'Gizli yönlendirme karakterleri nedeniyle değer gösterilmiyor.',
      long:'Değer 500 karakteri aşıyor. Kaynak satırı incele.'
    }[result.status];
    if(result.status==='ok')el('fieldValue').textContent=result.value;
    if(result.lines)el('citation').textContent='Kaynak · '+sourceName+' · Satır '+result.lines.join(', ');
    el('evidence').hidden=false;
  }
  question.oninput=forgetAnswer;
  question.onkeydown=e=>{
    if(e.key==='Escape'){question.value='';forgetAnswer()}
    if(e.key==='Enter'&&!e.repeat&&!e.isComposing)askField();
  };
  el('askField').onclick=askField;
  function resetSearch(){
    sourceName="";question.value="";forgetAnswer();
    resetDemo();
    clearQuote();el('quoteBox').hidden=true;
    source='';find=null;hits=[];index=0;
    el('quoteLine').disabled=true;
    el('stats').textContent='';
    query.value='';
    el('position').textContent='';
    el('line').textContent='';setContext('');
    el('previous').disabled=el('next').disabled=true;
    el('searchBox').hidden=true;
  }
  function showHit(){
    clearQuote();
    const [from,to]=hits[index];
    // Keep one mark even when the query matches every character.
    const mark=document.createElement('mark');
    mark.textContent=source.slice(from,to);
    preview.replaceChildren(source.slice(0,from),mark,source.slice(to));
    el('position').textContent=(index+1)+' / '+hits.length;
    el('line').textContent='Satır '+find.lineAt(from);
    setContext(find.contextAt(from));
    // Scroll only the document pane, keeping the search field in view.
    if(preview.getBoundingClientRect){
      const bounds=preview.getBoundingClientRect(),target=mark.getBoundingClientRect();
      if(target.top<bounds.top||target.bottom>bounds.bottom)
        preview.scrollTop+=target.top-bounds.top-preview.clientHeight/2;
    }
  }
  function step(delta){
    if(!hits.length)return;
    index=(index+delta+hits.length)%hits.length;
    showHit();
  }
  query.oninput=()=>{
    if(!find){query.value='';return}
    hits=find(query.value);index=0;
    el('quoteLine').disabled=!hits.length;
    el('previous').disabled=el('next').disabled=hits.length<2;
    if(hits.length)showHit();
    else{
      clearQuote();
      preview.textContent=source;
      el('line').textContent='';setContext('');
      el('position').textContent=query.value.trim()?'Sonuç yok':'';
    }
  };
  query.onkeydown=event=>{
    if(event.isComposing)return;
    if(event.key==='Enter'){
      event.preventDefault();
      if(event.ctrlKey&&!event.shiftKey&&!event.altKey&&!event.metaKey)previewLine();
      else if(!event.ctrlKey&&!event.altKey&&!event.metaKey)step(event.shiftKey?-1:1);
    }
    if(event.key==='Escape'){event.preventDefault();query.value='';query.oninput()}
  };
  el('previous').onclick=()=>step(-1);
  el('next').onclick=()=>step(1);
  const messages={
    invalid:'Tek bir boş olmayan TXT dosyası seç. Dosya adını ve türünü kontrol et.',
    large:'Dosya 64 KiB sınırını aşıyor.',
    encoding:'Dosya boş veya geçerli UTF-8 düz metin içermiyor.',
    timeout:'3 saniye doldu. Okuma durduruldu.',
    ok:'Dosya yerel olarak okundu. İçerikteki komutlar çalıştırılmaz.'
  };
  function reset(message,keep=false){
    turn++;
    reader.cancel();
    resetSearch();
    selected=null;
    if(!keep)input.value='';
    el('read').disabled=true;
    el('clear').textContent='Temizle';
    el('text').textContent='';
    el('text').hidden=true;
    el('state').textContent=message;
  }
  const current=()=>input.files?.length===1?input.files[0]:null;
  function readBytes(file,signal){
    return new Promise((resolve,reject)=>{
      const io=new FileReader();
      const abort=()=>io.abort();
      const cleanup=()=>signal.removeEventListener('abort',abort);
      io.onabort=io.onerror=()=>{cleanup();reject(Error('read'))};
      io.onload=()=>{cleanup();resolve(new Uint8Array(io.result))};
      signal.addEventListener('abort',abort,{once:true});
      try{io.readAsArrayBuffer(file)}catch{cleanup();reject(Error('read'))}
    });
  }
  input.onchange=()=>{
    reset('Seçim hazır. Okumak için düğmeye bas.',true);
    const f=current();
    if(document.hidden||!f||f.webkitRelativePath)return reset(messages.invalid);
    selected=f;
    el('read').disabled=false;
  };
  input.oncancel=()=>reset('Seçim iptal edildi.');
  el('read').onclick=async event=>{
    if(event?.isTrusted!==true)return;
    if(document.hidden||el('read').disabled)return;
    const file=selected,id=turn;
    if(!file||file!==current())return reset('Seçim değişti. Yeniden seç.');
    const status=el('state'),focused=document.activeElement===el('read');
    if(focused)status.focus();
    el('read').disabled=true;
    el('clear').textContent='İptal et';
    el('state').textContent='Okunuyor…';
    const result=await reader.open([{kind:'file',name:file.name,type:file.type===''?'text/plain':file.type,
      size:file.size,read:signal=>readBytes(file,signal)}]);
    if(id!==turn)return;
    if(document.hidden||file!==current())return reset('Seçim değişti. Yeniden seç.');
    reset(messages[result.status]||'Dosya okunamadı. Yeniden seç.');
    if(result.status==='ok'){
      source=result.text;
      sourceName=/[\u2028\u2029\u202a-\u202e\u2066-\u2069]/.test(file.name)?"Seçili TXT":file.name;
      find=JarvisTextSearch(source);
      el('searchBox').hidden=false;
      el('quoteBox').hidden=false;
      const {lines,words}=find.stats;
      el('stats').textContent=lines+' satır · '+words+' sözcük';
      preview.textContent=source;
      preview.scrollTop=0;
      el('text').hidden=false;
      if(focused&&document.activeElement===status)query.focus();
    }
  };
  el('clear').onclick=()=>reset(selected&&el('read').disabled?'Okuma iptal edildi.':'Önizleme temizlendi.');
  const suspend=()=>reset('Önizleme kapatıldı. Yeniden dosya seç.');
  document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend()});
  window.addEventListener('pagehide',suspend);
  reset('Dosya seçilmedi.');
})();
