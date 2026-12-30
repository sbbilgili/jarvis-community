'use strict';
const a=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {chromium}=require('playwright-core');
const L=require('../web/identity-backup.js');
const html=fs.readFileSync(path.join(__dirname,'../dist/Jarvis-Community-v'+require('../package.json').version+'-Kimlikli-Yedek.html'),'utf8');
const origin='https://jarvis.invalid/';
(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'identity-210-')),pids=[];
 let context;
 async function boot(){
   if(context)await context.close();
   context=await chromium.launchPersistentContext(dir,{executablePath:process.env.CHROME_PATH,serviceWorkers:'block',args:['--disable-background-networking','--disable-sync']});
   const s=await context.browser().newBrowserCDPSession();
   const pid=(await s.send('SystemInfo.getProcessInfo')).processInfo.find(p=>p.type==='browser').id;
   a.ok(!pids.includes(pid));pids.push(pid);
   await context.route('**/*',r=>r.request().url()===origin?r.fulfill({contentType:'text/html',body:html}):r.abort());
   const page=context.pages()[0]||await context.newPage();await page.goto(origin);return page;
 }
 try{
   const f=L.fixture(),key=f.current.history[0].ids[0],first=await boot();
   // Only the harness saves synthetic strings, never the consent object.
   await first.evaluate(f=>{
     const l=JarvisIdentity,r=f.current;
     localStorage.setItem('old',f.past);localStorage.setItem('current',l.encode(r));
     window.ticket=l.session().preview(r,f.past,r.history[0].ids[0]).ticket;
   },f);
   const second=await boot();
   const restored=await second.evaluate(profile=>{
     const l=JarvisIdentity,s=l.session(),raw=localStorage.getItem('old'),current=l.read(localStorage.getItem('current'),profile).state;
     if(window.ticket||s.commit(current,raw,window.ticket,true))throw Error('stale');
     const plan=s.preview(current,raw,current.history[0].ids[0]);
     const next=s.commit(current,raw,plan.ticket,true);
     localStorage.setItem('current',l.encode(next));return next;
   },f.current.profile);
   a.deepEqual(restored.tasks,[...f.current.tasks,JSON.parse(f.past).tasks[1]]);
   const third=await boot();
   const again=await third.evaluate(profile=>{
     const l=JarvisIdentity,r=l.read(localStorage.getItem('current'),profile).state;
     if(l.session().preview(r,localStorage.getItem('old'),r.history[0].ids[0]))throw Error('replayed');
     const deleted=l.remove(r,r.history[0].ids[0]);
     localStorage.setItem('current',l.encode(deleted));return r;
   },f.current.profile);
   a.deepEqual(again,restored);
   const fourth=await boot(),raw=await fourth.evaluate(()=>localStorage.getItem('current'));
   const final=L.read(raw,f.current.profile).state;
   a.deepEqual(final,L.remove(restored,key));
   a.deepEqual(final.tasks,f.current.tasks);a.deepEqual(final.history.map(e=>e.action),['delete','restore','delete']);
   console.log(JSON.stringify({pids,stable:true,staleConsent:false,duplicate:false,events:final.history.map(e=>e.action)}));
 }finally{if(context)await context.close();fs.rmSync(dir,{recursive:true,force:true,maxRetries:4})}
})().catch(e=>{console.error(e);process.exitCode=1});
