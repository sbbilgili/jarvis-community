(()=>{
 'use strict';
 const F=JarvisFields,s=F.session(),$=k=>document.getElementById(k);
 const make=(tag,value,cls='')=>{const e=document.createElement(tag);e.textContent=value;e.className=cls;return e};
 const format=r=>r.text??(r.title+' · '+new Date(r.at).toISOString().slice(11,16));
 const J=JarvisJournal;
 let raw,data,view;
 function clear(msg){
   s.cancel();view=null;
   $('agree').checked=false;$('apply').disabled=true;$('start').disabled=true;
   $('trial').hidden=true;$('status').textContent=msg;
 }
 async function run(action){
   clear('Deneme kaydı kontrol ediliyor…');
   $('reload').disabled=true;
   try{await action()}catch{
     clear('Kayıt doğrulanamadı veya değişti. Tekrar uygulanmadı. Kaydı yeniden okuyun.');
   }finally{$('reload').disabled=false}
 }
 async function load(){
   raw=await J.load();
   data=raw===undefined?null:J.read(raw);
   $('start').disabled=!!data&&!data.result;
   $('status').textContent=!data?'Başlamak için yeni bir yapay deneme oluşturun.':
     data.result?'Tamamlanmış kayıt bulundu. İşlem tekrarlanmadı.':'İki alan için seçim ve yeni onay gerekiyor.';
   if(data){
     view=mergeView(F,s,$,make,format,data);view.draw();
     $('trial').hidden=false;
   }
 }
 $('reload').onclick=()=>run(load);
 $('start').onclick=()=>run(async()=>{await J.save(raw,F.fixture('both'));await load()});
 $('agree').onchange=()=>{$('apply').disabled=!view?.current()||!$('agree').checked};
 $('cancel').onclick=()=>view?.draw('Onay iptal edildi.');
 $('apply').onclick=()=>{
   const plan=view?.current();
   if(!plan||!$('agree').checked)return;
   const result=s.commit(data,plan.ticket,true);
   if(!result)return clear('Önizleme geçersiz.');
   run(async()=>{
     await J.save(raw,result);
     // Drop the acknowledgement after transaction completion. Only a read may resolve it.
     clear('Yanıt kayboldu. Sonuç belirsiz. Tarayıcıyı yeniden açın veya kaydı yeniden okuyun.');
   });
 };
 addEventListener('pagehide',()=>clear('Oturum kapandı.'));
 addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
 run(load);
})();
