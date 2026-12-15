/* Work only. Opening this dialog never writes or enables another module. */
globalThis.JarvisNotesPanel=function(options){
  'use strict';
  const {root,t,element,button,field,labels,trigger,editable,space,demo,save,refresh}=options;
  const Notes=globalThis.JarvisTaskNotes,limit=globalThis.JarvisCommands.noteLimit;
  const priority={high:t('Yüksek','High'),normal:t('Normal','Normal'),low:t('Düşük','Low')};
  const taskName=task=>'#'+task.id+' · '+task.title;
  const noteTitle=t('Görev notları','Task notes');
  let state,index,dialog;
  function marker(id,data=index){
    const note=data.notes.get(id);
    if(!note)return '';
    const target=data.tasks.get(note.requires);
    return priority[note.priority]+(target?' · '+(target.done?t('Tamamlandı','Done'):t('Bekleniyor','Waiting for'))+' #'+target.id:'');
  }
  function update(current,damaged){
    state=current;
    index=state?Notes.index(state):null;
    trigger.hidden=!state;
    trigger.disabled=!!damaged||!state?.tasks.length;
    if(!state&&dialog?.open)dialog.close();
  }
  trigger.onclick=()=>open();
  function open(selected){
    if(!state||trigger.disabled||dialog?.open)return;
    const base=state,data=index;
    const box=element('dialog'),head=element('div','','notes-head');
    box.id='notesDialog';dialog=box;
    const close=()=>box.close();
    const heading=element('h2',noteTitle);
    box.setAttribute('aria-labelledby',heading.id='notesTitle');
    head.append(heading,button(t('Kapat','Close'),close));
    const hint=element('p',(demo?t('Deneme','Demo'):(space?.name||t('Ana alan','Default workspace')))+
      t(' · Notlar şifresizdir. Özel bilgi yazma.',' · Unencrypted notes. Avoid sensitive information.'),'hint');
    const content=element('div'),error=element('p','','warning');
    error.id='noteError';error.setAttribute('role','alert');
    box.append(head,hint,content,error);
    root.append(box);
    box.onclose=()=>box.remove();
    const search=element('input'),filter=element('select');
    search.type='search';search.maxLength=100;search.autocomplete='off';
    // Chrome consumes Escape to clear a non-empty search. Keep the same
    // single-key dismissal as the rest of the dialog, except during IME input.
    search.onkeydown=event=>{
      if(event.key==='Escape'&&!event.isComposing){event.preventDefault();close()}
    };
    filter.add(new Option(t('Tüm öncelikler','All priorities'),'all'));
    const addOptions=select=>Object.entries(priority).forEach(([key,name])=>select.add(new Option(name,key)));
    addOptions(filter);
    function pick(){
      error.textContent='';
      const tools=element('div','','notes-tools'),list=element('div','','notes-list'),count=element('p','','notes-count');
      count.setAttribute('role','status');
      tools.append(field(t('Görev veya not ara','Search tasks or notes'),search,'noteQuery'),
        field(t('Öncelik','Priority'),filter,'noteFilter'));
      content.replaceChildren(tools,count,list);
      function show(){
        const rows=data.search(search.value,filter.value);
        count.textContent=rows.length+t(' görev',' tasks');
        list.replaceChildren();
        let offset=0;
        function more(){
          const chunk=rows.slice(offset,offset+30);
          let first;
          for(const task of chunk){
            const row=button('',()=>edit(task),'notes-row'),n=data.notes.get(task.id);
            row.dataset.task=task.id;
            row.append(element('strong',taskName(task)));
            if(n)row.append(element('span',marker(task.id,data),'notes-rank '+n.priority));
            if(n?.text)row.append(element('small',n.text));
            list.append(row);
            first??=row;
          }
          if(offset)first.focus();
          offset+=chunk.length;
          if(offset<rows.length){
            const next=button(t('Daha fazla göster','Show more'),()=>{next.remove();more()});
            list.append(next);
          }
        }
        more();
      }
      search.oninput=filter.onchange=show;show();search.focus();
    }
    function edit(task){
      const {id}=task,previous=data.notes.get(id),title=element('h3',taskName(task));
      const back=button(t('← Liste','← List'),pick);
      const text=element('textarea'),rank=element('select'),link=element('select');
      const panel=element('div','','notes-form'),tools=element('div','','notes-tools');
      text.rows=4;text.value=previous?.text||'';text.autocomplete='off';text.spellcheck=false;
      const count=element('small','','notes-count');
      text.oninput=()=>{
        count.textContent=text.value.length+' / '+limit;
        text.setAttribute('aria-invalid',String(text.value.length>limit));
      };
      text.oninput();addOptions(rank);rank.value=previous?.priority||'normal';
      link.add(new Option(t('Bağlantı yok','No link'),''));
      for(const other of base.tasks)if(other.id!==id)link.add(new Option(taskName(other),String(other.id)));
      link.value=String(previous?.requires??'');
      const rankName=t('Öncelik','Priority'),linkName=t('Önce tamamlanacak görev','Preceding task');
      tools.append(field(rankName,rank,'notePriority'),field(linkName,link,'noteRequires'));
      panel.append(field(t('Not','Note'),text,'noteText'),count,tools,
        element('p',t('Bağlantı bilgi verir. Görev durumunu kilitlemez.','Links are advisory. You can still change task status.'),'hint'));
      const incoming=data.incoming.get(id);
      if(incoming)panel.append(element('p',t('Bu görevi bekleyenler · ','Referenced by · ')+incoming.map(i=>'#'+i).join(', ')));
      const actions=element('div','','actions');
      actions.append(back);
      if(editable){
        if(previous){
          const erase=button(t('Not ve ayarları kaldır','Remove note and settings'),()=>review(null),'erase');
          erase.id='noteRemove';actions.append(erase);
        }
        const preview=button(t('Önizle','Preview'),()=>review({
          text:text.value,priority:rank.value,requires:link.value?Number(link.value):null
        }),'primary');
        preview.id='notePreview';actions.append(preview);
      }else{
        text.readOnly=true;rank.disabled=link.disabled=true;
      }
      panel.append(actions);
      content.replaceChildren(title,panel);
      text.focus();
      function review(input){
        error.textContent='';
        let plan;
        try{
          if(input&&input.text.length>limit)throw Error('note');
          plan=Notes.plan(base,id,input,space);
        }catch(e){
          error.textContent=e.message==='cycle'?t('Döngü oluşuyor. Başka bir görev seç.','This would create a cycle. Choose another task.'):
            e.message==='same'?labels.same:e.message==='large'?t('Yedek sınırı aşıldı. Notu kısalt.','Backup limit exceeded. Shorten the note.'):
            e.message==='note'?t('Geçerli bir not, öncelik veya bağlantı seç. En fazla 500 karakter.','Provide a valid note, priority or link. Limit 500 characters.'):labels.error;
          return;
        }
        const info=element('div','','notes-review'),buttons=element('div','','actions');
        function summary(label,row){
          const block=element('div','','notes-summary');
          block.append(element('strong',label),element('p',row.text||'—','notes-text'),
            element('span',rankName+' · '+priority[row.priority]),
            element('span',linkName+' · '+(row.requires===null?'—':taskName(data.tasks.get(row.requires)))));
          info.append(block);
        }
        if(previous)summary(t('Kayıtlı','Saved'),previous);
        if(plan.item)summary(t('Yeni','New'),plan.item);
        info.append(element('p',plan.item?t('İş yedeğine eklenir. Not geçmişi tutulmaz.','Included in Work backups. No note history.'):
          t('Not, öncelik ve bu görevden çıkan bağlantı silinecek. Geri alınamaz.','This permanently removes the note, priority and outgoing link.')));
        const cancel=button(labels.cancel,close);
        const revise=button(labels.edit,()=>{content.replaceChildren(title,panel);text.focus()});
        const confirm=button(plan.item?t('Kaydetmeyi onayla','Confirm save'):t('Kaldırmayı onayla','Confirm removal'),async()=>{
          const live=()=>box.open&&dialog===box&&content.contains(confirm);
          if(!live()||confirm.disabled)return;
          confirm.disabled=revise.disabled=true;
          try{
            await save({apply(latest){
              if(!live())throw Error('stale');
              return plan.apply(latest);
            }});
            close();
            refresh((plan.item?t('Görev notu kaydedildi','Task note saved'):t('Görev notu kaldırıldı','Task note removed'))+' · #'+id);
          }catch(e){
            if(live())error.textContent=e.message==='stale'?labels.stale:labels.error;
          }
        },'primary');
        cancel.id='noteCancel';confirm.id='noteConfirm';
        buttons.append(cancel,revise,confirm);
        content.replaceChildren(title,info,buttons);cancel.focus();
      }
    }
    box.showModal();
    if(selected&&data.tasks.has(selected))edit(data.tasks.get(selected));else pick();
  }
  return {update,open,marker};
};
