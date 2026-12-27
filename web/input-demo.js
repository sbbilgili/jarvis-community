(()=>{
'use strict';
const $=id=>document.getElementById(id);
const names={mouse:'Fare',keyboard:'Klavye',window:'Pencere'};
const types=Object.keys(names);
const steps={mouse:['Önizlemeyi aç','Önizlemeyi kapat'],keyboard:['Örnek alana A yaz','Örnek A harfini sil'],window:['Görünümü genişlet','Normal görünüme dön']};
const fixed=['desk','A','B','plan','status','stop','confirm','modes','held'].map(id=>[id,$(id)]);
let g,mode,token,delay,expiry,fault,signature,redraw;
function snapshot(){return JSON.stringify(fixed.map(([,el])=>[el.textContent,el.className]))}
function intact(){return fixed.every(([id,el])=>el.isConnected&&el===$(id)&&document.querySelectorAll('#'+id).length===1)}
function safe(){
  return !document.hidden&&document.hasFocus()&&intact()&&snapshot()===signature&&
    ['plan','status','stop','held','desk'].every(id=>{
      const el=$(id),style=getComputedStyle(el);
      return !el.disabled&&el.getClientRects().length&&style.visibility==='visible'&&Number(style.opacity)>0;
    });
}
function clear(){clearTimeout(delay);clearTimeout(expiry);token=null}
function draw(message){
  clearTimeout(redraw);
  if(!intact()){
    clear();g.emergency();
    if($('status'))$('status').textContent='Görünüm değişti. Prova kilitlendi. Sayfayı yenile.';
    return;
  }
  const s=g.view(),undo=s.undo.includes(mode),idle=s.phase==='idle',locked=s.phase==='emergency';
  for(const item of s.panels){
    const el=$(item.id);el.replaceChildren();
    el.classList.toggle('active',s.focus===item.id);
    el.classList.toggle('wide',item.window==='wide');
    for(const [i,text] of ['Rapor · '+item.id,'Önizleme '+(item.mouse?'açık':'kapalı'),'Metin · '+(item.keyboard||'boş'),item.window==='wide'?'Geniş':'Normal'].entries()){
      const line=document.createElement(i?'div':'strong');line.textContent=text;el.append(line);
    }
  }
  for(const m of types){
    $(m).setAttribute('aria-pressed',String(m===mode));$(m).disabled=locked||s.phase==='uncertain';
  }
  $('grant').hidden=!idle;$('grant').textContent=undo?'Geri alma izni ver':names[mode]+' izni ver';
  $('preview').hidden=s.phase!=='granted';$('reject').hidden=$('confirm').hidden=s.phase!=='preview';
  $('confirm').textContent=undo?'Onayla ve geri al':'Onayla ve uygula';
  $('verify').hidden=s.phase!=='uncertain';
  $('fault').disabled=!idle||fault;$('switch').disabled=locked;$('take').disabled=locked;
  const display=v=>typeof v==='boolean'?(v?'açık':'kapalı'):v==='wide'?'geniş':v||'boş';
  $('plan').textContent=locked?'Kilitli · Yalnızca yeni prova başlatılabilir.':s.phase==='uncertain'?'Belirsiz sonuç · Tekrar uygulama kapalı.':
    'Rapor '+s.focus+' · '+names[mode]+' · '+steps[mode][Number(undo)]+
    (s.phase==='preview'?' · v'+token.version+' · '+display(token.from)+' → '+display(token.to):'');
  $('held').textContent='Basılı · '+(s.held.join(' + ')||'yok');
  $('released').textContent='Bırakılan · '+(s.released.join(' → ')||'yok');
  $('count').textContent='Değişiklik · '+s.effects;
  $('status').textContent=message;signature=snapshot();
}
function cancel(msg,lock=false){
  clear();if(lock)g.emergency();else g.stop();
  draw(msg);
}
function emergency(){cancel('Acil durduruldu. Prova kilitli.',true)}
function reset(){clear();g=JarvisInputs.create();mode='mouse';fault=false;draw('İzinler kapalı.')}
function bind(id,fn){
  $(id).addEventListener('click',e=>{
    if(!e.isTrusted||e.currentTarget.hidden||e.currentTarget.disabled)return;
    if(token&&id!=='stop'&&!safe())return emergency();
    fn();
  });
}
for(const m of types)bind(m,()=>{mode=m;cancel('İzin türü seçildi. Önceki izin silindi.')});
bind('grant',()=>{
  const s=g.view();
  if(!safe())return emergency();
  token=g.grant(mode,s.focus,s.undo.includes(mode)?'undo':'apply');
  if(!token)return cancel('İzin reddedildi.');
  expiry=setTimeout(()=>cancel('İzin süresi doldu.'),30000);
  draw(names[mode]+' izni · 30 saniye');
});
bind('preview',()=>{
  token=g.preview(token,mode);
  if(!token)return cancel('Geçersiz izin.');
  draw('Yalnızca bu değişikliği onayla.');
});
function outcome(result){
  clear();draw(({verified:'Uygulandı ve doğrulandı.',undone:'Geri alma doğrulandı.',uncertain:'Sonuç belirsiz. Otomatik tekrar yok.'})[result]||'İşlem engellendi.');
}
bind('confirm',()=>{
  const ticket=g.confirm(token,mode,true);
  if(!ticket)return cancel('Onay reddedildi.');
  token=ticket;
  draw('Prova etkin · Durdurmak için 3 saniye.');
  delay=setTimeout(()=>{
    if(token!==ticket)return;
    if(!safe())return emergency();
    if(fault){g.simulate('read-failure');fault=false}
    outcome(g.finish(ticket,mode));
  },3000);
});
bind('verify',()=>outcome(g.verify()));
bind('reject',()=>cancel('Reddedildi.'));
bind('switch',()=>{g.simulate('switch');cancel('Odak değişti. Eski izin silindi.')});
bind('take',()=>{g.simulate('takeover');cancel('Kontrol sende. Basılı girdi kalmadı.')});
bind('fault',()=>{fault=true;draw('Bir sonraki doğrulama kesilecek.')});
bind('stop',emergency);bind('reset',reset);
function interrupt(){if(token)cancel('Odak kaybı. Bekleyen işlem durdu.')}
window.addEventListener('blur',interrupt);
window.addEventListener('pagehide',interrupt);
document.addEventListener('visibilitychange',()=>{if(document.hidden)interrupt()});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){emergency();return}
  if(g.view().phase==='active')cancel('Klavye devralındı.');
},true);
document.addEventListener('pointerdown',e=>{
  if(e.target.closest('#stop')){emergency();return}
  if(g.view().phase!=='active')return;
  if(!e.target.closest('button'))return cancel('Fare devralındı.');
  // Release immediately. Avoid moving the button between pointerdown and click.
  clear();g.stop();
  $('held').textContent='Basılı · yok';
  $('status').textContent='Fare devralındı.';
  redraw=setTimeout(()=>draw('Fare devralındı.'),1500);
},true);
reset();
new MutationObserver(()=>{if(token&&!safe())emergency()}).observe(document.querySelector('main'),{subtree:true,attributes:true,childList:true,characterData:true});
})();
