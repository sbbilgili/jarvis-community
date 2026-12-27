'use strict';
const test=require('node:test');
const a=require('node:assert/strict');
const vm=require('node:vm');
const make=(name='Ölçüm notu.txt',type='text/plain',size=4)=>({name,type,size});
async function page(clock=performance){
  const html=await (await import('../checks/build-pilot.mjs')).buildLocalText();
  a.match(html,/connect-src 'none'/);
  a.doesNotMatch(html,/innerHTML|localStorage|sessionStorage|indexedDB|fetch\(|getUserMedia|multiple|webkitdirectory|<script[^>]+src=/i);
  const n={},events={},reads=[],timers=new Set();
  for(const [,id] of html.matchAll(/id="(\w+)"/g))n[id]={setAttribute(k,v){this[k]=v},getAttribute(k){return this[k]}};
  let files=[];
  Object.defineProperties(n.file,{files:{get:()=>files},value:{set(v){if(v==='')files=[]}}});
  class FileReader{
    readAsArrayBuffer(f){this.file=f;reads.push(this)}
    abort(){this.aborted=true;this.onabort?.()}
    finish(bytes){this.result=Uint8Array.from(bytes).buffer;this.onload?.()}
  }
  const document={getElementById:id=>n[id],addEventListener:(k,v)=>events[k]=v};
  document.createElement=tag=>({tag,scrollIntoView(){}});
  n.text.replaceChildren=(...parts)=>{
    n.text.parts=parts;
    n.text.textContent=parts.map(part=>typeof part==='string'?part:part.textContent).join('');
  };
  const ctx=vm.createContext({document,window:document,FileReader,performance:clock,TextDecoder,Uint8Array,AbortController,
    setTimeout(fn,ms){a.equal(ms,3000);timers.add(fn);return fn},clearTimeout(fn){timers.delete(fn)}});
  for(const [,code] of html.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(code,ctx);
  return {n,reads,events,document,timers,ctx,choose(...items){files=items;n.file.onchange()},swap(f){files=[f]}};
}
test('Local text requires a button and reads the exact selected File once',async()=>{
  const {n,reads,choose}=await page(),f=make();
  choose(f);a.equal(reads.length,0);
  const done=n.read.onclick({isTrusted:true});n.read.onclick({isTrusted:true});
  a.equal(reads.length,1);a.equal(reads[0].file,f);
  reads[0].finish([195,135,97,121]);await done;
  a.equal(n.text.textContent,'Çay');a.equal(n.file.files.length,0);
  n.clear.onclick();a.equal(n.text.textContent,'');
});
test('Reject missing, multiple, folder, binary MIME, excessive, empty and path selections before I/O',async()=>{
  const {n,reads,choose}=await page();
  for(const items of [[],[make(),make()],[{...make(),webkitRelativePath:'x/a.txt'}],[make('a.txt','image/png')],
    [make('a.txt','',65537)],[make('a.txt','',0)],[make('a.txt.exe')],[make('../a.txt')]]){
    choose(...items);await n.read.onclick({isTrusted:true});a.equal(reads.length,0);a.equal(n.text.textContent,'');
  }
});
test('Same-name replacement cancels a read and a late callback cannot overwrite the next result',async()=>{
  const {n,reads,choose}=await page();
  choose(make());const old=n.read.onclick({isTrusted:true});choose(make());a.ok(reads[0].aborted);
  const next=n.read.onclick({isTrusted:true});reads[1].finish([65,66,67,68]);await next;
  reads[0].finish([88,88,88,88]);await old;
  a.equal(n.text.textContent,'ABCD');
});
test('Recheck file identity before reading and before rendering',async()=>{
  const {n,reads,choose,swap}=await page();
  choose(make());swap(make());await n.read.onclick({isTrusted:true});a.equal(reads.length,0);
  choose(make());const done=n.read.onclick({isTrusted:true});swap(make());reads[0].finish([65,66,67,68]);await done;
  a.equal(n.text.textContent,'');
});
test('Clear, picker cancel, hiding, and exit abort actual reader handles',async()=>{
  const {n,reads,choose,events,document}=await page();
  for(const end of [n.clear.onclick,n.file.oncancel,events.pagehide,()=>{document.hidden=true;events.visibilitychange()}]){
    choose(make());const done=n.read.onclick({isTrusted:true});end();await done;
    a.ok(reads.at(-1).aborted);a.equal(n.file.files.length,0);a.equal(n.text.textContent,'');
  }
});
test('Timeout aborts FileReader without retry',async()=>{
  const {n,reads,choose,timers}=await page();choose(make());
  const done=n.read.onclick({isTrusted:true});[...timers][0]();await done;
  a.ok(reads[0].aborted);a.equal(reads.length,1);a.equal(timers.size,0);a.match(n.state.textContent,/saniye/);
});
test('Missing MIME still requires strict UTF-8 and actual length',async()=>{
  const {n,reads,choose}=await page();
  for(const bytes of [[65,66],[0,1,2,3],[195,40,65,66]]){
    choose(make('a.TXT',''));const done=n.read.onclick({isTrusted:true});reads.at(-1).finish(bytes);await done;
    a.equal(n.text.textContent,'');a.equal(n.file.files.length,0);
  }
});
test('Read failure clears the file and never displays private paths',async()=>{
  const {n,reads,choose}=await page();choose(make('private.txt'));
  const done=n.read.onclick({isTrusted:true});reads[0].error=Error('private.txt');reads[0].onerror();await done;
  a.doesNotMatch(n.state.textContent,/private/);a.equal(n.file.files.length,0);
});
async function opened(){
  const ui=await page();
  const content='İzmir Işık <b>İZMİR</b>';
  const bytes=new TextEncoder().encode(content);
  ui.choose(make('test.txt','text/plain',bytes.length));
  const done=ui.n.read.onclick({isTrusted:true});ui.reads[0].finish(bytes);await done;
  const query=value=>{ui.n.query.value=value;ui.n.query.oninput()};
  return {...ui,query,content};
}
test('Search cycles, preserves source text, never reads the file twice',async()=>{
  const {n,query,reads,content}=await opened();
  query('izmir');a.equal(n.position.textContent,'1 / 2');
  a.equal(n.text.parts[1].textContent,'İzmir');
  n.previous.onclick();a.equal(n.text.parts[1].textContent,'İZMİR');
  n.next.onclick();a.equal(n.position.textContent,'1 / 2');
  a.equal(n.text.textContent,content);a.equal(reads.length,1);
  query('<b>');a.equal(n.text.parts[1].tag,'mark');a.equal(n.text.parts[1].textContent,'<b>');
  query('yok');a.ok(n.next.disabled);a.equal(n.text.textContent,content);
});
test('Keyboard navigation and escape leave the document intact',async()=>{
  const {n,query,content}=await opened();
  query('izmir');
  const press=(key,shiftKey=false)=>n.query.onkeydown({key,shiftKey,preventDefault(){}});
  press('Enter');a.equal(n.position.textContent,'2 / 2');
  press('Enter',true);a.equal(n.position.textContent,'1 / 2');
  press('Escape');a.equal(n.query.value,'');a.equal(n.text.textContent,content);
  a.ok(n.next.disabled);a.ok(n.previous.disabled);
});
test('Changing files, clearing, hiding and exiting discard all search state',async()=>{
  for(const action of ['replace','clear','hide','exit']){
    const {n,query,choose,events,document}=await opened();
    query('izmir');
    if(action==='replace')choose(make());
    if(action==='clear')n.clear.onclick();
    if(action==='hide'){document.hidden=true;events.visibilitychange()}
    if(action==='exit')events.pagehide();
    a.equal(n.query.value,'');a.equal(n.position.textContent,'');a.equal(n.line.textContent,'');a.ok(n.searchBox.hidden);
    n.next.onclick();query('izmir');a.equal(n.text.textContent,'');
  }
});
test('Line follows navigation and disappears on a miss, Escape or replacement',async()=>{
  const {n,reads,choose}=await page();
  const bytes=new TextEncoder().encode('İzmir\r\n\r\nİZMİR\rİzmir');
  choose(make('satır.txt','text/plain',bytes.length));
  const read=n.read.onclick({isTrusted:true});reads[0].finish(bytes);await read;
  const search=q=>{n.query.value=q;n.query.oninput()};
  search('izmir');a.equal(n.line.textContent,'Satır 1');
  n.next.onclick();a.equal(n.line.textContent,'Satır 3');
  n.next.onclick();a.equal(n.line.textContent,'Satır 4');
  n.next.onclick();a.equal(n.line.textContent,'Satır 1');
  n.previous.onclick();a.equal(n.line.textContent,'Satır 4');
  search('yok');a.equal(n.line.textContent,'');
  search('izmir');n.query.onkeydown({key:'Escape',preventDefault(){}});
  a.equal(n.line.textContent,'');search('izmir');choose(make());
  a.equal(n.line.textContent,'');a.equal(reads.length,1);
});
test('Context follows navigation without another read and clears on dismissal',async()=>{
  const {n,reads,choose}=await page();
  const bytes=new TextEncoder().encode('a\nb\nc\na');
  choose(make('test.txt','text/plain',bytes.length));
  const read=n.read.onclick({isTrusted:true});reads[0].finish(bytes);await read;
  const search=q=>{n.query.value=q;n.query.oninput()};
  search('a');a.equal(n.context.textContent,'› 1  │ a\n  2  │ b');a.equal(n.context.hidden,false);
  n.next.onclick();a.equal(n.context.textContent,'  3  │ c\n› 4  │ a');
  search('z');a.equal(n.context.textContent,'');a.ok(n.context.hidden);
  search('a');n.query.onkeydown({key:'Escape',preventDefault(){}});
  a.equal(n.context.textContent,'');search('a');choose(make());
  a.equal(n.context.textContent,'');a.equal(reads.length,1);
});
async function tallNeighbor(bottom){
  const {n,reads,choose,document}=await page();
  const bytes=new TextEncoder().encode('İzmir\n› 3  │ '+'uzun '.repeat(150)+'\r\nİZMİR');
  choose(make('test.txt','text/plain',bytes.length));
  const read=n.read.onclick({isTrusted:true});reads[0].finish(bytes);await read;
  const box=n.context;
  box.clientHeight=180;box.clientTop=1;
  box.getBoundingClientRect=()=>({top:100});
  Object.defineProperty(box,'firstChild',{get:()=>({data:box.textContent})});
  document.createRange=()=>({
    setStart(node,pos){a.equal(node.data.slice(pos,pos+3),'› 3')},
    setEnd(node,pos){a.equal(pos,node.data.lastIndexOf('›')+1)},
    getBoundingClientRect:()=>({top:bottom-16,bottom})
  });
  n.query.value='izmir';n.query.oninput();
  return {n,reads,box};
}
test('Reveal an obscured row below a long neighbor and reset on wrap',async()=>{
  const {n,reads,box}=await tallNeighbor(800);
  n.next.onclick();a.ok(box.scrollTop>=519&&box.scrollTop<=683);
  n.next.onclick();a.equal(box.scrollTop,0);
  n.previous.onclick();a.ok(box.scrollTop>=519);
  a.equal(reads.length,1);
});
test('Leave a visible context row in place',async()=>{
  const {n,box}=await tallNeighbor(281);
  n.next.onclick();a.equal(box.scrollTop,0);
});
test('A partially clipped row must also move into view',async()=>{
  const {n,box}=await tallNeighbor(282);
  n.next.onclick();a.ok(box.scrollTop>0);
  n.clear.onclick();a.equal(box.scrollTop,0);a.equal(box.textContent,'');
});
test('Stats follow the open document, not the search or a later selection',async()=>{
  for(const action of ['replace','clear','hide','exit']){
    const {n,reads,choose,events,document,query}=await opened();
    query('izmir');n.next.onclick();query('missing');query('');
    a.equal(n.stats.textContent,'1 satır · 5 sözcük');a.equal(reads.length,1);
    if(action==='replace')choose(make());
    if(action==='clear')n.clear.onclick();
    if(action==='hide'){document.hidden=true;events.visibilitychange()}
    if(action==='exit')events.pagehide();
    a.equal(n.stats.textContent,'');
  }
});
async function quotePage(content='İzmir <button>Sil</button>'){
  let now=0,range=null;
  const ui=await page({now:()=>now});
  const {n,reads,events,document,choose}=ui;
  const bytes=new TextEncoder().encode(content);
  choose(make('test.txt','text/plain',bytes.length));
  const done=n.read.onclick({isTrusted:true});reads[0].finish(bytes);await done;
  n.text.contains=node=>node===n.text;
  document.getSelection=()=>({rangeCount:range?1:0,getRangeAt:()=>range,
    removeAllRanges(){range=null}});
  function select(value,from=n.text,to=n.text){
    range={startContainer:from,endContainer:to,startOffset:0,endOffset:value.length,
      collapsed:!value,toString:()=>value};
    events.selectionchange();
    return range;
  }
  return {...ui,select,advance:ms=>{now+=ms}};
}
test('Quote requires an explicit request and renders literal text once',async()=>{
  const {n,select,reads}=await quotePage();
  select('<button>Sil</button>');a.equal(n.quote.textContent,'');
  n.showQuote.onclick();a.equal(n.quote.textContent,'<button>Sil</button>');
  a.equal(n.quote.hidden,false);a.equal(reads.length,1);
  n.dismissQuote.onclick();a.equal(n.quote.textContent,'');a.ok(n.quote.hidden);
  n.showQuote.onclick();a.equal(n.quote.textContent,'');
});
test('Reject blank, external, crossing and changed selections',async()=>{
  const {n,select}=await quotePage();
  for(const args of [[''],[' '],['İzmir',n.stats,n.stats],['İzmir',n.text,n.stats],['İzmir',n.stats,n.text]]){
    select(...args);n.showQuote.onclick();a.equal(n.quote.textContent,'');
  }
  select('İzmir').endOffset=2;n.showQuote.onclick();a.equal(n.quote.textContent,'');
});
test('Reject an expired selection without renewing it on click',async()=>{
  const {n,select,advance}=await quotePage();
  select('İzmir');advance(30000);n.showQuote.onclick();a.equal(n.quote.textContent,'');
  select('İzmir');advance(29999);n.showQuote.onclick();a.equal(n.quote.textContent,'İzmir');
});
test('Quote limit counts Unicode code points and never truncates',async()=>{
  const word='😄'.repeat(500);
  const {n,select}=await quotePage(word+'a');
  select(word);n.showQuote.onclick();a.equal(n.quote.textContent,word);
  select(word+'a');n.showQuote.onclick();a.equal(n.quote.textContent,'');
});
test('Discard quote and selection on replacement, hide, exit, clear or search',async()=>{
  for(const action of ['replace','hide','exit','clear','search']){
    const {n,select,events,document,choose}=await quotePage();
    select('İzmir');n.showQuote.onclick();a.equal(n.quote.textContent,'İzmir');
    select('İzmir');
    if(action==='replace')choose(make());
    if(action==='hide'){document.hidden=true;events.visibilitychange()}
    if(action==='exit')events.pagehide();
    if(action==='clear')n.clear.onclick();
    if(action==='search'){n.query.value='izmir';n.query.oninput()}
    a.equal(n.quote.textContent,'');n.showQuote.onclick();a.equal(n.quote.textContent,'');
  }
});
async function linePage(content){
  const ui=await quotePage(content),{n}=ui;
  n.quote.focus=()=>{ui.focus='quote'};
  n.query.focus=()=>{ui.focus='query'};
  ui.search=value=>{n.query.value=value;n.query.oninput()};
  ui.press=(opts={})=>n.query.onkeydown({key:'Enter',ctrlKey:true,preventDefault(){},...opts});
  return ui;
}
test('Ctrl Enter shows just the active row and Escape restores the query',async()=>{
  const ui=await linePage('İzmir\r\naralık\r  İZMİR <b>  \nson');
  const {n,search,press,reads}=ui;
  search('izmir');press({ctrlKey:false});a.equal(n.quote.textContent,'');
  press();a.equal(n.quote.textContent,'  İZMİR <b>  ');a.equal(ui.focus,'quote');
  a.equal(n.position.textContent,'2 / 2');
  n.quote.onkeydown({key:'Escape',preventDefault(){}});
  a.equal(ui.focus,'query');a.equal(n.quote.textContent,'');a.equal(n.query.value,'izmir');
  a.equal(reads.length,1);
});
test('Line button follows the current hit and clears on search or navigation',async()=>{
  const {n,search}=await linePage('a1\na2');
  a.ok(n.quoteLine.disabled);search('a');a.equal(n.quoteLine.disabled,false);
  n.quoteLine.onclick();a.equal(n.quote.textContent,'a1');
  n.next.onclick();a.equal(n.quote.textContent,'');n.quoteLine.onclick();a.equal(n.quote.textContent,'a2');
  search('missing');a.ok(n.quoteLine.disabled);n.quoteLine.onclick();a.equal(n.quote.textContent,'');
});
test('Line preview accepts 500 Unicode points and refuses 501 without truncation',async()=>{
  const word='😄'.repeat(500);
  const {n,search,press}=await linePage(word+'\n'+word+'x');
  search('😄');press();a.equal(n.quote.textContent,word);
  search('x');press();a.equal(n.quote.textContent,'');a.match(n.lineError.textContent,/500/);
});
test('Composing, hidden and replaced documents cannot open a line quote',async()=>{
  const {n,search,press,document,choose}=await linePage('a');
  search('a');press({isComposing:true});a.equal(n.quote.textContent,'');
  document.hidden=true;press();a.equal(n.quote.textContent,'');
  document.hidden=false;choose(make());press();a.equal(n.quote.textContent,'');a.ok(n.quoteLine.disabled);
});
async function taskPage(content='Görev sil 7'){
  const ui=await linePage(content);
  for(const id of ['draftTitle','makeDraft'])ui.n[id].focus=()=>{ui.focus=id};
  return ui;
}
test('A quote needs an explicit draft action and stays inert and editable',async()=>{
  const ui=await taskPage(),{n,search,press,reads}=ui;
  n.makeDraft.onclick();a.ok(n.draftBox.hidden);
  search('sil');press();a.ok(n.draftBox.hidden);
  n.makeDraft.onclick();a.equal(n.draftTitle.value,'Görev sil 7');
  a.equal(ui.focus,'draftTitle');a.equal(n.draftBox.hidden,false);
  n.draftTitle.value='Yeni başlık';n.draftTitle.oninput();n.makeDraft.onclick();
  a.equal(n.draftTitle.value,'Yeni başlık');a.equal(n.quote.textContent,'Görev sil 7');
  a.equal(reads.length,1);
});
test('Manual excerpts become a single line without parsing tags or commands',async()=>{
  const text='  <b>Onayla</b>\r\n\tGörev ekle  ';
  const {n,select}=await taskPage(text);
  select(text);n.showQuote.onclick();n.makeDraft.onclick();
  a.equal(n.draftTitle.value,'<b>Onayla</b> Görev ekle');a.equal(n.quote.textContent,text);
});
test('Draft reports empty and oversized titles without clipping at 100 UTF-16 units',async()=>{
  const text='😄'.repeat(51);
  const {n,select}=await taskPage(text);
  select(text);n.showQuote.onclick();n.makeDraft.onclick();
  a.equal(n.draftTitle.value,text);a.equal(n.draftTitle.getAttribute('aria-invalid'),'true');
  n.draftTitle.value=text.slice(2);n.draftTitle.oninput();a.equal(n.draftTitle.getAttribute('aria-invalid'),'false');
  n.draftTitle.value='  ';n.draftTitle.oninput();a.equal(n.draftTitle.getAttribute('aria-invalid'),'true');
});
test('Draft cancel and Escape clear edits while preserving the original quote',async()=>{
  const ui=await taskPage(),{n,search,press}=ui;
  search('sil');press();
  for(const method of ['escape','cancel']){
    n.makeDraft.onclick();a.equal(n.draftTitle.value,'Görev sil 7');n.draftTitle.value='değişti';
    if(method==='escape')n.draftTitle.onkeydown({key:'Escape',preventDefault(){}});
    else n.cancelDraft.onclick();
    a.ok(n.draftBox.hidden);a.equal(n.draftTitle.value,'');a.equal(ui.focus,'makeDraft');
    a.equal(n.quote.textContent,'Görev sil 7');
  }
});
test('Draft cannot survive a change of document, quote, search or visibility',async()=>{
  for(const action of ['replace','clear','hide','exit','search','dismiss','next']){
    const {n,search,press,events,document,choose}=await taskPage('a1\na2');
    search('a');press();n.makeDraft.onclick();a.equal(n.draftTitle.value,'a1');
    if(action==='replace')choose(make());
    if(action==='clear')n.clear.onclick();
    if(action==='hide'){document.hidden=true;events.visibilitychange()}
    if(action==='exit')events.pagehide();
    if(action==='search')search('missing');
    if(action==='dismiss')n.dismissQuote.onclick();
    if(action==='next')n.next.onclick();
    n.makeDraft.onclick();a.ok(n.draftBox.hidden);a.equal(n.draftTitle.value,'');a.equal(n.draftHint.textContent,'');
  }
});
async function validationPage(){
  const ui=await taskPage('Görev sil 7\ndiğer');
  ui.search('sil');ui.press();ui.n.makeDraft.onclick();
  ui.edit=value=>{ui.n.draftTitle.value=value;ui.n.draftTitle.oninput()};
  return ui;
}
test('Explicit demo validation uses add preview only and never mutates the test list',async()=>{
  const {n,ctx,reads}=await validationPage();
  const core=ctx.JarvisCommands;
  let calls=0;
  ctx.JarvisCommands={initial:core.initial,preview(state,cmd){
    calls++;a.equal(cmd.kind,'add');a.equal(cmd.title,'Görev sil 7');
    a.equal(state.tasks.length,1);a.equal(state.tasks[0].title,'Sabah ışık düzeyini ölç');
    const before=JSON.stringify(state),result=core.preview(state,cmd);
    a.equal(JSON.stringify(state),before);return result;
  }};
  a.equal(n.checkResult.textContent,'');a.equal(calls,0);
  n.checkDraft.onclick();n.checkDraft.onclick();
  a.equal(calls,2);a.equal(reads.length,1);
  a.match(n.checkResult.textContent,/geçerli/);a.equal(n.draftTitle.value,'Görev sil 7');
});
test('Demo duplicates use core title normalization and differ from invalid input',async()=>{
  const {n,edit}=await validationPage();
  for(const value of [' Sabah ışık düzeyini ölç ','SABAH ISIK DUZEYINI OLC']){
    edit(value);n.checkDraft.onclick();a.match(n.checkResult.textContent,/zaten var/);
  }
  for(const value of ['  ','x'.repeat(101),'a\u007fb']){
    edit(value);n.checkDraft.onclick();a.match(n.checkResult.textContent,/geçersiz/);
  }
  edit('x'.repeat(100));n.checkDraft.onclick();a.match(n.checkResult.textContent,/geçerli/);
});
test('Editing invalidates the demo result even when the original text returns',async()=>{
  const {n,edit}=await validationPage();
  n.checkDraft.onclick();a.ok(n.checkResult.textContent);
  edit('yeni');edit('Görev sil 7');a.equal(n.checkResult.textContent,'');
  n.draftTitle.onkeydown({key:'Enter'});a.equal(n.checkResult.textContent,'');
});
test('Discard demo result on cancel, hide, navigation and document changes',async()=>{
  for(const action of ['cancel','replace','exit','clear','hide','search','dismiss']){
    const {n,choose,document,events,search}=await validationPage();
    n.checkDraft.onclick();a.ok(n.checkResult.textContent);
    if(action==='cancel')n.cancelDraft.onclick();
    if(action==='replace')choose(make());
    if(action==='exit')events.pagehide();
    if(action==='clear')n.clear.onclick();
    if(action==='hide'){document.hidden=true;events.visibilitychange()}
    if(action==='search')search('diğer');
    if(action==='dismiss')n.dismissQuote.onclick();
    n.checkDraft.onclick();a.equal(n.checkResult.textContent,'');
  }
});
test('Hidden document cannot validate a still visible draft',async()=>{
  const {n,document}=await validationPage();
  document.hidden=true;n.checkDraft.onclick();a.equal(n.checkResult.textContent,'');
});
test('Checking never adds, explicit demo confirmation applies exactly once',async()=>{
  const {n,reads}=await validationPage();
  const before=n.demoList.textContent;
  a.ok(n.addDemo.disabled);n.checkDraft.onclick();
  a.equal(n.demoList.textContent,before);a.equal(n.addDemo.disabled,false);
  const add=n.addDemo.onclick;add();add();
  a.ok(n.addDemo.disabled);a.equal(n.demoList.textContent,before+'\n2. Görev sil 7');
  n.checkDraft.onclick();a.match(n.checkResult.textContent,/zaten var/);
  a.ok(n.addDemo.disabled);a.equal(reads.length,1);
});
test('An old click cannot approve an edited, restored or silently changed title',async()=>{
  const {n,edit}=await validationPage();
  const before=n.demoList.textContent;
  n.checkDraft.onclick();const stale=n.addDemo.onclick;
  edit('başka');edit('Görev sil 7');stale();a.equal(n.demoList.textContent,before);
  n.checkDraft.onclick();stale();a.equal(n.demoList.textContent,before);
  n.draftTitle.value='değişti';n.addDemo.onclick();
  a.equal(n.demoList.textContent,before);a.ok(n.addDemo.disabled);
});
test('Reset invalidates a checked title even if the example list looks identical',async()=>{
  const {n,edit}=await validationPage();
  const before=n.demoList.textContent;
  n.checkDraft.onclick();const old=n.addDemo.onclick;
  n.resetDemo.onclick();old();a.equal(n.demoList.textContent,before);
  n.checkDraft.onclick();n.addDemo.onclick();edit('İkinci');n.checkDraft.onclick();
  const second=n.addDemo.onclick;n.resetDemo.onclick();second();
  a.equal(n.demoList.textContent,before);a.ok(n.addDemo.disabled);
});
test('Cancel, navigation and hidden state prevent a pending demo addition',async()=>{
  for(const action of ['cancel','search','hidden','replace']){
    const {n,document,choose,search}=await validationPage();
    n.checkDraft.onclick();const old=n.addDemo.onclick;
    if(action==='cancel')n.cancelDraft.onclick();
    if(action==='search')search('diğer');
    if(action==='hidden')document.hidden=true;
    if(action==='replace')choose(make());
    old();a.doesNotMatch(n.demoList.textContent,/Görev sil/);
  }
});
test('Added demo rows stay in this document only and are removed on suspension',async()=>{
  for(const action of ['replace','hide','exit','clear']){
    const {n,events,document,choose,search,press}=await validationPage();
    n.checkDraft.onclick();n.addDemo.onclick();search('diğer');press();n.makeDraft.onclick();
    a.match(n.demoList.textContent,/Görev sil/);
    n.checkDraft.onclick();n.addDemo.onclick();a.match(n.demoList.textContent,/3\. diğer/);
    if(action==='replace')choose(make());
    if(action==='hide'){document.hidden=true;events.visibilitychange()}
    if(action==='exit')events.pagehide();
    if(action==='clear')n.clear.onclick();
    a.doesNotMatch(n.demoList.textContent,/Görev sil|diğer/);
  }
});
async function undoPage(){
  const ui=await validationPage(),{n,edit}=ui;
  ui.add=value=>{edit(value);n.checkDraft.onclick();n.addDemo.onclick()};
  ui.seed=n.demoList.textContent;
  return ui;
}
test('Only the latest addition can be undone, never the seed or an earlier row',async()=>{
  const {n,seed,add}=await undoPage();
  a.ok(n.undoDemo.disabled);add('Bir');const first=n.undoDemo.onclick;
  add('İki');const last=n.undoDemo.onclick;
  first();a.equal(n.demoList.textContent,seed+'\n2. Bir\n3. İki');
  last();last();a.equal(n.demoList.textContent,seed+'\n2. Bir');
  a.ok(n.undoDemo.disabled);a.equal(n.undoDemo.onclick,null);
});
test('Undo invalidates a checked addition and permits fresh validation',async()=>{
  const {n,seed,edit,add}=await undoPage();
  add('Ölçüm');edit('Başka');n.checkDraft.onclick();const stale=n.addDemo.onclick;
  n.undoDemo.onclick();stale();a.equal(n.demoList.textContent,seed);
  a.ok(n.addDemo.disabled);a.equal(n.draftTitle.value,'Başka');
  add('Ölçüm');a.equal(n.demoList.textContent,seed+'\n3. Ölçüm');
});
test('A reset and reused task ID cannot revive an earlier undo',async()=>{
  const {n,seed,add}=await undoPage();
  add('A');const old=n.undoDemo.onclick;n.resetDemo.onclick();
  a.ok(n.undoDemo.disabled);add('A');old();a.equal(n.demoList.textContent,seed+'\n2. A');
  n.undoDemo.onclick();a.equal(n.demoList.textContent,seed);
});
test('Old undo cannot affect another document or a hidden page',async()=>{
  for(const action of ['replace','hide','exit','clear','hidden']){
    const {n,document,events,choose,add}=await undoPage();
    add('A');const old=n.undoDemo.onclick;
    if(action==='replace')choose(make());
    if(action==='hide'){document.hidden=true;events.visibilitychange()}
    if(action==='exit')events.pagehide();
    if(action==='clear')n.clear.onclick();
    if(action==='hidden')document.hidden=true;
    const before=n.demoList.textContent;old();a.equal(n.demoList.textContent,before);
    if(action!=='hidden')a.ok(n.undoDemo.disabled);
  }
});
test('Reopening a draft preserves the undo target but rejects the old handler',async()=>{
  const {n,seed,add}=await undoPage();
  add('A');const old=n.undoDemo.onclick;
  n.cancelDraft.onclick();n.makeDraft.onclick();old();
  a.equal(n.demoList.textContent,seed+'\n2. A');n.undoDemo.onclick();
  a.equal(n.demoList.textContent,seed);
});
// Model a disabled button losing focus, without automatically choosing its successor.
function focusModel({n,document}){
  for(const id of ['state','read','query','draftTitle','demoList','addDemo','undoDemo','clear']){
    const node=n[id];
    node.focus=()=>{if(!node.disabled)document.activeElement=node};
    let disabled=node.disabled;
    Object.defineProperty(node,'disabled',{get:()=>disabled,set:value=>{
      disabled=value;if(value&&document.activeElement===node)document.activeElement=null;
    }});
  }
}
test('Reading from the keyboard moves focus to search only after success',async()=>{
  const ui=await page(),{n,reads,document,choose}=ui;
  focusModel(ui);choose(make());n.read.focus();
  const done=n.read.onclick({isTrusted:true});a.equal(document.activeElement,n.state);
  reads[0].finish([65,66,67,68]);await done;a.equal(document.activeElement,n.query);
});
test('A slow read respects focus moved by the user',async()=>{
  const ui=await page(),{n,reads,document,choose}=ui;
  focusModel(ui);choose(make());n.read.focus();
  const done=n.read.onclick({isTrusted:true});n.clear.focus();reads[0].finish([65,66,67,68]);await done;
  a.equal(document.activeElement,n.clear);
});
test('Adding transfers focus to the list, never directly to undo',async()=>{
  const ui=await validationPage(),{n,document}=ui;focusModel(ui);
  n.checkDraft.onclick();n.addDemo.focus();n.addDemo.onclick();
  a.equal(document.activeElement,n.demoList);a.ok(n.addDemo.disabled);
});
test('Undo returns focus to the editable title without changing it',async()=>{
  const ui=await undoPage(),{n,document,add,edit}=ui;focusModel(ui);
  add('A');edit('B');n.undoDemo.focus();n.undoDemo.onclick();
  a.equal(document.activeElement,n.draftTitle);a.equal(n.draftTitle.value,'B');
});
test('A stale confirmation returns to title and never adds a task',async()=>{
  const ui=await validationPage(),{n,document}=ui;focusModel(ui);
  n.checkDraft.onclick();n.addDemo.focus();n.draftTitle.value='başka';n.addDemo.onclick();
  a.equal(document.activeElement,n.draftTitle);a.equal(n.demoList.textContent,'1. Sabah ışık düzeyini ölç');
});
test('Add and undo leave unrelated focus alone',async()=>{
  const ui=await undoPage(),{n,document,add}=ui;focusModel(ui);
  n.clear.focus();add('A');a.equal(document.activeElement,n.clear);
  n.undoDemo.onclick();a.equal(document.activeElement,n.clear);
});

test('A file with the same name needs another grant and never inherits cited answers',async()=>{
  const ui=await page(),{n,reads}=ui;
  const load=async text=>{
    const bytes=new TextEncoder().encode(text);
    ui.choose(make('not.txt','text/plain',bytes.length));
    a.equal(n.fieldValue.textContent,'');a.equal(n.citation.textContent,'');
    const done=n.read.onclick({isTrusted:true});reads.at(-1).finish(bytes);await done;
    n.question.value='Yer nedir?';n.askField.onclick();
  };
  await load('Yer: Didim');
  a.equal(n.fieldValue.textContent,'Didim');
  a.equal(n.citation.textContent,'Kaynak · not.txt · Satır 1');
  await load('Yeni\nYer: Aydın');
  a.equal(n.fieldValue.textContent,'Aydın');
  a.equal(n.citation.textContent,'Kaynak · not.txt · Satır 2');
  ui.document.hidden=true;ui.events.visibilitychange();
  n.question.value='Yer';n.askField.onclick();
  a.equal(n.fieldValue.textContent,'');a.equal(n.citation.textContent,'');
  a.equal(n.text.textContent,'');a.equal(reads.length,2);
});
test('Selection without approval and cancelled reads cannot supply a citation',async()=>{
  const {n,reads,choose}=await page();
  choose(make());n.question.value='A';n.askField.onclick();
  a.equal(reads.length,0);a.ok(n.evidence.hidden);
  const done=n.read.onclick({isTrusted:true});n.clear.onclick();reads[0].finish([65,58,32,66]);await done;
  n.question.value='A';n.askField.onclick();
  a.ok(n.evidence.hidden);a.equal(n.citation.textContent,'');
});
test('TXT rejects missing and synthetic reader events before file access',async()=>{
  const {n,choose,reads}=await page();
  choose(make());
  await n.read.onclick();await n.read.onclick({isTrusted:false});
  a.equal(reads.length,0);
});
