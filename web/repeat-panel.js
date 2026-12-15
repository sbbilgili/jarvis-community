/* A review belongs to one open dialog. Closing it retires even a queued write. */
globalThis.JarvisRepeatPanel=function(options){
  'use strict';
  const {root,trigger,t,element,field,button,labels,lang,read,save,refresh,space,demo}=options;
  const W=globalThis.JarvisWork,K=globalThis.JarvisCalendar,R=globalThis.JarvisRecurrence;
  const Calendar=globalThis.JarvisWorkCalendar,Load=globalThis.JarvisWorkload;
  const weekdays=t(['Pzt','Sal','Çar','Per','Cum','Cmt','Paz'],['Mon','Tue','Wed','Thu','Fri','Sat','Sun']);
  const format=new Intl.DateTimeFormat(lang==='tr'?'tr-TR':'en-US',{
    weekday:'short',day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
  const errors={
    calendar:t('Çalışma takvimi okunamadı. İş yükü ekranından takvimi düzeltip tekrar dene.',
      'Cannot read the work calendar. Repair it in Workload and try again.'),
    title:t('Görev adını kontrol et. En çok 87 karakter kullan.','Check the task name. Use up to 87 characters.'),
    project:labels.details,
    range:t('Başlangıç ve bitiş dâhil en çok 366 gün seç.','Choose up to 366 days including both endpoints.'),
    days:t('En az bir gün seç.','Choose at least one weekday.'),
    time:t('Geçerli bir saat seç.','Choose a valid time.'),
    gap:t('Saat değişimi nedeniyle bu saat her tarihte yok. Başka bir saat seç.','That time falls in a clock change gap. Choose another time.'),
    limit:t('Tek seferde en çok 50 yeni görev eklenebilir. Aralığı kısalt.','Add up to 50 new tasks at once. Shorten the range.'),
    large:t('Yedek sınırı aşılır. Daha az görev seç.','This would exceed the backup limit. Select fewer tasks.'),
    expired:t('Gün değişti. İptal edip cümleden yeniden taslak oluştur.','The day changed. Cancel and create a new draft from the phrase.'),
    stale:t('Liste veya saat değişti. Planı tekrar önizle.','The list or clock changed. Preview again.')
  };
  const summary=plan=>t(plan.rows.length+' yeni görev · '+plan.count+' hatırlatıcı',
    'New tasks: '+plan.rows.length+' · Reminders: '+plan.count);
  // Only the draft changes here. The existing approval path owns every write.
  function showImpact(state,initial,list,threshold,onError,updateSummary){
    let plan=initial;
    const box=element('div','','plan-impact'),head=element('div','','impact-heading');
    box.id='repeatImpact';
    const select=element('select');
    for(let n=1;n<=Load.maxLimit;n++)select.add(new Option(String(n),String(n)));
    select.value=String(threshold);
    head.append(element('h3',t('Günlük iş yükü','Daily workload')),
      field(t('Günlük eşik','Daily threshold'),select,'repeatLimit'));
    const metrics=element('div','','impact-metrics');
    metrics.setAttribute('role','status');
    const guide=element('p',t('Açık teslimler · önce → sonra. Tüm projeler sayılır. Uyarılar planı değiştirmez.',
      'Open deadlines · before → after. All projects count. Warnings leave the plan unchanged.'),'hint');
    guide.id='impactHint';select.setAttribute('aria-describedby',guide.id);
    let first;
    const jump=button(t('İlk uyarıya git','Go to first warning'),()=>first?.focus(),'impact-jump');
    function metric(label,value,id){
      const item=element('div'),number=element('strong',value);
      number.id=id;
      item.append(number,element('span',label));
      return item;
    }
    const notice=element('h4','','time-notice'),comparison=element('div','','time-review');
    notice.id='repeatTimeNotice';notice.tabIndex=-1;notice.setAttribute('aria-live','polite');
    const times=element('ul','','time-changes');
    times.id='repeatTimeChanges';times.setAttribute('aria-labelledby',notice.id);
    const dates=new Map([...list.children].map(li=>[li.dataset.due,li]));
    function revise(change,focus){
      if(select.disabled||!box.isConnected)return;
      try{
        if(JSON.stringify(read())!==JSON.stringify(state))throw Error('stale');
        plan=change();
      }catch(err){onError(err.message);return}
      draw();focus.focus();
    }
    const suggest=button('',()=>revise(()=>plan.withSuggestions(),notice),'time-suggest');
    suggest.id='repeatSuggest';
    const restore=button('',
      ()=>revise(()=>plan.restoreTimes(),plan.skippedReminders.length?notice:suggest),'time-restore');
    restore.id='repeatRestoreTimes';
    const explain=element('p',t('Her çakışma için varsa ilk öneri taslağa eklenir. Seçtiğin saatler korunur.',
      'Try the first available suggestion for each conflict. Your choices stay in place.'),'hint');
    explain.id='repeatSuggestHint';suggest.setAttribute('aria-describedby',explain.id);
    const back=button('',()=>notice.focus(),'time-back');
    const remaining=element('p','','repeat-note');
    remaining.id='repeatRemaining';remaining.setAttribute('role','status');
    back.id='repeatReviewTimes';
    const taskOnly=t('Yalnızca görev','Task only');
    comparison.append(notice,times,element('p',t('Tarihe gitmek için satırı seç. Düzenle seçeneği saat ve atlama tercihlerini sıfırlar.',
      'Select a row to go to that date. Edit resets time choices and skipped reminders.'),'hint'),restore);
    function drawComparison(){
      const changed=plan.timeChanges.length,skipped=plan.skippedReminders.length;
      suggest.hidden=explain.hidden=initial.suggestedCount<2||!plan.suggestedCount;
      suggest.textContent=t('İlk önerileri dene','Try first suggestions')+' · '+plan.suggestedCount;
      comparison.hidden=back.hidden=!changed&&!skipped;
      restore.hidden=changed<2;
      restore.textContent=skipped?t('Etkin saatleri sıfırla','Reset active times'):t('Tüm saatleri sıfırla','Reset all times');
      notice.textContent=t('Değişen saatler','Changed times')+' · '+changed+
        (skipped?t(' / Atlanan hatırlatıcılar',' / Skipped reminders')+' · '+skipped:'');
      back.textContent=skipped?t('Atlanan hatırlatıcıları incele','Review skipped reminders')+' · '+skipped:
        t('Saat değişikliklerini incele','Review time changes')+' · '+changed;
      times.replaceChildren();
      for(const [due,row] of dates){
        const omitted=plan.skippedReminders.includes(due),to=plan.changes[due];
        if(!omitted&&!to)continue;
        const date=row.firstChild.firstChild.textContent;
        const item=element('li'),go=button('',()=>row.focus());
        const change=omitted?taskOnly:plan.time+' → '+to;
        go.append(element('span',date),element('strong',change));
        go.setAttribute('aria-label',date+' · '+change+' · '+t('Tarihe git','Go to date'));
        item.append(go);times.append(item);
      }
    }
    function timeChoices(li,day){
      const {due}=day,chosen=plan.changes[due],options=plan.suggestions(due);
      li.querySelector('.time-options')?.remove();
      const clock=li.querySelector('.impact-time');
      if(!clock)return;
      const omitted=plan.skippedReminders.includes(due),date=li.firstChild.firstChild.textContent;
      const label=omitted?t('Geri ekle','Restore')+' · '+(chosen||plan.time):t('Hatırlatıcıyı atla','Skip reminder');
      const toggle=button(label,()=>{
        if(toggle.isConnected)revise(()=>plan.withReminder(due,omitted),li);
      },'reminder-toggle');
      toggle.setAttribute('aria-label',label+' · '+date+(omitted?t(' · Hatırlatıcı',' · Reminder'):''));
      li.querySelector('.impact-detail').append(toggle);
      li.dataset.omitted=String(omitted);
      clock.textContent=omitted?taskOnly:chosen?plan.time+' → '+chosen:plan.time;
      li.dataset.adjusted=String(!omitted&&!!chosen);
      if(omitted||(!day.conflicts&&!chosen))return;
      const panel=element('div','','time-options');
      const caption=chosen?t('Bu tarih için seçildi','Selected for this date'):
        options.length?t('Bu tarihe özel saat seç','Choose a time for this date'):
        t('Yakında uygun saat bulunamadı.','No nearby time available.');
      panel.append(element('span',caption));
      function option(value,reset){
        const label=reset?t('İlk saate dön','Restore original time')+' · '+value:value;
        const choice=button(label,()=>{
          if(choice.isConnected)revise(()=>plan.withTime(due,value),li);
        },reset?'time-reset':'time-choice');
        choice.setAttribute('aria-label',label+' · '+date);
        panel.append(choice);
      }
      if(chosen)option(plan.time,true);
      else for(const value of options)option(value,false);
      li.append(panel);
    }
    function draw(){
      const impact=Load.previewPlan(state,plan.rows,Number(select.value));
      updateSummary(plan);
      drawComparison();
      remaining.hidden=!impact.collisionDays;
      remaining.textContent=impact.collisionDays?t('Çakışma kalan gün sayısı · '+impact.collisionDays+
        '. Onaylarsan o günlerde aynı dakikaya bir hatırlatıcı daha eklenir.',
        'Days with unresolved conflicts · '+impact.collisionDays+'. Confirming adds another reminder in the same minute on those dates.'):'';
      hint.hidden=!plan.timeChanges.length&&!impact.collisionDays;
      metrics.replaceChildren(metric(t('Eşiği aşan gün','Days over threshold'),impact.overDays,'repeatOver'),
        metric(t('Hatırlatıcı çakışması olan gün','Days with reminder conflicts'),impact.collisionDays,'repeatCollisions'));
      first=null;
      for(const [i,day] of impact.days.entries()){
        const li=list.children[i],detail=li.querySelector('.impact-detail');
        detail.replaceChildren();
        const count=element('span',day.before+' → '+day.after,'impact-count');
        count.setAttribute('aria-hidden','true');
        detail.append(count,element('span',t('Açık teslim sayısı '+day.before+' iken '+day.after+' olacak.',
          'Open deadlines change from '+day.before+' to '+day.after+'.'),'impact-reader'));
        if(day.excess)detail.append(element('span',t('Eşiğin '+day.excess+' üzerinde',
          day.excess+' above threshold'),'impact-warning'));
        if(day.conflicts)detail.append(element('span',t('Aynı dakikada kayıtlı hatırlatıcı · ',
          'Existing reminders in the same minute · ')+day.conflicts,'impact-alarm'));
        timeChoices(li,day);
        const warn=!!(day.excess||day.conflicts);
        li.dataset.warning=String(warn);
        if(warn&&!first)first=li;
      }
      jump.hidden=!first;
    }
    select.onchange=draw;
    const hint=element('p',t('Öneriler yalnızca bu alandaki hatırlatıcıları kontrol eder. Aynı gün içinde 15 dakikalık adımlarla en çok iki saat ileri ve geri bakılır. Seçimler onaydan sonra kaydedilir.',
      'Suggestions check reminders in this workspace only, up to two hours either way in 15-minute steps on the same date. Choices are saved on confirmation.'),'hint');
    box.append(head,metrics,guide,hint,jump,explain,suggest,comparison);draw();
    return {box,select,back,remaining,get plan(){return plan}};
  }
  trigger.onclick=()=>open();
  return open;
  function open(phrase){
    const draft=phrase?.draft;
    let threshold=options.threshold();
    if(trigger.hidden||trigger.disabled||root.querySelector('dialog[open]'))return;
    let base;
    try{base=read()}catch{return refresh(labels.error)}
    const dialog=element('dialog'),heading=element('h2',draft?t('Planı düzenle','Edit plan'):trigger.textContent);
    dialog.id='repeatDialog';heading.id='repeatHeading';
    dialog.setAttribute('aria-labelledby',heading.id);
    const form=element('form'),review=element('div'),error=element('p','','warning');
    error.id='repeatError';error.setAttribute('role','alert');error.tabIndex=-1;
    review.hidden=true;
    const subtitle=element('p',(demo?t('Deneme · F5 sıfırlar','Demo · Reload to reset'):
      space?.name||t('Ana alan','Default workspace'))+' / '+t('İş paneli','Work board'),'badge');
    const name=element('input'),project=element('input'),choices=element('datalist');
    name.required=true;name.maxLength=87;project.maxLength=60;
    choices.id='repeatProjects';project.setAttribute('list',choices.id);
    const known=W.projects(base.tasks);
    for(const value of known.values())choices.append(new Option(value,value));
    project.value=known.get(options.selected())||'';
    const start=element('input'),end=element('input'),frequency=element('select'),time=element('input');
    for(const date of [start,end]){
      date.type='date';date.required=true;date.min='1000-01-01';date.max='9999-12-31';
    }
    start.value=W.day();end.value=K.shift(start.value,13)||start.value;
    time.type='time';
    frequency.add(new Option(t('Her gün','Daily'),'daily'));
    frequency.add(new Option(t('Haftalık','Weekly'),'weekly'));
    frequency.add(new Option(t('Aylık','Monthly'),'monthly'));
    if(draft)frequency.add(new Option(t('Tek sefer','Once'),'once'));
    frequency.value=draft?.frequency||'weekly';
    const days=element('fieldset'),picks=element('div','','repeat-days');
    days.append(element('legend',t('Haftanın günleri','Weekdays')),picks);
    const checks=weekdays.map((word,i)=>{
      const label=element('label'),input=element('input');
      input.type='checkbox';input.value=i+1;input.checked=i===0||i===4;
      label.append(input,element('span',word));picks.append(label);
      return input;
    });
    const help=element('p','','hint');
    const endField=field(t('Bitiş','End'),end,'repeatEnd');
    frequency.onchange=()=>{
      const once=frequency.value==='once';
      endField.hidden=end.disabled=once;
      days.hidden=frequency.value!=='weekly';
      if(once){
        help.textContent=t('Seçilen gün için tek bir tarihli görev oluşturulur.',
          'Create one dated task for the selected day.');
        return;
      }
      help.textContent=frequency.value==='monthly'?
        t('Başlangıç günü kısa aylarda ay sonuna alınır.','Short months use the last day if the start day is missing.'):
        t('İki tarih de dâhil. Geçmiş günler atlanır.','Both dates included. Past days are skipped.');
    };
    frequency.onchange();
    if(draft){
      name.value=draft.title;time.value=draft.time;start.value=draft.start;end.value=draft.end;
      for(const input of checks)input.checked=draft.weekdays.includes(Number(input.value));
      form.append(element('p',phrase.source,'phrase-source'));
    }else if(demo){
      name.value=t('Haftalık planı gözden geçir','Review the weekly plan');
      if(!project.value)project.value=t('Atölye','Workshop');
    }
    const grid=element('div','','repeat-grid');
    grid.append(field(labels.title,name,'repeatTitle'),field(labels.project,project,'repeatProject'),
      field(t('Başlangıç','Start'),start,'repeatStart'),endField,
      field(t('Sıklık','Frequency'),frequency,'repeatFrequency'),
      field(t('Yerel saat (isteğe bağlı)','Local time (optional)'),time,'repeatTime'));
    const policy=element('div','','repeat-policy'),toggle=element('label'),skip=element('input');
    const summaryDays=element('p'),effect=element('p');
    summaryDays.id='repeatCalendar';effect.id='repeatEffect';effect.setAttribute('aria-live','polite');
    skip.type='checkbox';skip.id='repeatSkipClosed';skip.checked=draft?.skipClosed===true;
    skip.setAttribute('aria-describedby','repeatCalendar repeatEffect');
    toggle.append(skip,element('span',t('Kapalı günleri atla','Skip closed days')));
    policy.append(toggle,summaryDays,effect);
    function showCalendar(state){
      const cal=Calendar.read(state);
      const open=cal?.week.map(d=>weekdays[d-1]).join(' · ');
      summaryDays.textContent=cal?t('Açık günler','Open days')+' · '+open+
        t(' / Özel kapanış',' / One-off closures')+' '+cal.closed.length:errors.calendar;
      summaryDays.className=cal?'':'warning';
    }
    skip.onchange=()=>{
      effect.textContent=skip.checked?
        t('Kapalı günlerde görev ve hatırlatıcı eklenmez. Bitiş tarihi aynı kalır.',
          'Closed dates get no new task or reminder. The end date stays the same.'):
        t('Kapalı tarihler de plana girer. Önizlemede işaretlenir.',
          'Closed dates stay in the plan and are marked in the preview.');
    };
    showCalendar(base);skip.onchange();
    const buttons=element('div','','actions'),cancel=()=>dialog.close();
    const preview=element('button',t('Önizle','Preview'),'primary');
    preview.type='submit';preview.id='repeatPreview';
    buttons.append(button(labels.cancel,cancel),preview);
    form.append(grid,choices,days,help,policy,element('p',t('Saat seçersen her yeni görev için bir hatırlatıcı planlanır. Önizlemede istediğin tarihin hatırlatıcısını atlayabilirsin.',
      'Choose a time for a reminder per new task. Skip individual reminders in the preview.'),'hint'),buttons);
    dialog.append(subtitle,heading,form,review,error);root.append(dialog);
    dialog.onclose=()=>{dialog.remove();if(!root.querySelector('dialog[open]'))(phrase?.origin||trigger).focus()};
    function edit(reason){
      review.hidden=true;review.replaceChildren();form.hidden=false;
      error.textContent=reason?(errors[reason]||labels.error):'';
      if(reason)error.focus();else name.focus();
    }
    form.onsubmit=e=>{
      e.preventDefault();
      if(!dialog.open||form.hidden)return;
      error.textContent='';
      let plan,current;
      try{
        if(phrase&&phrase.today!==W.day())throw Error('expired');
        const once=frequency.value==='once';
        current=read();showCalendar(current);
        plan=R.plan(current,{title:name.value,project:project.value,start:start.value,end:once?start.value:end.value,
          frequency:once?'daily':frequency.value,skipClosed:skip.checked,
          weekdays:checks.filter(x=>x.checked).map(x=>Number(x.value)),time:time.value},{space});
      }catch(err){edit(err.message);return}
      const {rows,past,existing,elapsed,retained,removed}=plan;
      const total=element('h3',summary(plan));total.id='repeatSummary';total.tabIndex=-1;
      total.setAttribute('aria-live','polite');
      const delivery=element('p',demo?t('Denemede hatırlatma çalışmaz.','The demo does not deliver reminders.'):
        t('Hatırlatma için bu alanın ana ekranını açık tut. Görevi silmek hatırlatıcıyı kaldırmaz.',
          'Keep Home open in this workspace. Deleting a task leaves its reminder in place.'),'repeat-note');
      delivery.id='repeatDelivery';
      const list=element('ul','','repeat-list');list.id='repeatPlanned';
      const closed=new Map(plan.closed.map(day=>[day.due,day.reason]));
      const closedLabel=reason=>reason==='date'?t('Özel kapanış','One-off closure'):t('Haftalık kapalı gün','Weekly closure');
      function dateRow(due){
        const line=element('li'),label=element('span',format.format(new Date(due+'T00:00:00Z')));
        line.dataset.due=due;
        if(closed.has(due)){
          line.dataset.closed=closed.get(due);
          label.append(element('small',closedLabel(closed.get(due)),'repeat-reason'));
        }
        line.append(label);
        return line;
      }
      for(const row of rows){
        const line=dateRow(row.due);
        line.tabIndex=-1;
        if(row.at!==null)line.firstChild.append(element('strong',plan.time,'impact-time'));
        line.append(element('span','','impact-detail'));
        list.append(line);
      }
      const details=element('p',(plan.project||labels.none)+' / '+(rows[0]?.title||name.value),'hint');
      review.append(total,details);
      const impact=rows.length?showImpact(current,plan,list,threshold,edit,draft=>{
        total.textContent=summary(draft);
        delivery.hidden=!draft.count;
      }):null;
      if(impact){
        review.append(impact.box);
        impact.select.addEventListener('change',()=>{threshold=Number(impact.select.value)});
      }
      if(!plan.calendarAvailable)review.append(element('p',t(
        'Takvim okunamadı. Kapalı gün denetimi yapılmadan tüm uygun tarihler eklenecek.',
        'Calendar unreadable. All eligible dates will be added without checking closures.'),'warning'));
      else if(closed.size&&plan.skipClosed){
        const box=element('details','','repeat-excluded'),skipped=element('ul','','repeat-list');
        box.id='repeatExcluded';skipped.tabIndex=0;
        const caption=element('summary',t('Atlanan kapalı günler','Skipped closed days')+' · '+closed.size);
        for(const due of closed.keys())skipped.append(dateRow(due));
        box.append(caption,skipped);review.append(box);
      }else if(closed.size||plan.skipClosed){
        const report=element('p',(plan.skipClosed?t('Atlanan kapalı günler','Skipped closed days'):
          t('Plana dâhil edilen kapalı günler','Closed days included'))+' · '+closed.size,'repeat-note');
        report.id=plan.skipClosed?'repeatSkipped':'repeatIncluded';review.append(report);
      }
      if(past||existing||elapsed||retained)review.append(element('p',
        t('Atlanan günler · geçmiş '+past+' · kayıtlı ad '+existing+'. Atlanan hatırlatıcılar · saati geçmiş '+elapsed+' · kayıtlı '+retained+'.',
          'Skipped days · past '+past+' · existing title '+existing+'. Skipped reminders · elapsed '+elapsed+' · existing '+retained+'.'),'repeat-note'));
      if(!rows.length)review.append(element('p',closed.size&&plan.skipClosed?
        t('Kalan günlerin tümü kapalı. Tarihleri veya atlama seçimini değiştir.',
          'All remaining days are closed. Edit the dates or the skip option.'):
        t('Yeni tarih yok. Aralığı ve seçili günleri kontrol et.','No new dates. Check the date range and weekdays.')));
      else{
        review.append(list,impact.back,impact.remaining);
        if(rows.length>1){
          const history=globalThis.JarvisTaskHistory.inspect(current)==='on';
          review.append(element('p',history?
            t('Planları yönet ile geçmişte kalan planın değişmemiş görevlerini geri alabilirsin.',
              'Manage plans can undo unchanged tasks while the entire plan remains in history.'):
            t('Geçmiş kapalı. Planları yönet ile bu sayfada bir sonraki değişiklikten veya F5’ten önce geri alabilirsin.',
              'History is off. Use Manage plans here before the next change or reload.'),'hint'));
        }
        if(removed)review.append(element('p',t('Geçmişte en eski '+removed+' kayıt yerini yeni kayıtlara bırakacak.',
          'Old history entries that will be replaced: '+removed+'.'),'warning'));
        review.append(delivery);
      }
      const actions=element('div','','actions'),abort=button(labels.cancel,cancel);
      abort.id='repeatCancel';
      actions.append(abort,button(t('Düzenle','Edit'),()=>edit()));
      if(rows.length){
        const approve=button(t('Onayla ve ekle','Confirm and add'),async()=>{
          if(approve.disabled||!dialog.open)return;
          impact.select.disabled=true;
          for(const b of review.querySelectorAll('button'))if(b!==abort)b.disabled=true;
          const approved=impact.plan;
          let receipt;
          try{
            await save({apply(latest){
              if(!dialog.open||!dialog.isConnected||!review.contains(approve))throw Error('stale');
              const next=approved.apply(latest);
              receipt=globalThis.JarvisBatches.recent(next,approved.rows);
              return next;
            }});
          }catch(err){if(dialog.open)edit(err.message);return}
          options.remember(receipt);
          phrase?.saved();dialog.close();refresh(t('Kaydedildi · ','Saved · ')+summary(approved));
        },'primary');
        approve.id='repeatApprove';actions.append(approve);
      }
      review.append(actions);form.hidden=true;review.hidden=false;total.focus();dialog.scrollTop=0;
    };
    dialog.showModal();name.focus();if(demo)name.select();
  }
};
