/* Selection and final confirmation share one immutable view of the active Work list. */
globalThis.JarvisBatchPanel=function(options){
  'use strict';
  const {root,trigger,read,save,refresh,t,element,button,field,labels,dateText,space,demo}=options;
  const B=globalThis.JarvisBatches,H=globalThis.JarvisTaskHistory;
  let recent=null;
  trigger.setAttribute('aria-haspopup','dialog');
  const temporary=t('Geçmiş kapalı. Yalnızca bu sayfada, bir sonraki değişiklik veya yenilemeye kadar son planı geri alabilirsin.',
    'History is off. Undo the latest plan here before another change or reload.');
  trigger.onclick=()=>{
    if(trigger.hidden||trigger.disabled||root.querySelector('dialog[open]'))return;
    let base;
    try{base=read()}catch{return refresh(labels.error)}
    const groups=B.list(base,recent);
    const dialog=element('dialog'),heading=element('h2',trigger.textContent);
    dialog.id='batchDialog';heading.id='batchHeading';
    dialog.setAttribute('aria-labelledby',heading.id);
    const badge=element('p',demo?t('Deneme · F5 sıfırlar','Demo · Reload to reset'):
      space?.name||t('Ana alan','Default workspace'),'badge');
    const body=element('div'),error=element('p','','warning');
    error.id='batchError';error.setAttribute('role','alert');
    dialog.append(badge,heading,body,error);root.append(dialog);
    dialog.onclose=()=>{dialog.remove();if(!root.querySelector('dialog[open]'))trigger.focus()};
    const close=()=>dialog.close();
    const cancel=()=>button(labels.cancel,close);
    function check(name,id){
      const box=element('input'),label=element('label','','batch-choice');
      box.type='checkbox';box.id=id;
      label.append(box,element('span',name));
      return {box,label};
    }
    function pick(){
      const selector=element('select'),content=element('div');
      const note=H.inspect(base)==='on'?
        t('Listede yalnızca tüm ekleme kayıtları geçmişte duran planlar görünür. Değiştirilen ve tamamlanan görevler korunur.',
          'Only plans with all original additions in history appear. Changed and completed tasks are protected.'):temporary;
      body.replaceChildren(element('p',note,'hint'));
      if(!groups.length){
        body.append(element('p',t('Geri alınabilecek çok tarihli plan yok. Eski görevler otomatik gruplandırılmaz.',
          'No multi-date plan available. Earlier tasks are never grouped automatically.'),'empty'),cancel());
        return;
      }
      for(const {first,rows} of groups){
        const firstRow=rows[0];
        selector.add(new Option('#'+first+' · '+(firstRow.project||labels.none)+' / '+firstRow.title,first));
      }
      body.append(field(t('Plan','Plan'),selector,'batchSelect'),content);
      function show(){
        const group=groups[selector.selectedIndex],list=element('div','','batch-list');
        const allowed=group.rows.filter(r=>r.eligible);
        const all=check(t('Uygun tarihlerin tümü','All eligible dates'),'batchAll');
        const alarms=check(t('Seçilen görevlerle birlikte oluşturulan hatırlatıcıları da kaldır',
          'Also remove reminders created with the selected tasks'),'batchAlarms');
        const summary=element('p','','batch-summary');
        summary.setAttribute('role','status');
        const picks=[];
        for(const row of group.rows){
          const name=dateText(row.due)+' · #'+row.id;
          const item=check(name+(row.eligible?(row.alarm?t(' · Hatırlatıcı',' · Reminder'):''):t(' · Korundu',' · Protected')),
            'batchTask'+row.id);
          item.box.disabled=!row.eligible;item.box.checked=row.eligible;
          item.box.onchange=update;
          if(row.eligible)picks.push({row,box:item.box});
          list.append(item.label);
        }
        const selected=()=>picks.filter(x=>x.box.checked).map(x=>x.row);
        const preview=button(t('Geri almayı önizle','Preview undo'),()=>{
          try{review(B.plan(base,group.first,selected().map(r=>r.id),alarms.box.checked,recent))}
          catch{error.textContent=labels.error}
        },'primary');
        preview.id='batchPreview';
        function update(){
          const chosen=selected(),alarmCount=chosen.filter(r=>r.alarm).length;
          preview.disabled=!chosen.length;all.box.disabled=!allowed.length;
          all.box.checked=!!allowed.length&&chosen.length===allowed.length;
          all.box.indeterminate=!!chosen.length&&chosen.length<allowed.length;
          alarms.label.hidden=!alarmCount;
          if(!alarmCount)alarms.box.checked=false;
          summary.textContent=t(chosen.length+' görev seçildi · '+(group.rows.length-allowed.length)+' korundu',
            'Selected tasks · '+chosen.length+' / Protected · '+(group.rows.length-allowed.length));
        }
        all.box.onchange=()=>{for(const {box} of picks)box.checked=all.box.checked;update()};
        const actions=element('div','','actions');
        actions.append(cancel(),preview);
        content.replaceChildren(element('h3',group.rows[0].title.slice(0,-13)),summary,all.label,list,alarms.label,actions);
        update();
      }
      selector.onchange=show;show();
    }
    function review(plan){
      const list=element('ul','','batch-review');
      for(const row of plan.rows)list.append(element('li','#'+row.id+' · '+row.title+
        (plan.alarmCount&&row.alarm?t(' · Hatırlatıcı #',' · Reminder #')+row.alarm:'')));
      const summary=t(plan.rows.length+' görev ve '+plan.alarmCount+' hatırlatıcı kaldırılacak.',
        'Tasks to remove · '+plan.rows.length+' / Reminders to remove · '+plan.alarmCount);
      const actions=element('div','','actions'),abort=cancel();
      abort.id='batchCancel';
      const confirm=button(t('Geri almayı onayla','Confirm undo'),async()=>{
        if(confirm.disabled||!dialog.open||!body.contains(confirm))return;
        confirm.disabled=true;
        try{
          await save({apply(latest){
            if(!dialog.open||!dialog.isConnected||!body.contains(confirm))throw Error('stale');
            return plan.apply(latest);
          }});
        }catch(err){
          if(dialog.open){
            error.textContent=err.message==='stale'?
              t('Liste değişti. Kapatıp güncel planı kontrol et.','The list changed. Close and review the latest plan.'):labels.error;
            abort.focus();
          }
          return;
        }
        recent=null;close();
        refresh(t('Kaldırılan görev · ','Tasks removed · ')+plan.rows.length+t(' / Hatırlatıcı · ',' / Reminders · ')+plan.alarmCount);
      },'erase');
      confirm.id='batchConfirm';
      actions.append(abort,confirm);
      body.replaceChildren(element('h3',summary),element('p',plan.rows[0].project||labels.none,'hint'),
        element('p',t('Bu işlem geri çevrilemez. Listelenmeyen kayıtlar korunur.',
          'This action is permanent. Unlisted records stay in place.'),'warning'),list,actions);
      if(base.workStepHistory?.some(e=>plan.rows.some(r=>r.id===e.id)))body.insertBefore(element('p',
        t('Seçili görevlerin alt görev geçmişi kalıcı olarak silinecek.','Subtask history for the selected tasks will be permanently erased.'),'warning'),actions);
      abort.focus({preventScroll:true});dialog.scrollTop=0;
    }
    pick();dialog.showModal();
  };
  return {
    remember(receipt){recent=receipt},
    hasRecent:()=>!!recent,
    update(state){
      if(!state||state.revision!==recent?.revision||state.nextId!==recent?.nextId||H.inspect(state)!=='off')recent=null;
      if(!state)root.querySelector('#batchDialog[open]')?.close();
    }
  };
};
