'use strict';
const a=require('node:assert/strict'),{chromium}=require('playwright-core'),path=require('node:path');
const url=require('node:url').pathToFileURL(path.join(__dirname,'../dist/Jarvis-rc300-A03.html')).href;
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--disable-gpu','--no-zygote','--disable-background-networking','--disable-dev-shm-usage','--js-flags=--jitless']});
 try{
 for(const [lang,width] of [['tr',360],['en',1200]]){
  const ctx=await b.newContext({offline:true,serviceWorkers:'block',viewport:{width,height:910}});
  const p=await ctx.newPage(),errors=[],pw='only-example-276';
  p.setDefaultTimeout(120000);
  p.on('request',r=>{if(r.url()!==url)errors.push('request')});p.on('pageerror',e=>errors.push(e.message));
  const key=id=>p.locator('#'+id).press('Enter');
  const wait=async code=>{
   await p.waitForFunction(()=>['ready','error','done','review','blocked','cancel'].includes(document.querySelector('#status').dataset.code));
   a.equal(await p.locator('#status').getAttribute('data-code'),code,await p.locator('#status').innerText());
  };
  async function start(){
   await p.goto(url);await wait('ready');if(lang==='en')await key('language');await key('caption');
  }
  async function preview(n,expected='review',pass=pw){
   await p.selectOption('#target',String(n));
   for(const k of ['personal','work'])if(await p.isVisible('#'+k))await p.fill('#'+k,pass);
   await key('review');await wait(expected);
  }
  async function apply(n){
   await key('apply');await p.waitForFunction(()=>['done','error'].includes(document.querySelector('#status').dataset.code));
   await wait('done');a.ok((await p.innerText('#current')).endsWith(String(n)));
  }
  const change=async n=>{await preview(n);await apply(n)};
  const raw=()=>p.evaluate(()=>JarvisVersions.profiles.map(k=>[localStorage.getItem(JarvisVersions.key(k)),localStorage.getItem(JarvisVersions.key(k)+'.seen')]));
  const frame=async()=>await p.locator('iframe:not([hidden])').elementHandle().then(h=>h.contentFrame());
  await start();
  await p.evaluate(async pw=>{
   const C=JarvisCollection,V=JarvisVersions,local=localStorage;
   const cfg={crypto,local,locks:navigator.locks,fresh:()=>true,profile:'personal',clock:()=>0};
   const s=C.create(cfg),put=(task,note)=>s.confirm(s.preview('save',{task,note,reminder:'alert',at:1000}),true,pw);
   await put('Shared','old');s.select(-1);await put('Independent','same time');
   const m=V.create({...cfg,latest:276});
   await m.commit(await m.preview(275,r=>r.raw?2:0),true,()=>true);
   s.select(0);await put('Shared','current');
   const a=JarvisRecovery.create(cfg);await a.confirm(await a.preview('personal',pw),true,[0],pw);
  },pw);
  await start();
  const all=()=>p.evaluate(()=>JSON.stringify(localStorage)),before=await all();
  for(const v of [271,272,273,274]){
   await preview(v,'blocked');a.ok(await p.isHidden('#apply'));a.equal(await all(),before);
   a.match(await p.innerText('#status'),lang==='tr'?/tekrar gösterilebilir/:/repeat an alert/);
  }
  await change(276);
  const oldPair=await raw();
  await (await frame()).evaluate(async pw=>{
    const s=JarvisCollection.create({profile:'personal',crypto,locks:navigator.locks,local:localStorage,clock:()=>0,fresh:()=>true});
    await s.recall(pw);s.select(2);
    await s.confirm(s.preview('save',{...s.state().items[2],at:2000}),true,pw);
  },pw);
  await start();const moved=await raw();await change(274);a.deepEqual(await raw(),moved);
  const exercise=async(stage,rows)=>stage.evaluate(async({pw,rows})=>{
   const key='jarvis.lab.conversation.jarvis.community.v1.memory.task-context';
   const m=new Map([[key,rows[0][0]],[key+'.seen',rows[0][1]]]);
   const local={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)};
   let now=1000;
   const open=async()=>{const s=JarvisCollection.create({profile:'personal',crypto,local,locks:navigator.locks,clock:()=>now,fresh:()=>true});await s.recall(pw);return s};
   const s=await open(),first=await s.due();now=2000;
   return [first,await s.due(),await (await open()).due()];
  },{pw,rows});
  // Reproduce the original reader's behavior in memory without ever selecting it on unsafe data.
  a.deepEqual(await exercise(await frame(),oldPair),['alert\nalert\nalert',null,null]);
  a.deepEqual(await exercise(await frame(),moved),['alert\nalert','alert',null]);
  await change(275);a.deepEqual(await exercise(await frame(),oldPair),['alert\nalert',null,null]);
  await change(276);a.deepEqual(await exercise(await frame(),oldPair),['alert\nalert',null,null]);
  a.deepEqual(await raw(),moved);a.deepEqual(errors,[]);
  console.log('PASS',lang,'blocked=271-274 legacy=3 current=2 rescheduled=2+1 restart=0 external=0');
  await ctx.close();
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
