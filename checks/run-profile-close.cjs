'use strict';
const a=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {chromium}=require('playwright-core');
const url=require('node:url').pathToFileURL(path.join(__dirname,'../dist/Jarvis-Community-v'+require('../package.json').version+'-Profil-Paneli.html')).href;
(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'jarvis219-')),ids=[],errors=[];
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
 async function boot(expected){
   if(ctx)await ctx.close();
   ctx=await chromium.launchPersistentContext(dir,{executablePath:process.env.CHROME_PATH,offline:true,serviceWorkers:'block',args:['--disable-background-networking','--disable-sync']});
   const c=await ctx.browser().newBrowserCDPSession();
   const pid=(await c.send('SystemInfo.getProcessInfo')).processInfo.find(x=>x.type==='browser').id;
   a.ok(!ids.includes(pid));ids.push(pid);
   if(expected)await ctx.addInitScript(k=>{window.leak=false;new MutationObserver(()=>{const foreign=k==="A"?"Bahçe":"Atölye";if(document.querySelector("#snapshot:not([hidden])")?.textContent.includes(foreign))window.leak=true}).observe(document,{subtree:true,childList:true,attributes:true})},expected);
   return [await tab(360),await tab(1280)];
 }
 const read=p=>p.evaluate(()=>ProfileRecovery.access());
 async function view(p,k,n){
   await p.waitForFunction(({k,n})=>document.querySelector('#profile').value===k&&!document.querySelector('#snapshot').hidden&&document.querySelectorAll('#tasks .entry').length===n,{k,n});
   const state=(await read(p)).live.current;
   const foreign=k==='A'?'Bahçe':'Atölye';
   for(const name of ['tasks','notes','reminders','detail']){
     a.ok(!(await p.textContent('#'+name)).includes(foreign));
   }
   for(const t of state.tasks){
     const q='[data-task="'+t.id+'"]';
     a.ok((await p.textContent('#tasks '+q)).includes(t.title));
     a.ok((await p.textContent('#notes '+q)).includes(t.note.text));
     a.equal(await p.getAttribute('#notes '+q,'data-note'),t.note.id);
     a.equal(await p.getAttribute('#reminders '+q,'data-reminder'),t.reminder.id);
     a.equal(await p.getAttribute('#reminders '+q+' time','datetime'),new Date(t.reminder.at).toISOString());
   }
   for(const name of ['tasks','notes','reminders'])a.equal(await p.locator('#'+name+' > div').count(),n);
   a.equal(await p.isChecked('#agree'),false);
   a.equal(await p.isDisabled('#apply'),true);
   a.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   return state;
 }
 async function preview(p,k){
   await p.selectOption('#backup',k);await p.click('#preview');
   await p.check('#agree');a.ok(await p.isEnabled('#apply'));
 }
 // Pause an actual request after put succeeds but before commit. In the
 // second path suppress delivery of the completion callback to the page.
 async function arm(writer,phase){
   await writer.evaluate(phase=>{
     window.posts=0;window.phase='';
     BroadcastChannel.prototype.postMessage=function(){window.posts++};
     const original=IDBObjectStore.prototype.put;
     IDBObjectStore.prototype.put=function(value,key){
       const q=original.apply(this,arguments),tx=this.transaction;
       if(!key.startsWith('live'))return q;
       if(phase==='before'){
         const until=Date.now()+30000;
         const pump=()=>{
           if(Date.now()>until){tx.abort();return}
           this.get(key).onsuccess=pump;
         };
         q.onsuccess=()=>{window.phase='before';pump()};
       }else{
         tx.oncomplete=()=>{window.phase='after'};
       }
       return q;
     };
   },phase);
 }
 async function prepareObserver(p,source){
   await preview(p,source);
   await p.evaluate(async ({k,normal})=>{
     const R=ProfileRecovery,s=R.session(),x=await R.access(),b=await R.access('preview',x,k),ticket=s.preview(x,b).ticket;
     window.replay=async()=>{try{await R.access('restore',x,k,{session:s,ticket,approved:true});return false}catch{return true}};
     if(normal){window.resume=()=>{};return}
     // Reproduce the race where the survivor has not refreshed since preview.
     const open=indexedDB.open.bind(indexedDB);
     window.resume=()=>{indexedDB.open=open};
     indexedDB.open=(...args)=>{
       const req=open(...args);
       req.addEventListener('success',e=>{e.stopImmediatePropagation();req.result.close()},{once:true});
       return req;
     };
   },{k:source,normal:process.argv.includes('--normal')});
 }
 try{
   let [writer,survivor]=await boot();
   const baseline={A:await view(writer,'A',2)};
   await writer.selectOption('#profile','B');
   baseline.B=await view(survivor,'B',2);
   await writer.selectOption('#profile','A');await view(survivor,'A',2);
   const expected=structuredClone(baseline);
   for(const phase of ['before','after'])for(const source of ['A','B']){
     const target=source==='A'?'B':'A';
     if((await read(writer)).head.slot!==source)await writer.selectOption('#profile',source);
     await view(writer,source,2);await view(survivor,source,2);
     const original=await read(writer);
     const backup=await writer.evaluate(async k=>ProfileRecovery.access('preview',await ProfileRecovery.access(),k),source);
     const session=require('../web/profile-recovery.js').session();
     const plan=session.preview(original,backup);
     const complete=session.commit(original,backup,plan.ticket,true).current;
     await preview(writer,source);await prepareObserver(survivor,source);
     await arm(writer,phase);await writer.click('#apply');
     await writer.waitForFunction(mode=>window.phase===mode,phase);
     a.equal(await writer.evaluate(()=>window.posts),0);
     // Issue the profile change while a pre-commit restore still owns the store.
     if(process.argv.includes('--normal'))await writer.close();
     await survivor.evaluate(slot=>{
       window.resume();
       const select=document.querySelector('#profile');
       select.value=slot;select.dispatchEvent(new Event('change'));
     },target);
     if(!writer.isClosed())await writer.close();
     a.ok(writer.isClosed());
     a.deepEqual(await view(survivor,target,expected[target].tasks.length),expected[target]);
     a.equal(await survivor.evaluate(()=>window.replay()),true);
     a.equal(await survivor.evaluate(()=>changes),0);
     a.equal(await survivor.textContent('#detail'),'');
     if(phase==='after')expected[source]=complete;
     [writer,survivor]=await boot(target);
     for(const page of [writer,survivor]){
       a.deepEqual(await view(page,target,expected[target].tasks.length),expected[target]);
       a.equal(await page.evaluate(()=>window.leak),false);
       a.equal(await page.inputValue('#backup'),'');
       a.equal(await page.evaluate(()=>changes),0);
     }
     await survivor.selectOption('#profile',source);
     for(const page of [writer,survivor]){
       a.deepEqual(await view(page,source,expected[source].tasks.length),expected[source]);
       a.equal(await page.evaluate(()=>changes),0);
     }
     if(phase==='before'){
       await writer.selectOption('#backup',source);await writer.click('#preview');
       await writer.waitForSelector('#approval');a.equal(await writer.isDisabled('#apply'),true);
       await writer.click('#cancel');
     }else{
       await writer.selectOption('#backup',source);await writer.click('#preview');
       await writer.getByText(/eksik görev yok/).waitFor();
     }
     console.log(JSON.stringify({phase,source,target,closed:true,sourceTasks:expected[source].tasks.length,foreignFrames:0,replayBlocked:true,observerWrites:0,reopenWrites:0}));
   }
   a.deepEqual(errors,[]);console.log('PASS',ctx.browser().version(),ids.length,'distinct browser processes');
 }finally{if(ctx)await ctx.close();fs.rmSync(dir,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
