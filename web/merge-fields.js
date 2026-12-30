(()=>{
 'use strict';
 const F=JarvisFields,s=F.session(),$=k=>document.getElementById(k);
 const make=(tag,value,cls='')=>{const e=document.createElement(tag);e.textContent=value;e.className=cls;return e};
 const format=r=>r.text??(r.title+' · '+new Date(r.at).toISOString().slice(11,16));
 let data,view;
 function draw(msg){view=mergeView(F,s,$,make,format,data);view.draw(msg)}
 $('agree').onchange=()=>{$('apply').disabled=!view.current()||!$('agree').checked};
 $('apply').onclick=()=>{
   if(!view.current()||!$('agree').checked)return;
   const saved=s.commit(data,view.current().ticket,true);
   if(saved)data=saved;
   draw('Kaynaklar değişti. Yeniden inceleyin.');
 };
 $('change').onclick=()=>{
   if(data.result)return;
   const note=data.A.tasks.find(t=>t.id===data.key).note;
   note.text=note.text==='Doğu girişi'?'Ana giriş':'Doğu girişi';data.A.revision++;
   draw('A değişti. Önceki onay geçersiz.');
 };
 $('cancel').onclick=()=>draw('İptal edildi. İki kaynak da değişmedi.');
 $('restart').onclick=()=>{data=F.read(JSON.stringify(data));draw('Bekleyen onaylar temizlendi.')};
 function reset(){data=F.fixture($('mode').value);draw()}
 $('mode').onchange=$('reset').onclick=reset;
 addEventListener('pagehide',()=>{s.cancel();$('agree').checked=false;$('apply').disabled=true});
 addEventListener('pageshow',e=>{if(e.persisted)draw()});
 reset();
})();
