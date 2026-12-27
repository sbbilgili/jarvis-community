(()=>{
'use strict';
const $=id=>document.getElementById(id),mode='keyboard';
const fixed=['A','B','field','layout','source','stop','plan','approve','status'].map(id=>[id,$(id)]);
const samples={turkish:'Çığ, İğne ve ÖLÇÜ\nFiyat: 50 ₺',symbols:'@ # $ % & * + = [ ] { } | \\ / < > ?',english:'Draft A\nCost: $25 @ 10%'};
let g,plan,ticket,delay,expiry,signature,blocked;
function stamp(){return JSON.stringify([$('field').value,$('layout').value,$('source').value,...fixed.map(([,el])=>el.textContent)])}
function intact(){return fixed.every(([id,el])=>el.isConnected&&el===$(id)&&document.querySelectorAll('#'+id).length===1)}
function safe(){
  return intact()&&!document.hidden&&document.hasFocus()&&stamp()===signature&&
    fixed.every(([id,el])=>(id==='approve'&&ticket)||(!el.disabled&&el.getClientRects().length&&getComputedStyle(el).visibility==='visible'&&Number(getComputedStyle(el).opacity)>0));
}
function clear(){
  clearTimeout(delay);clearTimeout(expiry);
  plan=ticket=null;
}
function draw(msg){
  if(!intact()){
    g.emergency();clear();
    if($('status'))$('status').textContent='Görünüm değişti. Sayfayı yenile.';
    return;
  }
  const s=g.view(),locked=s.phase==='emergency',undo=s.undo.includes(mode);
  $('A').textContent=s.panels[0].keyboard;$('B').textContent=s.panels[1].keyboard;
  $('grant').hidden=locked||!!plan;$('grant').textContent=undo?'Geri alma izni ver':'Tek izin ver';
  $('approve').hidden=$('reject').hidden=!plan||!!ticket;
  $('approve').textContent=undo?'Onayla ve geri al':'Onayla ve yaz';
  $('plan').textContent=plan?'A · Taslak · '+plan.layout+' · v'+plan.version+'\n'+
     (plan.op==='undo'?'Silinecek örnek metin\n'+plan.from:plan.to):'İzin kapalı.';
  $('status').textContent=locked?'Kilitli. Yeni prova başlat.':msg;
  $('audit').textContent='Değişiklik · '+s.effects+'   |   Engellenen Enter · '+blocked+'   |   Basılı · '+(s.held.join(' + ')||'yok');
  signature=stamp();
}
function cancel(msg='İzin iptal edildi.'){
  clear();g.stop();draw(msg);
}
function emergency(){g.emergency();cancel()}
function configure(){
  clear();
  const layout=$('layout').value,field=$('field').value,raw=$('source').value;
  g.configure(layout,field,raw);
  const p=JarvisKeys.compile(layout,raw);
  $('trace').textContent=p?p.strokes.map(s=>s.code==='LineBreak'?'↵':(s.modifier?s.modifier+'+':'')+s.code).join(' · '):
    'Boş, desteklenmeyen veya sınırı aşan metin. Hiçbir kısmı yazılmaz.';
  draw(field==='draft'?'Yalnızca A taslağına izin verilebilir.':'Yanlış veya korumalı alan. Yazma kapalı.');
}
function reset(){g=JarvisInputs.create();blocked=0;$('field').value='draft';configure()}
function bind(id,fn){
  $(id).addEventListener('click',e=>{
    if(!e.isTrusted||e.currentTarget.hidden)return;
    if(id!=='reset'&&id!=='stop'&&(plan||ticket)&&!safe())return emergency();
    fn();
  });
}
for(const id of Object.keys(samples))bind(id,()=>{$('source').value=samples[id];configure()});
for(const id of ['layout','field','source'])$(id).addEventListener('input',configure);
bind('grant',()=>{
  configure();
  const op=g.view().undo.includes(mode)?'undo':'apply';
  plan=g.preview(g.grant(mode,'A',op),mode);
  if(!plan)return cancel('İzin verilmedi. Alanı ve karakterleri kontrol et.');
  expiry=setTimeout(()=>cancel('İzin süresi doldu.'),30000);
  draw('Önizlemeyi kontrol et.');
});
function advance(){
  if(!ticket)return;
  if(!safe())return emergency();
  if(plan.op==='apply'){
    const result=g.step(ticket);
    if(result==='pending'){
      draw('Tampon hazırlanıyor.');delay=setTimeout(advance,60);return;
    }
    if(result!=='ready')return cancel();
  }
  const result=g.finish(ticket,mode);clear();
  draw(result==='verified'?'Taslak doğrulandı.':result==='undone'?'Geri alma doğrulandı.':'İşlem engellendi.');
}
bind('approve',()=>{
  ticket=g.confirm(plan,mode,true);
  if(!ticket)return cancel();
  draw('Durdurmak için Esc.');delay=setTimeout(advance,1000);
});
bind('reject',()=>cancel('Reddedildi.'));
bind('stop',emergency);bind('reset',reset);
function enter(){blocked++;g.rejectEnter();cancel('Enter engellendi. Gönderim yapılmadı.')}
bind('enter',enter);
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){emergency();return}
  if(e.key==='Enter'&&e.target!==$('source')){e.preventDefault();enter();return}
  if(ticket)cancel('Kullanıcı devraldı.');
},true);
window.addEventListener('blur',()=>{if(plan)cancel('Odak kayboldu.')});
window.addEventListener('pagehide',()=>{if(plan)cancel()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&plan)cancel()});
reset();
new MutationObserver(()=>{if(plan&&!safe())emergency()}).observe(document.querySelector('main'),
 {childList:true,attributes:true,characterData:true,subtree:true});
})();
