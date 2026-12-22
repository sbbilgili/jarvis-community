(()=>{
  'use strict';
  const el=id=>document.getElementById(id);
  const input=el('file'),reader=JarvisDocumentReader();
  let selected=null,turn=0;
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
  el('read').onclick=async()=>{
    if(document.hidden||el('read').disabled)return;
    const file=selected,id=turn;
    if(!file||file!==current())return reset('Seçim değişti. Yeniden seç.');
    el('read').disabled=true;
    el('clear').textContent='İptal et';
    el('state').textContent='Okunuyor…';
    const result=await reader.open([{kind:'file',name:file.name,type:file.type===''?'text/plain':file.type,
      size:file.size,read:signal=>readBytes(file,signal)}]);
    if(id!==turn)return;
    if(document.hidden||file!==current())return reset('Seçim değişti. Yeniden seç.');
    reset(messages[result.status]||'Dosya okunamadı. Yeniden seç.');
    if(result.status==='ok'){
      el('text').textContent=result.text;
      el('text').hidden=false;
    }
  };
  el('clear').onclick=()=>reset(selected&&el('read').disabled?'Okuma iptal edildi.':'Önizleme temizlendi.');
  const suspend=()=>reset('Önizleme kapatıldı. Yeniden dosya seç.');
  document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend()});
  window.addEventListener('pagehide',suspend);
  reset('Dosya seçilmedi.');
})();
