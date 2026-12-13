const {test}=require('node:test');
const a=require('node:assert/strict');
const Pilot=require('../web/pilot.js');
const C=require('../web/commands.js');
const manifest=require('../package.json');
const fs=require('node:fs'),path=require('node:path');
const web=file=>fs.readFileSync(path.join(__dirname,'../web',file),'utf8');
function advance(p){
  const preview=p.submit(p.view().phrase);
  if(preview.draft)return p.confirm();
  return preview;
}
for(const lang of ['tr','en'])test('Guided run exercises the real command engine / '+lang,()=>{
  const p=Pilot.create();p.language(lang);
  for(const [index,stage] of ['add','rename','done'].entries()){
    const before=p.view();a.equal(before.index,index);
    const preview=p.submit(before.phrase);
    a.equal(preview.draft.action,stage);
    a.equal(C.parse(before.phrase).kind,stage);
    a.deepEqual(before.task,preview.task);
    const saved=p.confirm();a.equal(saved.index,index+1);
    a.equal(saved.task.id,1);a.equal(saved.task.done,stage==='done');
    a.equal(saved.task.title,preview.draft.title);
  }
  const result=advance(p);
  a.equal(result.complete,true);
  a.match(result.summary[0],lang==='tr'?/1 \/ 1 tamamlandı/:/1 of 1 complete/);
  a.equal(result.index,4);
  a.deepEqual(advance(p),result);
});
test('All three preview steps can be cancelled without advancing or altering a task',()=>{
  const p=Pilot.create();
  for(let i=0;i<3;i++){
    const before=p.view();
    p.submit(before.phrase);
    const after=p.cancel();
    a.equal(after.status,'cancelled');a.equal(after.index,i);
    a.deepEqual(after.task,before.task);a.equal(after.draft,null);
    a.deepEqual(p.confirm(),after);
    advance(p);
  }
});
test('Commands cannot skip a step, hijack a preview or run a deletion',()=>{
  const p=Pilot.create();
  for(const cmd of ['Onayla','Task summary','Görev 1 sil','Görev 1 tamamla',null,{},'a'.repeat(310)]){
    const out=p.submit(cmd);
    a.equal(out.index,0);a.equal(out.draft,null);a.equal(out.task,null);
  }
  const old=p.submit('Görev ekle A');
  a.deepEqual(p.submit('Görev ekle B'),old);
  a.deepEqual(p.submit('Confirm'),old);
  a.equal(p.confirm().task.title,'A');
  a.equal(p.submit('Rename task 2 to B').status,'missing');
  a.equal(p.submit('Rename task 1 to A').status,'same');
  a.equal(p.submit('Delete task 1').task.title,'A');
});
test('Changing language keeps a pending preview and uses real aliases in the last step',()=>{
  const p=Pilot.create();p.submit('Görev ekle Işık');
  a.equal(p.language('en').draft.title,'Işık');
  p.confirm();advance(p);advance(p);
  a.equal(p.submit('Kaç görevim kaldı?').complete,false);
  a.equal(p.submit('Jarvis, görev özetimi göster').complete,true);
  a.match(p.view().summary[0],/complete/);
  a.match(p.language('tr').summary[0],/tamamlandı/);
});
test('A reset removes draft, titles and progress while a second tab stays independent',()=>{
  const p=Pilot.create(),other=Pilot.create();
  advance(p);p.submit(p.view().phrase);
  a.deepEqual(other.view(),Pilot.create().view());
  a.deepEqual(p.reset(),other.view());
  for(let i=0;i<4;i++)advance(p);
  a.deepEqual(p.reset(),other.view());
});
test('Report output stays within the allowlist even with custom task names and unexpected input',()=>{
  const p=Pilot.create();
  p.submit('Görev ekle Kişisel metin');p.language('English private value');
  a.doesNotMatch(p.report('not a valid reason'),/Kişisel|metin|English|private|valid reason/);
  p.confirm();p.submit('Görev 1 adını Yeni Metin olarak değiştir');
  const r=p.report('recognition');
  a.equal(r,['Jarvis Community '+manifest.version+' · guided demo','Language = TR','Completed steps = 1/4','Stage = rename','Status = preview','Topic = recognition'].join('\n'));
});
test('Mutating a snapshot cannot edit or confirm a task',()=>{
  const p=Pilot.create(),draft=p.submit('Add task A');
  draft.draft.title='B';draft.draft.action='clear';const saved=p.confirm();
  a.equal(saved.task.title,'A');saved.task.done=true;
  a.equal(p.view().task.done,false);
});
test('The report version matches the shipped package',()=>{
  a.equal(Pilot.version,manifest.version);
});
test('All demo scripts stay independent from the user store, devices and network',()=>{
  const html=web('pilot.html');
  const sources=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>m[1]);
  a.deepEqual(sources,['commands.js','extensions.js','pilot.js','pilot-ui.js']);
  const scripts=sources.map(web).join('\n');
  a.doesNotMatch(scripts,/\b(localStorage|sessionStorage|indexedDB|SpeechRecognition|sendBeacon|getUserMedia|fetch|XMLHttpRequest|WebSocket|eval)\b|\.innerHTML|document\.cookie/);
  a.doesNotMatch(html,/<iframe|<form [^>]*action=|<img\b|<script src="https?:/);
  a.match(html,/rel="noopener noreferrer"/);
});
test('Bundled demo is reproducible, licensed and completely self-contained',async()=>{
  const {buildPilot}=await import('../checks/build-pilot.mjs');
  const {createHash}=require('node:crypto');
  const html=await buildPilot();
  a.equal(await buildPilot(),html);
  a.doesNotMatch(html,/<script src|<link rel="stylesheet"|<form [^>]*action=/);
  a.match(html,/MIT License/);a.match(html,/connect-src 'none'/);
  const sources=[...html.matchAll(/<(script|style)>([\s\S]*?)<\/\1>/g)];
  a.equal(sources.length,5);
  for(const [,tag,content] of sources){
    const code=createHash('sha256').update(content).digest('base64');
    a.ok(html.includes("'sha256-"+code+"'"),tag);
  }
});
test('A custom title is always treated as text. Reports contain no typed text',()=>{
  const p=Pilot.create();
  p.submit('Add task <b>confidential</b>');p.confirm();
  a.equal(p.view().task.title,'<b>confidential</b>');
  for(const reason of ['unclear','recognition','display','suggestion','other']){
    const text=p.report(reason);
    a.ok(text.endsWith('Topic = '+reason));a.doesNotMatch(text,/confidential/);
  }
});
test('Malformed names and negative speech cannot change an existing task',()=>{
  const p=Pilot.create();const old=advance(p);
  for(const raw of ['Görev 1 adını X olarak değiştirme','Görev 1 silme','Rename task 1 to '+'Z'.repeat(101)]){
    a.equal(p.submit(raw).draft,null);a.deepEqual(p.confirm().task,old.task);
  }
});

// Drive the shipped HTML with no network, user storage or speech APIs available.
async function screen(){
  const vm=require('node:vm');
  const {buildPilot}=await import('../checks/build-pilot.mjs');
  const html=await buildPilot();
  const nodes={},events={};let focused;
  const element=()=>({children:[],dataset:{},hidden:false,textContent:'',value:'',
    focus(){focused=this.id},select(){},setAttribute(k,v){this[k]=v},
    showModal(){this.open=true},close(){this.open=false}});
  for(const [,id] of html.matchAll(/\bid="([\w-]+)"/g)){
    a.ok(!nodes[id]);nodes[id]=element();nodes[id].id=id;
  }
  const translation=[...html.matchAll(/data-t="([^"]+)"/g)].map(([,key])=>({...element(),dataset:{t:key}}));
  nodes.segments.children=Array.from({length:4},element);
  const document={documentElement:{},addEventListener:(name,fn)=>{events[name]=fn},getElementById:id=>nodes[id],querySelectorAll:()=>translation};
  const context=vm.createContext({document,TextEncoder,TextDecoder});
  for(const [,js] of html.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(js,context);
  return {nodes,translation,events,focused:()=>focused,submit:()=>nodes.entry.onsubmit({preventDefault(){}})};
}
test('Standalone UI runs in both languages without storage or device APIs',async()=>{
  const {nodes:n,translation,submit}=await screen();
  a.ok(translation.every(el=>el.textContent));
  a.match(n.command.value,/Görev ekle/);submit();n.cancel.onclick();
  a.match(n.status.textContent,/İptal/);submit();n.confirm.onclick();
  a.equal(n.taskName.textContent,'Sunum provası');n.en.onclick();
  a.ok(translation.every(el=>el.textContent));
  a.match(n.command.value,/Rename task 1/);submit();n.confirm.onclick();
  a.equal(n.taskName.textContent,'Final rehearsal');submit();n.confirm.onclick();
  a.equal(n.count.textContent,'100%');submit();a.equal(n.finish.hidden,false);
  a.equal(n.score.textContent,'1 of 1 complete');n.reset.onclick();
  a.equal(n.task.dataset.state,'empty');a.equal(n.finish.hidden,true);
});
test('Report preview omits raw content and still supports manual copy without downloads',async()=>{
  const {nodes:n,submit}=await screen();
  n.command.value='Görev ekle Özel kayıt';submit();n.feedback.onclick();
  a.equal(n.report.open,true);
  n.topic.value='suggestion';n.topic.onchange();
  a.match(n.content.value,/Topic = suggestion/);a.doesNotMatch(n.content.value,/Özel|kayıt/);
  n.download.onclick();a.match(n.reportStatus.textContent,/elle kopyalayabilirsin/);
  n.select.onclick();n.close.onclick();a.equal(n.report.open,false);
  n.confirm.onclick();a.equal(n.taskName.textContent,'Özel kayıt');
});
test('Comparison shares real speech rules without touching the practice list or feedback',async()=>{
  const {nodes:n,submit}=await screen();
  submit();
  const existing=n.changes.textContent;
  a.match(n.comparison.textContent,/#12/);
  n.opposites.onclick();
  a.equal(n.comparison.dataset.result,'blocked');
  a.equal(n.review.hidden,false);a.equal(n.changes.textContent,existing);
  n.first.value='Görev ekle Gizli';n.first.oninput();
  n.second.value='Add task Gizli';n.second.oninput();
  a.equal(n.comparison.dataset.result,'matched');
  n.en.onclick();
  a.equal(n.first.value,'Görev ekle Gizli');
  a.match(n.comparison.textContent,/same command/);
  n.feedback.onclick();a.doesNotMatch(n.content.value,/Gizli/);n.close.onclick();
  n.second.value='';n.second.oninput();a.equal(n.comparison.dataset.result,'waiting');
  n.reset.onclick();a.doesNotMatch(n.first.value,/Gizli/);
  a.equal(n.task.dataset.state,'empty');
});
test('Offline practice starts on cancel and Escape returns to the unmodified phrase',async()=>{
  const {nodes:n,submit,focused,events}=await screen();
  n.command.value='Görev ekle Kahve';
  submit();a.equal(focused(),'cancel');
  n.feedback.onclick();events.keydown({key:'Escape'});
  a.equal(n.review.hidden,false);
  n.close.onclick();events.keydown({key:'Escape'});
  a.equal(n.command.value,'Görev ekle Kahve');
  a.equal(focused(),'command');a.equal(n.task.dataset.state,'empty');
  submit();n.confirm.onclick();
  a.equal(focused(),'command');a.equal(n.taskName.textContent,'Kahve');
});
