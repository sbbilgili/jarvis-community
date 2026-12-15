// View state belongs to the open panel. Delivery and edits are handled separately.
globalThis.JarvisReminderList=function(get){
  'use strict';
  const list=get('reminders'),bar=get('alarmFilters'),empty=get('alarmEmpty');
  const ids=['alarmAll','alarmDue','alarmUpcoming'];
  const filters=ids.map(id=>get(id));
  const hint=get('alarmGuide');
  let rows=[],due=0,selected=0,english=false;
  const lifetime=12000;
  let timer=null,shown=null;

  function clearGuide(){
    if(timer===null)return false;
    clearTimeout(timer.id);
    timer=null;
    if(shown)delete filters[shown.index].dataset.guide;
    for(const button of bar.querySelectorAll('[data-guide]'))delete button.dataset.guide;
    shown=null;hint.textContent='';
    return true;
  }
  function notice(text,ms){
    hint.textContent=text;
    // A cancelled timer's numeric ID can be reused for a later guide.
    const ticket={};
    timer=ticket;
    ticket.id=setTimeout(()=>{if(timer===ticket)clearGuide()},ms);
  }
  // A normalized, typed request can only point at one of our own controls.
  function guide(key,isCurrent){
    const prefix=/^(?:vazgec(?:, *| )(?:sadece|yalnizca)|(?:cancel|never mind)(?:, *| )(?:just|only))\b */.exec(key);
    const only=!!prefix;
    if(only)key=key.slice(prefix[0].length);
    const tr=/^(tumu|zamani gelen|yaklasan)(?: hatirlaticilarin)? dugmesini goster$/.exec(key);
    const en=/^show (?:the )?(all|due|upcoming)(?: reminders)? button$/.exec(key);
    if(!only&&!tr&&!en)return false;
    const index=tr?['tumu','zamani gelen','yaklasan'].indexOf(tr[1]):['all','due','upcoming'].indexOf(en?.[1]);
    if(only){
      const live=shown&&isCurrent?.()&&currentTarget(shown)&&matchesView(selected);
      if(!live||index<0||!available(index)){
        clearGuide();
        notice(english?'No selection. Show one available filter again.':
          'Seçim yapılmadı. Görünen tek bir düğmeyi yeniden göster.',5000);
        return true;
      }
      if(shown.only&&shown.index===index)return true;
    }
    clearGuide();
    const button=filters[index];
    let text=english?'Reminder filter unavailable.':'Hatırlatıcı filtresi görünmüyor.';
    if(!bar.hidden&&!button.hidden&&!button.disabled&&!button.closest?.('[hidden]')&&button.isConnected!==false){
      shown={index,label:button.textContent,start:Date.now(),only};
      button.dataset.guide='true';
      text=english?['All shows every reminder.','Due shows reminders whose time has arrived.',
        'Upcoming shows reminders scheduled for later.'][index]:
        ['Tümü bütün hatırlatıcıları gösterir.','Zamanı gelen, süresi dolan hatırlatıcıları gösterir.',
          'Yaklaşan, zamanı henüz gelmemiş hatırlatıcıları gösterir.'][index];
    }
    if(shown?.only)text+=english?' Guide only. To select, start a new guide.':
      ' Yalnızca gösteriliyor. Seçmek için düğmeye bas veya yeniden göster.';
    else if(shown)text+=english?' Type “Apply now” within 12 seconds.':' 12 saniye içinde “Şimdi uygula” yaz.';
    notice(text+(english?' Esc to dismiss.':' Esc ile kapat.'),lifetime);
    return true;
  }

  function visible(isDue){
    return selected===0||(selected===1?isDue:!isDue);
  }
  function size(i){return i===0?rows.length:i===1?due:rows.length-due}
  function caption(i){
    const labels=english?['All','Due','Upcoming']:['Tümü','Zamanı gelen','Yaklaşan'];
    return labels[i]+' ('+size(i)+')';
  }
  function counts(){
    filters.forEach((button,i)=>{
      const text=caption(i);
      if(button.textContent!==text)button.textContent=text;
      button.setAttribute('aria-pressed',String(i===selected));
    });
    empty.hidden=!rows.length||size(selected)>0;
    if(!empty.hidden)empty.textContent=selected===1?
      (english?'No reminders due.':'Zamanı gelen hatırlatıcı yok.'):
      (english?'No upcoming reminders.':'Yaklaşan hatırlatıcı yok.');
  }
  function select(i){
    if(i===selected)return;
    selected=i;
    rows.forEach(({row},index)=>{row.hidden=!visible(index<due)});
    list.scrollTop=0;
    counts();
  }
  filters.forEach((button,i)=>{button.onclick=()=>{clearGuide();select(i)}});

  function matchesView(i){
    if(selected!==i||empty.hidden!==(size(i)>0)||list.children.length!==rows.length)return false;
    return filters.every((button,n)=>button.getAttribute('aria-pressed')===String(i===n))&&
      rows.every(({row},n)=>list.children[n]===row&&row.hidden===!visible(n<due));
  }
  function available(index){
    const button=filters[index],id=ids[index];
    if(document.hidden||bar.hidden)return false;
    if(get('alarmFilters')!==bar||get('reminders')!==list||bar.children[index]!==button)return false;
    if(button.id!==id||get(id)!==button||document.querySelectorAll('#'+id).length!==1)return false;
    const blocked='[hidden],[inert],[aria-hidden="true"]';
    if(!list.isConnected||!button.isConnected||list.closest(blocked)||button.closest(blocked))return false;
    if(button.disabled||button.getAttribute('aria-disabled')==='true')return false;
    if(!button.checkVisibility?.({visibilityProperty:true,opacityProperty:true}))return false;
    return button.getAttribute('aria-controls')==='reminders'&&button.textContent===caption(index);
  }
  function currentTarget({index,label,start}){
    const age=Date.now()-start;
    return age>=0&&age<lifetime&&available(index)&&filters[index].textContent===label&&
      filters[index].dataset.guide==='true'&&bar.querySelectorAll('[data-guide]').length===1;
  }
  // Only an explicit form submission may consume the reference, even on failure.
  // Reuse the local view change, never dispatch a click or a task confirmation.
  function applyGuide(key,allowed){
    if(!['simdi uygula','uygula','apply now','apply'].includes(key))return false;
    const target=shown;
    // A correction is not an application request. Ignore even a late Apply
    // without touching an unrelated pending draft or the new explanation.
    if(target?.only)return true;
    const valid=target&&allowed()&&currentTarget(target)&&matchesView(selected);
    clearGuide();
    if(valid){
      const previous=selected,scroll=list.scrollTop;
      select(target.index);
      if(matchesView(target.index)){
        notice((english?'Selected · ':'Seçili · ')+caption(selected),5000);
        return true;
      }
      select(previous);
      list.scrollTop=scroll;
    }
    notice(english?'No change. Check the panel and show the filter again.':
      'Filtre değişmedi. Paneli kontrol edip düğmeyi yeniden göster.',5000);
    return true;
  }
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
  return {render,changed,update,focus,guide,applyGuide,clearGuide};
};
