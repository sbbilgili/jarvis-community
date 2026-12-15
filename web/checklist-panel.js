/* Shared by the Work board and the in-memory example. */
globalThis.JarvisChecklistPanel=function(options){
  'use strict';
  const {root,t,element,button,labels,editable,space,demo,save,refresh}=options;
  const Lists=globalThis.JarvisChecklists;
  const caption=t('Alt görevler','Subtasks');
  const count=items=>{
    const p=Lists.progress(items);
    return p.done+' / '+p.total;
  };
  let state,byTask,disabled,dialog;
  function update(current,damaged){
    state=current;disabled=!!damaged;
    byTask=new Map(current?.workChecklists?.map(list=>[list.id,list.items]));
    if(!state&&dialog?.open)dialog.close();
  }
  function control(task){
    const items=byTask.get(task.id);
    if(!editable&&!items)return null;
    const trigger=button('',()=>open(task),'checklist-link');
    trigger.disabled=disabled;
    const text=items?caption:t('＋ Alt görev ekle','＋ Add subtask');
    trigger.append(element('span',text));
    if(items){
      trigger.append(element('strong',count(items)));
      const bar=element('progress');
      bar.max=items.length;bar.value=Lists.progress(items).done;
      bar.setAttribute('aria-hidden','true');
      trigger.append(bar);
    }
    trigger.setAttribute('aria-label',text+(items?' · '+count(items):'')+' · '+task.title);
    return trigger;
  }
  function snapshot(label,items){
    const block=element('div','','steps-summary');
    if(!items){
      block.append(element('strong',label),element('p',t('Liste yok','No checklist'),'hint'));
      return block;
    }
    block.append(element('strong',label+' · '+count(items)));
    const list=element('ol');
    for(const item of items){
      const row=element('li');
      row.append(element('span',item.done?t('Tamam','Done'):t('Açık','Open'),item.done?'step-done':'step-open'),
        element('span',item.title));
      list.append(row);
    }
    block.append(list);return block;
  }
  function open(task){
    if(disabled||!state||dialog?.open)return;
    const base=state,id=task.id,original=byTask.get(id)||[];
    let draft=original.map(item=>({...item}));
    const box=element('dialog'),head=element('div','','steps-head'),title=element('h2',caption);
    dialog=box;box.id='checklistDialog';
    box.setAttribute('aria-labelledby',title.id='stepsTitle');
    const close=()=>box.close();
    head.append(title,button(t('Kapat','Close'),close));
    const scope=demo?t('Deneme','Demo'):(space?.name||t('Ana alan','Default workspace'));
    const info=element('p',scope+' · #'+id+' · '+task.title,'steps-parent');
    const content=element('div'),warning=element('p','','warning');
    warning.setAttribute('role','alert');warning.id='stepsError';
    box.append(head,info,content,warning);root.append(box);
    box.onclose=()=>box.remove();
    const cancel=()=>button(labels.cancel,close);
    function edit(){
      warning.textContent='';
      const meter=element('div','','steps-meter'),bar=element('progress'),score=element('strong');
      score.id='stepsCount';score.setAttribute('role','status');
      bar.setAttribute('aria-label',t('Taslak ilerlemesi','Draft progress'));
      meter.append(score,bar);
      const list=element('div','','steps-list'),actions=element('div','','actions');
      const add=button(t('＋ Adım ekle','＋ Add step'),append,'step-add');
      add.id='stepAdd';
      const preview=button(t('Önizle','Preview'),review,'primary');
      preview.id='stepsPreview';
      const hint=element('p',t('En fazla 30 adım. Ana görev durumu ayrı yönetilir. Kayıtlar şifresizdir.',
        'Up to 30 steps. Parent status stays independent. Entries are unencrypted.'),'hint');
      actions.append(cancel(),preview);
      content.replaceChildren(hint,meter,list,add,actions);
      function progress(){
        const p=Lists.progress(draft);
        score.textContent=count(draft)+t(' tamamlandı',' complete');
        bar.max=p.total||1;bar.value=p.done;
      }
      function append(){
        if(draft.length>=Lists.limit)return;
        draft.push({title:'',done:false});draw(draft.length-1);
      }
      function draw(focus){
        warning.textContent='';list.replaceChildren();progress();
        add.disabled=draft.length>=Lists.limit;
        let target=add;
        draft.forEach((item,i)=>{
          const number=String(i+1),row=element('div','','step-row');
          const done=element('input'),name=element('input');
          done.type='checkbox';done.checked=item.done;done.className='step-check';
          done.setAttribute('aria-label',t('Tamamlandı · Adım ','Completed · Step ')+number);
          name.type='text';name.value=item.title;name.className='step-title';
          name.placeholder=t('Adım ','Step ')+number;name.autocomplete='off';name.spellcheck=false;
          name.setAttribute('aria-label',t('Adım başlığı ','Step title ')+number);
          name.oninput=()=>{item.title=name.value;warning.textContent=''};
          name.onkeydown=e=>{
            if(e.key==='Enter'&&!e.isComposing&&!e.repeat){
              e.preventDefault();
              if(i===draft.length-1&&item.title.trim()&&!add.disabled)append();
              else if(i<draft.length-1)list.querySelectorAll('.step-title')[i+1].focus();
            }
          };
          done.onchange=()=>{item.done=done.checked;row.dataset.done=String(item.done);progress();warning.textContent=''};
          row.dataset.done=String(item.done);
          const tools=element('div','','step-tools');
          function action(symbol,label,fn,cls,off=false){
            const b=button(symbol,fn,cls);
            b.title=label+' · '+number;b.setAttribute('aria-label',b.title);b.disabled=off;
            tools.append(b);
          }
          function move(to){
            if(to<0||to>=draft.length)return;
            [draft[i],draft[to]]=[draft[to],draft[i]];draw(to);
          }
          action('↑',t('Yukarı taşı','Move up'),()=>move(i-1),'step-up',i===0);
          action('↓',t('Aşağı taşı','Move down'),()=>move(i+1),'step-down',i===draft.length-1);
          action('×',t('Adımı kaldır','Remove step'),()=>{
            draft.splice(i,1);draw(Math.min(i,draft.length-1));
          },'step-remove');
          row.append(done,name,tools);list.append(row);
          if(focus===i)target=name;
        });
        if(!draft.length&&original.length)list.append(element('p',
          t('Onaylarsan kontrol listesi kaldırılacak.','Confirming will remove the checklist.'),'warning'));
        target.focus();
      }
      function review(){
        if(!box.open||!content.contains(preview))return;
        let plan;
        try{
          const items=draft.map(({title,done})=>({title:title.trim(),done}));
          plan=Lists.plan(base,id,items.length?items:null,space);
        }catch(e){
          const messages={
            same:labels.same,stale:labels.stale,
            title:t('Her adıma 1–100 karakterlik geçerli bir başlık yaz.','Enter a valid title of 1–100 characters for every step.'),
            duplicate:t('Aynı adlı iki adım var. Adları farklılaştır.','Two step titles match. Give them distinct names.'),
            large:t('Yedek sınırı aşıldı. Listeyi kısalt.','Backup limit exceeded. Shorten the list.')
          };
          warning.textContent=messages[e.message]||labels.error;return;
        }
        warning.textContent='';
        const compare=element('div','','steps-review'),buttons=element('div','','actions');
        if(plan.before)compare.append(snapshot(t('Kayıtlı','Saved'),plan.before));
        if(plan.after)compare.append(snapshot(t('Yeni','New'),plan.after));
        const tracking=!!base.workStepHistory;
        const message=element('p',plan.after?
          t('Güncel adımlar İş yedeğine girer.','Current steps are included in Work backups.'):
          t('Tüm adımlar kaldırılacak. Ana görev korunacak.','All steps will be removed. The parent task stays.'),
          plan.after?'hint':'warning');
        message.textContent+=' '+(tracking?
          t('Önceki ve yeni liste yerel geçmişte şifresiz tutulur.','Both versions are kept in unencrypted local history.'):
          t('Alt görev geçmişi kapalı. Geri alınamaz.','Subtask history is off. This cannot be undone.'));
        if(plan.evicts)message.textContent+=' '+t('En eski alt görev kaydı silinecek.','The oldest subtask history entry will expire.');
        const abort=cancel(),revise=button(labels.edit,edit);
        abort.id='stepsCancel';
        const confirm=button(plan.after?t('Kaydetmeyi onayla','Confirm save'):t('Kaldırmayı onayla','Confirm removal'),async()=>{
          const live=()=>box.open&&box===dialog&&content.contains(confirm);
          if(!live()||confirm.disabled)return;
          confirm.disabled=revise.disabled=true;
          try{
            await save({apply(latest){
              if(!live())throw Error('stale');
              return plan.apply(latest);
            }});
            close();
            refresh((plan.after?t('Alt görevler kaydedildi','Subtasks saved'):t('Alt görevler kaldırıldı','Subtasks removed'))+' · #'+id);
            const trigger=root.querySelector('[data-id="'+id+'"] .checklist-link');
            (trigger||root.querySelector('#filterRemaining[aria-pressed="true"]'))?.focus();
          }catch(e){
            if(live()){
              warning.textContent=e.message==='stale'?labels.stale:labels.error;
              abort.focus();
            }
          }
        },'primary');
        confirm.id='stepsConfirm';
        buttons.append(abort,revise,confirm);
        content.replaceChildren(compare,message,buttons);abort.focus();
      }
      if(!draft.length&&!original.length)append();
      else draw(0);
    }
    box.showModal();
    if(editable)edit();
    else content.append(snapshot(t('Salt okunur','Read only'),original));
  }
  return {update,control,snapshot};
};
