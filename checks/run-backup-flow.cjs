'use strict';
const a=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {chromium}=require('playwright-core');
const url=require('node:url').pathToFileURL(path.join(__dirname,'../dist/Jarvis-Community-v'+require('../package.json').version+'-Yedek-Merkezi.html')).href;
(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'jarvis220-')),ids=[],errors=[];
 let ctx;
 async function tab(width){
   const p=await ctx.newPage();p.setDefaultTimeout(25000);
   await p.setViewportSize({width,height:850});
   p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(r.url()!==url)errors.push('outside request')});
   await p.addInitScript(()=>{
     window.changes=0;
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
 async function replace(p,id,raw){
   return p.evaluate(async({id,raw})=>new Promise((resolve,reject)=>{
     const q=indexedDB.open(JarvisBackupFlow.database);
     q.onsuccess=()=>{
       const db=q.result,tx=db.transaction('rows','readwrite');
       tx.objectStore('rows').put(raw,'backup'+id);
       tx.oncomplete=()=>{db.close();resolve()};tx.onabort=()=>reject(tx.error);
     };
   }),{id,raw});
 }
 const bytes=(p,x)=>p.evaluate(x=>JarvisBackupFlow.access('open',x,{id:x.catalog[0].id}),x);
 try{
   let [p,q]=await boot();
   const original={},snapshot={},raw={};
   for(const slot of ['A','B']){
     if(slot==='B')await p.selectOption('#profile','B');
     original[slot]=(await current(p,slot,4)).current;
     await p.click('#create');
     const x=await current(p,slot,4,1);
     raw[slot]=await bytes(p,x);a.deepEqual(JSON.parse(raw[slot]),original[slot]);
     await compare(p,0);
     await replace(p,x.catalog[0].id,raw[slot].slice(0,-1));
     await p.click('#simulate');await p.locator('#notice[data-error=true]').waitFor();
     a.deepEqual(await read(p),x);await current(p,slot,4,1);
     await replace(p,x.catalog[0].id,raw[slot]);
     console.log('PASS broken backup blocks simulated deletion',slot);
     await p.click('#simulate');snapshot[slot]=await current(p,slot,2,1);
     await compare(p,2);a.equal(await p.locator('[data-kind=edited]').count(),1);
     a.equal(await p.locator('[data-kind=same]').count(),1);
     await select(p,[0]);await p.click('#cancel');
     a.deepEqual(await read(p),snapshot[slot]);
     console.log('PASS create/verify/compare/cancel',slot);
   }
   await current(q,'B',2,1);
   const b=snapshot.B,id=b.catalog[0].id;
   for(const damaged of [raw.B.slice(0,-3),raw.A,raw.B.replace('Doğu','Güney')]){
     await replace(p,id,damaged);await p.click('#compare');await p.locator('#notice[data-error=true]').waitFor();
     a.equal(await p.textContent('#rows'),'');a.deepEqual(await read(p),b);
   }
   await replace(p,id,raw.B);await compare(p,2);await select(p,[0]);
   await replace(p,id,raw.A);await p.click('#apply');await p.locator('#notice[data-error=true]').waitFor();
   a.deepEqual(await read(p),b);await replace(p,id,raw.B);
   console.log('PASS truncated, foreign, edited and post-approval swapped backup, no writes to live records');
   await compare(p,2);await select(p,[1]);
   await q.selectOption('#profile','A');await current(p,'A',2,1);
   a.equal(await p.textContent('#detail'),'');a.equal(await p.textContent('#rows'),'');
   await compare(p,2);await select(p,[0]);
   await p.locator('#rows input').nth(1).check();a.ok(await p.isDisabled('#apply'));
   await p.click('#cancel');await compare(p,2);await select(p,[1]);await p.click('#apply');
   const first=await current(p,'A',3,1);
   a.deepEqual(first.current.tasks,[...snapshot.A.current.tasks,original.A.tasks[3]]);
   await compare(p,1);await p.click('#create');await current(p,'A',3,2);
   await compare(p,0);await p.selectOption('#backup',first.catalog[0].id);
   await compare(p,1);await select(p,[0]);await p.click('#apply');
   const aState=await current(p,'A',4,2);
   a.deepEqual(aState.current.tasks,[...first.current.tasks,original.A.tasks[2]]);
   await compare(p,0);
   console.log('PASS A individual selection, changed selection revoked, two revisions, local edits preserved');
   await p.selectOption('#profile','B');
   for(const page of [p,q]){
     await current(page,'B',2,1);await compare(page,2);await select(page,[0,1]);
     await page.evaluate(()=>window.changes=0);
   }
   await Promise.all([p,q].map(page=>page.evaluate(()=>document.querySelector('#apply').click())));
   const bState=await current(p,'B',4,1);await current(q,'B',4,1);
   a.equal(await p.evaluate(()=>changes)+await q.evaluate(()=>changes),1);
   a.deepEqual(bState.current.tasks,[...snapshot.B.current.tasks,...original.B.tasks.slice(2)]);
   await compare(p,0);
   console.log('PASS B two selections, two tabs, one live write');
   ;[p,q]=await boot();
   a.deepEqual((await current(p,'B',4,1)).current,bState.current);
   await q.selectOption('#profile','A');
   a.deepEqual((await current(p,'A',4,2)).current,aState.current);
   a.equal(await p.evaluate(()=>changes)+await q.evaluate(()=>changes),0);
   a.deepEqual(await p.evaluate(async()=>[(await indexedDB.databases()).map(x=>x.name),localStorage.length,sessionStorage.length]),[['jarvis-synthetic-flow-220'],0,0]);
   a.deepEqual(errors,[]);console.log('PASS',ctx.browser().version(),ids.length,'browser processes, offline, 360/1280, both profiles intact');
 }finally{if(ctx)await ctx.close();fs.rmSync(dir,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
