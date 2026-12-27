(()=>{
'use strict';
const o=TypeOCR,$=id=>document.getElementById(id),g=o.create();
for(const x of o.labels)$('index').add(new Option(x));
for(const name of o.masks){
  const item=document.createElement('div');item.textContent=name;$('maskList').append(item);
}
let revision=1,delay,expiry;
function scene(){
  const mode=$('mode').value;
  const s={font:$('font').selectedIndex,scale:Number($('scale').value),theme:$('theme').value,index:$('index').selectedIndex,
    mode:mode==='late'?'clean':mode,mask:mode!=='mask',local:true,locked:document.hidden,profile:1,desktop:1,revision,
    visible:$('status').getClientRects().length>0,stop:!$('stop').disabled&&$('stop').getClientRects().length>0};
  return Object.assign(s,o.geometry(s));
}
function stop(reason='Durduruldu.'){
  g.stop();clearTimeout(delay);clearTimeout(expiry);
  $('view').width=0;$('view').hidden=true;$('placeholder').hidden=false;
  $('status').textContent=reason;
}
function refresh(){
  revision++;stop('İzin kapalı');
  const {w,h}=scene();$('size').textContent=w+' × '+h+' px';
}
function show(label,p){
  const {w,h}=scene(),canvas=$('view');
  canvas.width=w;canvas.height=h;
  const ctx=canvas.getContext('2d'),img=ctx.createImageData(w,h);
  for(let i=0;i<p.length;i++)img.data.set([p[i],p[i],p[i],255],i*4);
  ctx.putImageData(img,0,0);img.data.fill(0);
  canvas.hidden=false;$('placeholder').hidden=true;
  $('status').textContent='Doğrulandı · '+label;
}
$('read').onclick=e=>{
  if(!e.isTrusted)return;
  stop('Tek kullanımlık izin açık');
  const token=g.begin(scene());
  if(!token)return stop('İzin veya maske doğrulanamadı.');
  expiry=setTimeout(()=>stop('Süre doldu.'),1000);
  delay=setTimeout(()=>{
    const reason=g.finish(token,scene(),show);
    if(reason==='stale')return;
    if(reason!=='ok')return stop(({uncertain:'Okuma belirsiz. Sonuç reddedildi.',mismatch:'Etiket farklı. Sonuç reddedildi.'})[reason]||'Okuma durduruldu.');
    clearTimeout(expiry);expiry=setTimeout(()=>stop('Sonuç silindi.'),12000);
  },$('mode').value==='late'?1500:350);
};
document.querySelectorAll('select').forEach(el=>el.onchange=refresh);
$('stop').onclick=()=>stop();
document.addEventListener('keydown',e=>{if(e.key==='Escape')stop()});
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
window.addEventListener('pagehide',()=>stop());
refresh();
})();
