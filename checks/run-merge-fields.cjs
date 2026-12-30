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
   await p.goto(pathToFileURL(resolve(__dirname,'../dist/Jarvis-Community-v'+require('../package.json').version+'-Birlesim.html')).href);
   const click=k=>p.click('#'+k),text=k=>p.textContent('#'+k);
   a.deepEqual(errors,[]);
   const pick=(key,id)=>p.selectOption('#'+key,id);
   const steps=async(...keys)=>{for(const k of keys)await click(k)};
   const disabled=async()=>a.ok(await p.isDisabled('#apply'));
   a.equal(await text('note'),'Doğu girişi');a.match(await text('reminder'),/16:00/);
   const original=await text('list');await disabled();
   await steps('agree','cancel');await disabled();a.equal(await text('list'),original);
   await steps('agree','apply','restart');await disabled();
   a.match(await text('list'),/Doğu girişi.*16:00/);a.match(await text('list'),/Yeni ekip.*14:00/);
   await pick('mode','note');await disabled();a.ok(await p.isDisabled('#agree'));
   await steps('noteA','agree','noteB');await disabled();
   await steps('agree','change');await disabled();a.ok(await p.isDisabled('#agree'));
   await pick('mode','reminder');await steps('reminderA','agree','restart');await disabled();
   a.equal(await p.locator('input:checked').count(),0);
   await pick('mode','both');
   a.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   await click('noteB');a.ok(await p.isDisabled('#agree'));
   await steps('reminderA','agree','apply','restart');
   a.match(await text('list'),/Batı girişi.*13:00/);
   a.equal((await text('list')).split('Saha kontrolü').length,3);
   a.ok(await p.isDisabled('#noteA'));await disabled();
   await pick('mode','same');a.equal(await p.locator('input[type=radio]').count(),0);
   await steps('agree','apply');a.match(await text('list'),/Doğu girişi.*16:00/);
   a.deepEqual(await p.evaluate(()=>window.calls),[]);a.deepEqual(errors,[]);
   console.log('PASS',width,b.version(),'5 modes, independent choices, revoke, restart, no network/storage/media calls');
   await p.close();
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
