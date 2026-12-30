'use strict';
const a=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {chromium}=require('playwright-core');
const url=require('node:url').pathToFileURL(path.join(__dirname,'../dist/Jarvis-Community-v'+require('../package.json').version+'-Yedek-Merkezi.html')).href;
(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'jarvis221-')),ids=[],errors=[];
 let ctx;
 async function tab(width){
   const p=await ctx.newPage();p.setDefaultTimeout(25000);
   await p.setViewportSize({width,height:850});
   p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(r.url()!==url)errors.push('outside request')});
   await p.addInitScript(()=>{
     window.changes=0;window.commits=0;window.aborts=0;
     const transact=IDBDatabase.prototype.transaction;
     IDBDatabase.prototype.transaction=function(...args){
       const tx=transact.apply(this,args);
       if(args[1]==='readwrite'){
         tx.addEventListener('complete',()=>window.commits++);
         tx.addEventListener('abort',()=>window.aborts++);
       }
       return tx;
     };
     const put=IDBObjectStore.prototype.put;
     IDBObjectStore.prototype.put=function(value,key){
       if(String(key).startsWith('live'))window.changes++;
       return put.apply(this,arguments);
     };
   });
   await p.goto(url);await p.waitForSelector('#snapshot');
   a.equal(await p.evaluate(()=>navigator.onLine),false);
   return p;
 }
 async function boot(){
   if(ctx)await ctx.close();
   ctx=await chromium.launchPersistentContext(dir,{executablePath:process.env.CHROME_PATH,offline:true,serviceWorkers:'block',args:['--disable-background-networking','--disable-sync']});
   const c=await ctx.browser().newBrowserCDPSession();
   const pid=(await c.send('SystemInfo.getProcessInfo')).processInfo.find(x=>x.type==='browser').id;
   a.ok(!ids.includes(pid));ids.push(pid);
   return [await tab(360),await tab(1280)];
 }
 const read=p=>p.evaluate(()=>JarvisBackupFlow.access());
 async function current(p,slot,n,versions){
   await p.waitForFunction(([k,n,b])=>document.querySelector('#profile').value===k&&
     document.querySelectorAll('#tasks .entry').length===n&&!document.querySelector('#create').disabled&&
     (!b||document.querySelector('#backup').options.length===b&&!document.querySelector('#backup').disabled),[slot,n,versions]);
   const x=await read(p);
   a.equal(x.head.slot,slot);a.equal(x.current.tasks.length,n);
   for(const t of x.current.tasks){
     const q='[data-task="'+t.id+'"]';
     a.ok((await p.textContent('#tasks '+q)).includes(t.title));
     a.ok((await p.textContent('#notes '+q)).includes(t.note.text));
     a.equal(await p.getAttribute('#notes '+q,'data-note'),t.note.id);
     a.equal(await p.getAttribute('#reminders '+q,'data-reminder'),t.reminder.id);
     a.equal(await p.getAttribute('#reminders '+q+' time','datetime'),new Date(t.reminder.at).toISOString());
   }
   for(const id of ['tasks','notes','reminders'])a.equal(await p.locator('#'+id+' > div').count(),n);
   a.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   a.equal(await p.isChecked('#agree'),false);
   a.ok(await p.isDisabled('#apply'));
   return x;
 }
 async function compare(p,n){
   await p.click('#compare');await p.getByText(/bütünlük doğrulandı/).waitFor();
   a.equal(await p.locator('#rows input').count(),n);
 }
 async function select(p,indices){
   for(const index of indices)await p.locator('#rows input').nth(index).check();
   await p.click('#preview');await p.check('#agree');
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
       if(String(key).startsWith('live')&&row.tasks.length===4){
         request.addEventListener('success',function beforeCommit(){
           if(request.transaction.mode==='readwrite')debugger;
         });
       }
       return request;
     };
   });
   let timer;
   const paused=new Promise((resolve,reject)=>{
     timer=setTimeout(()=>reject(Error('no precommit pause')),25000);
     cdp.once('Debugger.paused',e=>{clearTimeout(timer);resolve(e)});
   });
   await p.click('#apply');
   a.equal((await paused).callFrames[0].functionName,'beforeCommit');
   control.send('Browser.crash').catch(()=>{});
   const pid=ids.at(-1);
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
 } async function snapshot(p){
   return p.evaluate(async()=>{
     const f=JarvisBackupFlow,x=await f.access();
     return {x,bytes:await f.access('open',x,{id:x.catalog[0].id})};
   });
 }
 async function unchanged(p,k,baseline){
   await current(p,k,2,1);
   a.deepEqual(await snapshot(p),baseline);
   a.equal(await p.locator('#rows input:checked').count(),0);
   a.equal(await p.isVisible('#approval'),false);
   a.equal(await p.inputValue('#mode'),'normal');
 }
 async function zero(p){
   a.deepEqual(await p.evaluate(()=>[changes,commits,aborts]),[0,0,0]);
 }
 try{
   let [p,q]=await boot();
   for(const k of ['A','B']){
     if(k==='B')await p.selectOption('#profile',k);
     const original=await current(p,k,4);
     await p.click('#create');await current(p,k,4,1);
     await p.click('#simulate');await current(p,k,2,1);
     await current(q,k,2,1);
     const base=await snapshot(p);
     for(const mode of ['quota','interrupt','crash']){
       await compare(p,2);
       if(mode!=='crash')await p.selectOption('#mode',mode);
       await select(p,[0,1]);
       await p.evaluate(()=>{window.changes=window.aborts=window.commits=0});
       if(mode==='crash')await crashAtWrite(p);
       else{
         await p.click('#apply');
         await p.locator('#notice[data-error=true]').waitFor();
         a.match(await p.textContent('#status'),mode==='quota'?/alanı yetersiz.*Önceki kayıt korundu/:/Yazma kesildi.*Önceki kayıt korundu/);
         a.deepEqual(await p.evaluate(()=>[changes,commits,aborts]),[mode==='quota'?0:1,0,1]);
         await unchanged(p,k,base);await unchanged(q,k,base);
       }
       [p,q]=await boot();
       for(const page of [p,q]){
         await unchanged(page,k,base);
         await page.evaluate(()=>document.querySelector('#apply').click());await zero(page);
       }
       console.log(JSON.stringify({k,mode,unchanged:true,restored:0,approval:false,reopenWrites:0}));
     }
     await compare(p,2);await select(p,[0,1]);
     await p.selectOption('#mode','quota');a.equal(await p.isDisabled('#apply'),true);
     await p.selectOption('#mode','normal');await p.click('#preview');
     a.equal(await p.isChecked('#agree'),false);
     await p.check('#agree');await p.click('#apply');
     const done=await current(p,k,4,1);
     a.deepEqual(done.current.tasks,[...base.x.current.tasks,...original.current.tasks.slice(2)]);
     a.equal(done.current.history.filter(e=>e.action==='restore').length,2);
     a.deepEqual(await p.evaluate(()=>[changes,commits,aborts]),[1,1,0]);
     a.deepEqual(await current(q,k,4,1),done);
     [p,q]=await boot();
     for(const page of [p,q]){
       a.deepEqual(await current(page,k,4,1),done);
       await compare(page,0);await zero(page);
     }
     console.log(JSON.stringify({k,mode:'fresh consent',restored:2,writes:1,reopenWrites:0}));
   }
   a.deepEqual(errors,[]);
   console.log('PASS',ctx.browser().version(),ids.length,'browser processes, offline, 360/1280');
 }finally{if(ctx)await ctx.close();fs.rmSync(dir,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
