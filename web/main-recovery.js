// Read only the committed synthetic snapshot. The panel never mirrors it into
// the normal profile store. Persistent UUIDs remain authoritative across reloads.
(function(root,build){
 if(typeof module==='object'&&module.exports)module.exports=build(require('./commands.js'),require('./merge-interrupt.js'));
 else root.JarvisRecoveryPanel=build(root.JarvisCommands,root.JarvisInterrupt);
})(globalThis,(C,I)=>{
 'use strict';
 function project(row){
   const d=I.verify(row);
   if(!d)throw Error('no trial');
   const saved=d.result?.state||d.base;
   return mapTasks(saved,d.base,d.key,d.result?'saved':row.attempt?'interrupted':'pending');
 }
 function mapTasks(saved,baseState,key,phase){
   const state={...C.initial(),revision:saved.revision,workNotes:[]};
   const links=new Map();
   for(const base of baseState.tasks){
     const t=saved.tasks.find(v=>v.id===base.id);
     if(!t||t.note.id!==base.note.id||t.reminder.id!==base.reminder.id)throw Error('broken link');
     const id=state.nextId++,alarm=state.nextId++;
     state.tasks.push({id,title:t.title,done:t.done});
     state.workNotes.push({id,text:t.note.text,priority:'normal',requires:null});
     state.reminders.push({id:alarm,title:t.reminder.title,at:t.reminder.at});
     const link={id,task:t.id,note:t.note.id,reminder:t.reminder.id};
     links.set(id,link);links.set(alarm,link);
   }
   if(!C.valid(state)||state.tasks.length!==saved.tasks.length)throw Error('invalid panel state');
   return {state,links,key,phase};
 }
 function mount($,make){
   const alarms=globalThis.JarvisReminderList($);
   const phases={current:'Kayıtlı görevler',restored:'Kurtarılan görevler',pending:'İki alan çakışıyor',interrupted:'Kesinti · Son sağlam kayıt',saved:'Birleştirme kaydedildi'};
   function draw({state,links,key,phase}){
     const completed=state.tasks.filter(t=>t.done).length;
     $('stage').textContent=phases[phase];
     $('snapshot').dataset.phase=phase;
     $('revision').textContent='Kayıt '+state.revision;
     $('progressText').textContent=completed+' / '+state.tasks.length+' tamamlandı';
     $('progress').value=completed/state.tasks.length;
     $('tasks').replaceChildren();$('notes').replaceChildren();
     for(const task of state.tasks){
       const link=links.get(task.id),tag='#'+task.id;
       const item=make('div','','entry');
       item.dataset.task=link.task;
       item.append(make('b',tag+'  '+task.title),make('span',task.done?'Tamamlandı':'Açık'));
       if(link.task===key)item.append(make('small',phase==='saved'?'Birleştirildi':'İncelenen görev'));
       $('tasks').append(item);
       const note=make('div','','entry');
       note.dataset.task=link.task;note.dataset.note=link.note;
       note.append(make('small','Görev '+tag),make('b',state.workNotes.find(n=>n.id===task.id).text));
       $('notes').append(note);
     }
     alarms.render(state.reminders,Date.UTC(2026,11,31,12),'tr',r=>{
       const row=make('div',''),stamp=make('time',''),link=links.get(r.id);
       row.dataset.task=link.task;row.dataset.reminder=link.reminder;
       stamp.dateTime=new Date(r.at).toISOString();
       row.append(make('b',r.title+' · #'+link.id),stamp);
       return {row,stamp};
     },'UTC');
     $('snapshot').hidden=false;
   }
   return {show:row=>draw(project(row)),showProfile(current){
     const restored=current.history.at(-1)?.action==='restore';
     draw(mapTasks(current,current,null,restored?'restored':'current'));
   },hide(){ $('snapshot').hidden=true },wipe(){
     $('snapshot').hidden=true;
     for(const name of ['tasks','notes','reminders','progressText','revision','stage'])$(name).replaceChildren();
     alarms.render([],0,'tr',()=>{});
     $('alarmAll').click();
   }};
 }
 return Object.freeze({project,mount});
});
