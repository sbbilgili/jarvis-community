/* Derived Work totals. No task titles, change records, reminders or storage in the output. */
(function(root,build){
  if(typeof module==='object'&&module.exports)module.exports=build(require('./commands.js'),require('./work.js'));
  else root.JarvisProjectReport=build(root.JarvisCommands,root.JarvisWork);
})(globalThis,(C,W)=>{
  'use strict';
  function counts(){
    return {total:0,open:0,todo:0,doing:0,done:0,late:0,today:0,later:0,undated:0,earliest:''};
  }
  function include(row,status,timing,due){
    row.total++;
    row[status]++;
    if(status==='done')return;
    row.open++;
    row[timing||'undated']++;
    if(due&&(!row.earliest||due<row.earliest))row.earliest=due;
  }
  function build(state,day=W.day()){
    if(!C.valid(state)||!C.validDate(day))throw Error('invalid');
    const groups=new Map(),total=counts();
    for(const task of state.tasks){
      const name=task.work?.project||'',key=C.titleKey(name);
      if(!groups.has(key))groups.set(key,{key,name,...counts()});
      const status=W.status(task),timing=W.timing(task,day),due=task.work?.due;
      include(groups.get(key),status,timing,due);
      include(total,status,timing,due);
    }
    // Prioritize overdue work, then today's work and the earliest open deadline.
    const rows=Array.from(groups.values()).sort((a,b)=>b.late-a.late||b.today-a.today||
      (a.earliest||'~').localeCompare(b.earliest||'~')||b.open-a.open||a.key.localeCompare(b.key,'tr'));
    return {day,summary:total,rows,projectCount:groups.size-Number(groups.has(''))};
  }
  function percentage(row,lang='tr'){
    if(!row.total)return '—';
    const ratio=row.done/row.total;
    const fmt=new Intl.NumberFormat(lang==='en'?'en-US':'tr-TR',{style:'percent',maximumFractionDigits:1});
    if(ratio>0&&ratio<0.001)return '<'+fmt.format(0.001);
    if(ratio<1&&ratio>0.999)return '>'+fmt.format(0.999);
    return fmt.format(ratio);
  }
  function csv(report,lang='tr'){
    if(lang!=='tr'&&lang!=='en')throw Error('language');
    const tr=lang==='tr',sep=tr?';':',';
    const header=tr?
      ['Rapor tarihi','Grup','Proje','Toplam','Bekliyor','Devam ediyor','Tamamlandı','İlerleme (%)','Açık','Geciken','Bugün','İleri tarihli','Tarihsiz','En erken açık teslim']:
      ['Report date','Group','Project','Total','To do','In progress','Done','Progress (%)','Open','Overdue','Today','Future','Undated','Earliest open due date'];
    // Quote every cell. Prefix formula-like project names even behind invisible characters.
    function cell(value){
      const raw=String(value);
      const start=raw.normalize('NFKC').replace(/^[\s\p{C}\p{M}]+/u,'');
      const prefix=/^[=+@-]/.test(start)?"'":'';
      return '"'+prefix+raw.replace(/"/g,'""')+'"';
    }
    const number=new Intl.NumberFormat(tr?'tr-TR':'en-US',{maximumFractionDigits:4,useGrouping:false});
    const lines=[header];
    for(const row of report.rows){
      const type=row.key?(tr?'Proje':'Project'):(tr?'Projesiz':'Unassigned');
      lines.push([report.day,type,row.name,row.total,row.todo,row.doing,row.done,
        number.format(100*row.done/row.total),row.open,row.late,row.today,row.later,row.undated,row.earliest]);
    }
    return '\uFEFF'+lines.map(row=>row.map(cell).join(sep)).join('\r\n')+'\r\n';
  }
  return Object.freeze({build,percentage,csv});
});
