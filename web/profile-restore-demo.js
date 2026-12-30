(async()=>{
 'use strict';
 const $=id=>document.getElementById(id);
 const lab=await JarvisProfileTrial.create('offline-example');
 let rows,session,ticket;
 const profile=()=>$('profile').value;
 function render(msg,cls='',plan=null){
   const id=profile(),row=rows[id],s=row.state;
   ticket=plan?.ticket;
   $('message').className=cls;$('message').textContent=msg;
   $('previewList').textContent=plan?.items?.join('\n')||'';
   $('active').textContent=id;$('count').textContent=row.writes+' kez';
   $('status').textContent=!row.writes?'Yok':row.receipt?'Tamam':'Eksik';
   $('damage').disabled=!row.receipt;
   $('agree').checked=false;$('apply').disabled=true;
   $('apply').textContent=plan?.kind==='new'?'Geri yükle':'Kaydı onar';
   for(const key of ['apply','consent','cancel'])$(key).hidden=!ticket;
   $('preview').hidden=!!ticket;$('preview').disabled=false;
   $('list').textContent=[...s.tasks.map(t=>t.title+' · '+s.workNotes.find(n=>n.id===t.id).text),
     ...s.reminders.map(r=>r.title+' · '+new Date(r.at).toISOString().slice(11,16))].join('\n');
 }
 function select(){
   session.select(profile(),$('file').value,$('proof').value);
   render('Etkin profil '+profile()+'. Önceki onay geçersiz. İncelemek için Önizle düğmesine basın.');
 }
 function restart(){session=lab.session();select()}
 function reset(){
   rows={A:lab.initial('A'),B:lab.initial('B')};
   for(const id of ['profile','file','proof'])$(id).value='A';
   restart();
 }
 for(const id of ['profile','file','proof'])$(id).onchange=select;
 $('preview').onclick=()=>{
   const plan=session.preview(rows[profile()]);
   if(plan.ticket)return render('Profil '+profile()+' · '+(plan.kind==='new'?'Eklenecek görev, not ve hatırlatıcı':'Veriler korunacak.'),'ok',plan);
   const msg={'wrong-file':'Yedek bu profile ait değil. İçerik gizlendi.',
     'wrong-proof':'Doğrulama kaydı eşleşmiyor. İşlem engellendi.',
     already:'Yedek zaten yüklendi. Tekrar yazılmadı.'};
   render(msg[plan.kind]||'İşlem doğrulanamadı.',plan.kind==='already'?'ok':'warn');
 };
 $('agree').onchange=()=>{$('apply').disabled=!ticket||!$('agree').checked};
 $('apply').onclick=()=>{
   if(!ticket||!$('agree').checked)return;
   const id=profile(),res=session.commit(rows[id],ticket,true);
   if(!res.row)return render('Onay geçersiz. Tekrar inceleyin.','warn');
   rows[id]=res.row;render(res.kind==='saved'?'Yalnız profil '+id+' güncellendi.':'Kayıt onarıldı. Veriler yeniden yüklenmedi.','ok');
 };
 $('cancel').onclick=()=>{session.cancel();render('İptal edildi. Kayıtlar değişmedi.')};
 $('damage').onclick=()=>{
   const row=rows[profile()];if(!row.receipt)return;
   session.cancel();row.receipt=null;render('Tamamlanma kaydı eksik. Onarım için doğru yedek ve yeni onay gerekli.','warn');
 };
 $('reset').onclick=reset;$('restart').onclick=restart;
 addEventListener('pagehide',restart);reset();
})().catch(()=>{document.getElementById('message').textContent='Doğrulama başlatılamadı. İşlemler kapalı.'});
