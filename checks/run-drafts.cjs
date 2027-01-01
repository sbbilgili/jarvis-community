'use strict';
const a=require('node:assert/strict'),{chromium}=require('playwright-core'),path=require('node:path');
const url=require('node:url').pathToFileURL(path.join(__dirname,'../dist/Jarvis-rc300-A03.html')).href;
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--disable-gpu','--no-zygote','--disable-background-networking','--disable-dev-shm-usage','--js-flags=--jitless']});
 try{
 for(const round of [1,2])for(const [lang,width] of [['tr',360],['en',1200]]){
  const ctx=await b.newContext({offline:true,serviceWorkers:'block',viewport:{width,height:910}});
  const p=await ctx.newPage(),errors=[],pw='only-example-278';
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
  const file=await p.evaluate(async pw=>{
   const make=profile=>JarvisCollection.create({profile,local:localStorage,crypto,locks:navigator.locks,clock:()=>0,fresh:()=>true});
   const put=(s,task,note)=>s.confirm(s.preview('save',{task,note,reminder:'alarm',at:2100000000000}),true,pw);
   const s=make('personal');await put(s,'A','old');const file=await s.backup(pw,pw);
   await put(s,'A','edit');s.select(-1);await put(s,'B','independent');await put(make('work'),'C','work');return file;
  },pw);
  await start();await change(274);
  const all=()=>p.evaluate(()=>JSON.stringify(localStorage)),old=await all();
  await start();a.equal(await p.locator('iframe').count(),0);
  await preview(274,'error',pw+'x');await preview(274);await key('cancel');a.equal(await all(),old);
  await change(274);a.equal(await all(),old);
  async function blank(){
   const f=await frame();
   await f.click('#access');await f.fill('#pass',pw);await f.click('#recall');await f.waitForSelector('#result[data-code=recalled]');
   await f.click('#add');return f;
  }
  const f=await blank();await f.fill('#task','Draft');await f.fill('#note','Bir\nTwo');await f.fill('#rem','Alarm');await f.fill('#at','2038-01-01T10:00');
  a.equal(await all(),old);
  await p.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'));delete document.hidden});
  const q=await ctx.newPage();await q.goto(url);await q.waitForSelector('#stage [data-locked]');
  await q.evaluate(async({pw,file})=>{
   const s=JarvisCollection.create({profile:'personal',local:localStorage,crypto,locks:navigator.locks,clock:()=>0,fresh:()=>true});
   await s.recall(pw);await s.confirm(await s.restore(file,pw),true,pw);
  },{pw,file});
  await p.waitForSelector('#stage [data-locked]');const changed=await all();
  await preview(274,'blocked');a.equal(await all(),changed);
  await preview(300);a.match(await p.innerText('#status'),/değiştirilecek|will be replaced/);await key('cancel');a.equal(await all(),changed);await change(300);
  await key('draftRestore');a.equal(await (await frame()).inputValue('#note'),'');
  const g=await blank();await key('draftRestore');a.equal(await g.inputValue('#note'),'Bir\nTwo');
  const before=await all();
  await p.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})));
  await p.waitForSelector('#stage [data-locked]');await change(300);
  const h=await blank();await key('draftRestore');
  a.equal(await h.inputValue('#task'),'Draft');a.equal(await h.inputValue('#rem'),'Alarm');a.ok((await h.inputValue('#at')).startsWith('2038-01-01T10:00'));
  a.equal(await all(),before);a.deepEqual(errors,[]);
  console.log('PASS',lang,round,'draft lock visibility persisted-event jcb cancel archive unchanged external=0');
  await ctx.close();
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
