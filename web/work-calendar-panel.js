/* A working calendar is a workspace preference. Only the existing Work writer can commit it. */
globalThis.JarvisWorkCalendarPanel=function(options){
  'use strict';
  const {t,element,button,field,labels,save,refresh,space,demo,dateText}=options;
  const A=globalThis.JarvisWorkCalendar;
  const scope=demo?t('Deneme','Demo'):space?.name||t('Ana alan','Default workspace');
  const names=t(['Pzt','Sal','Çar','Per','Cum','Cmt','Paz'],['Mon','Tue','Wed','Thu','Fri','Sat','Sun']);
  const title=t('Çalışma takvimi','Work calendar');
  const damaged=t('Takvim okunamadı. Tarih önerileri kapalı.','Calendar unreadable. Suggestions are disabled.');
  const bar=element('div','','wc-bar'),summary=element('span');
  const open=button(title,show);open.id='openWorkCalendar';
  const dialog=element('dialog');dialog.id='workCalendar';dialog.setAttribute('aria-labelledby','wcTitle');
  bar.append(summary,open);
  let state,today,editable,current;
  dialog.onclose=()=>{if(!dialog.open)dialog.replaceChildren()};
  function days(value){
    return value.week.length===7?t('Her gün','Every day'):value.week.map(day=>names[day-1]).join(' · ');
  }
  function describe(value){
    if(!value)return damaged;
    return days(value)+' · '+t('Tek seferlik kapanış','One-off closures')+' '+value.closed.length;
  }
  function render(next,day,allow){
    const stale=dialog.open;
    if(stale)dialog.close();
    state=next;today=day;editable=allow;
    current=next?A.read(next):null;
    summary.textContent=next?describe(current):'';
    return stale;
  }
  function show(){
    if(!state||dialog.open)return;
    const base=state;
    const heading=element('h2',title);heading.id='wcTitle';
    const body=element('div'),error=element('p','','warning');
    error.setAttribute('role','alert');
    dialog.replaceChildren(heading,element('p',scope,'steps-parent'),body,error);
    const active=node=>dialog.open&&body.contains(node)&&dialog.contains(body)&&state===base;
    const close=()=>button(labels.cancel,()=>dialog.close(),'wc-cancel');
    const explain=e=>{
      error.textContent=({same:labels.same,stale:labels.stale,workspace:t('Bu yedek başka bir çalışma alanına ait.',
        'This backup belongs to another workspace.'),size:t('Dosya boş veya 8 KiB sınırını aşıyor.','Empty file or over 8 KiB.'),
        file:t('Çalışma takvimi yedeği seç.','Choose a work calendar backup.'),
        calendar:t('Takvim ayarları geçersiz.','Invalid calendar settings.')})[e.message]||labels.error;
    };
    function card(label,value){
      const box=element('div','','wc-card');
      box.append(element('strong',label),element('span',describe(value)));
      if(value?.closed.length){
        const dates=element('span',value.closed.map(dateText).join(' · '),'wc-dates');
        dates.tabIndex=0;box.append(dates);
      }
      return box;
    }
    function review(value,source){
      let plan;
      try{plan=A.plan(base,value)}catch(e){explain(e);return}
      error.textContent='';
      const actions=element('div','','actions'),cancel=close();
      const revise=button(labels.edit,()=>edit(plan.after));
      const approve=button(t('Takvimi onayla','Confirm calendar'),async()=>{
        if(!active(approve)||approve.disabled||!editable)return;
        approve.disabled=revise.disabled=true;
        try{
          await save({apply(latest){
            if(!active(approve)||!editable)throw Error('stale');
            return plan.apply(latest);
          }});
          dialog.close();refresh(t('Çalışma takvimi kaydedildi.','Work calendar saved.'));open.focus();
        }catch(e){if(active(approve)){explain(e);cancel.focus()}}
      },'primary');
      approve.id='wcConfirm';actions.append(cancel,revise,approve);
      body.replaceChildren(element('h3',source),card(t('Kayıtlı','Saved'),plan.before),
        card(t('Yeni','Proposed'),plan.after),
        element('p',t('Kapalı güne denk gelecek açık teslim sayısı','Open deadlines on closed days')+' · '+plan.affected,'load-dependency'),
        element('p',t('Mevcut görevler ve hatırlatıcılar taşınmaz. Bu ayar görev geçmişine girmez.',
          'Tasks and reminders stay put. Task history does not track these settings.'),'hint'),actions);
      dialog.scrollTop=0;cancel.focus({preventScroll:true});
    }
    function edit(value){
      error.textContent='';
      const choices=element('fieldset','','wc-week');
      choices.append(element('legend',t('Çalışılan günler','Working days')));
      const checks=names.map((name,i)=>{
        const label=element('label'),check=element('input');
        check.type='checkbox';check.value=String(i+1);check.checked=value.week.includes(i+1);
        check.onchange=()=>{error.textContent=''};
        label.append(check,element('span',name));choices.append(label);return check;
      });
      const closed=new Set(value.closed);
      const date=element('input');date.type='date';date.min='1000-01-01';date.max='9999-12-31';date.value=today;
      const picker=element('div','','wc-picker'),dates=element('div','','wc-list');
      const add=button(t('Ekle','Add'),()=>{
        error.textContent='';
        if(!globalThis.JarvisCommands.validDate(date.value))return error.textContent=t('Geçerli tarih seç.','Select a valid date.');
        if(closed.has(date.value))return error.textContent=t('Bu tarih zaten listede.','Date already listed.');
        if(closed.size>=A.maxClosed)return error.textContent=t('En fazla 366 tarih eklenebilir.','Limit of 366 dates reached.');
        closed.add(date.value);drawDates();date.focus();
      });
      add.id='wcAdd';
      picker.append(field(t('Tek seferlik kapalı gün','One-off closure'),date,'wcDate'),add);
      function drawDates(){
        dates.replaceChildren();
        for(const day of [...closed].sort()){
          const remove=button(dateText(day)+' ×',()=>{closed.delete(day);drawDates();error.textContent='';date.focus()});
          remove.setAttribute('aria-label',t('Kaldır','Remove')+' · '+dateText(day));
          dates.append(remove);
        }
      }
      drawDates();
      const actions=element('div','','actions');
      const reset=button(t('Sıfırla','Reset'),()=>review(A.defaults,t('Her gün açık','Open every day')));
      reset.id='wcReset';
      const preview=button(t('Önizle','Preview'),()=>{
        const week=checks.filter(c=>c.checked).map(c=>Number(c.value));
        if(!week.length)return error.textContent=t('En az bir çalışma günü seç.','Select at least one working day.');
        review({week,closed:[...closed].sort()},t('Takvim değişikliği','Calendar change'));
      },'primary');
      preview.id='wcPreview';actions.append(reset,close(),preview);
      const files=element('div','','wc-files');
      if(!demo){
        const download=button(t('Kayıtlı takvimi indir','Download saved calendar'),()=>{
          if(!active(download)||!editable||!current)return;
          const url=URL.createObjectURL(new Blob([A.encode(base,space)],{type:'application/json'}));
          const link=element('a');link.href=url;link.download='Jarvis-Work-Calendar-'+today+'.json';
          link.hidden=true;files.append(link);
          try{link.click()}finally{link.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)}
        });
        download.id='wcDownload';download.disabled=!current;
        const file=element('input');file.type='file';file.id='wcFile';file.accept='.json,application/json';file.hidden=true;
        const choose=button(t('Yedeği incele','Review backup'),()=>{file.value='';file.click()});
        choose.id='wcImport';
        file.onchange=async()=>{
          if(!active(file)||!file.files[0]||choose.disabled)return;
          choose.disabled=true;
          try{
            const value=await A.fromFile(file.files[0],space);
            if(active(file))review(value,t('Takvim yedeğinden geri yükle','Restore calendar backup'));
          }catch(e){if(active(file))explain(e)}
          finally{choose.disabled=false}
        };
        files.append(element('p',t('Görev yedeği takvimi içermez. Ayrı JSON dosyası yalnızca kayıtlı günleri ve alan kimliğini içerir.',
          'Task backups omit the calendar. The separate JSON contains only saved days and the workspace ID.'),'hint'),download,choose,file);
      }
      body.replaceChildren(element('p',current?t('Seçilen günler tarih önerilerini sınırlar. Kapalı tarihleri Ekle ile listeye al.',
        'Selected days limit suggestions. Use Add to include each closure.'):damaged,'hint'),choices,picker,dates,actions,files);
      dialog.scrollTop=0;checks[0].focus({preventScroll:true});
    }
    dialog.showModal();
    if(editable)edit(current||A.defaults);
    else body.replaceChildren(card(t('Salt okunur','Read only'),current),button(t('Kapat','Close'),()=>dialog.close()));
  }
  return {bar,dialog,render,describe,damaged};
};
