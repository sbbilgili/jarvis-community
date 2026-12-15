/* Shared calendar. Task writes use the board's existing preview and confirmation. */
globalThis.JarvisCalendarPanel=function(options){
  'use strict';
  const {host,lang,demo,editable,alerts,go,edit,element,button,field,t,dateText,labels}=options;
  const K=globalThis.JarvisCalendar,W=globalThis.JarvisWork;
  const title=t('Teslim takvimi','Deadline calendar');
  const names={late:labels.late,today:labels.today,soon:t('Sonraki 7 gün','Next 7 days'),undated:t('Tarihsiz','No date')};
  const monthName=new Intl.DateTimeFormat(lang==='tr'?'tr-TR':'en-US',{year:'numeric',month:'long',timeZone:'UTC'});
  let current=null,today='',day='',filter='date',data=null,canWrite=false;
  const heading=element('div','','heading'),intro=element('div'),badge=element('span','','badge');
  const h=element('h1',title);h.tabIndex=-1;
  intro.append(badge,h);
  const back=button(t('← İş paneli','← Work board'),go);
  back.id='calendarBack';heading.append(intro,back);
  const strip=element('div','','calendar-strip');
  const project=element('select');
  const alertButton=button('',alertAction);
  alertButton.id='calendarAlerts';
  strip.append(field(labels.project,project,'calendarProject'));
  if(alerts)strip.append(alertButton);
  const alertText=element('p','','calendar-note');
  alertText.setAttribute('role','status');
  const message=element('p','','notice');
  message.setAttribute('role','status');
  const stats=element('div','','calendar-stats');
  const shortcuts=new Map();
  for(const key of Object.keys(names)){
    const b=button('',()=>{
      filter=key;
      if(key==='today')day=today;
      else if(data[key].length&&key!=='undated')day=data[key][0].work.due;
      draw();
    });
    b.dataset.bucket=key;
    b.append(element('span',names[key]),element('strong'));
    stats.append(b);shortcuts.set(key,b);
  }
  const layout=element('div','','calendar-layout');
  const left=element('div','','month-panel'),right=element('div','','agenda-panel');
  const nav=element('div','','month-nav'),month=element('h2');
  month.id='monthName';
  const previous=button('‹',()=>select(K.changeMonth(day,-1)));
  const next=button('›',()=>select(K.changeMonth(day,1)));
  previous.id='previousMonth';next.id='nextMonth';
  previous.setAttribute('aria-label',t('Önceki ay','Previous month'));
  next.setAttribute('aria-label',t('Sonraki ay','Next month'));
  const reset=button(labels.today,()=>select(today));reset.id='goToday';
  nav.append(month,previous,reset,next);
  const weekdays=element('div','','weekdays');
  weekdays.setAttribute('aria-hidden','true');
  for(const label of t(['Pzt','Sal','Çar','Per','Cum','Cmt','Paz'],['Mon','Tue','Wed','Thu','Fri','Sat','Sun'])){
    weekdays.append(element('span',label));
  }
  const grid=element('div','','month-grid');
  grid.setAttribute('role','group');grid.setAttribute('aria-labelledby','monthName');
  const legend=element('p',t('Sayılar açık görevleri, ✓ tüm görevleri tamamlanan günleri gösterir.',
    'Numbers show open tasks. ✓ means every task on that day is complete.'),'calendar-note');
  left.append(nav,weekdays,grid,legend);
  const listHead=element('div','','agenda-title'),listTitle=element('h2');
  listTitle.setAttribute('aria-live','polite');
  const add=button('＋ '+labels.add,()=>edit(null,{due:day,project:project.value==='*'||project.value===':'?'':project.selectedOptions[0].textContent}),'primary');
  add.id='calendarAdd';
  listHead.append(listTitle,add);
  const rows=element('ol','','agenda-rows');right.append(listHead,rows);
  layout.append(left,right);
  const dialog=element('dialog');dialog.id='alertReview';
  dialog.setAttribute('aria-labelledby','alertHeading');
  host.replaceChildren(heading,strip,alertText,stats,message,layout,dialog);
  function updateAlerts(){
    if(!alerts){
      alertText.textContent=demo?t('Örnek veriler · F5 denemeyi sıfırlar. Tarayıcı bildirimi gönderilmez.',
        'Sample tasks · Reload resets this demo. Browser notifications are off.'):
        editable?t('Uyarılar kapalı. Ana ekranda Modül izinleri bölümünü kontrol et.',
          'Alerts are off. Check Module permissions on the home page.'):
        t('Salt okunur · Teslim özetleri görüntülenebilir.','Read only · Deadline summaries are available.');
      return;
    }
    const mode=alerts.mode;
    const messages={
      off:t('Teslim özetleri burada görünür. Tarayıcı uyarıları kapalı.','Deadline summaries are shown here. Browser alerts are off.'),
      pending:t('Tarayıcı izni bekleniyor.','Waiting for browser permission.'),
      on:t('Bu alandaki görevler için günlük uyarı açık. F5 ile kapanır.','Daily alerts for this workspace are on until reload.'),
      unavailable:t('Tarayıcı uyarıları kullanılamıyor. Takvim çalışmaya devam eder.','Browser alerts are unavailable. The calendar still works.'),
      blocked:t('Bildirim izni kapalı. Tarayıcının site ayarlarını kontrol et.','Notifications blocked. Check your browser site settings.'),
      failed:t('Bildirim gösterilemedi. Tarayıcı ayarlarını kontrol et.','Could not show a notification. Check browser settings.')
    };
    alertText.textContent=messages[mode];
    alertButton.textContent=mode==='on'?t('Uyarıları kapat','Turn alerts off'):
      mode==='pending'?labels.cancel:t('Tarayıcı uyarıları','Browser alerts');
    alertButton.disabled=mode==='unavailable';
  }
  function alertAction(){
    if(!alerts||!current)return;
    if(['pending','on'].includes(alerts.mode)){alerts.stop();return}
    const title=element('h2',t('Günlük teslim uyarısı','Daily deadline alert'));
    title.id='alertHeading';
    const info=element('p',t('Bu sayfa açıkken bu çalışma alanında geciken veya bugün teslim edilecek açık görev varsa günde bir kez uyarı iste. Görev ve proje adları bildirimde yer almaz.',
      'Request one daily alert while this page is open if a task in this workspace is overdue or due today. Task and project names stay out of the notification.'));
    const limit=element('p',t('F5 veya sayfadan ayrılmak uyarıları durdurur. Tarayıcı izni kalabilir. Uyuyan sekmelerde gecikme olabilir.',
      'Reloading or leaving stops alerts. Browser permission may remain. Sleeping tabs can delay delivery.'),'hint');
    const actions=element('div','','actions');
    const cancel=button(labels.cancel,()=>dialog.close());
    const ok=button(t('Bu sayfada aç','Enable on this page'),()=>{
      if(!dialog.open||!dialog.contains(ok)||!current)return;
      dialog.close();alerts.enable();
    },'primary');
    ok.id='confirmAlerts';actions.append(cancel,ok);
    dialog.replaceChildren(title,info,limit,actions);dialog.showModal();cancel.focus();
  }
  function select(value,focus=false){
    if(!value)return;
    filter='date';day=value;draw();
    if(focus)grid.querySelector('[tabindex="0"]').focus();
  }
  function keydown(event,index){
    if(event.altKey||event.metaKey||event.ctrlKey)return;
    const moves={ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7,Home:-(index%7),End:6-index%7};
    const key=event.key;
    if(!Object.hasOwn(moves,key)&&key!=='PageUp'&&key!=='PageDown')return;
    event.preventDefault();
    select(Object.hasOwn(moves,key)?K.shift(day,moves[key]):K.changeMonth(day,key==='PageUp'?-1:1),true);
  }
  function draw(){
    for(const [key,b] of shortcuts){
      b.lastChild.textContent=data[key].length;
      b.setAttribute('aria-pressed',String(key===filter));
    }
    month.textContent=monthName.format(new Date(day+'T00:00:00Z'));
    previous.disabled=!K.changeMonth(day,-1);next.disabled=!K.changeMonth(day,1);
    grid.replaceChildren();
    const schedule=globalThis.JarvisWorkCalendar,working=schedule.read(current);
    const off=t('Kapalı gün','Closed day');
    const closed=value=>working&&value&&schedule.isClosed(working,value);
    K.month(day).forEach((value,index)=>{
      if(!value){grid.append(element('span'));return}
      const tasks=data.byDate.get(value)||[],open=tasks.filter(x=>!x.done).length;
      const b=button('',()=>select(value,true));
      b.dataset.day=value;b.tabIndex=value===day?0:-1;
      b.setAttribute('aria-pressed',String(value===day));
      if(value===today)b.setAttribute('aria-current','date');
      const label=[dateText(value),labels.open+' '+open,labels.done+' '+(tasks.length-open)];
      if(open&&value<today)label.push(labels.late);
      if(closed(value)){label.push(off);b.dataset.closed='true';b.title=off}
      b.setAttribute('aria-label',label.join(' · '));
      b.append(element('span',String(Number(value.slice(-2)))));
      if(tasks.length)b.append(element('strong',open?String(open):'✓',!open?'finished':value<today?'expired':'scheduled'));
      b.onkeydown=e=>keydown(e,index);
      grid.append(b);
    });
    const items=filter==='date'?data.byDate.get(day)||[]:data[filter];
    listTitle.textContent=(filter==='date'?dateText(day):names[filter])+' · '+items.length+
      (filter==='date'&&closed(day)?' · '+off:'');
    add.hidden=!canWrite||!['date','today'].includes(filter);
    rows.replaceChildren();
    if(!items.length)rows.append(element('li',t('Bu seçimde görev yok.','No tasks in this selection.'),'empty'));
    for(const task of items){
      const li=element('li','','agenda-task');
      const state=labels[W.status(task)],timing=W.timing(task,today);
      const line=element('div','','agenda-line');
      line.append(element('span',task.work?.project||labels.none,'tag'),element('span',state));
      li.append(line,element('h3',task.title));
      if(closed(task.work?.due))li.append(element('span',off,'wc-off'));
      const bottom=element('div','','agenda-line');
      const when=timing==='late'?labels.late+' · ':timing==='today'?labels.today+' · ':'';
      bottom.append(element('span',when+dateText(task.work?.due),timing));
      if(canWrite){
        const b=button(labels.edit,()=>edit(task),'change');
        b.setAttribute('aria-label',labels.edit+' · '+task.title);
        bottom.append(b);
      }
      li.append(bottom);rows.append(li);
    }
  }
  function calculate(){
    data=K.agenda(current,today,project.value==='*'?null:project.value.slice(1));
    draw();
  }
  project.onchange=calculate;
  function render(state,now,allowEdits,note=''){
    if(!state){
      current=data=null;
      if(dialog.open)dialog.close();
      rows.replaceChildren();project.replaceChildren();grid.replaceChildren();
      return;
    }
    if(!day||(today!==now&&day===today)||filter==='today')day=now;
    current=state;today=now;canWrite=allowEdits;
    badge.textContent=(demo?t('DENEME','DEMO'):editable?t('İŞ','WORK'):t('SALT OKUNUR','READ ONLY'))+'  /  '+dateText(now);
    message.textContent=note;
    const choices=W.projects(state.tasks),prior=project.value;
    project.replaceChildren(new Option(t('Tüm projeler','All projects'),'*'),new Option(labels.none,':'));
    for(const [key,name] of [...choices].sort((a,b)=>a[1].localeCompare(b[1],lang)))project.add(new Option(name,':'+key));
    if(prior===':'||choices.has(prior.slice(1)))project.value=prior;
    updateAlerts();calculate();
  }
  function saved(task,removed){
    if(!removed){
      project.value='*';filter=task.work?.due?'date':'undated';
      if(task.work?.due)day=task.work.due;
    }
  }
  return {title,render,updateAlerts,saved,focus:()=>h.focus()};
};
