'use strict';
const a=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {chromium}=require('playwright-core');
const url=require('node:url').pathToFileURL(path.join(__dirname,'../dist/Jarvis-Community-v'+require('../package.json').version+'-Depo-Aktarimi.html')).href;
(async()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'jarvis232-'));
 const source=path.join(root,'source'),target=path.join(root,'target');
 const profiles=['A','B'],rows={},copies={},ids={},errors=[];
 let ctx,boots=0;
 async function tab(width){
   const page=await ctx.newPage();
   page.setDefaultTimeout(90000);
   await page.setViewportSize({width,height:880});
   page.on('pageerror',e=>errors.push(e.message));
   page.on('request',r=>{if(r.url()!==url)errors.push('outside request')});
   await page.addInitScript(()=>{
     window.writes=[];
     for(const method of ['put','add','delete','clear']){
       const original=IDBObjectStore.prototype[method];
       IDBObjectStore.prototype[method]=function(value,key){
         this.transaction.addEventListener('complete',()=>writes.push([method,key]));
         return original.apply(this,arguments);
       };
     }
   });
   await page.goto(url);await ready(page);
   a.equal(await page.evaluate(()=>navigator.onLine),false);
   return page;
 }
 const ready=p=>p.waitForFunction(()=>!document.querySelector('#profile').disabled&&document.querySelector('#primary').textContent!=='—');
 async function boot(dir){
   if(ctx)await ctx.close();
   ctx=await chromium.launchPersistentContext(dir,{executablePath:process.env.CHROME_PATH,offline:true,serviceWorkers:'block',args:['--disable-gpu','--renderer-process-limit=2','--disable-background-networking','--disable-sync']});
   boots++;return tab(360);
 }
 async function pick(p,k){await p.selectOption('#profile',k);await ready(p)}
 const read=(p,k)=>p.evaluate(k=>JarvisTransfer.access(k),k);
 const noPrimary=async(p,k)=>a.ok(await p.evaluate(async k=>!(await indexedDB.databases()).some(x=>x.name===JarvisTransfer.names(k).primary),k));
 const writes=p=>p.evaluate(()=>window.writes);
 async function pair(p,k){
   await pick(p,k);await p.click('#pair');
   await p.waitForFunction(()=>document.querySelector('#receiver').value.length>0);
   return p.inputValue('#receiver');
 }
 async function deliver(p,copy,ok=false){
   await p.fill('#incoming',copy.text);await p.fill('#proof',copy.code);
   await p.click('#receive');await ready(p);
   a.match(await p.textContent('#bridgeStatus'),ok?/saklandı/:/reddedildi/);
 }
 const remote={},local={};
 async function send(p,k){
   await p.fill('#destination',ids[k]);await p.click('#send');await ready(p);
   await p.waitForSelector('#result');
   return {text:await p.inputValue('#outgoing'),code:await p.inputValue('#code')};
 }
 async function preview(p,k){
   await p.fill('#remotePacket',remote[k].text);await p.fill('#remoteCode',remote[k].code);
   await p.click('#reviewConflict');await ready(p);await p.waitForSelector('#options');
   a.equal(await p.locator('.conflictRow').count(),2);
   a.match(await p.textContent('#deletedSide-1'),/Silme sürümü 3/);
   a.ok((await p.textContent('#localSide-1')).includes('İkinci '+k));
   a.match(await p.textContent('#deletedSide'),/Silme sürümü 2/);
   a.ok((await p.textContent('#localSide')).includes('Güncel '+k));
   a.ok((await p.textContent('#localSide')).includes('2027-01-08T16:30'));
   for(const id of ['keep','archive','confirmChoice'])a.equal(await p.isChecked('#'+id),false);
   a.ok(await p.isDisabled('#resolveConflict'));
   a.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 }
 async function approve(p,choice){
   const other=choice==='keep'?'archive':'keep';
   await p.check('#'+choice);await p.check('#confirmChoice');
   a.ok(await p.isDisabled('#resolveConflict'));
   await p.check('#'+other+'-1');await p.check('#confirmChoice-1');
   a.ok(await p.isEnabled('#resolveConflict'));
   await p.check('#'+other);
   a.ok(!await p.isChecked('#confirmChoice'));
   a.ok(await p.isChecked('#confirmChoice-1'));
   a.ok(await p.isDisabled('#resolveConflict'));
   await p.check('#'+choice);await p.check('#confirmChoice');
 }
 try{
   let p=await boot(target);
   for(const k of profiles)ids[k]=await pair(p,k);
   p=await boot(source);
   for(const k of profiles){
     await pick(p,k);await p.click('#seed');await p.waitForSelector('#snapshot');
     rows[k]=(await read(p,k)).live;copies[k]=await send(p,k);
   }
   p=await boot(target);
   for(const k of profiles){
     await pick(p,k);await deliver(p,copies[k],true);
     await p.click('#preview');await p.check('#agree');await p.click('#apply');await ready(p);
     const victim=rows[k].state.tasks[3];
     await p.selectOption('#target',victim.id);
     await p.fill('#memo','Güncel '+k);await p.fill('#alarmName','Kontrol '+k);
     await p.fill('#when','2027-01-08T16:30');
     await p.click('#saveEdit');await ready(p);
     await p.selectOption('#target',rows[k].state.tasks[2].id);
     await p.fill('#memo','İkinci '+k);await p.fill('#alarmName','Uyarı '+k);
     await p.fill('#when','2027-01-09T17:35');
     await p.click('#saveEdit');await ready(p);
     local[k]=(await read(p,k)).live;
     a.equal(local[k].state.tasks[3].note.text,'Güncel '+k);
     a.equal(local[k].state.tasks[3].reminder.at,Date.UTC(2027,0,8,16,30));
   }
   p=await boot(source);
   for(const k of profiles){
     await pick(p,k);await p.selectOption('#target',rows[k].state.tasks[3].id);
     await p.check('#confirmRemove');await p.click('#removeTask');await ready(p);
     await p.selectOption('#target',rows[k].state.tasks[2].id);
     await p.check('#confirmRemove');await p.click('#removeTask');await ready(p);
     remote[k]=await send(p,k);
     a.equal((await read(p,k)).live.state.tasks.length,2);
   }
   console.log('PASS two independent profiles, receiver edited note and reminder, source deleted both IDs');
   for(const k of profiles){
     const choice=k==='A'?'keep':'archive';
     p=await boot(target);await pick(p,k);
     await preview(p,k);
     await p.check('#'+choice);a.ok(await p.isDisabled('#resolveConflict'));
     await p.check('#confirmChoice');await p.click('#discardChoice');
     a.deepEqual((await read(p,k)).live,local[k]);a.deepEqual(await writes(p),[]);
     await preview(p,k);
     await p.selectOption('#decisionCut','during');await approve(p,choice);
     await p.click('#resolveConflict');await p.getByText(/Karar yazılıyor/).waitFor();
     a.deepEqual(await writes(p),[]);
     p=await boot(target);await pick(p,k);
     a.deepEqual((await read(p,k)).live,local[k]);a.deepEqual(await writes(p),[]);
     a.ok(await p.isHidden('#options'));
     console.log('PASS',k,'cancel and mid-write close retained exact local state, no replay');
     const second=await tab(1280);await pick(second,k);
     for(const page of [p,second]){
       await preview(page,k);await page.selectOption('#decisionCut','after');
       await approve(page,page===p?choice:k==='A'?'archive':'keep');
     }
     await p.click('#resolveConflict');await p.getByText(/Karar kaydedildi/).waitFor();
     await second.evaluate(()=>document.querySelector('#resolveConflict').click());
     const stored=await p.evaluate(name=>new Promise((resolve,reject)=>{
       const r=indexedDB.open(name);
       r.onerror=()=>reject(r.error);
       r.onsuccess=()=>{
         const db=r.result,t=db.transaction('trial'),q=t.objectStore('trial').get('live');
         t.oncomplete=()=>{db.close();resolve(q.result)};
       };
     }),await p.evaluate(k=>JarvisTransfer.names(k).primary,k));
     a.deepEqual([...await writes(p),...await writes(second)],[['put','live']]);
     const entries=stored.resolution.entries;
     a.deepEqual(entries.map(e=>e.choice),[choice,k==='A'?'archive':'keep']);
     a.deepEqual(entries.map(e=>e.task),local[k].state.tasks.slice(2).reverse());
     a.deepEqual(stored.state.history.map(x=>x.action),['delete','delete','restore']);
     a.deepEqual(stored.state.history.slice(0,2),JSON.parse(JSON.parse(remote[k].text).packet.raw).history);
     a.deepEqual(stored.state.tasks,local[k].state.tasks.filter(t=>t.id!==entries.find(e=>e.choice==='archive').task.id));
     p=await boot(target);await pick(p,k);await p.waitForSelector('#snapshot');
     a.deepEqual((await read(p,k)).live,stored);
     a.ok((await p.textContent('#decisionStatus')).includes('Güncel '+k));
     a.ok((await p.textContent('#decisionStatus')).includes('Kontrol '+k));
     a.ok(await p.isHidden('#decisionInput'));
     a.ok((await p.textContent('#decisionStatus')).includes('İkinci '+k));
     for(const e of entries)a.equal(await p.locator('#reminders [data-task="'+e.task.id+'"]').count(),e.choice==='keep'?1:0);
     a.ok(await p.evaluate(async k=>{try{await JarvisTransfer.access(k,'resolveConflict',{approved:true,choice:'keep'});return false}catch{return true}},k));
     a.deepEqual(await writes(p),[]);
     console.log('PASS',k,choice,'batch one commit before reply, exact note/time/history, sibling intact, stale and replay blocked');
   }
   a.deepEqual(errors,[]);
   console.log('PASS',ctx.browser().version(),boots,'offline launches 360/1280');
 }finally{if(ctx)await ctx.close();fs.rmSync(root,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
