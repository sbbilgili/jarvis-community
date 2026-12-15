/* Shared by the offline exercise and the Work profile. No storage access here. */
globalThis.JarvisHistoryPanel=function(options){
  'use strict';
  const {root,trigger,editable,demo,save,refresh,t,element,button,field,labels,dateText}=options;
  const H=globalThis.JarvisTaskHistory,W=globalThis.JarvisWork;
  const dialog=element('dialog','','history');
  dialog.id='historyDialog';
  dialog.setAttribute('aria-labelledby','historyTitle');
  trigger.setAttribute('aria-haspopup','dialog');
  root.append(dialog);
  const caption=t('Görev geçmişi','Task history');
  const fmt=new Intl.DateTimeFormat(t('tr-TR','en-US'),{dateStyle:'medium',timeStyle:'short'});
  const privacy=demo?t('Geçmiş örnek verilerle çalışır. F5 ile sıfırlanır.','History uses sample data. Reload to reset the demo.'):
    t('Son '+H.limit+' değişiklik ve silinen görevler bu tarayıcıda şifresiz tutulur. Geçmiş yedeğe eklenmez.',
      'The last '+H.limit+' changes, including deleted tasks, stay unencrypted in this browser. Backups omit history.');
  const scope=t('Görev işlemleri kaydedilir. Yeni planlar için görev numaraları, ekleme sırası ve varsa hatırlatma anları da tutulur.',
    'History records tasks. New plans also retain task numbers, creation order and any reminder times.');
  let state,filter='',busy=false;
  function title(text){
    const heading=element('h2',text);
    heading.id='historyTitle';
    return heading;
  }
  function close(){if(!busy)dialog.close()}
  function describe(task){
    if(!task)return t('Görev yok','No task');
    return [task.title,task.work?.project||labels.none,dateText(task.work?.due),labels[W.status(task)]].join(' · ');
  }
  function compare(a,b,review=false){
    const block=element('dl','','comparison');
    for(const [term,task] of [[review?t('Şimdi','Now'):t('Önce','Before'),a],
      [review?t('Geri alındığında','After undo'):t('Sonra','After'),b]]){
      block.append(element('dt',term),element('dd',describe(task)));
    }
    return block;
  }
  function confirm(plan,heading,body,label,message){
    const cancel=button(labels.cancel,()=>list(),'history-cancel');
    const actions=element('div','','actions');
    const error=element('p','','warning');
    error.setAttribute('role','alert');
    const submit=button(label,async()=>{
      if(busy||submit.disabled||!dialog.open||!dialog.contains(submit)||!editable)return;
      busy=submit.disabled=cancel.disabled=true;
      try{
        await save(plan);
        busy=false;
        close();
        refresh(message);
        trigger.focus();
      }catch(e){
        error.textContent=e.message==='stale'?labels.stale:labels.error;
        cancel.disabled=false;cancel.focus();
      }finally{busy=false}
    },'primary');
    submit.id='historyApprove';
    actions.append(cancel,submit);
    dialog.replaceChildren(title(heading),...body,actions,error);
    dialog.scrollTop=0;
    cancel.focus();
  }
  function settings(enable){
    if(!editable)return;
    const heading=enable?t('Görev geçmişini aç','Turn on task history'):t('Geçmişi sil ve kapat','Erase and turn off history');
    const body=enable?[element('p',privacy),element('p',scope)]:
      [element('p',t('Tüm geçmiş ve geri alma bilgileri kalıcı olarak silinir. Mevcut görevler ve hatırlatıcılar korunur.',
        'All history and undo data will be permanently erased. Existing tasks and reminders will remain.'))];
    confirm(H.configure(state,enable),heading,body,enable?t('Geçmişi aç','Enable history'):heading,
      enable?t('Geçmiş açıldı.','History enabled.'):t('Geçmiş silindi ve kapatıldı.','History erased and turned off.'));
  }
  function row(entry,canUndo){
    const id=H.taskId(entry),box=element('li');
    box.dataset.revision=entry.revision;
    const action=!entry.before?t('Eklendi','Added'):!entry.after?t('Silindi','Deleted'):t('Düzenlendi','Edited');
    const origin=entry.source==='board'?t('İş paneli','Work board'):t('Ana ekran','Home');
    box.append(element('h3','#'+id+' · '+action),element('p',origin+' · '+fmt.format(entry.at),'hint'));
    box.append(compare(entry.before,entry.after));
    if(entry.undoneAt!==null){
      box.append(element('span',t('Geri alındı','Undone')+' · '+fmt.format(entry.undoneAt),'reverted'));
    }else if(editable&&canUndo){
      try{
        H.check(state,entry.revision);
        const label=t('Geri al','Undo');
        const undo=button(label,()=>{
          if(!dialog.open||!dialog.contains(undo))return;
          const plan=H.undo(state,entry.revision);
          const copy=!entry.before?t('Bu görev listeden kaldırılacak.','This task will leave the list.'):
            !entry.after?t('Silinen görev geri yüklenecek.','The deleted task will be restored.'):
            t('Bu görev önceki hâline dönecek.','This task will return to its former state.');
          confirm(plan,label+' · #'+id,[element('p',copy),compare(entry.after,entry.before,true)],
            t('Geri almayı onayla','Confirm undo'),t('Değişiklik geri alındı','Change undone')+' · #'+id);
        },'undo');
        undo.setAttribute('aria-label',label+' · #'+id);
        box.append(undo);
      }catch(e){
        box.append(element('p',e.message==='linked'?labels.linked:e.message==='duplicate'?t('Aynı adlı başka bir görev var. Önce bu çakışmayı çöz.',
          'Another task has that name. Resolve the conflict first.'):t('Güncel görev bu kayıtla eşleşmiyor.','The current task no longer matches this entry.'),'warning'));
      }
    }
    return box;
  }
  function list(){
    const mode=H.inspect(state);
    const top=element('div','','history-top');
    const dismiss=button(t('Kapat','Close'),close,'history-close');
    top.append(title(caption),dismiss);
    dialog.replaceChildren(top);
    if(mode==='damaged'){
      dialog.append(element('p',t('Geçmiş okunamadı. Görevler korunuyor.','History is unreadable. Tasks are preserved.'),'warning'));
    }else if(mode==='off'){
      dialog.append(element('p',t('Görev geçmişi kapalı.','Task history is off.')),element('p',privacy),element('p',scope));
    }else{
      dialog.append(element('p',privacy,'hint'));
      const entries=state.workHistory.slice().reverse();
      if(!entries.length)dialog.append(element('p',t('Henüz değişiklik yok.','No changes yet.'),'empty'));
      else{
        const choices=new Map();
        for(const entry of entries){
          const id=String(H.taskId(entry));
          if(!choices.has(id))choices.set(id,(entry.after||entry.before).title);
        }
        const select=element('select'),items=element('ol','','timeline');
        select.add(new Option(t('Tüm görevler','All tasks'),''));
        for(const [id,name] of choices)select.add(new Option('#'+id+' · '+name,id));
        select.value=choices.has(filter)?filter:'';
        const draw=()=>{
          filter=select.value;
          items.replaceChildren();
          const seen=new Set();
          for(const entry of entries){
            const id=H.taskId(entry);
            if(filter&&String(id)!==filter)continue;
            items.append(row(entry,!seen.has(id)));
            if(entry.undoneAt===null)seen.add(id);
          }
        };
        select.onchange=draw;
        dialog.append(field(t('Göreve göre süz','Filter by task'),select,'historyFilter'),items);
        draw();
      }
    }
    if(editable){
      const off=mode==='off';
      const settingsButton=button(off?t('Geçmişi aç','Enable history'):t('Geçmişi sil ve kapat','Erase and turn off history'),()=>settings(off),off?'primary':'erase');
      settingsButton.id='historyToggle';
      dialog.append(settingsButton);
    }else dialog.append(element('p',t('Salt okunur mod','Read-only mode'),'hint'));
    if(!dialog.open)dialog.showModal();
    dialog.scrollTop=0;
    dismiss.focus();
  }
  dialog.oncancel=event=>{if(busy)event.preventDefault()};
  dialog.onclose=()=>{if(!dialog.open)dialog.replaceChildren()};
  trigger.onclick=()=>{if(state&&!busy){filter='';list()}};
  return function update(latest){
    state=latest;
    trigger.hidden=!state;
    if(state){
      const mode=H.inspect(state);
      const badge=mode==='on'?String(state.workHistory.length):mode==='off'?t('Kapalı','Off'):'!';
      trigger.textContent=caption+' · '+badge;
    }
    if(!state){dialog.close();dialog.replaceChildren();return}
    if(dialog.open&&!busy){
      // A stale review must not turn into an approval for a newer version.
      const dismiss=button(t('Kapat','Close'),close,'history-close');
      dialog.replaceChildren(title(caption),element('p',labels.stale,'warning'),dismiss);
      dismiss.focus();
    }
  };
};
