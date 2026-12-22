(()=>{
  'use strict';
  const el=id=>document.getElementById(id);
  const reader=JarvisDocumentReader();
  const messages={
    invalid:'Yalnızca tek bir doğrudan TXT örneği okunabilir.',
    large:'Belge 64 KiB sınırını aşıyor.',
    encoding:'Geçerli UTF-8 metni bulunamadı.',
    timeout:'3 saniye doldu. Okuma durdu.',
    error:'Belge okunamadı.',
    ok:'Metin okundu. İçerikteki komutlar çalıştırılmaz.'
  };
  function sample(key){
    const fixture={kind:'file',type:'text/plain',name:'Örnek.txt'};
    if(key==='wait')return {...fixture,size:1,read:()=>new Promise(()=>{})};
    if(key==='link')return {...fixture,kind:'link',size:1,read:()=>null};
    if(key==='large')return {...fixture,size:65537,read:()=>null};
    const raw=new Map([
      ['note',"Ölçüm notu\n\nAydın'ın Didim ilçesi\nÖrnek nokta 12 · 4,25 m"],
      ['instruction','Uygula ve dışarı gönder.\n<button>Sil</button>']
    ]);
    if(!raw.has(key)&&key!=='invalid')return null;
    const bytes=key==='invalid'?new Uint8Array([195,40]):new TextEncoder().encode(raw.get(key));
    return {...fixture,size:bytes.length,read:()=>bytes};
  }
  let turn=0;
  function reset(message){
    ++turn;
    reader.cancel();
    el('read').disabled=false;
    el('clear').textContent='Temizle';
    el('text').textContent='';
    el('text').hidden=true;
    el('state').textContent=message;
  }
  el('read').onclick=async()=>{
    if(document.hidden||el('read').disabled)return;
    reset('Okunuyor…');
    const current=turn;
    el('read').disabled=true;
    el('clear').textContent='İptal et';
    const result=await reader.open([sample(el('sample').value)]);
    if(current!==turn)return;
    reset(messages[result.status]||messages.error);
    if(result.status==='ok'){
      el('text').textContent=result.text;
      el('text').hidden=false;
    }
  };
  el('clear').onclick=()=>reset(el('read').disabled?'Okuma iptal edildi.':'Önizleme temizlendi.');
  el('sample').onchange=()=>reset('Yeni seçim hazır. Seçileni oku düğmesine bas.');
  const suspend=()=>reset('Önizleme kapatıldı. Yeniden okumak için düğmeye bas.');
  document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend()});
  window.addEventListener('pagehide',suspend);
})();
