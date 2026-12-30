'use strict';
const a=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {chromium}=require('playwright-core');
const J=require('../web/merge-journal.js');
const checkPanel=require('./assert-main-recovery.cjs');
const panel=process.argv.includes('--main-panel');
const url=require('node:url').pathToFileURL(path.join(__dirname,'../dist/Jarvis-Community-v'+require('../package.json').version+(panel?'-Ana-Panel.html':'-Yazma-Kesintisi.html'))).href;
(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'jarvis215-')),pids=[],errors=[];
 let ctx;
 async function tab(){
   const p=await ctx.newPage();
   p.setDefaultTimeout(20000);
   p.on('pageerror',e=>errors.push(e.message));
   p.on('request',r=>{if(r.url()!==url)errors.push('unexpected request')});
   await p.addInitScript(()=>{
     window.writes=0;window.starts=0;const originalTx=IDBDatabase.prototype.transaction;IDBDatabase.prototype.transaction=function(...args){if(args[1]==="readwrite")window.starts++;return originalTx.apply(this,args)};
     for(const name of ['add','put','delete','clear']){
       const original=IDBObjectStore.prototype[name];
       IDBObjectStore.prototype[name]=function(...args){
         window.writes++;return original.apply(this,args);
       };
     }
   });
   await p.goto(url);
   await p.waitForFunction(()=>!document.querySelector('#status').textContent.includes('kontrol ediliyor'));
   a.equal(await p.evaluate(()=>navigator.onLine),false);
   return p;
 }
 async function boot(width=360){
   if(ctx)await ctx.close();
   ctx=await chromium.launchPersistentContext(dir,{executablePath:process.env.CHROME_PATH,offline:true,viewport:{width,height:820},serviceWorkers:'block',args:['--disable-background-networking','--disable-sync']});
   const c=await ctx.browser().newBrowserCDPSession();
   const pid=(await c.send('SystemInfo.getProcessInfo')).processInfo.find(v=>v.type==='browser').id;
   a.ok(!pids.includes(pid));pids.push(pid);
   return tab();
 }
 const read=p=>p.evaluate(()=>JarvisInterrupt.load());
 async function choose(p,n,r){
   await p.check('#note'+n);await p.check('#reminder'+r);
   a.equal(await p.isDisabled('#apply'),true);
   await p.check('#agree');
   a.equal(await p.isEnabled('#apply'),true);
 }
 // Hold a read transaction until both independent writers have queued.
 async function gate(p){
   await p.evaluate(()=>new Promise((resolve,reject)=>{
     const q=indexedDB.open(JarvisInterrupt.database,1);
     q.onerror=()=>reject(q.error);
     q.onsuccess=()=>{
       const db=q.result,tx=db.transaction('trials'),store=tx.objectStore('trials');
       window.hold=true;
       const until=Date.now()+15000;
       function loop(){
         if(window.hold&&Date.now()<until)store.get('active').onsuccess=loop;
       }
       tx.oncomplete=()=>db.close();
       loop();resolve();
     };
   }));
 }
 async function prepare(p){
   await p.click('#start');await p.waitForSelector('#noteA');
   await p.check('#cut');await choose(p,'A','B');await p.click('#apply');
   await p.getByText(/Yazma yarıda/).waitFor();
   return read(p);
 }
 async function verify(p,saved){
   await p.waitForFunction(()=>document.querySelector('#heading').textContent==='Birleştirilmiş görev'&&!document.querySelector('#trial').hidden);
   a.deepEqual(await read(p),saved);await checkPanel(p,saved);
   const d=J.read(saved.raw),v=d.result.state.tasks.find(x=>x.id===d.key);
   a.equal(await p.textContent('#note'),v.note.text);
   a.ok((await p.textContent('#reminder')).includes(new Date(v.reminder.at).toISOString().slice(11,16)));
   a.equal(await p.isDisabled('#apply'),true);
   a.equal(await p.isChecked('#agree'),false);
   a.equal(await p.locator('input[type=radio]:enabled').count(),0);
   a.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 }
 try{
   const one=await boot();
   for(const [index,[left,right]] of [['AB','BA'],['AB','BA'],['AA','BB'],['AA','BB']].entries()){
     const pending=await prepare(one),two=await tab(),pages=[one,two];
     await two.setViewportSize({width:1280,height:820});
     const d=J.read(pending.raw);
     a.equal(pending.attempt,1);a.deepEqual(await read(two),pending);
     await Promise.all(pages.map(async(p,i)=>{
       await choose(p,...(i?right:left));
       await p.evaluate(()=>{window.starts=window.writes=0;window.late=document.querySelector('#apply').onclick});
     }));
     await checkPanel(one,pending);await checkPanel(two,pending);await gate(one);
     const first=index%2;
     try{
       for(const i of [first,1-first]){
         await pages[i].evaluate(()=>document.querySelector('#apply').click());
         await pages[i].waitForFunction(()=>window.starts===1);
       }
       a.equal(await one.evaluate(()=>window.hold),true);
       for(const p of pages)a.equal(await p.evaluate(()=>window.writes),0);
     }finally{await one.evaluate(()=>{window.hold=false})}
     await Promise.all(pages.map(p=>p.getByText('Birleştirilmiş görev',{exact:true}).waitFor()));
     const saved=await read(one),result=J.read(saved.raw);
     const winner=first?right:left;
     a.deepEqual(result.result.picks,{note:winner[0],reminder:winner[1]});
     a.deepEqual({...result,result:null},d);
     const state=result.result.state,target=s=>s.tasks.find(v=>v.id===d.key);
     a.deepEqual(target(state).note,target(d[winner[0]]).note);
     a.deepEqual(target(state).reminder,target(d[winner[1]]).reminder);
     a.deepEqual(state.history,d.base.history);
     a.deepEqual(state.tasks.filter(t=>t.id!==d.key),d.base.tasks.filter(t=>t.id!==d.key));
     a.equal(state.tasks.filter(t=>t.id===d.key).length,1);
     for(const [i,p] of pages.entries()){
       await verify(p,saved);await p.evaluate(()=>window.late());
       a.equal(await p.evaluate(()=>window.writes),i===first?1:0);
       a.equal(await p.evaluate(()=>window.starts),1);
     }
     await two.reload();await verify(two,saved);
     a.equal(await two.evaluate(()=>window.writes),0);
     await two.close();
     console.log(JSON.stringify({queued:2,first:first+1,left,right,winner,writes:1,lateWrites:0,originals:true,views:2}));
   }
   for(const fallback of [false,true]){
     await prepare(one);
     if(fallback)await ctx.addInitScript(()=>{delete window.BroadcastChannel});
     const idle=await tab();
     await choose(idle,'B','A');await choose(one,'A','B');
     await one.click('#apply');await one.getByText('Birleştirilmiş görev',{exact:true}).waitFor();
     await verify(idle,await read(one));
     a.equal(await idle.evaluate(()=>window.writes),0);
     await idle.close();
     console.log(JSON.stringify({passiveTabUpdated:true,fallback,staleConsent:false}));
   }
   a.deepEqual(errors,[]);console.log('PASS',panel?'main-panel':'lab',ctx.browser().version());
 }finally{if(ctx)await ctx.close();fs.rmSync(dir,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
