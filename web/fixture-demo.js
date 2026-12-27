(()=>{
'use strict';
const $=id=>document.getElementById(id),session=JarvisFixture.create();
const t={pid:42,started:999,window:20,generation:1,child:21,profile:1,visible:true,enabled:true,clear:true};
let delay,timer;
function visible(el){
  if(document.hidden||!el?.isConnected||!el.getClientRects().length)return false;
  const r=el.getBoundingClientRect(),s=getComputedStyle(el);
  return r.top>=0&&r.bottom<=innerHeight&&s.visibility==='visible'&&Number(s.opacity)>0;
}
function guards(){return [visible($('lamp')),visible($('stop'))&&!$('stop').disabled]}
function draw(state,reason){
  $('instance').textContent='HWND 20 · Örnek '+t.generation+' · Profil '+t.profile;
  $('lamp').dataset.state=state;
  $('lamp').textContent={off:'İzin kapalı',waiting:'Prova izni açık · Doğrulanıyor',shown:'Prova tamamlandı · İzin tüketildi'}[state];
  $('badge').classList.toggle('ok',state==='shown');
  $('why').textContent=reason;
}
function stop(reason){
  clearTimeout(delay);clearInterval(timer);draw(session.stop(),reason);
}
function check(){
  if(session.poll(t,...guards())==='off')stop('Süre doldu veya güvenli gösterim koşulları değişti.');
}
$('allow').onclick=()=>{
  stop('');
  const token=session.begin(t,...guards());
  if(!token)return stop('Gösterge ve Durdur düğmesi birlikte görünür olmalı.');
  draw('waiting','Tek gözlem bekleniyor. Esc ile hemen durdurabilirsin.');
  const o={source:{...t},id:101,role:'button',intent:'preview',sensitive:false};
  timer=setInterval(check,60);
  delay=setTimeout(()=>{
    if(session.accept(token,o,t,...guards()))draw('shown','Yalnızca bu örnek doğrulandı. İşaret en geç 12 saniye sonra silinir.');
    else check();
  },600);
};
$('stop').onclick=()=>stop('Prova durduruldu.');
$('again').onclick=()=>{t.generation++;stop('Yeni pencere için tekrar izin gerekiyor.')};
$('profile').onclick=()=>{t.profile=t.profile===1?2:1;stop('Profil değişti. Eski izin silindi.')};
$('hide').onclick=()=>{$('lamp').hidden=true;check();$('lamp').hidden=false;stop('Gösterge kayboldu. Prova durdu.')};
document.addEventListener('keydown',e=>{if(e.key==='Escape')stop('Esc ile durduruldu.')});
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop('Sekme gizlendi.')});
window.addEventListener('pagehide',()=>stop('Sayfa kapandı.'));
draw('off',$('why').textContent);
})();
