(()=>{
'use strict';
const $=id=>document.getElementById(id);
let lab,token,delay,expiry,fault=false;
const fixed=['status','stop','focus','plan','A','B','aState','bState'].map(id=>[id,$(id)]);
const approval=$('confirm');
let displayed='';
function clear(){
  clearTimeout(delay);clearTimeout(expiry);token=null;
}
function intact(){
  return fixed.every(([id,original])=>$(id)===original&&original.isConnected&&document.querySelectorAll('#'+id).length===1)
    && $('confirm')===approval&&approval.isConnected;
}
function draw(message){
  if(!intact()){
    clear();lab.stop();
    if($('status'))$('status').textContent='Görünüm değişti. İzin iptal edildi. Sayfayı yenile.';
    return;
  }
  const {focus,phase,panels,effects,undo,operation}=lab.view();
  for(const item of panels){
    $(item.id).classList.toggle('active',item.id===focus);
    $(item.id).classList.toggle('open',item.open);
    $(item.id.toLowerCase()+'State').textContent=item.open?'Bölme açık':'Bölme kapalı';
  }
  $('focus').textContent='Hedef · Rapor '+focus;
  $('count').textContent='Değişiklik · '+effects;
  const reverse=operation==='undo',idle=phase==='idle';
  const step=['idle','allowed','preview','waiting'].indexOf(phase);
  document.querySelectorAll('li').forEach((li,i)=>li.classList.toggle('current',i===step));
  $('grant').hidden=!idle||!!undo;
  $('undo').hidden=!idle||!undo||focus!==undo;
  $('preview').hidden=phase!=='allowed';
  $('confirm').hidden=$('reject').hidden=phase!=='preview';
  $('verify').hidden=phase!=='uncertain';
  $('confirm').textContent=reverse?'Onayla ve geri al':'Onayla ve aç';
  $('plan').textContent=phase==='uncertain'?'Sonuç belirsiz. Aynı işlemi yinelemeden mevcut durumu oku.':
    idle?(undo?'Geri alma yalnızca ilk pencere ve aynı sürüm için geçerli.':'Seçilen pencerenin önizleme bölmesini açmak için tek izin ver.'):
    phase==='allowed'?'İzin açık. Önce değişikliği incele.':
    'Rapor '+focus+' · v'+panels.find(p=>p.id===focus).revision+' · '+(reverse?'Açık → Kapalı':'Kapalı → Açık')+' · Diğer pencere değişmeyecek.';
  $('fault').setAttribute('aria-pressed',String(fault));$('fault').disabled=fault||phase==='uncertain';
  $('status').textContent=message;
  displayed=signature();
}
function stop(message='Durduruldu. Bekleyen izin silindi.'){
  clear();lab.stop();draw(message);
}
function reset(){clear();lab=JarvisAction.create();fault=false;draw('İzin kapalı.')}
function signature(){
  return JSON.stringify([approval.textContent,...fixed.map(([,el])=>[el.textContent,el.className])]);
}
function safe(){
  return intact()&&!document.hidden&&document.hasFocus()&&displayed===signature()&&fixed.every(([id,original])=>{

    const el=$(id);
    return el&&el.isConnected&&!el.disabled&&el.getClientRects().length&&getComputedStyle(el).visibility==='visible'&&Number(getComputedStyle(el).opacity)>0;
  });
}
function allow(operation){
  if(!safe())return stop();
  token=lab.allow(lab.view().focus,operation);
  if(!token)return stop('Hedef doğrulanamadı. Yeni prova başlat.');
  expiry=setTimeout(()=>stop('İzin süresi doldu.'),30000);
  draw('Tek izin açık · 30 saniye');
}
function outcome(reason){
  clear();draw(({verified:'Açıldığı doğrulandı. İzin tüketildi.',undone:'Geri alma doğrulandı. İzin tüketildi.',
    uncertain:'Sonuç doğrulanamadı. Otomatik tekrar yok.'})[reason]||'Hedef veya izin değişti. İşlem engellendi.');
}
function bind(id,handler){
  $(id).addEventListener('click',e=>{if(e.isTrusted&&!e.currentTarget.hidden&&!e.currentTarget.disabled)handler()});
}
bind('grant',()=>allow('open'));
bind('undo',()=>allow('undo'));
bind('preview',()=>{
  token=lab.preview(token);
  if(!token||!safe())return stop();
  draw('Önizleme hazır. Açık onay bekleniyor.');
});
bind('confirm',()=>{
  if(!safe())return stop();
  const ticket=lab.approve(token,true);
  if(!ticket)return stop();
  token=ticket;
  draw('Onay alındı. 3 saniye içinde durdurabilirsin.');
  delay=setTimeout(()=>{
    if(ticket!==token)return;
    if(!safe())return stop();
    if(fault){lab.simulate('read-failure');fault=false}
    outcome(lab.apply(ticket));
  },3000);
});
bind('verify',()=>{lab.simulate('restore-read');outcome(lab.verify())});
bind('fault',()=>{fault=true;draw('Sonraki sonuç okuması kesilecek.')});
bind('reject',()=>{lab.approve(token,false);stop('Reddedildi. İzin silindi.')});
bind('stop',()=>stop());
bind('reset',reset);
for(const [id,event,msg] of [['switch','focus','Pencere değişti.'],['reopen','reopen','Yeni pencere örneği.'],['take','takeover','Kontrol sende.']]){
  bind(id,()=>{lab.simulate(event);stop(msg+' Eski izin geçersiz.')});
}
document.addEventListener('keydown',e=>{if(e.key==='Escape')stop()});
function interrupt(){if(token)stop('Odak veya görünürlük kaybı. İzin silindi.')}
window.addEventListener('blur',interrupt);
window.addEventListener('pagehide',interrupt);
document.addEventListener('visibilitychange',()=>{if(document.hidden)interrupt()});
reset();
new MutationObserver(()=>{if(token&&!safe())interrupt()}).observe(document.querySelector('main'),
  {subtree:true,attributes:true,childList:true,characterData:true});
})();
