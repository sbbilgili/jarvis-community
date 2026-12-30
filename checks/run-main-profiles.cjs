'use strict';
const a=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {chromium}=require('playwright-core');
const url=require('node:url').pathToFileURL(path.join(__dirname,'../dist/Jarvis-Community-v'+require('../package.json').version+'-Profil-Paneli.html')).href;
(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'jarvis218-')),ids=[],errors=[];
 let ctx;
 async function tab(width){
   const p=await ctx.newPage();p.setDefaultTimeout(12000);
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
 async function wrong(p,k){
   const x=await read(p);
   await p.selectOption('#backup',k);await p.click('#preview');
   await p.getByText(/Yanlış yedek/).waitFor();
   a.equal(await p.textContent('#detail'),'');a.equal(await p.isDisabled('#apply'),true);
   a.deepEqual(await read(p),x);
   a.ok(await p.evaluate(async slot=>{try{await ProfileRecovery.access('preview',await ProfileRecovery.access(),slot);return false}catch{return true}},k));
 }
 try{
   let [one,two]=await boot();
   const initialA=await view(one,'A',2);
   await wrong(one,'B');await preview(one,'A');
   await one.evaluate(async()=>{
     const R=ProfileRecovery,s=R.session(),x=await R.access(),b=await R.access('preview',x,'A'),p=s.preview(x,b);
     window.old=async()=>{try{await R.access('restore',x,'A',{session:s,ticket:p.ticket,approved:true});return false}catch{return true}};
   });
   await two.selectOption('#profile','B');
   const initialB=await view(two,'B',2);
   await view(one,'B',2);a.equal(await one.textContent('#detail'),'');
   await wrong(two,'A');await two.selectOption('#profile','A');await view(one,'A',2);
   a.ok(await one.evaluate(()=>window.old()));
   a.deepEqual((await read(one)).live.current,initialA);
   console.log('PASS wrong backups x2, profile A-B-A, stale confirmation, hidden DOM cleared');
   const saved={};
   for(const k of ['A','B']){
     if(k==='B')await one.selectOption('#profile','B');
     await view(one,k,2);await view(two,k,2);
     const before=k==='A'?initialA:initialB;
     await preview(one,k);await one.click('#cancel');await view(one,k,2);
     await Promise.all([preview(one,k),preview(two,k)]);
     await Promise.all([one,two].map(p=>p.evaluate(()=>document.querySelector('#apply').click())));
     saved[k]=await view(one,k,3);a.deepEqual(await view(two,k,3),saved[k]);
     a.deepEqual(saved[k].tasks.slice(0,2),before.tasks);
     a.equal(saved[k].history.at(-1).action,'restore');
     const count=await one.evaluate(()=>changes)+await two.evaluate(()=>changes);
     a.equal(count,k==='A'?1:2);
     await one.selectOption('#backup',k);await one.click('#preview');
     await one.getByText(/eksik görev yok/).waitFor();await view(one,k,3);
     console.log('PASS',k,'single restore, unchanged current tasks, linked notes and reminders, no duplicate');
   }
   ;[one,two]=await boot();
   a.deepEqual(await view(one,'B',3),saved.B);await two.selectOption('#profile','A');
   a.deepEqual(await view(one,'A',3),saved.A);a.deepEqual(await view(two,'A',3),saved.A);
   a.equal(await one.evaluate(()=>changes)+await two.evaluate(()=>changes),0);
   a.deepEqual(await one.evaluate(async()=>[(await indexedDB.databases()).map(x=>x.name),localStorage.length,sessionStorage.length]),[['jarvis-lab-two-profiles-218'],0,0]);
   a.deepEqual(errors,[]);
   console.log('PASS',ctx.browser().version(),ids.length,'processes, offline, 360 and 1280 px, restart preserved both profiles');
 }finally{if(ctx)await ctx.close();fs.rmSync(dir,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
