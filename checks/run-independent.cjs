'use strict';
const a=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {chromium}=require('playwright-core');
const url=require('node:url').pathToFileURL(path.join(__dirname,'../dist/Jarvis-Community-v'+require('../package.json').version+'-Depo-Aktarimi.html')).href;
(async()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'jarvis230-'));
 const source=path.join(root,'source'),target=path.join(root,'target'),wrong=path.join(root,'wrong');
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
   ctx=await chromium.launchPersistentContext(dir,{executablePath:process.env.CHROME_PATH,offline:true,serviceWorkers:'block',args:['--disable-background-networking','--disable-sync']});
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
 async function inspect(p,k){
   await noPrimary(p,k);
   const copy=await p.evaluate(async k=>{
     const s=JarvisTransfer.session();
     const view=await JarvisTransfer.access(k,'preview',{session:s});s.cancel();return view.state;
   },k);
   a.deepEqual(copy,rows[k].state);
 }
 try{
   let p=await boot(target);
   for(const k of profiles)ids[k]=await pair(p,k);
   p=await boot(source);
   for(const k of profiles){
     await pick(p,k);await p.click('#seed');await p.waitForSelector('#snapshot');
     rows[k]=(await read(p,k)).live;
     await p.fill('#destination',ids[k]);await p.click('#send');await p.waitForSelector('#result');
     copies[k]={text:await p.inputValue('#outgoing'),code:await p.inputValue('#code')};
     a.equal(copies[k].code.length,64);
     a.deepEqual(JSON.parse(JSON.parse(copies[k].text).packet.raw),rows[k].state);
   }
   p=await boot(wrong);
   for(const k of profiles){
     a.notEqual(await pair(p,k),ids[k]);await deliver(p,copies[k]);
     await noPrimary(p,k);a.equal((await read(p,k)).exists,false);
   }
   a.deepEqual(await writes(p),[]);
   console.log('PASS same display names in an unrelated browser profile refused');
   p=await boot(target);
   for(const k of profiles){
     await pick(p,k);const c=copies[k],other=copies[k==='A'?'B':'A'];
     a.equal(await p.inputValue('#receiver'),ids[k]);
     const before=await writes(p);
     for(const bad of [other,{...c,text:c.text.slice(1)},{...c,code:other.code},{...c,text:c.text.replace('Doğu','Batı')}]){
       await deliver(p,bad);await noPrimary(p,k);a.equal((await read(p,k)).exists,false);
     }
     a.deepEqual(await writes(p),before);
     await deliver(p,c,true);await inspect(p,k);
     a.equal(await p.evaluate(async({k,c})=>{
       try{await JarvisTransfer.access(k,'receive',{...c,approved:true});return false}catch{return true}
     },{k,c}),true);
     console.log('PASS',k,'4 invalid imports and duplicate rejected, stored backup verified, no primary');
   }
   p=await boot(target);
   for(const k of profiles)await inspect(p,k);
   a.deepEqual(await writes(p),[]);
   const structural=process.argv.includes('--structure');
   if(structural||process.argv.includes('--refresh')){
     const incomplete={};
     const newer={},fresh={},duplicate={};
     p=await boot(source);
     for(const k of profiles){
       await pick(p,k);
       const task=rows[k].state.tasks[3];
       await p.selectOption('#target',task.id);
       await p.fill('#taskName','Yeni görev '+k);await p.check('#completed');
       await p.fill('#memo','Yeni not '+k);await p.fill('#alarmName','Yeni tur '+k);
       await p.fill('#when','2027-01-02T16:25');
       await p.click('#saveEdit');await p.getByText(/ana kayda kaydedildi/).waitFor();
       newer[k]=(await read(p,k)).live;
       const expected=structuredClone(rows[k]);expected.state.revision++;
       const t=expected.state.tasks[3];
       t.title='Yeni görev '+k;t.done=true;t.note.text='Yeni not '+k;
       t.reminder.title='Yeni tur '+k;t.reminder.at=Date.UTC(2027,0,2,16,25);
       a.deepEqual(newer[k],expected);
       if(structural){
         const victim=rows[k].state.tasks[2];
         await p.selectOption('#target',victim.id);
         a.ok(await p.isDisabled('#removeTask'));
         await p.check('#confirmRemove');await p.click('#removeTask');await ready(p);
         const deleted=(await read(p,k)).live.state;
         a.deepEqual(deleted.history,[{action:'delete',revision:3,ids:[victim.id,victim.note.id,victim.reminder.id]}]);
         a.equal(deleted.tasks.length,3);
         await p.fill('#taskName',victim.title);await p.fill('#memo','Yeni kimlik '+k);
         await p.fill('#alarmName','Yeni saha alarmı');await p.fill('#when','2027-01-04T10:20');
         await p.click('#addTask');await ready(p);
         newer[k]=(await read(p,k)).live;
         const final=newer[k].state,added=final.tasks.at(-1);
         a.equal(final.revision,4);a.deepEqual(final.history,deleted.history);
         a.deepEqual(final.tasks.slice(0,-1),deleted.tasks);
         a.equal(added.title,victim.title);a.notEqual(added.id,victim.id);
         a.equal(added.note.taskId,added.id);a.equal(added.reminder.taskId,added.id);
         a.equal(added.reminder.at,Date.UTC(2027,0,4,10,20));
         incomplete[k]=await p.evaluate(({bad,target})=>{
           bad.state.history=[];return JarvisTransfer.sendCopy(bad,target,true);
         },{bad:newer[k],target:ids[k]});
       }
       for(const set of [fresh,duplicate]){
         await p.fill('#destination',ids[k]);await p.click('#send');await ready(p);await p.waitForSelector('#result');
         set[k]={text:await p.inputValue('#outgoing'),code:await p.inputValue('#code')};
       }
       a.notEqual(fresh[k].code,duplicate[k].code);
     }
     async function compare(page,copy,ok){
       await page.fill('#incoming',copy.text);await page.fill('#proof',copy.code);
       await page.click('#compareCopy');await ready(page);
       if(ok){
         await page.waitForSelector('#updateBox');
         a.ok(await page.isDisabled('#replaceCopy'));
         a.equal(await page.isChecked('#permitCopy'),false);
         a.match(await page.textContent('#versionInfo'),structural?/1 → 4/:/1 → 2/);
         if(structural){
           a.match(await page.textContent('#changes'),/1 yeni · 1 silinen · 1 düzenlenen/);
           a.equal(await page.isChecked('#permitDelete'),false);
           await page.check('#permitCopy');a.ok(await page.isDisabled('#replaceCopy'));
           await page.check('#permitDelete');a.ok(await page.isEnabled('#replaceCopy'));
         }
       }else{
         a.match(await page.textContent('#bridgeStatus'),/reddedildi/);
         a.ok(await page.isHidden('#updateBox'));
       }
     }
     for(const k of profiles){
       p=await boot(target);await pick(p,k);await inspect(p,k);
       if(structural){
         await compare(p,incomplete[k],false);await inspect(p,k);a.deepEqual(await writes(p),[]);
         const rejected=await p.evaluate(async({k,c,base})=>{
           const session=JarvisTransfer.session();
           const arg={...c,base,session,approved:true,deleteApproved:false};
           const view=await JarvisTransfer.access(k,'compareCopy',arg);
           try{await JarvisTransfer.access(k,'replaceCopy',{...arg,ticket:view.ticket});return false}catch{return true}
         },{k,c:fresh[k],base:copies[k].code});
         a.equal(rejected,true);await inspect(p,k);a.deepEqual(await writes(p),[]);
         console.log('PASS',k,'valid checksum but missing deletion history refused, no deletion without separate consent');
       }
       await compare(p,fresh[k],true);await p.check('#permitCopy');await p.click('#cancelCopy');
       await inspect(p,k);a.deepEqual(await writes(p),[]);
       await compare(p,fresh[k],true);
       await p.check('#breakCopy');await p.check('#permitCopy');await p.click('#replaceCopy');
       await p.getByText(/Yazma sürüyor/).waitFor();a.deepEqual(await writes(p),[]);
       p=await boot(target);await pick(p,k);await inspect(p,k);
       a.equal((await read(p,k)).base,copies[k].code);
       a.equal(await p.isChecked('#permitCopy'),false);
       a.deepEqual(await writes(p),[]);
       console.log('PASS',k,'cancel and browser closure during staged pin kept original backup and cleared approval');
       const c=fresh[k];
       for(const bad of [copies[k],fresh[k==='A'?'B':'A'],{...c,text:c.text.slice(0,-3)},{...c,code:copies[k].code}]){
         await compare(p,bad,false);
       }
       await inspect(p,k);a.deepEqual(await writes(p),[]);
       const second=await tab(1280);await pick(second,k);
       for(const page of [p,second]){
         await compare(page,c,true);
         a.ok((await page.textContent('#changes')).includes('Yeni not '+k));
         await page.check('#permitCopy');
       }
       await Promise.all([p,second].map(page=>page.evaluate(()=>document.querySelector('#replaceCopy').click())));
       for(const page of [p,second])await ready(page);
       a.deepEqual([...await writes(p),...await writes(second)],[['put','pin'],['put','packet']]);
       rows[k]=newer[k];await inspect(p,k);
       a.equal((await read(p,k)).base,c.code);
       console.log('PASS',k,'one atomic replacement for two simultaneous approvals');
       p=await boot(target);await pick(p,k);
       for(const bad of [copies[k],c,duplicate[k],{...c,text:c.text.slice(1)}])await compare(p,bad,false);
       a.deepEqual(await writes(p),[]);await inspect(p,k);
       console.log('PASS',k,'stale, replayed, repackaged duplicate and damaged copies rejected, revision',rows[k].state.revision,'intact');
       delete duplicate[k];
     }
     p=await boot(target);
     for(const k of profiles){await inspect(p,k);delete fresh[k]}
     a.deepEqual(await writes(p),[]);
   }
   await ctx.close();ctx=null;
   // Delete only this run's disposable source, after both persisted copies were read.
   a.ok(fs.existsSync(path.join(source,'Default')));
   fs.rmSync(source,{recursive:true,force:false});
   a.equal(fs.existsSync(source),false);a.ok(fs.existsSync(target));
   for(const k of profiles)delete copies[k];
   console.log('PASS full synthetic source directory removed after independent verification');
   p=await boot(target);
   for(const k of profiles){
     await pick(p,k);await inspect(p,k);
     await p.click('#preview');await p.waitForSelector('#approval');
     a.ok(await p.isDisabled('#apply'));await p.check('#agree');await p.click('#cancel');
     await noPrimary(p,k);a.ok(await p.isDisabled('#apply'));
     await p.click('#preview');await p.waitForSelector('#approval');await p.check('#agree');
     await pick(p,k==='A'?'B':'A');a.equal(await p.isChecked('#agree'),false);
     await noPrimary(p,k);
   }
   a.deepEqual(await writes(p),[]);
   p=await boot(target);const q=await tab(1280);
   for(const k of profiles){
     for(const page of [p,q]){
       await pick(page,k);await noPrimary(page,k);a.equal(await page.isChecked('#agree'),false);
       await page.click('#preview');await page.waitForSelector('#approval');
       a.ok(await page.isDisabled('#apply'));await page.check('#agree');
     }
     const count=(await writes(p)).length+(await writes(q)).length;
     await Promise.all([p,q].map(page=>page.evaluate(()=>document.querySelector('#apply').click())));
     for(const page of [p,q]){
       await page.waitForSelector('#snapshot');await ready(page);
       const current=await read(page,k);
       a.deepEqual(current.live.state,rows[k].state);a.equal(current.used,true);
       if(structural){
         const victim=rows[k].state.history[0].ids[0];
         a.equal(await page.locator('[data-task="'+victim+'"]').count(),0);
         a.equal(current.live.state.history.length,1);
       }
       for(const t of rows[k].state.tasks){
         const sel=' [data-task="'+t.id+'"]';
         a.ok((await page.textContent('#tasks'+sel)).includes(t.title));
         a.ok((await page.textContent('#notes'+sel)).includes(t.note.text));
         a.equal(await page.getAttribute('#reminders'+sel+' time','datetime'),new Date(t.reminder.at).toISOString());
       }
       a.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
     }
     const after=[...await writes(p),...await writes(q)];
     a.equal(after.length-count,2);
     a.equal(after.filter(x=>x[1]==='live').length,k==='A'?1:2);
     console.log('PASS',k,'cancel, switch, restart, fresh consent, concurrent restore once, 4 tasks/notes/reminders');
   }
   p=await boot(target);
   for(const k of profiles){
     await pick(p,k);a.deepEqual((await read(p,k)).live.state,rows[k].state);
     a.ok(await p.isDisabled('#apply'));a.ok(await p.isDisabled('#preview'));
     a.ok(await p.evaluate(async k=>{
       try{await JarvisTransfer.access(k,'restore',{approved:true,session:JarvisTransfer.session()});return false}catch{return true}
     },k));
   }
   a.deepEqual(await writes(p),[]);a.deepEqual(errors,[]);a.equal(fs.existsSync(source),false);
   console.log('PASS',ctx.browser().version(),boots,'offline browser launches, 360/1280, zero replay');
 }finally{if(ctx)await ctx.close();fs.rmSync(root,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
