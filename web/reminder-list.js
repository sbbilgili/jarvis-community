// View state belongs to the open panel. Delivery and edits are handled separately.
globalThis.JarvisReminderList=function(get){
  'use strict';
  const list=get('reminders'),bar=get('alarmFilters'),empty=get('alarmEmpty');
  const filters=[get('alarmAll'),get('alarmDue'),get('alarmUpcoming')];
  const hint=get('alarmGuide');
  let rows=[],due=0,selected=0,english=false;
  let timer=null;

  function clearGuide(){
    if(timer===null)return false;
    clearTimeout(timer);
    timer=null;
    for(const button of filters)delete button.dataset.guide;
    hint.textContent='';
    return true;
  }
  // A normalized, typed request can only point at one of our own controls.
  function guide(key){
    const tr=/^(tumu|zamani gelen|yaklasan)(?: hatirlaticilarin)? dugmesini goster$/.exec(key);
    const en=/^show (?:the )?(all|due|upcoming)(?: reminders)? button$/.exec(key);
    if(!tr&&!en)return false;
    clearGuide();
    const index=tr?['tumu','zamani gelen','yaklasan'].indexOf(tr[1]):['all','due','upcoming'].indexOf(en[1]);
    const button=filters[index];
    let text=english?'Reminder filter unavailable.':'Hatırlatıcı filtresi görünmüyor.';
    if(!bar.hidden&&!button.hidden&&!button.disabled&&!button.closest?.('[hidden]')&&button.isConnected!==false){
      button.dataset.guide='true';
      text=english?['All shows every reminder.','Due shows reminders whose time has arrived.',
        'Upcoming shows reminders scheduled for later.'][index]:
        ['Tümü bütün hatırlatıcıları gösterir.','Zamanı gelen, süresi dolan hatırlatıcıları gösterir.',
          'Yaklaşan, zamanı henüz gelmemiş hatırlatıcıları gösterir.'][index];
    }
    hint.textContent=text+(english?' Esc to dismiss.':' Esc ile kapat.');
    const id=setTimeout(()=>{if(timer===id)clearGuide()},12000);
    timer=id;
    return true;
  }

  function visible(isDue){
    return selected===0||(selected===1?isDue:!isDue);
  }
  function counts(){
    const labels=english?['All','Due','Upcoming']:['Tümü','Zamanı gelen','Yaklaşan'];
    const sizes=[rows.length,due,rows.length-due];
    filters.forEach((button,i)=>{
      const text=labels[i]+' ('+sizes[i]+')';
      if(button.textContent!==text)button.textContent=text;
      button.setAttribute('aria-pressed',String(i===selected));
    });
    empty.hidden=!rows.length||sizes[selected]>0;
    if(!empty.hidden)empty.textContent=selected===1?
      (english?'No reminders due.':'Zamanı gelen hatırlatıcı yok.'):
      (english?'No upcoming reminders.':'Yaklaşan hatırlatıcı yok.');
  }
  filters.forEach((button,i)=>{
    button.onclick=()=>{
      clearGuide();
      if(i===selected)return;
      selected=i;
      rows.forEach(({row},index)=>{row.hidden=!visible(index<due)});
      list.scrollTop=0;
      counts();
    };
  });
  function paint(entry,isDue){
    const {row,stamp,date}=entry;
    const moveFocus=row.contains(document.activeElement)&&!visible(isDue);
    row.className=isDue?'row due':'row';
    stamp.textContent=isDue?(english?'Reminder due · ':'Hatırlatma zamanı · ')+date:date;
    row.hidden=!visible(isDue);
    if(moveFocus)filters[selected].focus();
  }
  function render(reminders,now,lang,makeRow){
    clearGuide();
    english=lang==='en';
    const filterFocused=filters.includes(document.activeElement);
    bar.hidden=!reminders.length;
    list.replaceChildren();
    due=0;
    if(bar.hidden){
      rows=[];selected=0;empty.hidden=true;
      if(filterFocused)get('reminderTitle').focus();
      return;
    }
    const format=new Intl.DateTimeFormat(english?'en-US':'tr-TR',{
      day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',second:'2-digit'
    });
    rows=[...reminders].sort((a,b)=>a.at-b.at||a.id-b.id).map(r=>{
      const entry={...makeRow(r),at:r.at,date:format.format(r.at)};
      const isDue=r.at<=now;
      if(isDue)due++;
      paint(entry,isDue);
      list.append(entry.row);
      return entry;
    });
    counts();
  }
  // Due items are a prefix of the sorted list. Check both sides for a clock correction.
  function changed(now){
    return rows[due]?.at<=now||rows[due-1]?.at>now;
  }
  function update(now){
    const before=due;
    while(rows[due]?.at<=now)paint(rows[due++],true);
    while(rows[due-1]?.at>now)paint(rows[--due],false);
    if(before!==due)counts();
  }
  function focus(id){
    const target=get(id);
    if(target&&!target.closest?.('[hidden]'))target.focus();
    else if(target&&!bar.hidden)filters[selected].focus();
    else get('addReminder').focus();
  }
  return {render,changed,update,focus,guide,clearGuide};
};
