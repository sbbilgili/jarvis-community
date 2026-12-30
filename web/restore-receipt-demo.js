(()=>{
 'use strict';
 const $=id=>document.getElementById(id),R=JarvisReceiptReview;
 const {file,current,incoming}=JarvisRestoreSession.fixture();
 const scope={generation:'sample',backup:'single-demo'};
 let row,proof,approval;
 function show(msg='',inspect=false){
   const v=R.review(row,proof,scope,incoming);
   approval=inspect?v.repair:null;
   $('agree').checked=false;$('apply').disabled=true;
   for(const k of ['apply','consent','cancel'])$(k).hidden=!approval;
   $('preview').hidden=!!approval||!v.repair;
   $('result').textContent=({missing:'Eksik',damaged:'Bozuk',blocked:'Belirsiz',already:'Doğrulandı'})[v.kind];
   $('proof').textContent=proof?'Mevcut':'Eksik';
   $('count').textContent=row.writes+' kez';
   $('lines').replaceChildren();
   const diffs=v.kind==='already'?R.review({...row,receipt:null},proof,scope,incoming).lines:v.lines;
   for(const text of diffs.filter(t=>t.includes(' / Yedek'))){
     const p=document.createElement('p');p.textContent=text;$('lines').append(p);
   }
   $('message').textContent=msg|| (approval?v.lines.at(-1):v.lines[0]||'Kayıt doğrulandı. Yeniden yükleme yapılmadı.');
   const s=row.state;
   $('list').textContent=[...s.tasks.map(t=>t.title+' · '+(s.workNotes.find(n=>n.id===t.id)?.text||'Not yok')),
     ...s.reminders.map(r=>r.title+' · '+new Date(r.at).toISOString().slice(11,16)+' UTC')].join('\n');
 }
 function reset(){
   const state=JarvisBackup.compare(current,file,'work').reviewSelected([]).apply(current);
   proof=R.journal(scope,{panel:'A',revision:state.revision});
   state.workNotes[0].text='Giriş güney kapısından';state.revision++;
   row={state,writes:1};
   if($('mode').value==='damaged')row.receipt='{';
   if($('mode').value==='blocked')proof=undefined;
   show();
 }
 $('preview').onclick=()=>show('',true);
 $('agree').onchange=()=>{$('apply').disabled=!approval||!$('agree').checked};
 $('cancel').onclick=()=>show('İptal edildi. Kayıtlar değişmedi.');
 $('restart').onclick=()=>{row=JSON.parse(JSON.stringify(row));show()};
 $('edit').onclick=()=>{
   const n=row.state.workNotes[0];
   n.text=n.text.includes('güney')?'Giriş doğu kapısından':'Giriş güney kapısından';
   row.state.revision++;show('Not değişti. Eski onay geçersiz.');
 };
 $('apply').onclick=()=>{
   if(!approval||!$('agree').checked)return;
   const repaired=approval(row,proof,scope,true);
   if(repaired)row=repaired;
   show(repaired?'Yalnız tamamlanma kaydı onarıldı. Geri yükleme tekrarlanmadı.':'İşlem durdu. Yeniden inceleyin.');
 };
 $('mode').onchange=$('reset').onclick=reset;
 addEventListener('pagehide',()=>show());
 reset();
})();
