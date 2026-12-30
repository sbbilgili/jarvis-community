'use strict';
const a=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {chromium}=require('playwright-core');
const J=require('../web/merge-journal.js');
const checkPanel=require('./assert-main-recovery.cjs');
const panel=process.argv.includes('--main-panel');
const url=require('node:url').pathToFileURL(path.join(__dirname,'../dist/Jarvis-Community-v'+require('../package.json').version+(panel?'-Ana-Panel.html':'-Yazma-Kesintisi.html'))).href;
(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'jarvis214-')),pids=[],errors=[];
 let ctx;
 async function tab(){
   const p=await ctx.newPage();
   p.setDefaultTimeout(12000);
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
 const read=p=>p.evaluate(()=>JarvisInterrupt.load());
 async function choose(p,n,r){
   await p.check('#note'+n);await p.check('#reminder'+r);
   a.equal(await p.isDisabled('#apply'),true);
   await p.check('#agree');
   a.equal(await p.isEnabled('#apply'),true);
 }
 async function crashAtWrite(p){
   // Pause in request success, before the transaction can finish. Only the
   // disposable offline browser launched above receives Browser.crash.
   const browser=ctx.browser(),cdp=await ctx.newCDPSession(p);
   const control=await browser.newBrowserCDPSession();
   await cdp.send('Debugger.enable');
   await p.evaluate(()=>{
     const put=IDBObjectStore.prototype.put;
     IDBObjectStore.prototype.put=function(row,key){
       const request=put.apply(this,arguments);
       if(key==='active'&&row.attempt===null&&JSON.parse(row.raw).result){
         request.addEventListener('success',function beforeCommit(){
           if(request.transaction.mode==='readwrite')debugger;
         });
       }
       return request;
     };
   });
   let timer;
   const paused=new Promise((resolve,reject)=>{
     timer=setTimeout(()=>reject(Error('no precommit pause')),12000);
     cdp.once('Debugger.paused',e=>{clearTimeout(timer);resolve(e)});
   });
   await p.click('#apply');
   a.equal((await paused).callFrames[0].functionName,'beforeCommit');
   control.send('Browser.crash').catch(()=>{});
   const pid=pids.at(-1);
   for(let i=0;i<200;i++){
     await new Promise(resolve=>setTimeout(resolve,50));
     try{process.kill(pid,0)}catch(e){
       if(e.code!=='ESRCH')throw e;
       console.log('precommit pause confirmed, temporary browser exited');
       ctx=null;
       return;
     }
   }
   throw Error('temporary browser still running');
 }
 try{
   let p=await boot();
   for(const [note,reminder] of ['AB','BA','AA','BB']){
     await p.click('#start');await p.waitForSelector('#noteA');
     const original=await read(p),d=J.read(original.raw);
     a.equal(original.attempt,null);
     if(panel){
       const waiting=await tab();
       await choose(waiting,note==='A'?'B':'A',reminder==='A'?'B':'A');
       await checkPanel(waiting,original);
       a.equal(await waiting.isChecked('#agree'),true);
     }
     await choose(p,note,reminder);
     await checkPanel(p,original);await crashAtWrite(p);
     p=await boot(1280);
     const recovered=await read(p);
     a.deepEqual(recovered,{raw:original.raw,attempt:1});
     await checkPanel(p,recovered);a.match(await p.textContent('#status'),/yarıda/);
     a.equal(await p.locator('input:checked').count(),0);
     a.equal(await p.isDisabled('#apply'),true);
     await p.evaluate(()=>document.querySelector('#apply').click());
     a.equal(await p.evaluate(()=>writes),0);
     const stale=await tab();
     await checkPanel(stale,recovered);
     a.equal(await stale.locator('input:checked').count(),0);
     await choose(stale,'A','B');
     await choose(p,note,reminder);
     await p.click('#cancel');a.equal(await p.locator('input:checked').count(),0);
     await p.check('#cut');await choose(p,note,reminder);
     await p.click('#apply');
     await p.waitForFunction(async()=> (await JarvisInterrupt.load()).attempt===2);
     await p.waitForSelector('#noteA');
     a.deepEqual(await read(p),{raw:original.raw,attempt:2});
     await stale.waitForFunction(()=>document.querySelector('#apply').disabled);
     await stale.evaluate(()=>document.querySelector('#apply').click());
     await stale.getByText(/Yazma yarıda/).waitFor();
     a.equal(await stale.evaluate(()=>writes),0);
     a.equal(await p.locator('input:checked').count(),0);
     await choose(p,note,reminder);await p.click('#apply');
     await p.getByText(/Tamamlanmış kayıt/).waitFor();
     const saved=await read(p),done=J.read(saved.raw);
     a.equal(saved.attempt,null);
     a.deepEqual({...done,result:null},d);
     const state=done.result.state,t=x=>x.tasks.find(v=>v.id===d.key);
     a.deepEqual(t(state).note,t(d[note]).note);
     a.deepEqual(t(state).reminder,t(d[reminder]).reminder);
     a.deepEqual(state.history,d.base.history);
     a.equal(state.tasks.length,2);
     a.equal(state.tasks.filter(v=>v.id===d.key).length,1);
     p=await boot();
     a.deepEqual(await read(p),saved);await checkPanel(p,saved);
     a.equal(await p.isDisabled('#apply'),true);
     a.equal(await p.isChecked('#agree'),false);
     a.equal(await p.evaluate(()=>writes),0);
     a.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
     console.log(JSON.stringify({note,reminder,openTabs:panel?2:1,pausedAt:'put success before commit',crashed:true,originalsIntact:true,staleWrites:0,retry:'explicit',mergedTasks:1,reopenWrites:0}));
   }
   a.deepEqual(errors,[]);console.log('PASS',panel?'main-panel':'lab',ctx.browser().version(),pids.length,'distinct browser processes');
 }finally{if(ctx)await ctx.close();fs.rmSync(dir,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
