/* A read-only view of the live Work list. The board owns filtering and edits. */
globalThis.JarvisReportPanel=function(options){
  'use strict';
  const {host,lang,demo,read,editable,canExport,go,element,button,t,dateText,labels}=options;
  const R=globalThis.JarvisProjectReport,W=globalThis.JarvisWork;
  const title=t('Proje raporu','Project report');
  const notice=element('p','','notice');
  notice.setAttribute('role','status');
  const banner=element('div','','heading report-heading');
  const intro=element('div'),actions=element('div','','board-actions');
  const heading=element('h1',title);
  heading.tabIndex=-1;
  const stamp=element('span','','badge');
  intro.append(stamp,heading);
  const back=button(t('← İş paneli','← Work board'),()=>go());
  back.id='reportBack';
  const download=button(t('CSV indir','Download CSV'),review,'primary');
  download.id='reportCsv';
  download.setAttribute('aria-haspopup','dialog');
  actions.append(back);
  if(canExport())actions.append(download);
  banner.append(intro,actions);
  const hint=element('p',t('Bu çalışma alanı · İlerleme, tamamlanan görev sayısının toplam görev sayısına oranıdır.',
    'Current workspace · Progress is the share of tasks completed. Each task counts equally.'),'hint');
  if(editable&&!canExport())hint.textContent+=' '+t('CSV indirme kapalı. Ana ekrandaki Modül izinlerini kontrol et.',
    'CSV download is off. Check Module permissions on the home page.');
  const content=element('div');
  const modal=element('dialog');
  modal.id='reportExport';
  modal.setAttribute('aria-labelledby','reportExportTitle');
  modal.onclose=()=>{if(!modal.open)modal.replaceChildren()};
  host.replaceChildren(banner,hint,notice,content,modal);
  let current=null;

  function ring(totals){
    const wrap=element('div','','report-ring'),ns='http://www.w3.org/2000/svg';
    const svg=document.createElementNS(ns,'svg');
    svg.setAttribute('aria-hidden','true');svg.setAttribute('viewBox','0 0 120 120');
    let offset=0;
    for(const key of ['done','doing','todo']){
      const portion=100*totals[key]/totals.total;
      if(!portion)continue;
      const arc=document.createElementNS(ns,'circle');
      const attrs={cx:60,cy:60,r:51,fill:'none',class:'arc-'+key,'stroke-width':10,
        pathLength:100,'stroke-dasharray':portion+' '+(100-portion),'stroke-dashoffset':-offset};
      for(const [name,value] of Object.entries(attrs))arc.setAttribute(name,String(value));
      svg.append(arc);offset+=portion;
    }
    const caption=element('div');
    const rate=element('strong',R.percentage(totals,lang));
    rate.id='overallProgress';
    caption.append(rate,element('span',t('İlerleme','Progress')));
    wrap.append(svg,caption);return wrap;
  }
  function overview(report){
    const total=report.summary;
    const hero=element('div','','report-hero'),summary=element('div','','report-summary');
    const breakdown=element('div'),list=element('ul','','report-legend');
    breakdown.append(element('h2',t('Genel ilerleme','Overall progress')));
    for(const key of ['done','doing','todo']){
      const line=element('li',labels[key],'key-'+key);
      line.append(element('strong',total[key]));
      list.append(line);
    }
    breakdown.append(list);
    summary.append(ring(total),breakdown);
    const deadlines=element('div','','report-deadlines');
    deadlines.append(element('h2',t('Açık görevler','Open tasks')));
    const shortcuts=element('div','','report-shortcuts');
    for(const key of ['open','late','today']){
      const b=button('',()=>go(null,key));
      b.dataset.jump=key;
      b.append(element('span',key==='open'?t('Tümü','All'):labels[key]),element('strong',total[key]));
      b.setAttribute('aria-label',t('Açık görevler','Open tasks')+' · '+b.firstChild.textContent+' · '+total[key]);
      b.disabled=!total[key];shortcuts.append(b);
    }
    const footer=t('İleri tarihli','Future')+' '+total.later+'  ·  '+t('Tarihsiz','Undated')+' '+total.undated;
    deadlines.append(shortcuts,element('p',footer,'report-note'));
    hero.append(summary,deadlines);
    return hero;
  }
  function stepProgress(row,key){
    const s=row.steps,overall=key===null;
    const scope=overall?t('Tüm projeler','All projects'):row.name||labels.none;
    const box=element('div','',overall?'step-overview':'project-steps');
    if(!s.total){
      box.append(element('span',t('Alt görev yok','No subtasks'),'no-steps'));
      return box;
    }
    const meter=element('div','','step-meter'),top=element('div','','step-caption');
    const label=t('Alt görevler','Subtasks');
    const rate=element('strong',R.percentage(s,lang),'step-rate');
    top.append(element(overall?'h2':'span',label),rate);
    const progress=element('progress');
    progress.max=s.total;progress.value=s.done;
    progress.setAttribute('aria-label',scope+' · '+label);
    progress.setAttribute('aria-valuetext',s.done+' / '+s.total);
    const fraction=s.done+' / '+s.total+t(' adım tamamlandı',' steps complete');
    const detail=element('p',fraction+' · '+t('Kalan ','Left ')+s.remaining,'step-fraction');
    meter.append(top,progress,detail);box.append(meter);
    const extra=element('div','','step-details');
    if(overall)extra.append(element('p',t('Her adım eşit ağırlıktadır. Ana görevlerin oranı ayrı hesaplanır.',
      'Each step counts equally. Task progress is calculated separately.')));
    if(s.closedPending){
      const note=t('Tamamlandı olarak işaretli '+s.closedPending+' görevde açık adım var.',
        s.closedPending+(s.closedPending===1?' completed task has':' completed tasks have')+' unfinished steps.');
      extra.append(element('p',note,'step-caution'));
    }
    if(s.remaining){
      const link=button(t('Adımı kalan görevler','Tasks with steps left')+' · '+s.pendingTasks,()=>go(key,'remaining'));
      link.dataset.jump='remaining';
      link.setAttribute('aria-label',link.textContent+' · '+scope);
      extra.append(link);
    }
    if(extra.childElementCount)box.append(extra);
    return box;
  }
  function project(row,showSteps){
    const title=row.name||labels.none;
    const box=element('div','','project-card');
    const caption=element('div','','project-caption');
    caption.append(element('span',row.name?labels.project:t('Grup','Group'),'report-type'));
    const rate=element('strong',R.percentage(row,lang),'project-rate');
    caption.append(rate);
    const name=element('h3',title);
    const progress=element('progress');
    progress.max=row.total;progress.value=row.done;
    progress.setAttribute('aria-label',title+' · '+labels.done);
    progress.setAttribute('aria-valuetext',row.done+' / '+row.total);
    const detail=element('p',row.done+' / '+row.total+' '+t('görev tamamlandı','tasks completed'),'report-fraction');
    const counts=element('div','','project-counts');
    for(const key of ['todo','doing','done']){
      const item=element('span',labels[key]);
      item.append(element('strong',row[key]));counts.append(item);
    }
    const due=!row.open?t('Tüm görevler tamamlandı','All tasks completed'):row.earliest?
      t('En yakın teslim','Earliest open deadline')+' · '+dateText(row.earliest):t('Teslim tarihi yok','No due date');
    const deadline=element('p',due,'report-note');
    const links=element('div','','project-links');
    for(const key of ['late','today','all']){
      if(key!=='all'&&!row[key])continue;
      const text=key==='all'?t('Görevleri aç','View tasks'):labels[key]+' · '+row[key];
      const link=button(text,()=>go(row.key,key));
      link.dataset.jump=key;
      link.setAttribute('aria-label',text+' · '+title);
      links.append(link);
    }
    box.append(caption,name,progress,detail,counts,deadline);
    if(showSteps)box.append(stepProgress(row,row.key));
    box.append(links);
    return box;
  }

  function render(state,day,focus=false){
    if(modal.open)modal.close();
    current=null;content.replaceChildren();notice.textContent='';
    download.disabled=true;
    if(!state)return;
    current=R.buildWithSteps(state,day);
    const tag=demo?t('DENEME','DEMO'):editable?t('İŞ','WORK'):t('İŞ · SALT OKUNUR','WORK · READ ONLY');
    stamp.textContent=tag+'  /  '+dateText(day);
    if(current.summary.total){
      const rowTitle=element('h2',t('Projelere göre','By project'),'report-projects');
      rowTitle.append(element('span',current.projectCount+t(' proje',current.projectCount===1?' project':' projects')+' · '+current.summary.total+t(' görev',current.summary.total===1?' task':' tasks')));
      const grid=element('div','','project-grid');
      const showSteps=current.summary.steps.total>0;
      for(const row of current.rows)grid.append(project(row,showSteps));
      content.append(overview(current));
      if(showSteps)content.append(stepProgress(current.summary,null));
      content.append(rowTitle,grid);
      download.disabled=false;
    }else{
      content.append(element('p',t('Henüz İş görevi yok. Rapor için İş panelinden bir görev ekle.',
        'No Work tasks yet. Add a task on the Work board to see progress.'),'empty'));
    }
    if(focus)heading.focus();
  }
  function review(){
    if(!canExport()||!current||!current.rows.length||modal.open)return;
    const snapshot=current;
    const h=element('h2',t('Raporu indir','Download report'));
    h.id='reportExportTitle';
    const note=element('p',t('CSV dosyası proje adlarını, görev sayılarını, ilerlemeyi ve en erken açık teslim tarihlerini içerir. Görev başlıkları, geçmiş ve hatırlatıcılar dışarıda kalır.',
      'The CSV includes project names, task counts, progress and earliest open deadlines. Task titles, history and reminders are excluded.'));
    const count=element('p',dateText(snapshot.day)+' · '+snapshot.rows.length+t(' satır',snapshot.rows.length===1?' row':' rows'),'hint');
    const option=element('label','','report-step-option'),include=element('input');
    include.type='checkbox';include.id='includeStepCounts';
    option.append(include,element('span',t('Alt görev sayılarını ve ilerlemesini ekle. Başlıklar paylaşılmaz.',
      'Include subtask counts and progress. Step titles stay private.')));
    const buttons=element('div','','actions');
    const cancel=button(labels.cancel,()=>modal.close());
    const confirm=button(t('İndirmeyi onayla','Confirm download'),()=>{
      if(!modal.open||current!==snapshot||!modal.contains(confirm))return;
      try{
        if(!canExport())throw Error('disabled');
        const state=read(),day=W.day();
        if(JSON.stringify(R.buildWithSteps(state,day))!==JSON.stringify(snapshot)){
          modal.close();render(state,day,true);
          notice.textContent=t('Rapor değişti. İndirmeden önce tekrar incele.','Report changed. Review it before downloading.');
          return;
        }
        const includeSteps=modal.contains(include)&&include.checked;
        const url=URL.createObjectURL(new Blob([R.csv(snapshot,lang,{includeSteps})],{type:'text/csv;charset=utf-8'}));
        const a=element('a');
        a.href=url;
        a.download='Jarvis-Community-'+(demo?'Demo-':'')+'Report-'+(options.space?options.space.id.slice(0,8)+'-':'')+day+'.csv';
        a.hidden=true;modal.append(a);
        try{a.click()}finally{a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)}
        modal.close();notice.textContent=t('CSV indirme başlatıldı.','CSV download started.');
      }catch{
        modal.close();notice.textContent=t('Rapor indirilemedi. Sayfayı yenileyip tekrar dene.','Download failed. Reload and try again.');
      }
    },'primary');
    confirm.id='reportConfirm';
    buttons.append(cancel,confirm);
    modal.replaceChildren(h,note,count);
    if(snapshot.summary.steps.total)modal.append(option);
    modal.append(buttons);
    modal.showModal();cancel.focus();
  }
  return {render,title};
};
