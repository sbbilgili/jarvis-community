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
  const stepTitle=t('Alt görev geçmişi','Subtask history');
  let state,filter='';
  function title(text){
    const heading=element('h2',text);
    heading.id='historyTitle';
    return heading;
  }
  function close(){dialog.close()}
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
  function confirm(plan,heading,body,label,message,back=list){
    const cancel=button(labels.cancel,back,'history-cancel');
    const actions=element('div','','actions');
    const error=element('p','','warning');
    error.setAttribute('role','alert');
    const submit=button(label,async()=>{
      const live=()=>dialog.open&&dialog.contains(submit)&&editable;
      if(submit.disabled||!live())return;
      submit.disabled=true;
      try{
        // A cancelled or replaced review cannot commit after waiting for a lock.
        await save({apply(latest){
          if(!live())throw Error('stale');
          return plan.apply(latest);
        }});
        if(!live())return;
        close();
        refresh(message);
        trigger.focus();
      }catch(e){
        if(!live())return;
        error.textContent=e.message==='stale'?labels.stale:labels.error;
        cancel.focus();
      }
    },'primary');
    submit.id='historyApprove';
    actions.append(cancel,submit);
    dialog.replaceChildren(title(heading),...body,actions,error);
    dialog.scrollTop=0;
    cancel.focus({preventScroll:true});
  }
  function settings(enable){
    if(!editable)return;
    const heading=enable?t('Görev geçmişini aç','Turn on task history'):t('Geçmişi sil ve kapat','Erase and turn off history');
    const body=enable?[element('p',privacy),element('p',scope)]:
      [element('p',t('Tüm geçmiş ve geri alma bilgileri kalıcı olarak silinir. Mevcut görevler ve hatırlatıcılar korunur.',
        'All history and undo data will be permanently erased. Existing tasks and reminders will remain.'))];
    if(!enable&&Object.hasOwn(state,'workStepHistory'))body.push(element('p',t(
      'Alt görev geçmişi de silinir ve kapatılır. Güncel adımlar korunur.',
      'Subtask history will also be erased and turned off. Current steps stay intact.'),'warning'));
    confirm(H.configure(state,enable),heading,body,enable?t('Geçmişi aç','Enable history'):heading,
      enable?t('Geçmiş açıldı.','History enabled.'):t('Geçmiş silindi ve kapatıldı.','History erased and turned off.'));
  }
  function stepSettings(enable){
    const heading=enable?t('Alt görev geçmişini aç','Enable subtask history'):
      t('Alt görev geçmişini sil ve kapat','Erase and turn off subtask history');
    const detail=enable?t(
      'Bu alandaki son '+H.stepLimit+' liste değişikliğinin önceki ve yeni hâli bu tarayıcıda şifresiz saklanır. Silinen adım başlıkları da kalabilir. Geçmiş yedeklere girmez.',
      'The last '+H.stepLimit+' checklist changes in this workspace are kept unencrypted in this browser, including both versions and deleted step titles. History stays out of backups.'):
      t('Tüm alt görev geçmişi kalıcı olarak silinecek. Güncel adımlar ve ana görev geçmişi korunacak.',
        'All subtask history will be erased permanently. Current steps and parent history stay intact.');
    confirm(H.configureSteps(state,enable),heading,[element('p',detail)],heading,
      enable?t('Alt görev geçmişi açıldı.','Subtask history enabled.'):t('Alt görev geçmişi silindi.','Subtask history erased.'));
  }
  function stepControls(mode){
    const tracked=Object.hasOwn(state,'workStepHistory');
    if(!editable||H.inspectTasks(state)!=='on'||(mode==='damaged'&&!tracked))return;
    const panel=element('div','','history-steps');
    if(tracked&&mode==='on'){
      const open=button(stepTitle+' · '+state.workStepHistory.length,stepList);
      open.id='stepHistoryOpen';panel.append(open);
    }
    const toggle=button(tracked?t('Alt görev geçmişini sil ve kapat','Erase and turn off subtask history'):
      t('Alt görev geçmişini aç','Enable subtask history'),()=>stepSettings(!tracked));
    toggle.id='stepHistoryToggle';panel.append(toggle);
    dialog.append(panel);
  }
  function stepList(){
    if(!editable||!dialog.open||!state.workStepHistory||H.inspect(state)!=='on')return;
    const top=element('div','','history-top'),back=button(t('Geri','Back'),list);
    top.append(title(stepTitle),back);
    const area=demo?t('Deneme','Demo'):options.space?.name||t('Ana alan','Default workspace');
    const note=element('p',area+' · '+t('Her görevde önce en son değişikliği geri alabilirsin. Yeniden yapma yok.',
      'Undo the latest change per task first. There is no redo.'),'hint');
    const rows=element('ol','','step-timeline');
    const seen=new Set(),tasks=new Map(state.tasks.map(task=>[task.id,task.title]));
    const count=items=>items?items.filter(item=>item.done).length+' / '+items.length:t('Liste yok','No list');
    const error=element('p','','warning');error.setAttribute('role','alert');
    for(const entry of state.workStepHistory.slice().reverse()){
      const {id,at,revision,before,after}=entry;
      const row=element('li'),name='#'+id+' · '+tasks.get(id);
      row.dataset.revision=revision;
      const action=!before?t('Liste eklendi','List added'):!after?t('Liste kaldırıldı','List removed'):
        t('Liste düzenlendi','List edited');
      row.append(element('h3',name),element('p',action+' · '+fmt.format(at),'hint'),
        element('strong',count(before)+' → '+count(after)));
      if(!seen.has(id)){
        const undo=button(t('Geri almayı önizle','Preview undo'),()=>{
          if(!dialog.open||!rows.contains(undo)||!dialog.contains(rows))return;
          try{
            const plan=globalThis.JarvisChecklists.undo(state,id,revision,options.space);
            const pair=element('div','','steps-review');
            pair.append(options.stepSummary(t('Şimdi','Now'),plan.before),
              options.stepSummary(t('Geri alındığında','After undo'),plan.after));
            const warning=element('p',t('Bu kayıt geçmişten çıkacak. Ana görev değişmeyecek.',
              'This entry will leave history. The parent task stays unchanged.'),'hint');
            confirm(plan,t('Alt görevleri geri al','Undo subtasks'),[element('p',area+' · '+name),pair,warning],
              t('Geri almayı onayla','Confirm undo'),t('Alt görev değişikliği geri alındı','Subtask change undone')+' · #'+id,stepList);
          }catch(e){
            error.textContent=e.message==='large'?t('Geri alma yedek sınırını aşıyor. Kayıt korunuyor.',
              'Undo would exceed the backup limit. Nothing changed.'):labels.stale;
            error.scrollIntoView({block:'nearest'});
          }
        },'step-undo');
        undo.setAttribute('aria-label',undo.textContent+' · '+name);row.append(undo);seen.add(id);
      }
      rows.append(row);
    }
    dialog.replaceChildren(top,note,rows,error);
    if(!rows.childElementCount)dialog.append(element('p',t('Geri alınacak değişiklik yok.','No changes to undo.'),'empty'));
    dialog.scrollTop=0;back.focus();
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
          const body=[element('p',copy),compare(entry.after,entry.before,true)];
          if(!entry.before&&state.workStepHistory?.some(e=>e.id===id))body.push(element('p',
            t('Bu görevin alt görev geçmişi de silinecek.','This task’s subtask history will also be erased.'),'warning'));
          confirm(plan,label+' · #'+id,body,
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
    stepControls(mode);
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
  dialog.onclose=()=>{if(!dialog.open)dialog.replaceChildren()};
  trigger.onclick=()=>{if(state&&!dialog.open){filter='';list()}};
  return function update(latest){
    state=latest;
    trigger.hidden=!state;
    if(state){
      const mode=H.inspect(state);
      const badge=mode==='on'?String(state.workHistory.length):mode==='off'?t('Kapalı','Off'):'!';
      trigger.textContent=caption+' · '+badge;
    }
    if(!state){dialog.close();dialog.replaceChildren();return}
    if(dialog.open){
      // A stale review must not turn into an approval for a newer version.
      const dismiss=button(t('Kapat','Close'),close,'history-close');
      dialog.replaceChildren(title(caption),element('p',labels.stale,'warning'),dismiss);
      dismiss.focus();
    }
  };
};
