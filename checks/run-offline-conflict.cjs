const {chromium}=require('playwright-core');
const a=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH});
 try{
  for(const width of [360,1280]){
   const p=await b.newPage({viewport:{width,height:850}});
   p.setDefaultTimeout(10000);
   const errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   p.on('request',r=>{if(!r.url().startsWith('file:'))errors.push(r.url())});
   await p.addInitScript(()=>{
     window.calls=[];
     for(const [obj,keys] of [[Storage.prototype,['getItem','setItem','removeItem']],[navigator.mediaDevices,['getUserMedia','getDisplayMedia']],[window,['fetch','open']]]){
       if(obj)for(const k of keys)obj[k]=()=>window.calls.push(k);
     }
   });
   await p.goto(pathToFileURL(resolve(__dirname,'../dist/Jarvis-Community-v'+require('../package.json').version+'-Cakisma.html')).href);
   const click=k=>p.click('#'+k),text=k=>p.textContent('#'+k);
   a.deepEqual(errors,[]);
   const pick=(key,id)=>p.selectOption('#'+key,id);
   const steps=async(...keys)=>{for(const k of keys)await click(k)};
   for(const choice of ['edit','delete']){
     await click('reset');
     const base=await text('list'),history=await text('history');
     a.equal(await p.locator('input:checked').count(),0);
     a.ok(await p.isDisabled('#apply'));
     await steps('edit','agree','delete');a.ok(await p.isDisabled('#apply'));
     await steps('agree','cancel');a.equal(await text('list'),base);
     await steps('delete','agree','restart');a.ok(await p.isDisabled('#apply'));
     await steps('edit','agree','change');a.ok(await p.isDisabled('#apply'));
     a.match(await text('edited'),/Ana giriş/);
     a.equal(await text('list'),base);a.equal(await text('history'),history);
     await click(choice);a.ok(await p.isDisabled('#apply'));
     await steps('agree','apply','restart');
     const active=await text('list');
     a.match(active,/Yeni ekip.*14:00/);
     a.match(await text('archive'),/Ana giriş.*16:00/);
     a.equal(await p.locator('#history li').count(),choice==='edit'?3:2);
     if(choice==='edit')a.match(active,/Ana giriş.*16:00/);
     else a.doesNotMatch(active,/Ana giriş|16:00|11:00/);
     a.ok(await p.isDisabled('#apply'));a.ok(await p.isDisabled('#edit'));a.ok(await p.isDisabled('#delete'));
     await p.click('summary');a.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
     await p.click('summary');
   }
   a.deepEqual(await p.evaluate(()=>window.calls),[]);a.deepEqual(errors,[]);
   console.log('PASS',width,b.version(),'both decisions, cancellation, changed note, restart, history, no external requests or storage/media calls');
   await p.close();
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
