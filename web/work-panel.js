/* The real board and the memory-only example share every editing step. */
globalThis.JarvisWorkPanel=function(options){
  'use strict';
  const {root,lang,read,save,editable,demo=false,alerts=null}=options;
  const W=globalThis.JarvisWork, H=globalThis.JarvisTaskHistory;
  const t=(tr,en)=>lang==='tr'?tr:en;
  const labels={
    todo:t('Bekliyor','To do'),doing:t('Devam ediyor','In progress'),done:t('Tamamlandı','Done'),
    all:t('Tüm görevler','All tasks'),open:t('Açık','Open'),today:t('Bugün','Today'),late:t('Geciken','Overdue'),
    none:t('Projesiz','Unassigned'),noDate:t('Tarih yok','No date'),
    title:t('Görev adı','Task title'),project:t('Proje','Project'),
    due:t('Teslim tarihi','Due date'),status:t('Durum','Status'),
    add:t('Yeni görev','New task'),edit:t('Düzenle','Edit'),cancel:t('İptal','Cancel'),
    stale:t('Liste değişti. Pencereyi kapatıp güncel görevi incele.','The list changed. Close this window and check the latest task.'),
    linked:t('Önce bu görevin alt görevlerini, notunu ve ilgili bağlantıları kaldır.','Remove this task’s checklist, note and related links first.'),
    duplicate:t('Bu adla bir görev var. Başka bir ad seç.','This task title already exists. Choose another title.'),
    same:t('Henüz bir değişiklik yapmadın.','No changes yet.'),
    details:t('Proje adını ve teslim tarihini kontrol et.','Check the project name and due date.'),
    error:t('Kayıt doğrulanamadı. Listeyi ve tarayıcı depolamasını kontrol et.','Unable to verify this change. Check the list and browser storage.')
  };
  const format=new Intl.DateTimeFormat(t('tr-TR','en-US'),{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
  const dateText=due=>due?format.format(new Date(due+'T00:00:00Z')):labels.noDate;
  const element=(tag,text='',cls='')=>{
    const el=document.createElement(tag);
    if(cls)el.className=cls;
    el.textContent=text;
    return el;
  };
  function button(name,action,cls=''){
    const el=element('button',name,cls);
    el.type='button';el.onclick=action;
    return el;
  }
  function field(name,input,id){
    const wrap=element('div','','field'),label=element('label',name);
    label.htmlFor=input.id=id;
    wrap.append(label,input);
    return wrap;
  }
  let state,when='all',selected=null,today=W.day();
  document.documentElement.lang=lang;
  const title=t('İş paneli','Work board');
  const view=()=>{
    if(!location.hash)return document.body.dataset.start||'board';
    if(['#workload','#en-workload'].includes(location.hash))return 'workload';
    if(['#report','#en-report'].includes(location.hash))return 'report';
    if(['#calendar','#en-calendar'].includes(location.hash))return 'calendar';
    return 'board';
  };
  const route=(target,english=demo&&lang==='en')=>{
    if(target==='report'||target==='calendar'||target==='workload')return (english?'#en-':'#')+target;
    return demo?(english?'#en':'#tr'):'#board-view';
  };
  document.title=(demo?t('Deneme · ','Demo · '):'')+title+' · Jarvis Community';
  const bar=element('header'),brand=element('div','Jarvis ','brand');
  brand.append(element('span','Community'));
  const back=element('a',demo?t('English','Türkçe'):t('← Ana ekran','← Home'));
  if(demo){
    back.href=route(view(),lang==='tr');
    back.onclick=e=>{e.preventDefault();location.hash=back.hash;location.reload()};
  }else back.href='./';
  bar.append(brand);
  if(options.space)bar.append(element('strong',t('Alan · ','Workspace · ')+options.space.name,'space-tag'));
  bar.append(back);
  const heading=element('div','','heading'),intro=element('div');
  const badge=demo?t('DENEME','DEMO'):editable?t('İŞ  /  DÜZENLEME','WORK  /  EDIT'):t('İŞ  /  SALT OKUNUR','WORK  /  READ ONLY');
  intro.append(element('span',badge,'badge'),element('h1',title));
  const add=button('＋ '+labels.add,()=>edit(), 'primary');
  add.id='newTask';add.hidden=!editable;
  const controls=element('div','','board-actions');
  const history=element('button');
  history.type='button';history.id='openHistory';
  const showReport=button(t('Proje raporu','Project report'),()=>{location.hash=route('report')});
  showReport.id='openReport';
  const showLoad=button(t('İş yükü','Workload'),()=>{location.hash=route('workload')});
  showLoad.id='openWorkload';
  const showCalendar=button(t('Takvim','Calendar'),()=>{location.hash=route('calendar')});
  showCalendar.id='openCalendar';
  const repeat=element('button',t('Tekrarlayan görev','Recurring task'));
  repeat.id='openRepeat';repeat.type='button';
  const batch=element('button',t('Planları yönet','Manage plans'));
  batch.id='openBatch';batch.type='button';batch.hidden=!editable;
  const openNotes=element('button',t('Görev notları','Task notes'));
  openNotes.id='openNotes';openNotes.type='button';
  const moveAlarm=element('button',t('Hatırlatıcılar','Reminders'));
  moveAlarm.type='button';moveAlarm.id='moveReminder';moveAlarm.hidden=true;
  const undoAlarm=element('button',t('Saat değişikliğini geri al','Undo time change'));
  undoAlarm.type='button';undoAlarm.id='undoReminder';undoAlarm.hidden=true;
  controls.append(showCalendar,showLoad,showReport,openNotes,history,batch,moveAlarm,undoAlarm,repeat,add);
  heading.append(intro,controls);
  const hint=element('p',demo?t('Örnek görevlerle çalışıyorsun. F5 denemeyi sıfırlar.','These are sample tasks. Reload to reset this demo.'):
    t('Görevler bu tarayıcıdaki etkin çalışma alanına kaydedilir.','Tasks are saved in the active workspace in this browser.'),'hint');
  const stats=element('div','','stats'),filters=new Map();
  for(const key of ['all','open','today','late']){
    const b=button('',()=>{when=key;draw()});
    b.dataset.when=key;
    b.append(element('span',labels[key]),element('strong'));
    stats.append(b);filters.set(key,b);
  }
  const toolbar=element('div','','toolbar'),project=element('select'),summary=element('p');
  project.onchange=()=>{selected=project.value==='*'?null:project.value.slice(1);draw()};
  summary.setAttribute('role','status');
  const remaining=button(t('Adımı kalan görevler','Tasks with steps left'),()=>{
    when=when==='remaining'?'all':'remaining';
    draw();
  });
  remaining.id='filterRemaining';
  toolbar.append(field(labels.project,project,'filterProject'),remaining,summary);
  const notice=element('p','','notice');
  notice.setAttribute('role','status');
  const columns=element('div','','columns'),popup=element('dialog');
  popup.id='taskEditor';
  popup.setAttribute('aria-labelledby','dialogTitle');
  let checkDeletion;
  popup.onclose=()=>{if(!popup.open){checkDeletion=null;popup.replaceChildren()}};
  const foot=element('footer');
  foot.append(element('span','Jarvis Community  /  v0.57.0-rc.200'),element('span',demo?
    t('Geçici örnek veriler','Temporary sample data'):t('Yerel kayıt · Şifresiz','Local storage · Unencrypted')));
  const area=element('div'),reportHost=element('div');
  area.id='workTasks';reportHost.id='projectReport';reportHost.hidden=true;
  const schedule=element('div');
  schedule.id='scheduleBox';schedule.hidden=!editable;
  area.append(heading,hint,schedule,stats,toolbar,notice,columns);
  const calendarHost=element('div');
  calendarHost.id='deadlineCalendar';calendarHost.hidden=true;
  const loadHost=element('div');
  loadHost.id='workload';loadHost.hidden=true;
  root.replaceChildren(bar,area,reportHost,calendarHost,loadHost,foot,popup);
  const load=globalThis.JarvisWorkloadPanel({host:loadHost,lang,demo,editable,space:options.space,element,button,field,
    labels,dateText,t,save,refresh,go:()=>{location.hash=route('board')}});
  const calendar=globalThis.JarvisCalendarPanel({host:calendarHost,lang,demo,editable,alerts,edit,element,button,field,t,dateText,labels,
    go:()=>{location.hash=route('board')}});
  const report=globalThis.JarvisReportPanel({host:reportHost,lang,demo,read,editable,space:options.space,canExport:demo?()=>editable:options.canExport,element,button,t,dateText,labels,
    go:(key,filter)=>{
      if(key!==undefined){selected=key;when=filter}
      location.hash=route('board');
    }});

  const lists=globalThis.JarvisChecklistPanel({root,t,element,button,labels,editable,space:options.space,demo,save,refresh});
  const updateHistory=globalThis.JarvisHistoryPanel({root,trigger:history,space:options.space,stepSummary:lists.snapshot,editable,demo,save,t,element,button,field,labels,dateText,
    refresh:message=>{when='all';selected=null;refresh(message)}});
  const notes=globalThis.JarvisNotesPanel({root,t,element,button,field,labels,trigger:openNotes,
    editable,space:options.space,demo,save,refresh});
  let clearPhrase,batches,remind;
  if(editable){
    const shared={root,t,element,field,button,labels,lang,read,save,space:options.space,demo,
      refresh:message=>{when='all';selected=null;refresh(message)}};
    batches=globalThis.JarvisBatchPanel({...shared,trigger:batch,dateText});
    remind=globalThis.JarvisTaskReminderPanel({...shared,refresh,dateText,hasRecent:batches.hasRecent,moveAlarm,undoAlarm});
    const open=globalThis.JarvisRepeatPanel({...shared,trigger:repeat,threshold:load.threshold,selected:()=>selected,remember:batches.remember});
    clearPhrase=globalThis.JarvisSchedulePanel({host:schedule,t,element,button,open,demo});
  }
  function card(task){
    const tile=element('article'),top=element('div','','meta'),bottom=element('div','','meta');
    tile.dataset.id=task.id;
    top.append(element('span',task.work?.project||labels.none,'tag'),element('span','#'+task.id));
    const timing=W.timing(task,today),due=task.work?.due;
    const prefix=timing==='late'?labels.late+' · ':timing==='today'?labels.today+' · ':'';
    bottom.append(element('span',prefix+dateText(due),timing));
    if(editable){
      const change=button(labels.edit,()=>edit(task),'change');
      change.setAttribute('aria-label',labels.edit+' · '+task.title);
      change.disabled=add.disabled;
      if(!task.done){
        const alarm=remind.control(state,task);alarm.disabled=add.disabled;
        bottom.append(alarm);
      }
      bottom.append(change);
    }
    tile.append(top,element('h3',task.title));
    const marked=notes.marker(task.id);
    if(marked){
      const chip=button(marked,()=>notes.open(task.id),'notes-chip');
      chip.setAttribute('aria-label',marked+' · '+openNotes.textContent+' · '+task.title);
      chip.disabled=add.disabled;
      tile.append(chip);
    }
    const checklist=lists.control(task);
    if(checklist)tile.append(checklist);
    tile.append(bottom);
    return tile;
  }
  function draw(note=''){
    if(view()==='workload'){
      columns.replaceChildren();
      load.render(state,today,editable&&!add.disabled,note);
      return;
    }
    if(view()==='calendar'){
      columns.replaceChildren();
      calendar.render(state,today,editable&&!add.disabled,note);
      return;
    }
    if(view()==='report'){
      columns.replaceChildren();
      report.render(state,today);
      return;
    }
    const {counts,lanes}=W.board(state,{project:selected,when,today});
    remaining.hidden=!state.workChecklists&&when!=='remaining';
    remaining.setAttribute('aria-pressed',String(when==='remaining'));
    for(const [key,b] of filters){
      b.setAttribute('aria-pressed',String(key===when));
      b.lastChild.textContent=counts[key];
    }
    summary.textContent=counts[when]+t(' görev gösteriliyor',' tasks shown')+'  ·  '+dateText(today);
    if(when==='remaining'&&!counts.remaining)summary.textContent=t('Bu seçimde kalan adım yok.','No remaining steps in this selection.');
    columns.replaceChildren();
    for(const key of W.columns){
      const lane=element('section','',key);
      const h=element('h2',labels[key]);
      h.append(element('span',lanes[key].length));
      lane.append(h);
      if(!lanes[key].length)lane.append(element('p',t('Görev yok','No tasks'),'empty'));
      for(const task of lanes[key])lane.append(card(task));
      columns.append(lane);
    }
  }
  function refresh(message=''){
    try{state=read()}catch{
      state=null;columns.replaceChildren();project.replaceChildren();
      summary.textContent='';notice.textContent=labels.error;
      if(popup.open)popup.close();
      root.querySelector('#repeatDialog[open]')?.close();
      root.querySelector('#taskReminder[open]')?.close();
    }
    if(state&&popup.open)checkDeletion?.();
    const active=state?view():'board';
    area.hidden=active!=='board';reportHost.hidden=active!=='report';calendarHost.hidden=active!=='calendar';
    showReport.hidden=showCalendar.hidden=showLoad.hidden=!state;
    loadHost.hidden=active!=='workload';
    if(loadHost.hidden)load.render(null);
    if(reportHost.hidden)report.render(null);
    if(calendarHost.hidden)calendar.render(null);
    if(demo)back.href=route(active,lang==='tr');
    const titles={board:title,report:report.title,calendar:calendar.title,workload:load.title};
    document.title=(demo?t('Deneme · ','Demo · '):'')+titles[active]+' · Jarvis Community';
    if(state)alerts?.sync();else alerts?.stop();
    updateHistory(state);
    const damaged=state&&H.inspect(state)==='damaged';
    stats.hidden=toolbar.hidden=!state;repeat.hidden=add.hidden=!editable||!state;
    if(damaged)message=t('Geçmiş okunamadı. Görev geçmişi bölümünden kontrol et.','History unreadable. Check Task history.');
    repeat.disabled=add.disabled=!!damaged;
    batch.disabled=repeat.disabled;batch.hidden=repeat.hidden;
    batches?.update(state);
    remind?.update(state,damaged);
    notes.update(state,damaged);
    lists.update(state,damaged);
    schedule.hidden=repeat.hidden||repeat.disabled;
    if(schedule.hidden)clearPhrase?.();
    if(!state)return;
    today=W.day();
    const choices=W.projects(state.tasks);
    if(selected&&!choices.has(selected))selected=null;
    project.replaceChildren(new Option(t('Tüm projeler','All projects'),'*'),new Option(labels.none,':'));
    for(const [key,name] of [...choices].sort((a,b)=>a[1].localeCompare(b[1],lang))){
      project.add(new Option(name,':'+key));
    }
    project.value=selected===null?'*':':'+selected;
    draw(message);notice.textContent=message;
  }

  function edit(old,prefill){
    if(!editable||!state||popup.open||add.disabled)return;
    // A detached card may still reference the task from before another tab's edit.
    if(old&&!state.tasks.includes(old))return;
    checkDeletion=null;
    const base=state;
    const h=element('h2',old?t('Görevi düzenle','Edit task'):labels.add);
    h.id='dialogTitle';
    const form=element('form'),name=element('input'),group=element('input'),due=element('input');
    const suggestions=element('datalist'),options=W.projects(base.tasks);
    name.required=true;name.maxLength=100;name.value=old?.title||'';
    group.maxLength=60;group.value=old?old.work?.project||'':prefill?prefill.project:options.get(selected)||'';
    suggestions.id='knownProjects';group.setAttribute('list',suggestions.id);
    for(const projectName of options.values())suggestions.append(new Option(projectName,projectName));
    due.type='date';due.min='1000-01-01';due.max='9999-12-31';due.value=old?.work?.due||prefill?.due||'';
    const status=element('select');
    for(const key of W.columns)status.add(new Option(labels[key],key));
    status.value=old?W.status(old):'todo';
    const alert=element('p','','warning');
    alert.setAttribute('role','alert');
    const actions=element('div','','actions'),preview=element('button',t('Önizle','Preview'),'primary');
    preview.type='submit';preview.id='preview';
    // The dialog is reused. Check the actual controls, not just its open flag.
    const active=el=>popup.open&&popup.contains(el)&&!el.disabled;
    const cancel=()=>{
      const control=button(labels.cancel,()=>{if(active(control))popup.close()},'cancel');
      return control;
    };
    if(old){
      const remove=button(t('Görevi sil','Delete task'),()=>showReview(true),'erase');
      remove.id='deleteTask';
      actions.append(remove);
    }
    actions.append(cancel(),preview);
    form.append(field(labels.title,name,'taskName'),field(labels.project,group,'projectName'),suggestions,
      field(labels.due,due,'deadline'),field(labels.status,status,'taskStatus'),actions);
    const review=element('div');
    review.hidden=true;
    popup.replaceChildren(h,form,review,alert);
    popup.showModal();name.focus();
    form.onsubmit=e=>{e.preventDefault();showReview(false)};
    function showReview(deleting){
      if(form.hidden||!active(form))return;
      alert.textContent='';
      let pending;
      try{
        pending=deleting?W.remove(base,old.id):W.plan(base,{id:old?.id,title:name.value,project:group.value,due:due.value,status:status.value});
      }catch(e){
        alert.textContent=e.message==='title'?t('Görev adını kontrol et.','Check the task title.'):
          ['details','same','duplicate','stale','linked'].includes(e.message)?labels[e.message]:labels.error;
        return;
      }
      const task=deleting?old:pending.item,details=element('dl');
      for(const [key,value] of [['title',task.title],['project',task.work?.project||labels.none],
        ['due',dateText(task.work?.due)],['status',labels[W.status(task)]]]){
        details.append(element('dt',labels[key]),element('dd',value));
      }
      const buttons=element('div','','actions'),abort=cancel();
      const revise=button(labels.edit,()=>{
        if(!active(revise)||review.hidden)return;
        checkDeletion=null;
        review.hidden=true;form.hidden=false;alert.textContent='';name.focus();
      });
      const approve=button(deleting?t('Silmeyi onayla','Confirm deletion'):t('Onayla','Confirm'),async()=>{
        if(review.hidden||!active(approve))return;
        approve.disabled=abort.disabled=revise.disabled=true;
        popup.oncancel=e=>e.preventDefault();
        try{
          await save(pending);
          popup.close();
          if(view()==='calendar')calendar.saved(task,deleting);
          else{when='all';selected=null;}
          refresh((deleting?t('Görev silindi','Task deleted'):t('Görev kaydedildi','Task saved'))+' · #'+task.id);
          if(view()==='calendar')calendar.focus();
          else (columns.querySelector('[data-id="'+task.id+'"] .change')||add).focus();
        }catch(e){
          alert.textContent=e.message==='stale'?labels.stale:e.message==='large'?
            t('İş yedeği sınırı aşıldı. Kayıt yapılmadı.','Work backup limit exceeded. Nothing saved.'):labels.error;
          abort.disabled=false;abort.focus();
        }finally{popup.oncancel=null}
      },'primary');
      approve.id='approve';
      buttons.append(abort,revise,approve);
      const message=deleting?(H.inspect(base)==='on'?
        t('Görev silinecek. Geçmişten geri alabilirsin.','The task will be deleted. You can undo this in history.'):
        t('Geçmiş kapalı. Silme işlemi geri alınamaz.','History is off. Deletion cannot be undone.')):
        t('Kaydetmeden önce kontrol et','Review before saving');
      review.replaceChildren(element('p',message+' · #'+task.id),details,buttons);
      const schedule=globalThis.JarvisWorkCalendar,working=schedule.read(base);
      if(!deleting&&!task.done&&task.work?.due&&working&&schedule.isClosed(working,task.work.due))
        review.insertBefore(element('p',t('Seçilen tarih çalışma takviminde kapalı.','This date is closed in the work calendar.'),'warning'),buttons);
      if(deleting&&base.workStepHistory?.some(e=>e.id===task.id))review.insertBefore(element('p',
        t('Bu görevin alt görev geçmişi kalıcı olarak silinecek.','This task’s subtask history will be permanently erased.'),'warning'),buttons);
      form.hidden=true;review.hidden=false;abort.focus();
      if(deleting){
        // Storage events can arrive before or after the preview opens.
        // The locked save still checks the latest data if notification is late.
        checkDeletion=()=>{
          if(!active(approve)||pending.current(state))return;
          approve.disabled=revise.disabled=true;
          alert.textContent=labels.stale;
          abort.focus();
        };
        checkDeletion();
      }
    }
  }
  window.addEventListener('hashchange',()=>{
    for(const dialog of root.querySelectorAll('dialog[open]'))dialog.close();
    refresh();
    if(!state)return;
    if(view()==='workload')load.focus();
    else if(view()==='calendar')calendar.focus();
    else if(view()==='report')reportHost.querySelector('h1').focus();
    else if(when==='remaining')remaining.focus();
    else if(selected!==null||when!=='all')project.focus();
    else showReport.focus();
  });
  refresh();
  function checkDay(){
    remind?.expire();
    if(state&&today!==W.day()){today=W.day();draw()}
    alerts?.sync();
  }
  setInterval(checkDay,30000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkDay()});
  return {refresh,updateAlerts:calendar.updateAlerts};
};
