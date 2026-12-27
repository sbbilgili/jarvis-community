(()=>{
'use strict';
const $=id=>document.getElementById(id),ocr=JarvisOCR,session=ocr.create();
const areas={left:[4,4,36,7],right:[48,4,36,7],tall:[4,4,36,76],cut:[4,4,35,7],out:[54,4,36,7]};
const messages={bounds:'Alan sınırı geçersiz veya etiket kesik.',mask:'Maske doğrulanamadı.',context:'İzin koşulları sağlanmadı.',
  changed:'Hedef değişti.',expired:'Süre doldu.',mismatch:'Metin beklenen etiketle eşleşmedi.',uncertain:'Karakter belirsiz.',
  damaged:'Karakter bozuk.',invalid:'Geçersiz görüntü.'};
const ctx=$('pixels').getContext('2d');
let profile=1,revision=1,desktop=1,delay,expiry;
for(const name of ocr.protectedRows){
  const row=document.createElement('div');row.textContent=name;$('masks').append(row);
}
function scene(){
  const [x,y,w,h]=areas[$('area').value]||[];
  const kind=$('kind').value;
  return {x,y,w,h,kind:kind==='late'?'clean':kind,profile,revision,desktop,mask:kind!=='unverified',
    locked:document.hidden,local:true,indicator:$('status').getClientRects().length>0,
    canStop:!$('stop').disabled&&$('stop').getClientRects().length>0};
}
function stop(reason='Durduruldu.'){
  session.stop();clearTimeout(delay);clearTimeout(expiry);
  $('pixels').hidden=true;ctx.clearRect(0,0,360,70);$('text').textContent='';
  $('status').textContent='İzin kapalı · '+reason;
}
function refresh(){
  revision++;stop('Yeni seçim için izin gerekiyor.');
  const {x,y,w,h}=scene();
  $('left').classList.toggle('selected',x===4&&w===36);
  $('right').classList.toggle('selected',x===48);
  $('masks').classList.toggle('included',h>7);
  $('coords').textContent='('+x+', '+y+') · '+w+' × '+h+' px';
}
function read(){
  stop();
  const s=scene(),grant=session.start(s);
  if(!grant.token)return stop(messages[grant.reason]);
  $('status').textContent='Tek okuma izni açık · Yapay alan işleniyor';
  delay=setTimeout(()=>{
    const result=session.finish(grant.token,scene());
    if(result.reason==='stale')return;
    if(result.reason!=='ok')return stop(messages[result.reason]);
    clearTimeout(expiry);
    ctx.fillStyle='#73edce';
    ocr.drawLabel(result.text,(x,y)=>ctx.fillRect(x*10,y*10,10,10));
    $('pixels').hidden=false;
    $('status').textContent='İzin tüketildi · Etiket doğrulandı';
    $('text').textContent=result.text;
    expiry=setTimeout(()=>stop('Sonuç silindi.'),12000);
  },$('kind').value==='late'?1500:350);
  expiry=setTimeout(()=>stop(messages.expired),1000);
}
$('area').onchange=refresh;
$('kind').onchange=refresh;
$('read').onclick=e=>{if(e.isTrusted)read()};
$('stop').onclick=()=>stop();
$('profile').onclick=()=>{profile++;stop('Profil değişti.')};
$('lock').onclick=()=>stop('Oturum kilidi benzetimi.');
$('desktop').onclick=()=>{desktop++;stop('Masaüstü değişti.')};
document.addEventListener('keydown',e=>{if(e.key==='Escape')stop()});
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop('Sekme gizlendi.')});
window.addEventListener('pagehide',()=>stop());
refresh();
})();
