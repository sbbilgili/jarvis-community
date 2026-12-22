/* Work task planning. The command list owns IDs, revision and completion. */
(function(root,build){
  if(typeof module==='object'&&module.exports)module.exports=build(require('./commands.js'),require('./task-history.js'));
  else root.JarvisWork=build(root.JarvisCommands,root.JarvisTaskHistory);
})(globalThis,(C,H)=>{
  'use strict';
  const columns=Object.freeze(['todo','doing','done']);
  const status=t=>t.done?'done':t.work?.started?'doing':'todo';
  function day(now=new Date()){
    const pad=n=>String(n).padStart(2,'0');
    return [now.getFullYear(),pad(now.getMonth()+1),pad(now.getDate())].join('-');
  }
  function timing(task,today){
    const due=task.work?.due;
    if(task.done||!due)return '';
    return due<today?'late':due===today?'today':'later';
  }
  function projects(tasks){
    const result=new Map();
    for(const t of tasks){
      const name=t.work?.project,key=C.titleKey(name||'');
      if(name&&!result.has(key))result.set(key,name);
    }
    return result;
  }
  function board(state,{project=null,when='all',today=day()}={}){
    if(!C.valid(state)||!C.validDate(today)||!['all','late','today','open','remaining'].includes(when))throw Error('invalid');
    const counts={all:0,open:0,late:0,today:0};
    const lanes={todo:[],doing:[],done:[]};
    // Pending steps can belong to completed tasks as well as open ones.
    const pending=new Set();
    if(when==='remaining'){
      counts.remaining=0;
      for(const list of state.workChecklists||[]){
        if(list.items.some(step=>!step.done))pending.add(list.id);
      }
    }
    for(const task of state.tasks){
      if(project!==null&&C.titleKey(task.work?.project||'')!==project)continue;
      const key=timing(task,today);
      counts.all++;
      if(!task.done)counts.open++;
      if(key==='late'||key==='today')counts[key]++;
      if(pending.has(task.id))counts.remaining++;
      if(when==='all'||(when==='open'&&!task.done)||when===key||pending.has(task.id))lanes[status(task)].push(task);
    }
    for(const lane of Object.values(lanes))lane.sort((a,b)=>{
      const x=a.work?.due||'~',y=b.work?.due||'~';
      return x===y?a.id-b.id:x<y?-1:1;
    });
    return {counts,lanes};
  }
  function plan(state,input){
    if(!C.valid(state)||!input||!columns.includes(input.status))throw Error('invalid');
    const adding=input.id===undefined;
    const old=adding?null:state.tasks.find(t=>t.id===input.id);
    if(!adding&&!old)throw Error('stale');
    const command=adding?{kind:'add',title:input.title}:{kind:'rename',title:input.title,id:old.id};
    const draft=C.preview(state,command);
    if(draft.kind!=='draft'&&draft.code!=='same')throw Error(draft.code);
    const title=draft.title??old.title;
    const project=typeof input.project==='string'?input.project.trim():null;
    const done=input.status==='done';
    const work={project,due:input.due,started:done?!!old?.work?.started:input.status==='doing'};
    if(!C.validWork(work))throw Error('details');
    work.project=projects(state.tasks).get(C.titleKey(project))??project;
    if(old&&title===old.title&&input.status===status(old)&&
       work.project===(old.work?.project||'')&&work.due===(old.work?.due||''))throw Error('same');
    const item=Object.freeze({...old,id:old?.id??state.nextId,title,done,work:Object.freeze(work)});
    const base=JSON.stringify(state);
    return Object.freeze({item,apply(latest){
      if(!C.valid(latest)||JSON.stringify(latest)!==base)throw Error('stale');
      const next={...latest,revision:latest.revision+1,nextId:latest.nextId+Number(adding),
        tasks:adding?[...latest.tasks,item]:latest.tasks.map(t=>t.id===item.id?item:t)};
      if(!C.valid(next))throw Error('invalid');
      return H.record(latest,next,item.id,'board');
    }});
  }
  function remove(state,id){
    const draft=C.preview(state,{kind:'remove',id});
    if(draft.kind!=='draft')throw Error(draft.code==='linked'?'linked':'stale');
    const base=JSON.stringify(state);
    const current=latest=>JSON.stringify(latest)===base;
    return Object.freeze({current,apply(latest){
      if(!current(latest))throw Error('stale');
      const result=H.command(latest,draft,'board');
      if(result.kind!=='saved')throw Error(result.code);
      return result.state;
    }});
  }
  return Object.freeze({columns,status,day,timing,projects,board,plan,remove});
});
