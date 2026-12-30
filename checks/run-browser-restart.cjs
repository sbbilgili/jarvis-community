'use strict';
// Test-only. Always allocate a private profile. Never attach to an existing browser.
const a=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {once}=require('node:events');
const {chromium}=require('playwright-core');
const {origin,fixture,wait,click,snapshot,review,clean,expected,intercept}=require('./restore-fixture.cjs');
const pause=ms=>new Promise(ok=>setTimeout(ok,ms));
const damage=require('./damaged-receipt.cjs');
const cases=['consent','cancelled','writing','writing-edited','committed','saved-edited'];
async function trial(scenario,abrupt){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'jarvis-206-'));
 const pids=[],errors=[];
 let context,browser,version,marker;
 async function boot(){
   context=await chromium.launchPersistentContext(dir,{executablePath:process.env.CHROME_PATH,
     serviceWorkers:'block',args:['--disable-background-networking','--no-first-run','--disable-sync']});
   context.setDefaultTimeout(12000);
   browser=context.browser();version=browser.version();
   const session=await browser.newBrowserCDPSession();
   const {processInfo}=await session.send('SystemInfo.getProcessInfo');
   const pid=processInfo.find(item=>item.type==='browser').id;
   a.ok(Number.isSafeInteger(pid)&&pid>1&&!pids.includes(pid));pids.push(pid);
   await intercept(context,errors);
   const page=context.pages()[0]||await context.newPage();
   page.on('pageerror',e=>errors.push(e.message));
   await page.goto(origin+'/#A');await wait(page,'ready');await clean(page);
   const generation=await page.evaluate(()=>window.snapshot('generation'));
   a.ok(generation);
   if(marker)a.equal(generation,marker,'profile reinitialized');else marker=generation;
   return page;
 }
 async function stop(force=false){
   const pid=pids.at(-1);
   if(force){
     // Linux-only fault injection. Refuse any process except this launch and profile.
     a.equal(process.platform,'linux');
     const args=fs.readFileSync('/proc/'+pid+'/cmdline','utf8').split('\0');
     a.ok(args.includes('--user-data-dir='+dir)&&browser.isConnected());
     const disconnected=once(browser,'disconnected');
     process.kill(pid,'SIGKILL');
     await disconnected;
   }else await context.close();
   a.equal(browser.isConnected(),false);
   if(process.platform==='linux'){
     for(let i=0;i<100&&fs.existsSync('/proc/'+pid);i++)await pause(30);
     a.ok(!fs.existsSync('/proc/'+pid),'old browser still running');
   }
   context=null;
 }
 try{
   if(damage.cases.includes(scenario))return await damage.damaged({scenario,abrupt,boot,stop,pids,errors});
   const p=await boot();
   const base=await snapshot(p);
   a.deepEqual(base,{state:fixture.current,receipt:null,writes:0});
   const edited=scenario==='writing-edited',after=scenario==='saved-edited';
   if(edited){
     await click(p,'edit');await wait(p,'edited');
     base.state.workNotes[0].text='Giriş güney kapısından';base.state.revision++;
     a.deepEqual(await snapshot(p),base);
   }
   const target={state:expected(edited),receipt:{panel:'A',revision:edited?8:7},writes:1};
   await review(p);
   if(scenario==='cancelled'){await click(p,'cancel');await wait(p,'cancelled')}
   if(scenario.startsWith('writing')){
     await p.evaluate(()=>{
       window.pauseBeforeCommit=store=>{
         window.rounds=0;
         function hold(){window.rounds++;store.get('work').onsuccess=hold}
         hold();
       };
     });
     await click(p,'save');await wait(p,'writing');
     await p.waitForFunction(()=>window.rounds>3&&document.querySelector('#status').textContent==='writing');
   }
   if(scenario==='committed'){
     await p.evaluate(()=>window.pauseAfterCommit=true);
     await click(p,'save');await wait(p,'committed');
   }
   if(after){
     await click(p,'save');await wait(p,'saved');await click(p,'edit');await wait(p,'edited');
     target.state.workNotes[0].text='Giriş güney kapısından';target.state.revision++;
     a.deepEqual(await snapshot(p),target);
   }
   await stop(abrupt);
   const second=await boot();
   const before=await snapshot(second),complete=scenario==='committed'||after;
   a.deepEqual(before,complete?target:base);
   // A stale UI action cannot replay the old permission, even if dispatched manually.
   await second.evaluate(()=>document.querySelector('#save').dispatchEvent(new Event('click')));
   await clean(second);a.deepEqual(await snapshot(second),before);
   if(!complete){
     await review(second);await click(second,'save');await wait(second,'saved');
   }else{
     await click(second,'inspect');await wait(second,'already');await clean(second);
   }
   a.deepEqual(await snapshot(second),target);
   await stop();
   const third=await boot();
   await click(third,'inspect');await wait(third,'already');await clean(third);
   const final=await snapshot(third);a.deepEqual(final,target);
   const {tasks,workNotes,reminders}=final.state;
   a.equal(tasks.length,3);a.equal(workNotes.length,2);a.equal(reminders.length,edited?2:3);
   a.equal(new Set([...tasks,...reminders].map(x=>x.id)).size,tasks.length+reminders.length);
   a.equal(new Set(workNotes.map(x=>x.id)).size,workNotes.length);
   a.deepEqual(reminders.slice(0,2),fixture.current.reminders);
   a.deepEqual(tasks.slice(0,2),fixture.current.tasks);
   a.equal(tasks.find(x=>x.title==='Kroki kontrolü').id,workNotes.find(x=>x.text==='Ölçeği doğrula').id);
   a.deepEqual(errors,[]);
   await stop();
   console.log(JSON.stringify({scenario,exit:abrupt?'forced':'normal',version,pids,profileVerified:true,
     writesAtReturn:before.writes,newApproval:!complete,writes:final.writes,
     counts:[tasks.length,workNotes.length,reminders.length],note:workNotes[0].text,staleReplay:false}));
 }finally{
   if(context)await context.close().catch(()=>{});
   fs.rmSync(dir,{recursive:true,force:true,maxRetries:5});
 }
}
(async()=>{
 for(const abrupt of process.argv.includes('--force-test-process')?[false,true]:[false])
   for(const scenario of (process.argv.includes('--receipt-test')?damage.cases:cases))await trial(scenario,abrupt);
})().catch(e=>{console.error(e);process.exitCode=1});
