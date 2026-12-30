'use strict';
const a=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {chromium}=require('playwright-core');
const J=require('../web/merge-journal.js');
const checkPanel=require('./assert-main-recovery.cjs');
const panel=process.argv.includes('--main-panel');
const url=require('node:url').pathToFileURL(path.join(__dirname,'../dist/Jarvis-Community-v'+require('../package.json').version+(panel?'-Ana-Panel.html':'-Yazma-Kesintisi.html'))).href;
(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'jarvis216-')),pids=[],errors=[];
 let ctx;
 async function tab(){
   const p=await ctx.newPage();
   p.setDefaultTimeout(20000);
   p.on('pageerror',e=>errors.push(e.message));
   p.on('request',r=>{if(r.url()!==url)errors.push('unexpected request')});
   await p.addInitScript(()=>{
     window.posts=0;
     const send=BroadcastChannel.prototype.postMessage;
     BroadcastChannel.prototype.postMessage=function(...args){window.posts++;return send.apply(this,args)};
     // Simulate a throttled observer until the writer tab has closed.
     const interval=window.setInterval;
     window.setInterval=(fn,ms,...args)=>interval(()=>{if(!window.defer)fn(...args)},ms);
     for(const type of ['focus','visibilitychange']){
       window.addEventListener(type,e=>{if(window.defer)e.stopImmediatePropagation()},true);
     }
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
   let writer=await boot();
   for(const [index,pair] of ['AB','BA','AA','BB'].entries()){
     const before=await prepare(writer),d=J.read(before.raw);
     const observer=await tab();
     await observer.setViewportSize({width:index%2?1280:360,height:820});
     await choose(observer,...[...pair].map(x=>x==='A'?'B':'A'));
     await observer.evaluate(()=>{window.defer=true;window.old=document.querySelector('#apply').onclick});
     await writer.check('#quiet');await choose(writer,...pair);
     await writer.evaluate(()=>{window.posts=window.writes=0});
     await writer.click('#apply');
     await writer.getByText(/Bildirim gönderilmeden kaydedildi/).waitFor();
     a.deepEqual(await writer.evaluate(()=>[posts,writes]),[0,1]);
     await writer.close();
     a.ok(writer.isClosed());
     a.equal(await observer.isEnabled('#apply'),true);
     const saved=await read(observer),result=J.read(saved.raw);
     a.deepEqual({...result,result:null},d);
     a.deepEqual(result.result.picks,{note:pair[0],reminder:pair[1]});
     const state=result.result.state,t=s=>s.tasks.find(x=>x.id===d.key);
     a.deepEqual(t(state),{...t(d.base),note:t(d[pair[0]]).note,reminder:t(d[pair[1]]).reminder});
     a.deepEqual(state.tasks.filter(x=>x.id!==d.key),d.base.tasks.filter(x=>x.id!==d.key));
     a.equal(state.tasks.length,d.base.tasks.length);
     a.deepEqual(state.history,d.base.history);
     const early=index%2===1;
     if(early)await observer.click('#apply');
     else await observer.evaluate(()=>{window.defer=false});
     await verify(observer,saved);
     await observer.evaluate(()=>window.old());
     a.deepEqual(await observer.evaluate(()=>[writes,posts]),[0,0]);
     a.deepEqual(await read(observer),saved);
     writer=await boot(index%2?360:1280);
     await verify(writer,saved);
     a.deepEqual(await writer.evaluate(()=>[writes,posts,starts]),[0,0,0]);
     console.log(JSON.stringify({pair,writerClosed:true,posts:0,mergeWrites:1,mode:early?'stale click':'poll',observerWrites:0,originalsPreserved:true,restarted:true,reopenWrites:0}));
   }
   a.deepEqual(errors,[]);console.log('PASS',panel?'main-panel':'lab',ctx.browser().version(),pids.length,'distinct browser processes');
 }finally{if(ctx)await ctx.close();fs.rmSync(dir,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
