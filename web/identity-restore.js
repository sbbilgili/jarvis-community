(()=>{
 'use strict';
 const L=JarvisIdentity,$=id=>document.getElementById(id);
 const make=(tag,text)=>{const e=document.createElement(tag);e.textContent=text;return e};
 const short=id=>id.slice(0,8),hour=t=>new Date(t.reminder.at).toISOString().slice(11,16);
 const session=L.session();
 let sample,state,pending;
 function clear(){
   session.cancel();pending=null;
   $('agree').checked=false;$('apply').disabled=true;
   for(const k of ['consent','cancel','apply'])$(k).hidden=true;
 }
 const raw=()=>sample[$('source').value];
 function draw(msg){
   clear();
   $('tasks').replaceChildren();
   for(const t of state.tasks){
     const card=make('article','');
     const code=make('code',short(t.id));code.title=t.id;
     card.append(code,make('b',t.title),make('span',t.done?'Tamamlandı':'Açık'),
       make('div','Not · '+t.note.text),make('div',t.reminder.title+' · '+hour(t)));
     $('tasks').append(card);
   }
   $('events').replaceChildren();
   for(const e of state.history){
     const li=make('li','Sürüm '+e.revision+' · '+(e.action==='delete'?'Silindi':'Geri yüklendi')+' · ');
     li.append(make('code',short(e.ids[0])));$('events').append(li);
   }
   $('remove').hidden=state.history.at(-1).action!=='restore';
   $('rows').replaceChildren();
   const comparison=L.compare(state,raw());
   if(comparison.kind==='legacy'){
     $('message').textContent='2 görev ve 1 hatırlatıcı okundu. Kalıcı kimlik yok. Otomatik eşleştirme ve geri yükleme kapalı.';
     return;
   }
   for(const {kind,task:t} of comparison.rows){
     const line=make('div',''),body=make('div','');
     body.append(make('code',short(t.id)+' · '),make('b',t.title),
       make('p',t.note.text+' · '+t.reminder.title+' '+hour(t)),
       make('span',({edited:'Güncel düzenleme korunuyor',same:'Zaten mevcut',deleted:'Silinmiş · İzin gerekli',unknown:'Kimlik belirsiz'})[kind]));
     line.append(body);
     if(kind==='deleted'){
       const b=make('button','İncele');b.id='preview';
       b.onclick=()=>{
         clear();pending=session.preview(state,raw(),t.id);
         if(!pending)return;
         $('message').textContent=short(t.id)+' · '+t.title+' · '+t.note.text+' · '+t.reminder.title+' '+hour(t)+' yüklenecek. Diğer görevler değişmeyecek.';
         for(const k of ['consent','cancel','apply'])$(k).hidden=false;
       };
       line.append(b);
     }
     $('rows').append(line);
   }
   $('message').textContent=msg||'Yedek okundu. Hiçbir kayıt otomatik eklenmedi.';
 }
 function reset(){sample=L.fixture();state=sample.current;$('source').value='past';draw()}
 $('source').onchange=()=>draw();
 $('agree').onchange=()=>{$('apply').disabled=!pending||!$('agree').checked};
 $('apply').onclick=()=>{
   if(!pending||!$('agree').checked)return;
   const next=session.commit(state,raw(),pending.ticket,true);
   if(next)state=next;
   draw(next?'Bir görev, bir not ve bir hatırlatıcı birlikte geri yüklendi.':'Onay geçersiz.');
 };
 $('remove').onclick=()=>{
   const last=state.history.at(-1);
   if(last.action==='restore'){state=L.remove(state,last.ids[0]);draw('Seçili yapay görev yeniden silindi. Eski izin kullanılamaz.')}
 };
 $('cancel').onclick=()=>draw('İptal edildi. Kayıtlar korunuyor.');
 $('restart').onclick=()=>{state=L.read(L.encode(state),state.profile).state;draw('Kimlikler ve geçmiş okundu. Bekleyen onaylar silindi.')};
 $('reset').onclick=reset;
 addEventListener('pagehide',clear);reset();
})();
