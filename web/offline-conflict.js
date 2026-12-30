(()=>{
 'use strict';
 const F=JarvisConflict,$=k=>document.getElementById(k),session=F.session();
 const short=id=>id.slice(0,8);
 const describe=t=>[t.done?'Tamamlandı':'Açık',t.note.text,t.reminder.title+' '+new Date(t.reminder.at).toISOString().slice(11,16)].join(' · ');
 let data,plan;
 function draw(msg){
   session.cancel();plan=null;
   const c=F.compare(data),out=data.result,view=out?.state||data.base;
   for(const k of ['edit','delete']){
     $(k).checked=out?.choice===k;$(k).disabled=!!out;
   }
   $('key').textContent=short(c.after.id);
   $('before').textContent=describe(c.before);
   $('editor').textContent='KOPYA '+c.editor;
   $('eraser').textContent='KOPYA '+c.eraser;
   $('edited').textContent=describe(c.after);
   $('heading').textContent=out?'Etkin görevler':'Karar öncesi ortak kayıtlar';
   $('list').textContent=view.tasks.map(t=>short(t.id)+' · '+t.title+' · '+describe(t)).join('\n');
   $('history').replaceChildren();
   for(const e of (out?view:c.del).history){
     const li=document.createElement('li');
     li.textContent='Sürüm '+e.revision+' · '+short(e.ids[0])+' · '+(e.action==='restore'?'Geri yüklendi':'Silindi')+
       (!out&&e.ids[0]===c.after.id?' (yalnız silen kopyada)':'');
     $('history').append(li);
   }
   $('archive').textContent=['Düzenlenen kaynak · '+describe(c.after),'Görev · '+c.after.id,'Not · '+c.after.note.id,'Hatırlatıcı · '+c.after.reminder.id].join('\n');
   $('message').textContent=out?(out.choice==='edit'?'Düzenleme korundu. Silme ve geri yükleme geçmişte görünüyor.':'Görev silinmiş kaldı. Düzenlenen not ve hatırlatıcı yalnızca kaynak kopyada duruyor.'):msg;
   $('change').disabled=$('cancel').disabled=!!out;
   $('consent').hidden=true;$('agree').checked=false;$('apply').disabled=true;
 }
 function choose(choice){
   if(data.result)return;
   plan=session.preview(data,choice);
   $('apply').disabled=true;$('agree').checked=false;$('consent').hidden=false;
   $('message').textContent=choice==='edit'?'Düzenlenen görev, not ve hatırlatıcı aynı kimliklerle etkin olacak. Silme kaydı korunacak.':'Görev silinmiş kalacak. Düzenlenen not ve hatırlatıcı kaynak kopyada korunacak, etkin olmayacak.';
 }
 for(const k of ['edit','delete'])$(k).onchange=()=>choose(k);
 $('agree').onchange=()=>{$('apply').disabled=!plan||!$('agree').checked};
 $('apply').onclick=()=>{
   if(!plan||!$('agree').checked)return;
   const result=session.commit(data,plan.ticket,true);
   if(result)data=result;
   draw('Kopyalar değişti. Yeniden karar verin.');
 };
 $('change').onclick=()=>{
   if(data.result)return;
   const c=F.compare(data);
   c.after.note.text=c.after.note.text==='Doğu girişi'?'Ana giriş':'Doğu girişi';c.edit.revision++;
   draw('Kaynak notu değişti. Önceki onay geçersiz. Yeniden seçin.');
 };
 $('cancel').onclick=()=>draw('Vazgeçildi. İki kopya da değişmedi.');
 $('restart').onclick=()=>{data=F.read(JSON.stringify(data));draw('Kopyalar tekrar okundu. Bekleyen onay yok.')};
 function reset(){data=F.fixture();draw('Seçim bekleniyor. Henüz birleştirme yapılmadı.')}
 $('reset').onclick=reset;addEventListener('pagehide',()=>draw('Oturum kapandı.'));reset();
})();
