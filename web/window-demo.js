(()=>{
'use strict';
const $=id=>document.getElementById(id),guard=JarvisWindowTarget.create();
const messages={choose:'Aynı başlık iki kez bulundu. A veya B seç.',blocked:'Açılır pencere hedefi kapatıyor.',role:'Önizle artık bir düğme değil.',expired:'Süre doldu.',changed:'Hedef değişti. Yeniden doğrula.',revoked:'İzin kaldırıldı.',invalid:'Geçersiz pencere.',bounds:'Konum doğrulanamadı.',ambiguous:'Hedef belirsiz.'};
function fixtures(){
  return ['A','B'].map((id,i)=>({id,app:'Jarvis.Fixture',title:'Rapor',start:'run'+id,profile:'local',
    revision:0,visible:true,blocked:false,modal:false,scale:1,originX:i?-1600:40,originY:i?-120:80,width:320,height:146,
    controls:[{id:'preview',name:'Önizle',role:'button',intent:'preview',enabled:true,visible:true,x:184,y:90,width:112,height:36}]}));
}
let scene=fixtures(),timer,delay,started;
function draw(mark){
  $('windows').replaceChildren();
  for(const w of scene){
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    function paint(tag,attrs,label){
      const el=document.createElementNS(svg.namespaceURI,tag);
      for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);
      if(label)el.textContent=label;
      svg.append(el);
    }
    svg.setAttribute('viewBox',[w.originX,w.originY,w.width*w.scale,w.height*w.scale].join(' '));
    svg.setAttribute('aria-label','Rapor '+w.id);
    if($('pick').value===w.id)svg.classList.add('selected');
    const x=v=>w.originX+v*w.scale,y=v=>w.originY+v*w.scale,c=w.controls[0];
    const label=(a,b,str,size=16)=>paint('text',{transform:'translate('+x(a)+' '+y(b)+') scale('+w.scale+')',class:size===13?'small':''},str);
    paint('rect',{x:x(0),y:y(0),width:320*w.scale,height:40*w.scale,fill:'#d8e7fa'});
    label(16,26,'Rapor   /   '+w.id);label(16,66,'Köken ('+w.originX+', '+w.originY+')   ·   %'+100*w.scale+'   ·   v'+w.revision,13);
    paint('rect',{class:'target',x:x(c.x),y:y(c.y),width:c.width*w.scale,height:c.height*w.scale,rx:7,fill:c.role==='button'?'#bfd7fa':'#eee'});
    label(c.x+14,113,c.role==='button'?'Önizle':'Metin',16);
    if(w.modal){
      paint('rect',{x:x(8),y:y(47),width:304*w.scale,height:94*w.scale,rx:8,fill:'#ffdcc4'});
      label(24,98,'Rapor • Açılır pencere');
    }
    if(mark?.id===w.id){
      const r=mark.rect,m=5*w.scale;
      paint('rect',{class:'mark',x:r.left-m,y:r.top-m,width:r.width+2*m,height:r.height+2*m,rx:10});
    }
    $('windows').append(svg);
  }
}
function stop(reason='revoked'){
  clearTimeout(timer);clearTimeout(delay);guard.stop();draw();
  $('status').textContent='İzin kapalı. '+messages[reason];
}
function update(){
  const mark=guard.read(scene);
  if(typeof mark==='string'&&mark!=='pending')return stop(mark);
  draw(mark);
  $('status').textContent=mark==='pending'?'Tek gözlem izni açık. Hedef doğrulanıyor…':
    'Yalnızca gösterim açık · '+mark.id+' / Önizle · ('+mark.rect.left+', '+mark.rect.top+') px · En fazla 12 sn.';
  timer=setTimeout(updateExpiry,mark==='pending'?1000:Math.max(0,12000-(performance.now()-started)));
}
function updateExpiry(){
  const state=guard.read(scene);
  if(typeof state==='string'&&state!=='pending')stop(state);
  else timer=setTimeout(updateExpiry,25);
}
function request(ms){
  stop();
  if(document.hidden)return;
  started=performance.now();
  const snapshot=structuredClone(scene),ticket=guard.begin(scene,$('pick').value);
  if(typeof ticket==='string')return stop(ticket);
  update();
  delay=setTimeout(()=>{
    if(document.hidden)return stop();
    const result=guard.accept(ticket,snapshot,scene);
    if(result==='stale')return;
    clearTimeout(timer);
    if(result!=='shown')return stop(result);
    update();
  },ms);
}
function change(fn){
  const w=scene.find(w=>w.id===$('pick').value);
  if(!w)return stop('choose');
  fn(w,w.controls[0]);w.revision++;
  stop(w.modal?'blocked':w.controls[0].role!=='button'?'role':'changed');
}
$('allow').onclick=()=>request(100);
$('late').onclick=()=>request(1500);
$('pick').onchange=()=>{
  $('scale').value=String(scene.find(w=>w.id===$('pick').value)?.scale||1);
  stop();
};
$('scale').onchange=()=>{
  if(!$('pick').value)$('scale').value='1';
  change(w=>w.scale=Number($('scale').value));
};
$('move').onclick=()=>change((w,c)=>c.x=c.x===184?24:184);
$('modal').onclick=()=>change(w=>w.modal=!w.modal);
$('role').onclick=()=>change((w,c)=>c.role=c.role==='button'?'text':'button');
$('restart').onclick=()=>change(w=>w.start+='x');
$('reset').onclick=()=>{scene=fixtures();$('pick').value='';$('scale').value='1';stop()};
$('stop').onclick=()=>stop();
document.addEventListener('keydown',e=>{if(e.key==='Escape')stop()});
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
window.addEventListener('pagehide',()=>stop());
draw();
})();
