/* Filters are transient. Calendar settings and single-date changes each require review. */
globalThis.JarvisWorkloadPanel=function(options){
  'use strict';
  const {host,lang,demo,editable,space,t,element,button,field,labels,dateText,go,save,refresh}=options;
  const P=globalThis.JarvisWorkload,K=globalThis.JarvisCalendar,W=globalThis.JarvisWork;
  const Schedule=globalThis.JarvisWorkCalendar,settings=globalThis.JarvisWorkCalendarPanel(options);
  let calendar;
  const title=t('İş yükü','Workload'),scope=demo?t('Deneme','Demo'):space?.name||t('Ana alan','Default workspace');
  const heading=element('h1',title),intro=element('div'),top=element('div','','heading');
  heading.tabIndex=-1;
  intro.append(element('span',scope+(editable?'':t(' · Salt okunur',' · Read only')),'badge'),heading);
  const back=button(t('← İş paneli','← Work board'),go);back.id='loadBack';
  top.append(intro,back);
  const tools=element('div','','load-tools'),project=element('select'),limit=element('select');
  for(let i=1;i<=P.maxLimit;i++)limit.add(new Option(String(i),String(i)));
  limit.value=String(P.defaultLimit);
  const introText=element('p',t('Her açık görev bir kez sayılır. Günlük eşik aşılırsa o gün vurgulanır. Süre tahmini yapılmaz.',
    'Each open task counts once. Days above your threshold are highlighted. No hours are estimated.'),'hint');
  tools.append(field(labels.project,project,'loadProject'),field(t('Günlük eşik','Daily threshold'),limit,'loadLimit'));
  const overview=element('div','','load-overview'),period=element('div','','load-period');
  const range=element('h2'),navigation=element('div','','load-nav');
  const prev=button('←',()=>move(-7)),next=button('→',()=>move(7)),now=button(labels.today,()=>move(0));
  prev.id='loadPrev';next.id='loadNext';now.id='loadToday';
  prev.setAttribute('aria-label',t('Önceki 7 gün','Previous 7 days'));
  next.setAttribute('aria-label',t('Sonraki 7 gün','Next 7 days'));
  navigation.append(prev,now,next);period.append(range,navigation);
  const chart=element('div','','load-chart'),legend=element('p','','load-legend');
  overview.append(period,chart,legend);
  const filters=element('div','','load-filters'),tabs=new Map();
  const names={week:t('Seçili aralık','Selected dates'),busy:t('Yoğun günler','Busy days'),
    late:labels.late,waiting:t('Önceki görev açık','Predecessor open'),undated:t('Tarihsiz','Undated'),
    closed:t('Kapalı güne denk gelen','On closed days')};
  for(const [key,name] of Object.entries(names)){
    const tab=button('',()=>choose(key));
    tab.dataset.load=key;tab.append(element('span',name),element('strong'));
    tabs.set(key,tab);filters.append(tab);
  }
  const context=element('p',t('Geciken, önceki görevi açık, tarihsiz ve kapalı güne denk gelen işler tüm tarihleri kapsar. Bir görev birden fazla grupta görünebilir.',
    'Overdue, predecessor open, undated and closed-day filters include all dates. A task may appear in several groups.'),'hint');
  const notice=element('p','','notice'),listTitle=element('h2'),rows=element('ul','','load-rows');
  notice.id='loadNotice';notice.setAttribute('role','status');
  listTitle.tabIndex=-1;listTitle.setAttribute('aria-live','polite');
  const pager=element('div','','load-nav'),older=button(t('Önceki','Previous'),()=>pageBy(-1));
  const pageLabel=element('span'),later=button(t('Sonraki','Next'),()=>pageBy(1));
  pager.append(older,pageLabel,later);
  const modal=element('dialog');modal.id='loadEditor';modal.setAttribute('aria-labelledby','loadEditorTitle');
  modal.onclose=()=>{if(!modal.open)modal.replaceChildren()};
  host.replaceChildren(top,tools,introText,settings.bar,overview,filters,context,notice,listTitle,rows,pager,modal,settings.dialog);
  const weekday=new Intl.DateTimeFormat(t('tr-TR','en-US'),{weekday:'short',timeZone:'UTC'});
  let state,today,selection='*',start=null,filter='week',page=0,canEdit=false,data;
  const size=15;
  function choose(key){
    filter=key;page=0;showRows();
  }
  function pageBy(n){
    page+=n;showRows();listTitle.focus();
  }
  function move(delta){
    start=delta?K.shift(start||today,delta):null;
    filter='week';page=0;update();
  }
  project.onchange=limit.onchange=()=>{selection=project.value;filter='week';page=0;update()};
  function drawDay(day,scale){
    const {date,count,excess}=day;
    const btn=button('',()=>choose(date),'load-day');
    const closed=calendar&&Schedule.isClosed(calendar,date);
    if(closed)btn.dataset.closed='true';
    btn.dataset.date=date;btn.dataset.busy=String(!!excess);
    if(date===today)btn.setAttribute('aria-current','date');
    btn.setAttribute('aria-label',dateText(date)+' · '+count+t(' açık görev',' open tasks')+
      (closed?t(' · Kapalı',' · Closed'):'')+
      (excess?t(' · Eşik aşımı ',' · Above threshold by ')+excess:''));
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox','0 0 48 72');svg.setAttribute('aria-hidden','true');
    function shape(kind,attrs){
      const el=document.createElementNS(svg.namespaceURI,kind);
      for(const [name,value] of Object.entries(attrs))el.setAttribute(name,String(value));
      svg.append(el);
    }
    const h=count?Math.max(2,64*count/scale):0,y=68-64*data.limit/scale;
    shape('rect',{x:10,y:4,width:28,height:64,rx:5,class:'load-track'});
    if(h)shape('rect',{x:10,y:68-h,width:28,height:h,rx:Math.min(5,h/2),class:'load-fill'});
    shape('line',{x1:2,x2:46,y1:y,y2:y,class:'load-line'});
    const label=date===today?labels.today:weekday.format(new Date(date+'T00:00:00Z'));
    btn.append(element('span',label),element('b',Number(date.slice(-2))),svg,element('strong',count));
    if(closed)btn.append(element('span',t('Kapalı','Closed'),'wc-off'));
    return btn;
  }
  function update(){
    if(!state)return;
    const from=start||today;
    data=P.analyze(state,{today,start:from,limit:Number(limit.value),project:project.value==='*'?null:project.value.slice(1)});
    range.textContent=dateText(from)+' – '+dateText(data.days.at(-1).date);
    prev.disabled=!K.shift(from,-7);next.disabled=!K.shift(from,7);
    const scale=Math.max(1,data.limit,...data.days.map(d=>d.count));
    chart.replaceChildren(...data.days.map(d=>drawDay(d,scale)));
    legend.textContent=t('Kesikli çizgi günlük eşiği gösterir','Dashed line marks the daily threshold')+' · '+
      data.busyDays+t(' yoğun gün',data.busyDays===1?' busy day':' busy days');
    for(const [key,tab] of tabs)tab.lastChild.textContent=key==='busy'?data.busyDays:data[key].length;
    tabs.get('closed').hidden=!calendar||!Object.hasOwn(state,'workCalendar');
    if(filter==='closed'&&tabs.get('closed').hidden)filter='week';
    if(!tabs.has(filter)&&!data.days.some(d=>d.date===filter))filter='week';
    showRows();
  }
  function showRows(){
    const matches=tabs.has(filter)?data[filter]:data.week.filter(row=>row.due===filter);
    const pages=Math.max(1,Math.ceil(matches.length/size));
    page=Math.max(0,Math.min(page,pages-1));
    for(const [key,tab] of tabs)tab.setAttribute('aria-pressed',String(filter===key));
    for(const btn of chart.children)btn.setAttribute('aria-pressed',String(btn.dataset.date===filter));
    listTitle.textContent=(names[filter]||dateText(filter))+' · '+matches.length+t(' görev',matches.length===1?' task':' tasks');
    rows.replaceChildren();
    if(!matches.length)rows.append(element('li',t('Bu seçimde açık görev yok.','No open tasks in this selection.'),'empty'));
    for(const row of matches.slice(page*size,(page+1)*size)){
      const tile=element('li','','load-row'),info=element('div');
      tile.dataset.task=row.id;
      const meta=element('div','','load-meta');
      meta.append(element('span',row.project||labels.none),element('span','#'+row.id));
      if(calendar&&row.due&&Schedule.isClosed(calendar,row.due))meta.append(element('span',t('Kapalı gün','Closed day'),'wc-off'));
      if(row.priority==='high')meta.append(element('span',t('Yüksek öncelik','High priority'),'load-flag'));
      if(row.priority==='low')meta.append(element('span',t('Düşük öncelik','Low priority')));
      info.append(meta,element('h3',row.title));
      if(row.previous)info.append(element('p',t('Önce ','After ')+'#'+row.previous.id+' · '+row.previous.title+
        ' · '+dateText(row.previous.due),'load-dependency'));
      const due=element('span',(row.late?labels.late+' · ':'')+dateText(row.due),row.late?'late':'load-due');
      tile.append(info,due);
      if(canEdit){
        const change=button(row.due?t('Tarihi değiştir','Change date'):t('Tarih ekle','Add date'),()=>edit(row),'load-change');
        change.setAttribute('aria-label',change.textContent+' · '+row.title);tile.append(change);
      }
      rows.append(tile);
    }
    pager.hidden=pages===1;pageLabel.textContent=(page+1)+' / '+pages;
    older.disabled=page===0;later.disabled=page===pages-1;
  }
  function dateChoices(getOptions,onPick){
    const box=element('div','','date-choices'),panel=element('div'),results=element('div');
    const toggle=button(t('Tarih öner','Suggest dates'),()=>{
      panel.hidden=!panel.hidden;
      toggle.setAttribute('aria-expanded',String(!panel.hidden));
      if(!panel.hidden)draw();
    });
    toggle.id='loadSuggest';toggle.setAttribute('aria-controls','loadOptions');
    toggle.setAttribute('aria-expanded','false');
    panel.id='loadOptions';panel.hidden=true;
    const label=element('label'),weekdays=element('input');
    weekdays.type='checkbox';weekdays.id='loadWeekdays';weekdays.onchange=draw;
    label.append(weekdays,element('span',t('Yalnız hafta içi','Weekdays only')));
    results.setAttribute('aria-live','polite');
    panel.append(label,results);box.append(toggle,panel);
    function draw(){
      results.replaceChildren();
      const result=getOptions(weekdays.checked);
      if(!result)return;
      const {today,end,after,before,priority,reason,options,limit}=result;
      const rules={
        high:t('Yüksek öncelik · En erken günler önce.','High priority · Earliest dates first.'),
        normal:t('Normal öncelik · Önce teslimi geciktirmeyen, sonra daha sakin günler.',
          'Normal priority · Avoid delays first, then prefer quieter days.'),
        low:t('Düşük öncelik · En az teslim olan günler önce.','Low priority · Lightest days first.')
      };
      const explanations={
        missing:t('Tarihi olmayan açık bir bağlantı var. Önce bağlı görevin tarihini belirle.',
          'An open linked task is undated. Set its date first.'),
        links:t('Bu aralıkta bağlı görevlerin sırasını koruyan ayrı bir gün yok.',
          'No separate day in this period respects the linked dates.'),
        current:t('Bu aralıkta yalnızca mevcut tarih uygun.','Only the current date fits the linked dates.'),
        closed:t('Kalan tarihler çalışma takviminde kapalı.','The remaining dates are closed in the work calendar.'),
        weekend:t('Kalan günler hafta sonunda. Hafta içi filtresini kapatabilirsin.',
          'Only weekends remain. Try turning off the weekday filter.'),
        full:t('Uygun günlerin tümü günlük eşiğe ulaştı.','Every eligible day has reached the threshold.')
      };
      const info=element('div','','date-rules');
      info.append(element('strong',dateText(today)+' – '+dateText(end)),
        element('span',t('Tüm projeler · Günlük eşik ','All projects · Daily threshold ')+limit));
      if(calendar&&calendar!==Schedule.defaults)info.append(element('span',settings.describe(calendar)));
      if(after)info.append(element('span',t('Önceki görevden sonra · ','After predecessor · ')+dateText(after)));
      if(before)info.append(element('span',t('Bağlı görevden önce · ','Before dependent · ')+dateText(before)));
      results.append(info);
      if(reason){
        results.append(element('p',explanations[reason],'load-dependency'));
        return;
      }
      results.append(element('p',rules[priority],'date-order'));
      for(const option of options){
        const {date,count,later}=option;
        const day=weekday.format(new Date(date+'T00:00:00Z'));
        const pick=button('',()=>{if(results.contains(pick)&&!panel.hidden)onPick(date)},'date-option');
        pick.dataset.date=date;
        const details=element('span');
        details.append(element('strong',day+' · '+dateText(date)),
          element('span',count+' → '+(count+1)+t(' açık görev',' open tasks')));
        if(later)details.append(element('span',t('Mevcut tarihten sonra','Later than current date'),'date-later'));
        pick.append(details,element('span',t('Önizle →','Preview →')));
        results.append(pick);
      }
    }
    return box;
  }
  function edit(row){
    if(!canEdit||!state||modal.open)return;
    const base=state,day=today,threshold=data.limit;
    const head=element('h2',t('Teslim tarihini planla','Plan due date'));head.id='loadEditorTitle';
    const task=element('p',scope+' · #'+row.id+' · '+row.title,'steps-parent');
    const error=element('p','','warning');error.setAttribute('role','alert');
    const body=element('div'),input=element('input');
    input.type='date';input.min='1000-01-01';input.max='9999-12-31';input.required=true;input.value=row.due;
    const cancel=()=>button(labels.cancel,()=>modal.close(),'load-cancel');
    const showError=e=>{
      error.textContent=({calendar:settings.damaged,date:t('Geçerli bir tarih seç.','Choose a valid date.'),same:labels.same,stale:labels.stale,
        large:t('İş yedeği sınırı aşıldı.','Work backup limit exceeded.')})[e.message]||labels.error;
    };
    function previewDate(value){
      if(!modal.open||!body.contains(input))return;
      try{
        if(day!==W.day())throw Error('stale');
        const proposal=P.plan(base,row.id,value,{today:day,limit:threshold,space});
        input.value=value;
        review(proposal);
      }catch(err){showError(err)}
    }
    const choices=dateChoices(weekdaysOnly=>{
      error.textContent='';
      try{
        if(day!==W.day())throw Error('stale');
        return P.suggest(base,row.id,{today:day,limit:threshold,weekdaysOnly});
      }catch(err){showError(err)}
    },previewDate);
    function form(){
      error.textContent='';
      const form=element('form'),shortcuts=element('div','','load-nav'),actions=element('div','','actions');
      for(const [days,label] of [[1,t('Yarın','Tomorrow')],[3,t('3 gün sonra','In 3 days')]]){
        const value=K.shift(day,days);
        if(value)shortcuts.append(button(label,()=>{input.value=value;error.textContent='';input.focus()}));
      }
      const preview=element('button',t('Önizle','Preview'),'primary');preview.id='loadPreview';preview.type='submit';
      actions.append(cancel(),preview);
      form.append(field(labels.due,input,'loadDate'),shortcuts,choices,actions);
      form.onsubmit=e=>{
        e.preventDefault();
        if(body.contains(form))previewDate(input.value);
      };
      body.replaceChildren(form);input.focus();
    }
    function review(plan){
      error.textContent='';
      const compare=element('div','','load-compare');
      for(const [label,date,before,after] of [[t('Eski tarih','Previous date'),plan.from,plan.sourceCount,plan.sourceCount-1],
        [t('Yeni tarih','New date'),plan.due,plan.targetCount,plan.targetCount+1]]){
        const box=element('div');
        box.append(element('span',label),element('strong',dateText(date)));
        if(date)box.append(element('span',before+' → '+after+t(' açık görev',' open tasks')));
        compare.append(box);
      }
      body.replaceChildren(compare,element('p',t('Sayılar tüm çalışma alanını kapsar. Hatırlatıcılar ve diğer görevler değişmez.',
        'Counts cover this workspace. Reminders and other tasks stay unchanged.'),'hint'));
      const warn=text=>body.append(element('p',text,'load-dependency'));
      if(!calendar)warn(settings.damaged);
      else if(Schedule.isClosed(calendar,plan.due))warn(t('Seçilen tarih çalışma takviminde kapalı.','This date is closed in the work calendar.'));
      if(plan.from&&plan.due>plan.from)warn(t('Teslim tarihi ileri alınıyor.','This moves the deadline later.'));
      if(plan.late)warn(t('Yeni tarih geçmişte.','The new date is in the past.'));
      if(plan.overLimit)warn(t('Yeni gündeki görev sayısı eşiği aşıyor.','The new day exceeds the threshold.')+' · '+threshold);
      if(plan.previous)warn(t('Önceki görev hâlâ açık.','Predecessor still open.')+' #'+plan.previous.id+' · '+dateText(plan.previous.due));
      if(plan.earlierDependents)warn(t('Daha erken teslim edilecek bağlı görev sayısı','Linked tasks due earlier')+' · '+plan.earlierDependents);
      if(!plan.tracked)warn(t('Geçmiş kapalı. Bu değişiklik geri alınamaz.','History is off. This change cannot be undone.'));
      if(plan.evicts)warn(t('En eski görev geçmişi kaydı silinecek.','The oldest task history entry will expire.'));
      const actions=element('div','','actions'),abort=cancel(),revise=button(labels.edit,form);
      const confirm=button(t('Tarihi onayla','Confirm date'),async()=>{
        const live=()=>modal.open&&body.contains(confirm)&&modal.contains(body)&&canEdit;
        if(!live()||confirm.disabled)return;
        confirm.disabled=revise.disabled=true;
        try{
          await save({apply(latest){
            if(!live())throw Error('stale');
            return plan.apply(latest);
          }});
          modal.close();
          refresh(t('Teslim tarihi güncellendi','Due date updated')+' · #'+row.id+' · '+dateText(plan.due));
          listTitle.focus();
        }catch(e){if(live()){showError(e);abort.focus()}}
      },'primary');
      confirm.id='loadConfirm';actions.append(abort,revise,confirm);
      body.append(actions);modal.scrollTop=0;abort.focus({preventScroll:true});
    }
    modal.replaceChildren(head,task,body,error);modal.showModal();form();
  }
  function render(current,day,allow=false,message=''){
    const stale=settings.render(current,day,allow)||modal.open;
    calendar=current?Schedule.read(current):null;
    if(stale)modal.close();
    state=current;canEdit=allow;
    if(!state){rows.replaceChildren();chart.replaceChildren();project.replaceChildren();data=null;return}
    if(today&&today!==day){start=null;filter='week';page=0}
    today=day;
    const choices=W.projects(state.tasks),selected=selection;
    project.replaceChildren(new Option(t('Tüm projeler','All projects'),'*'),new Option(labels.none,':'));
    for(const [key,name] of [...choices].sort((a,b)=>a[1].localeCompare(b[1],lang)))project.add(new Option(name,':'+key));
    selection=project.value=selected!==':'&&selected!=='*'&&!choices.has(selected.slice(1))?'*':selected;
    notice.textContent=stale?labels.stale:message;
    update();
  }
  return {render,title,threshold:()=>Number(limit.value),focus:()=>heading.focus()};
};
