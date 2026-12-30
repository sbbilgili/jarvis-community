(()=>{
 'use strict';
 const L=JarvisDatedLab,$=id=>document.getElementById(id);
 const make=(tag,text,cls='')=>{const el=document.createElement(tag);el.textContent=text;el.className=cls;return el};
 const labels={local:'Yalnız güncel',restored:'Yüklendi',conflict:'Çakışma',deleted:'Silindi'};
 let row=L.initial(),session=L.session(),pending;
 const selections=()=>[...$('rows').querySelectorAll('select')].filter(x=>x.value).map(x=>({key:x.id,source:x.value}));
 function clear(msg){
   pending=null;session.cancel();$('lines').replaceChildren();
   $('review').hidden=$('apply').hidden=$('apply').disabled=true;
   $('deleted').checked=$('agree').checked=false;
   $('preview').hidden=false;$('preview').disabled=!selections().length;
   $('message').textContent=msg;
 }
 function draw(msg){
   $('rows').replaceChildren();
   for(const r of L.compare(row)){
     const line=make('div','','grid');
     for(const [field,label] of [['current','Güncel'],['old','15 Aralık'],['recent','27 Aralık']]){
       const cell=make('div','','cell');
       if(field==='current')cell.append(make('span',labels[r.status],'tag '+r.status));
       cell.append(make('small',label),document.createTextNode(r[field]));line.append(cell);
     }
     if(['deleted','conflict'].includes(r.status)){
       const select=make('select','');select.id=r.key;
       select.setAttribute('aria-label',(r.recent==='—'?r.old:r.recent).split(' · ')[0]+' için kaynak');
       select.add(new Option('Seçim yok',''));
       for(const [key,label] of Object.entries(L.dates))if(r[key]!=='—')select.add(new Option(label+(r.status==='conflict'?' · Kopya':''),key));
       select.onchange=()=>clear(selections().length+' kayıt seçildi. Henüz yazılmadı.');
       line.append(select);
     }else line.append(make('span',r.status==='local'?'Korunuyor':'Tekrar kapalı'));
     $('rows').append(line);
   }
   const s=row.state;
   $('tasks').textContent=s.tasks.length;$('notes').textContent=s.workNotes.length;$('alarms').textContent=s.reminders.length;
   $('list').textContent=[...s.tasks.map(t=>L.describe({...t,text:s.workNotes.find(n=>n.id===t.id).text})),...s.reminders.map(L.describe)].join('\n');
   clear(msg);
 }
 $('preview').onclick=()=>{
   const p=session.preview(row,selections());
   if(!p)return clear('Seçim doğrulanamadı. Hiçbir kayıt eklenmedi.');
   pending=p;
   $('lines').replaceChildren(...p.lines.map(line=>make('li',line)));
   $('deletedBox').hidden=!p.deleted;
   $('review').hidden=$('apply').hidden=false;$('preview').hidden=true;
   $('message').textContent=p.lines.length+' seçim için açık onay bekleniyor.';
 };
 $('deleted').onchange=$('agree').onchange=()=>{
   $('apply').disabled=!pending||!$('agree').checked||(pending.deleted&&!$('deleted').checked);
 };
 $('apply').onclick=()=>{
   if(!pending||$('apply').disabled)return;
   const next=session.commit(row,pending.ticket,$('agree').checked,$('deleted').checked);
   if(!next)return draw('Onay geçersiz. Yeniden seçim yapın.');
   const count=pending.lines.length;row=next;
   draw(count+' seçim yüklendi. Mevcut kayıtlar korundu.');
 };
 $('cancel').onclick=()=>draw('Seçimler iptal edildi. Kayıtlar değişmedi.');
 $('edit').onclick=()=>{
   const n=row.state.workNotes[0];n.text=n.text==='Güney kapısı'?'Doğu kapısı':'Güney kapısı';
   row.state.revision++;draw('Not değişti. Önceki onay geçersiz.');
 };
 $('restart').onclick=()=>{session=L.session();row=structuredClone(row);draw('Oturum yenilendi. Onaylar temizlendi.')};
 $('reset').onclick=()=>{row=L.initial();draw('Yapay profil sıfırlandı.')};
 addEventListener('pagehide',()=>draw('Önceki oturum kapandı.'));
 draw('Seçim yok. Mevcut kayıtlar korunuyor.');
})();
