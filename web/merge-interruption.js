(()=>{
 'use strict';
 const F=JarvisFields,s=F.session(),$=k=>document.getElementById(k);
 const make=(tag,value,cls='')=>{const e=document.createElement(tag);e.textContent=value;e.className=cls;return e};
 const format=r=>r.text??(r.title+' · '+new Date(r.at).toISOString().slice(11,16));
 const J=JarvisInterrupt;
 const panel=globalThis.JarvisRecoveryPanel?.mount($,make);
 let row,data,view,busy=false,epoch=0,refreshing=false,queued=false,channel;
 try{channel=new BroadcastChannel(J.database)}catch{}
 // A notification is only a hint. Never trust a decision or approval from a peer.
 async function refresh(){
   if(busy||refreshing){queued=true;return}
   refreshing=true;
   const before=epoch;
   try{
     const current=await J.load();
     if(before===epoch&&JSON.stringify(current)!==JSON.stringify(row)){
       clear('Güncel kayıt okunuyor…');
       display(current,true);
     }
   }catch{
     if(before===epoch)clear('Kayıt doğrulanamadı. Kaydı yeniden okuyun.');
   }finally{refreshing=false;flush()}
 }
 function flush(){
   if(queued&&!busy&&!refreshing){queued=false;void refresh()}
 }
 if(channel)channel.onmessage=refresh;
 addEventListener('focus',refresh);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
 setInterval(()=>{if(!busy&&!refreshing&&!document.hidden)refresh()},1500);

 function clear(msg){
   s.cancel();view=null;panel?.hide();
   $('agree').checked=false;$('apply').disabled=true;$('start').disabled=true;
   $('trial').hidden=true;$('status').textContent=msg;
 }
 async function run(action){
   if(busy)return;
   busy=true;epoch++;
   clear('Deneme kaydı kontrol ediliyor…');
   $('reload').disabled=true;
   try{await action()}catch{
     clear('Kayıt doğrulanamadı veya değişti. Tekrar uygulanmadı. Kaydı yeniden okuyun.');
   }finally{busy=false;$('reload').disabled=false;flush()}
 }
 async function load(){display(await J.load())}
 function display(current,peer=false){
   data=J.reconcile(row,current);
   row=current;
   $('quiet').checked=false;
   $('quietLabel').hidden=!!data?.result;
   $('start').disabled=!!data&&!data.result;
   $('status').textContent=!data?'Başlamak için yeni bir yapay deneme oluşturun.':
     data.result?'Tamamlanmış kayıt bulundu. İşlem tekrarlanmadı.':'İki alan için seçim ve yeni onay gerekiyor.';
   $('cut').checked=false;
   $('cutLabel').hidden=!!data?.result;
   if(row?.attempt)$('status').textContent='Yazma yarıda kaldı. İki kaynak korundu. Yeniden seçip onaylayın.';
   if(peer&&data?.result)$('status').textContent='Diğer sekmenin kararı gösteriliyor. Önceki onay geçersiz.';
   if(data){
     panel?.show(current);
     view=mergeView(F,s,$,make,format,data);view.draw();
     $('trial').hidden=false;
   }
 }
 $('reload').onclick=()=>run(load);
 $('start').onclick=()=>run(async()=>{await J.seed(row,F.fixture('both'));channel?.postMessage('changed');await load()});
 $('agree').onchange=()=>{$('apply').disabled=!view?.current()||!$('agree').checked};
 $('cancel').onclick=()=>view?.draw('Onay iptal edildi.');
 $('apply').onclick=()=>{
   const plan=view?.current();
   if(!plan||!$('agree').checked)return;
   const quiet=$('quiet').checked,cut=$('cut').checked,approved=$('agree').checked;
   const save=J.merge(row,s,data,plan.ticket,approved,cut);
   run(async()=>{
     try{await save}catch(error){
       const current=await J.load();
       if(JSON.stringify(current)===JSON.stringify(row))throw error;
       display(current,true);
       return;
     }
     if(!quiet)channel?.postMessage('changed');
     await load();
     if(quiet&&data?.result)$('status').textContent='Bildirim gönderilmeden kaydedildi. Bu sekmeyi kapatabilirsiniz.';
   });
 };
 for(const id of ['quiet','cut']){
   $(id).onchange=()=>{
     if($(id).checked)$(id==='quiet'?'cut':'quiet').checked=false;
     $('agree').checked=false;$('apply').disabled=true;
   };
 }
 addEventListener('pagehide',()=>{epoch++;clear('Oturum kapandı.')});
 addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
 run(load);
})();
