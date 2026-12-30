'use strict';
const a=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {chromium}=require('playwright-core');
const J=require('../web/merge-journal.js');
const url=require('node:url').pathToFileURL(path.join(__dirname,'../dist/Jarvis-Community-v'+require('../package.json').version+'-Yanit-Kaybi.html')).href;
(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'jarvis213-')),pids=[],errors=[];
 let ctx;
 async function tab(){
   const p=await ctx.newPage();
   p.setDefaultTimeout(5500);
   p.on('pageerror',e=>errors.push(e.message));
   p.on('request',r=>{if(r.url()!==url)errors.push('unexpected request')});
   await p.addInitScript(()=>{
     window.writes=0;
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
 const raw=p=>p.evaluate(()=>JarvisJournal.load());
 async function pick(p,n,r){
   await p.check('#note'+n);await p.check('#reminder'+r);await p.check('#agree');
   a.equal(await p.isEnabled('#apply'),true);
 }
 try{
   let p=await boot();
   for(const [note,reminder] of ['BA','AB','AA','BB']){
     await p.click('#start');await p.waitForSelector('#noteA');
     const before=await raw(p),d=J.read(before);
     await pick(p,note,reminder);
     p=await boot(1280);
     a.equal(await raw(p),before);
     a.equal(await p.locator('input:checked').count(),0);
     a.equal(await p.isDisabled('#apply'),true);
     const stale=await tab();await pick(stale,note==='A'?'B':'A',reminder);
     await pick(p,note,reminder);
     await p.click('#apply');await p.getByText(/Yanıt kayboldu/).waitFor();
     a.equal(await p.evaluate(()=>writes),1);
     const after=await raw(p);
     await stale.click('#apply');await stale.getByText(/Kayıt doğrulanamadı/).waitFor();
     a.equal(await stale.evaluate(()=>writes),0);
     a.equal(await raw(stale),after);
     for(const width of [360,1280]){
       p=await boot(width);
       a.match(await p.textContent('#status'),/tekrarlanmadı/);
       a.equal(await raw(p),after);
       const restored=J.read(after),state=restored.result.state;
       a.deepEqual({...restored,result:null},d);
       a.deepEqual(restored.result.picks,{note,reminder});
       const task=x=>x.tasks.find(t=>t.id===d.key);
       a.deepEqual(task(state).note,task(d[note]).note);
       a.deepEqual(task(state).reminder,task(d[reminder]).reminder);
       a.deepEqual(state.history,d.base.history);
       a.equal(state.tasks.length,2);a.equal(state.tasks.filter(t=>t.id===d.key).length,1);
       a.equal(await p.textContent('#note'),task(state).note.text);
       a.ok((await p.textContent('#reminder')).includes(reminder==='A'?'13:00':'16:00'));
       a.equal(await p.isChecked('#agree'),false);a.equal(await p.isDisabled('#apply'),true);
       await p.evaluate(()=>document.querySelector('#apply').click());
       a.equal(await p.evaluate(()=>writes),0);
       a.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
     }
     console.log(JSON.stringify({note,reminder,offline:true,mergeWrites:1,staleWrites:0,restartWrites:0,originalsPreserved:true}));
   }
   a.deepEqual(errors,[]);console.log('PASS',ctx.browser().version(),pids.length,'distinct browser processes');
 }finally{if(ctx)await ctx.close();fs.rmSync(dir,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
