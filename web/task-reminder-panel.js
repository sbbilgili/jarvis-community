/* Manual, two-step reminder creation. Use the board's scoped writer in live mode. */
globalThis.JarvisTaskReminderPanel=function(options){
  'use strict';
  const {root,t,element,field,button,labels,dateText,save,refresh,demo,space}=options;
  const T=globalThis.JarvisTaskReminders,W=globalThis.JarvisWork;
  const title=t('Hatırlatıcı ekle','Add reminder');
  function control(base,task){
    const trigger=button(t('Hatırlat','Remind'),()=>open(base,task),'task-remind');
    trigger.setAttribute('aria-haspopup','dialog');
    trigger.setAttribute('aria-label',trigger.textContent+' · '+task.title);
    return trigger;
  }
  function open(base,task){
    if(root.querySelector('dialog[open]'))return;
    const dialog=element('dialog'),heading=element('h2',title);
    dialog.id='taskReminder';heading.id='taskReminderHeading';
    dialog.setAttribute('aria-labelledby',heading.id);
    const area=demo?t('Deneme','Demo'):space?.name||t('Ana alan','Default workspace');
    const due=task.work?.due,today=W.day();
    const card=element('div','','reminder-source');
    card.append(element('span',area+' · #'+task.id,'badge'),element('strong',task.title),
      element('span',(task.work?.project||labels.none)+' · '+labels.due+' · '+dateText(due),'hint'));
    const form=element('form'),date=element('input'),time=element('input');
    date.type='date';date.required=true;date.min=today;date.max='9999-12-31';
    date.value=due&&due>=today?due:today;
    time.type='time';time.required=true;time.step='60';
    const fields=element('div','','reminder-fields');
    fields.append(field(t('Hatırlatma tarihi','Reminder date'),date,'alarmDate'),
      field(t('Yerel saat','Local time'),time,'alarmTime'));
    const close=()=>dialog.close(),cancel=()=>button(labels.cancel,close,'cancel');
    const preview=element('button',t('Önizle','Preview'),'primary');
    preview.type='submit';preview.id='alarmPreview';
    const actions=element('div','','actions');actions.append(cancel(),preview);
    const independent=t('Görev adı hatırlatıcıya kopyalanır. Görevi değiştirmek, tamamlamak veya silmek hatırlatıcıyı etkilemez.',
      'This copies the task title. Editing, completing or deleting the task leaves the reminder unchanged.');
    form.append(fields,element('p',independent,'hint'),actions);
    const review=element('div'),error=element('p','','warning');
    review.hidden=true;error.id='alarmError';error.setAttribute('role','alert');
    dialog.append(heading,card,form,review,error);root.append(dialog);
    dialog.onclose=()=>{
      dialog.remove();
      if(!root.querySelector('dialog[open]'))root.querySelector('article[data-id="'+task.id+'"] .task-remind')?.focus();
    };
    const messages={
      past:t('Gelecekte bir saat seç.','Choose a future time.'),
      gap:t('Saat değişimi nedeniyle bu saat yok. Yeni bir saat seç.','This local time is skipped by a clock change. Choose another.'),
      date:t('Geçerli bir tarih seç.','Choose a valid date.'),
      time:t('Saati ve dakikayı kontrol et.','Check the hour and minute.'),
      large:t('Yedek sınırı aşılacağı için eklenemedi.','This would exceed the backup limit.'),
      stale:t('Kayıtlar veya saat değişti. Pencereyi kapatıp güncel görevden tekrar başla.',
        'The list or clock changed. Close this window and start again from the current task.')
    };
    function edit(){
      error.textContent='';review.replaceChildren();review.hidden=true;form.hidden=false;time.focus();
    }
    function show(){
      error.textContent='';
      let q;
      try{q=T.plan(base,task.id,{date:date.value,time:time.value},{space})}
      catch(err){edit();error.textContent=messages[err.message]||labels.error;return}
      form.hidden=true;review.hidden=false;
      const stamp=dateText(q.date)+' · '+q.time;
      const summary=element('h3',stamp,'alarm-stamp');
      summary.tabIndex=-1;summary.id='alarmStamp';
      review.replaceChildren(summary);
      if(q.afterDue)review.append(element('p',t('Teslim tarihinden sonra.','After the due date.'),'warning'));
      if(q.closed!==false)review.append(element('p',q.closed?
        t('Çalışma takviminde kapalı gün.','Closed day in the work calendar.'):
        t('Çalışma takvimi okunamadı.','Work calendar unavailable.'),'warning'));
      if(q.matching.length){
        const times=q.matching.slice(0,3).map(at=>{
          const d=new Date(at);
          return dateText(W.day(d))+' · '+d.toTimeString().slice(0,5);
        });
        review.append(element('p',t('Aynı başlıkla planlananlar','Scheduled with the same title')+
          ' ('+q.matching.length+') — '+times.join(' / ')+(q.matching.length>3?' …':''),'hint'));
      }
      if(q.conflicts){
        const warning=element('p',q.duplicate?
          t('Bu başlık ve dakika zaten kayıtlı. Başka bir saat seç.','This title and minute already exist. Choose a different time.'):
          t('Aynı dakikadaki diğer hatırlatıcılar','Other reminders in this minute')+' · '+q.conflicts,'warning');
        warning.id='alarmConflict';review.append(warning);
        if(q.suggestions.length){
          const choices=element('div','','alarm-options');
          choices.append(element('span',t('Yakın saatler','Nearby times')));
          for(const label of q.suggestions)choices.append(button(label,()=>{time.value=label;show()}));
          review.append(choices);
        }else review.append(element('p',t('Yakında boş saat yok. Düzenle ile başka bir saat seçebilirsin.',
          'No nearby slots. Use Edit to choose a different time.'),'hint'));
      }
      const buttons=element('div','','actions'),abort=cancel();
      abort.id='alarmCancel';buttons.append(abort,button(labels.edit,edit));
      if(!q.duplicate){
        review.append(element('p',independent,'hint'),element('p',demo?
          t('Deneme bildirim göndermez. F5 ile sıfırlanır.','No alerts in this demo. Reload to reset.'):
          t('Hatırlatmayı almak veya kaldırmak için aynı alanın ana ekranını aç ve sekmeyi açık tut.',
            'Open Home in this workspace to receive or dismiss the reminder. Keep the tab open.'),'hint'));
        if(options.hasRecent())review.append(element('p',t(
          'Geçmiş kapalı. Kaydedersen son planı geri alma seçeneği sona erecek.',
          'History is off. Saving ends the option to undo the latest plan.'),'warning'));
        const approve=button(q.conflicts?t('Aynı dakikaya ekle','Add in same minute'):t('Onayla ve ekle','Confirm and add'),async()=>{
          if(!dialog.open||approve.disabled||!review.contains(approve))return;
          for(const b of review.querySelectorAll('button'))if(b!==abort)b.disabled=true;
          try{
            await save({apply(latest){
              // A queued Web Lock must not outlive its review or a cancellation.
              if(!dialog.isConnected||!dialog.open||!review.contains(approve))throw Error('stale');
              return q.apply(latest);
            }});
          }catch(err){
            if(dialog.open){error.textContent=messages[err.message]||labels.error;abort.focus()}
            return;
          }
          dialog.close();
          refresh(t('Hatırlatıcı eklendi','Reminder added')+' · '+stamp+' · '+q.title);
        },'primary');
        approve.id='alarmApprove';buttons.append(approve);
      }
      review.append(buttons);summary.focus();dialog.scrollTop=0;
    }
    form.onsubmit=e=>{e.preventDefault();if(!form.hidden&&dialog.open)show()};
    dialog.showModal();time.focus();
  }
  return control;
};
