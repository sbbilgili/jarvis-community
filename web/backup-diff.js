/* Pure presentation for the live backup dialog and its offline example. */
globalThis.JarvisBackupDiff=function(comparison,lang,independent,onSelection){
  'use strict';
  const tr=lang==='tr',t=(a,b)=>tr?a:b;
  const el=(tag,cls='',value='')=>{
    const node=document.createElement(tag);
    node.className=cls;node.textContent=value;return node;
  };
  const button=(name,action)=>{
    const b=el('button','',name);b.type='button';b.onclick=action;return b;
  };
  const status={
    all:t('Tümü','All'),choice:t('Sen seç','Choose'),add:t('Yeni','New'),same:t('Aynı','Identical'),
    keep:t('Atlanacak','Skipped'),conflict:t('Çakışma','Conflict')
  };
  const field={
    title:t('Başlık','Title'),done:t('Tamamlama','Completion'),project:t('Proje','Project'),
    due:t('Teslim','Due date'),started:t('Başlama','Started'),priority:t('Öncelik','Priority'),
    checklist:t('Alt görevler','Checklist'),
    requires:t('Önceki görev','Predecessor'),text:t('Not içeriği','Note content')
  };
  const reason={
    partial:t('Bağlantının yalnız bir ucu cihazda.','Only one endpoint exists on this device.'),
    connected:t('Aynı zincirde çakışan bir görev var.','Another task in this chain conflicts.'),
    different:t('Görev ayrıntıları farklı.','Task details differ.'),
    alarm:t('Kısmi yüklemede hatırlatıcılar atlanır.','Partial recovery skips reminders.'),
    duplicate:t('Dosyada aynı başlık birden fazla kez geçiyor.','Repeated title in this file.')
  };
  const rank={high:t('Yüksek','High'),normal:t('Normal','Normal'),low:t('Düşük','Low')};
  const stamp=at=>new Date(at).toLocaleString(tr?'tr-TR':'en-US');
  function describe(task){
    if(task.at!==undefined)return (task.at<=Date.now()?t('Süresi geçmiş','Overdue'):t('Hatırlatıcı','Reminder'))+' · '+stamp(task.at);
    const progress=task.done?t('Tamamlandı','Done'):task.started?t('Devam ediyor','In progress'):t('Açık görev','Open task');
    return [progress,task.project,task.due,task.checklist&&field.checklist+' '+task.checklist,task.priority!=='normal'&&rank[task.priority],
      task.hasText&&t('Not var','Has note'),task.requires&&t('Önce ','After ')+task.requires].filter(Boolean).join(' · ');
  }
  const choices=onSelection?comparison.optionalCount:0;
  const result=row=>choices&&row.similar?'choice':row.status;
  const picked=new Set(),summary=el('div','diff-summary');
  const precise=new Intl.DateTimeFormat(tr?'tr-TR':'en-US',{
    year:'numeric',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit',
    second:'2-digit',fractionalSecondDigits:3,timeZoneName:'shortOffset'
  });
  function countPicked(){
    summary.textContent=t('Seçilen hatırlatıcı','Selected reminders')+' · '+picked.size+' / '+choices;
  }
  function choiceView(item,row){
    const pair=el('div','diff-pair'),{similar,after}=row;
    const device=similar.others?t('Cihazdan örnek','On device, example')+' (+'+similar.others+')':t('Cihazda','On device');
    for(const [label,data] of [[device,similar],[t('Yedekte','In backup'),after]]){
      const cell=el('div','diff-cell');
      cell.append(el('strong','',label),el('span','',data.title),el('span','',precise.format(data.at)));
      pair.append(cell);
    }
    const label=el('label','diff-pick'),input=el('input','diff-check');
    const caption=t('Bu hatırlatıcıyı da ekle','Add this reminder too');
    input.type='checkbox';input.checked=picked.has(row);
    input.setAttribute('aria-label',caption+' · '+after.title+' · '+precise.format(after.at));
    input.onchange=()=>{
      if(!list.contains(item))return;
      if(input.checked)picked.add(row);else picked.delete(row);
      countPicked();onSelection([...picked]);
    };
    label.append(input,el('span','',caption));
    item.append(pair);
    if(similar.at===after.at&&similar.title===after.title){
      item.append(el('span','diff-reason',t('Aynı saatte ek bir kopya.','Extra copy at the same time.')));
    }
    if(after.at<=Date.now())item.append(el('span','diff-reason',t('Süresi geçmiş','Overdue')));
    item.append(label);
  }
  function rowView(row){
    const {before,after,changes}=row,key=result(row);
    const item=el('li','diff-row');
    item.dataset.result=key;
    const top=el('div','diff-top');
    top.append(el('strong','',after.title),el('span','diff-badge',status[key]));
    item.append(top);
    if(key==='choice')choiceView(item,row);
    else if(before&&changes.length){
      const pair=el('div','diff-pair');
      for(const [label,data] of [[t('Cihazda','On device'),before],[t('Yedekte','In backup'),after]]){
        const cell=el('div','diff-cell');
        cell.append(el('strong','',label),el('span','',(changes.includes('title')?data.title+' · ':'')+describe(data)));
        pair.append(cell);
      }
      item.append(pair,el('span','diff-change',t('Farklı alanlar · ','Changed fields · ')+changes.map(k=>field[k]).join(', ')));
    }else item.append(el('span','diff-detail',describe(after)));
    if(row.reason)item.append(el('span','diff-reason',reason[row.reason]));
    return item;
  }
  const root=el('div','backup-diff');
  const {counts,rows}=comparison;
  const meta=el('div','backup-meta','v'+comparison.version+' · '+stamp(comparison.createdAt));
  root.append(meta);
  if(counts.conflict){
    const warning=independent?
      t('Yalnızca aşağıdaki yeni görevler, alt görevleri ve notları eklenecek. Çakışan zincirler ve tüm hatırlatıcılar atlanacak.',
        'Only the new tasks below with their checklists and notes will be added. Conflicting chains and all reminders will be skipped.'):
      t('Tam yükleme durduruldu. Çakışan zincirler korunur. Kısmi yükleme yalnızca bağımsız yeni görevleri, alt görevlerini ve notlarını ekler. Hatırlatıcılar atlanır.',
        'Full import blocked. Conflicting chains stay intact. Partial recovery adds only independent new tasks with checklists and notes. Reminders are skipped.');
    root.append(el('div','diff-warning',warning));
  }
  if(!rows.length)return root;
  if(choices){
    countPicked();
    root.append(el('div','diff-warning',
      t('Benzer başlıklar bulundu. Cihazdaki saatler korunur. Onayla birlikte tüm yeni kayıtlar ve yalnızca işaretlediğin benzer hatırlatıcılar eklenir. Filtreler seçimleri değiştirmez.',
        'Similar titles found. Device times stay unchanged. Confirmation adds all new items and only the matching reminders you select. Filters keep your choices.')),summary);
  }else if(!counts.conflict&&counts.add)root.append(el('div','diff-detail',
    t('Filtreler yalnızca görünümü değiştirir. Onay tüm yeni kayıtları ekler.',
      'Filters only change this view. Confirmation adds all new items.')));
  const controls=el('div','diff-filters'),tabs=new Map(),list=el('ul','backup-rows');
  const range=el('span','diff-range'),pager=el('div','diff-pager');
  const pageSize=20;
  let offset=0,selection=[];
  const prev=button(t('Önceki','Previous'),()=>page(offset-pageSize,true));
  const next=button(t('Sonraki','Next'),()=>page(offset+pageSize,true));
  range.setAttribute('role','status');
  list.tabIndex=0;list.setAttribute('aria-label',t('Yedek karşılaştırması','Backup comparison'));
  pager.append(prev,range,next);
  function page(start,focus){
    offset=start;
    const group=selection.slice(start,start+pageSize);
    list.replaceChildren(...group.map(rowView));list.scrollTop=0;
    pager.hidden=selection.length<=pageSize;prev.disabled=start===0;next.disabled=start+pageSize>=selection.length;
    range.textContent=(start+1)+'–'+(start+group.length)+' / '+selection.length;
    if(focus)list.focus();
  }
  function filter(key){
    for(const [name,b] of tabs)b.setAttribute('aria-pressed',String(name===key));
    selection=key==='all'?rows:rows.filter(row=>result(row)===key);
    page(0,false);
  }
  if(!independent){
    for(const key of ['all','choice','conflict','add','keep','same']){
      const count=key==='all'?rows.length:key==='choice'?choices:key==='add'?counts.add-choices:counts[key];
      if(!count)continue;
      const tab=button(status[key]+' · '+count,()=>filter(key));
      tab.dataset.filter=key;tabs.set(key,tab);controls.append(tab);
    }
    root.append(controls);
  }
  root.append(list,pager);
  filter(independent?'add':counts.conflict?'conflict':choices?'choice':'all');
  return root;
};
