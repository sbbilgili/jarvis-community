const {test}=require('node:test');
const a=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs');
const W=require('../web/work.js'),C=require('../web/commands.js');
const source=fs.readFileSync(require.resolve('../web/work-panel.js'),'utf8');

// Keep the actual board, editor and plans. Stub unrelated widgets and layout.
class Element{
  children=[];dataset={};
  append(...items){this.children.push(...items)}
  add(item){this.append(item)}
  replaceChildren(...items){this.children=items}
  get lastChild(){return this.children.at(-1)}
  find(fn){return fn(this)?this:this.children.map(c=>c.find?.(fn)).find(Boolean)}
  contains(item){return !!this.find(x=>x===item)}
  focus(){} setAttribute(){} querySelector(){return null}
  showModal(){this.open=true}
  close(){this.open=false;this.onclose()}
}
function board(history=false){
  const root=new Element(),get=id=>root.find(x=>x.id===id);
  const widgets=()=>({render(){},update(){},marker(){},control(){}});
  const ctx={document:{documentElement:{},body:new Element(),createElement:()=>new Element(),addEventListener(){}},
    window:{addEventListener(){}},location:{},Option:Element,setInterval(){},JarvisWork:W,
    JarvisTaskHistory:require('../web/task-history.js'),JarvisWorkCalendar:{read:()=>null},
    JarvisHistoryPanel:()=>()=>{}};
  for(const name of ['Workload','Calendar','Report','Checklist','Notes','Batch','TaskReminder','Repeat','Schedule'])
    ctx['Jarvis'+name+'Panel']=widgets;
  vm.runInNewContext(source,ctx);
  const initial=C.initial(),plan=(state,title,id)=>W.plan(state,{id,title,status:'done',due:'',project:''});
  let data=plan(initial,'First').apply(initial),writes=0;
  if(history)data=ctx.JarvisTaskHistory.configure(data,true).apply(data);
  const ui=ctx.JarvisWorkPanel({root,lang:'en',editable:true,read:()=>structuredClone(data),
    save(pending){data=pending.apply(data);writes++}});
  return {get,edit:()=>root.find(x=>x.className==='change').onclick,
    snapshot:()=>structuredClone(data),refresh:()=>ui.refresh(),
    peer(notify=true){data=plan(data,'Peer',1).apply(data);if(notify)ui.refresh()},
    preview(title){
      get('taskName').value=title;
      get('taskEditor').children[1].onsubmit({preventDefault(){}});
      return get('approve').onclick;
    },
    result:()=>[data.tasks[0].title,data.revision,writes]};
}
test('W01 a retired edit button cannot reopen an earlier version after peer refresh',()=>{
  const b=board(),old=b.edit();b.peer();old();
  a.ok(!b.get('taskEditor').open);
  b.edit()();a.equal(b.get('taskName').value,'Peer');
});
test('W01 cancelled approval cannot overwrite a peer edit when the editor reopens',async()=>{
  const b=board();b.peer();b.edit()();const old=b.preview('Cancelled');
  b.get('taskEditor').close();b.edit()();const fresh=b.preview('Current');
  await old();a.deepEqual(b.result(),['Peer',2,0]);
  await Promise.all([fresh(),fresh()]);a.deepEqual(b.result(),['Current',3,1]);
});
test('W01 a replaced review in the same editor cannot save or cancel its successor',async()=>{
  const b=board();b.edit()();const old=b.preview('First draft');
  const [cancel,revise]=b.get('taskEditor').children[2].lastChild.children;
  revise.onclick();const fresh=b.preview('Second draft');
  cancel.onclick();a.ok(b.get('taskEditor').open);
  await old();a.deepEqual(b.result(),['First',1,0]);
  await fresh();a.deepEqual(b.result(),['Second draft',2,1]);
});

for(const stage of ['form','review']){
  test('W01 peer rename during delete '+stage+' disables the stale action before approval',async()=>{
    const b=board(true);b.edit()();
    if(stage==='form')b.peer();
    b.get('deleteTask').onclick();
    if(stage==='review')b.peer();
    const latest=b.snapshot();
    a.equal(latest.tasks[0].title,'Peer');
    a.equal(b.get('approve').disabled,true);
    a.match(b.get('taskEditor').lastChild.textContent,/changed/);
    await b.get('approve').onclick();
    a.deepEqual(b.snapshot(),latest);
    b.get('taskEditor').close();
    b.edit()();b.get('deleteTask').onclick();b.refresh();
    const approve=b.get('approve').onclick;
    await Promise.all([approve(),approve()]);
    const next=b.snapshot();
    a.equal(next.tasks.length,0);a.equal(next.revision,latest.revision+1);
    a.equal(next.workHistory.length,latest.workHistory.length+1);
    a.equal(next.workHistory.at(-1).before.title,'Peer');
    a.equal(next.workHistory.at(-1).after,null);
  });
}
test('W01 delete checks storage even before notification and cancellation keeps history intact',async()=>{
  const b=board(true);b.edit()();b.get('deleteTask').onclick();
  b.peer(false);const latest=b.snapshot();
  await b.get('approve').onclick();
  a.match(b.get('taskEditor').lastChild.textContent,/changed/);
  a.deepEqual(b.snapshot(),latest);
  b.get('taskEditor').close();b.refresh();b.edit()();b.get('deleteTask').onclick();
  const old=b.get('approve').onclick;
  b.get('taskEditor').children[2].lastChild.children[0].onclick();await old();
  a.deepEqual(b.snapshot(),latest);
});
