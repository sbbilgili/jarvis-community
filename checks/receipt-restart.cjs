'use strict';
// Only a fresh temporary profile. Never connect to another browser.
const {chromium}=require('playwright-core');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),a=require('node:assert/strict');
const origin='http://127.0.0.1:48321';
const read=n=>fs.readFileSync(path.join(__dirname,'../web',n),'utf8');
const panel=read('index.html')
 .replace(/<script src="([\w.-]+\.js)"><\/script>/g,(_,n)=>'<script>'+read(n).replace(/<\/script/gi,'<\\/script')+'</script>')
 .replace('<link rel="stylesheet" href="app.css">',()=>'<style>'+read('app.css')+'</style>');
const key='jarvis.community.v1.tasks',receipt='jarvis.community.v1.reminder.receipts';
const initial=JSON.stringify({revision:1,nextId:5,tasks:[],reminders:
 ['OLD','CANCEL','SYNC','NEXT'].map((s,i)=>({id:i+1,title:'TEST '+s,at:[2000,8000,12000,22000][i]}))});
const done=[[1,2000],[3,12000]],old=done.slice(0,1);
async function run(lang,target,simulatedPanel){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'jarvis249-')),errors=[],pids=[];
 let ctx,control;
 async function boot(time){
  ctx=await chromium.launchPersistentContext(dir,{executablePath:process.env.CHROME_PATH,
   offline:true,serviceWorkers:'block',reducedMotion:'reduce',viewport:{width:lang==='tr'?360:1280,height:860},
   timeout:120000,args:['--disable-software-rasterizer','--disable-background-networking','--disable-sync','--disable-gpu','--no-zygote','--js-flags=--jitless']});
  control=await ctx.browser().newBrowserCDPSession();
  const pid=(await control.send('SystemInfo.getProcessInfo')).processInfo.find(x=>x.type==='browser').id;
  a.ok(!pids.includes(pid));pids.push(pid);
  await ctx.route('**/*',r=>{
   const req=r.request(),url=new URL(req.url());
   if(req.method()!=='GET'||url.origin!==origin){errors.push('external request');return r.abort()}
   if(url.pathname==='/api/status')return r.fulfill({json:{ai:false}});
   return r.fulfill({contentType:'text/html; charset=utf-8',body:url.pathname==='/'?panel:'<!doctype html><title>Probe</title>'});
  });
  const p=ctx.pages()[0]||await ctx.newPage();
  p.setDefaultTimeout(120000);
  p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(simulatedPanel);
  await p.addInitScript(({time,receipt})=>{
    if(location.pathname!=='/')return;
    sample.time=time;sample.writes={local:0,idb:0};sample.events=[];
    const set=Storage.prototype.setItem,put=IDBObjectStore.prototype.put;
    Storage.prototype.setItem=function beforeLocal(k,v){
      if(this===localStorage&&k===receipt){
        if(sample.cut==='local')debugger;
        if(sample.full==='local')throw new DOMException('test quota','QuotaExceededError');
        sample.writes.local++;
      }
      return set.call(this,k,v);
    };
    IDBObjectStore.prototype.put=function(...args){
      const req=put.apply(this,args);
      if(this.name==='gate'){
        sample.writes.idb++;
        req.addEventListener('success',function beforeCommit(){
          if(sample.cut==='idb')debugger;
          if(sample.full==='idb')req.transaction.abort();
        });
      }
      return req;
    };
    new MutationObserver(rs=>{
      for(const r of rs)if(r.target.id==='info')for(const n of r.addedNodes)
        if(n.textContent.includes('TEST '))sample.events.push(n.textContent);
    }).observe(document,{childList:true,subtree:true});
  },{time,receipt});
  await p.goto(origin+'/probe',{waitUntil:'domcontentloaded'});
  a.equal(await p.evaluate(()=>navigator.onLine),false);
  console.log("BOOT",lang,target,time);
  return p;
 }
 const stores=p=>p.evaluate(receipt=>new Promise((resolve,reject)=>{
  const req=indexedDB.open('jarvis.reminders.selection',1);
  req.onerror=()=>reject(req.error);
  req.onsuccess=()=>{
    const db=req.result,read=db.transaction('gate').objectStore('gate').get('personal.main');
    read.onerror=()=>reject(read.error);
    read.onsuccess=()=>resolve({local:JSON.parse(localStorage.getItem(receipt)),idb:read.result});
    db.close();
  };
 }),receipt);
 const settle=p=>p.waitForFunction(()=>document.querySelector('#reminders')?.getAttribute('aria-busy')!=='true',undefined,{polling:50});
 async function show(p){
  await p.goto(origin+'/',{waitUntil:'domcontentloaded'});await settle(p);
  a.equal(await p.evaluate(()=>document.documentElement.lang),lang);
 }
 async function tick(p,t,full=null){
  await p.evaluate(([t,f])=>{sample.full=f;sample.time=t;sample.tick()},[t,full]);await settle(p);
 }
 const events=p=>p.evaluate(()=>sample.events);
 try{
  let p=await boot(1000);
  if(target==='chain'){
    const seed=JSON.stringify({revision:1,nextId:5,tasks:[{id:4,title:'Fixture',done:false}],
      reminders:[5000,8000,12000].map((at,i)=>({id:i+1,title:'TEST '+(i+1),at}))});
    const expected={...JSON.parse(seed),revision:4,reminders:[{id:3,title:'TEST 3',at:22000}]};
    const state=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
    const restart=async time=>{await ctx.close();ctx=null;p=await boot(time)};
    await p.evaluate(([k,v,l])=>{localStorage.setItem(k,v);localStorage.setItem('jarvis.community.lang',l)},[key,seed,lang]);
    await restart(2000);await show(p);
    for(const [i,control] of ['1-dismiss','2-dismiss','3-postpone'].entries()){
      const before=await state();
      await p.locator('#reminder-'+control).click();
      a.deepEqual(await state(),before);
      if(i===2)a.ok((await p.locator('#info').textContent()).includes('TEST 3'));
      await p.locator('#confirm').click();
      await p.waitForFunction(([key,rev])=>JSON.parse(localStorage.getItem(key)).revision===rev,[key,i+2],{timeout:5000});
    }
    await p.waitForFunction(()=>document.querySelector('#reminders').getAttribute('data-dismiss-pending')==='false',undefined,{timeout:8000});
    a.deepEqual(await state(),expected);
    await restart(14000);a.deepEqual(await state(),expected);await show(p);
    a.deepEqual(await events(p),[]);a.deepEqual(await state(),expected);
    console.log('NORMAL',lang,'cancelled=0 old=0');
    // Recreate a stale local document without touching the committed IndexedDB journal.
    await p.evaluate(([k,v])=>localStorage.setItem(k,v),[key,seed]);
    await restart(15000);a.deepEqual(await state(),JSON.parse(seed));await show(p);
    a.deepEqual(await state(),expected);
    a.equal(await p.locator('#reminder-1-dismiss,#reminder-2-dismiss').count(),0);
    await tick(p,21999);a.deepEqual(await events(p),[]);
    await tick(p,22000);a.deepEqual(await events(p),['TEST 3']);
    await tick(p,22000);await tick(p,23000);a.deepEqual(await events(p),['TEST 3']);
    const delivered={local:[[3,22000]],idb:[[3,22000]]};
    a.deepEqual(await stores(p),delivered);
    await restart(24000);await show(p);await tick(p,25000);
    a.deepEqual(await state(),expected);a.deepEqual(await events(p),[]);
    a.deepEqual(await stores(p),delivered);a.deepEqual(errors,[]);
    console.log('PASS chain',lang,ctx.browser().version(),'processes='+pids.length,'cancelled=0 old=0 early=0 at22000=1 replay=0');
    return;
  }
  await p.evaluate(([k,v,l])=>{localStorage.setItem(k,v);localStorage.setItem('jarvis.community.lang',l)},[key,initial,lang]);
  await show(p);await tick(p,3000);
  a.deepEqual(await events(p),['TEST OLD']);
  // Establish a durable pre-cancellation profile before the interruption.
  await ctx.close();ctx=null;p=await boot(3100);
  a.equal(await p.evaluate(k=>localStorage.getItem(k),key),initial);
  await show(p);a.deepEqual(await events(p),[]);
  await p.evaluate(()=>{document.querySelector('#reminder-2-dismiss').click();document.querySelector('#confirm').click()});
  await p.waitForFunction(()=>document.querySelector('#reminders').getAttribute('data-dismiss-pending')==='false',undefined,{polling:50});
  const saved=await p.evaluate(k=>localStorage.getItem(k),key);
  a.deepEqual(JSON.parse(saved).reminders,JSON.parse(initial).reminders.filter(r=>r.id!==2));
  await p.evaluate(()=>sample.events=[]);
  await tick(p,13000,target);
  a.deepEqual(await events(p),['TEST SYNC']);
  const partial={local:done,idb:done,[target]:old};
  a.deepEqual(await stores(p),partial);
  // Allow browser disk flushes without advancing the synthetic reminder clock.
  await new Promise(resolve=>setTimeout(resolve,target==="idb"?6500:1500));
  console.log("PARTIAL",lang,target);
  const cdp=await ctx.newCDPSession(p);
  await cdp.send('Debugger.enable');
  let timer;
  const paused=new Promise((resolve,reject)=>{
    timer=setTimeout(()=>reject(Error('missing repair breakpoint')),90000);
    cdp.once('Debugger.paused',e=>{clearTimeout(timer);resolve(e.callFrames[0].functionName)});
  });
  await p.evaluate(target=>{sample.full=null;sample.cut=target;setTimeout(()=>window.dispatchEvent(new Event('focus')),0)},target);
  a.equal(await paused,target==='local'?'beforeLocal':'beforeCommit');
  console.log('PAUSED',lang,target,'old=1 cancelled=0 sync=1');
  const browser=ctx.browser(),exit=new Promise(resolve=>browser.once('disconnected',resolve));
  control.send('Browser.crash').catch(()=>{});
  await exit;
  ctx=null;
  p=await boot(15000);
  console.log('WORKSPACE',await p.evaluate(k=>JSON.parse(localStorage.getItem(k)).revision,key));
  const disk=await stores(p),other=target==='local'?'idb':'local';
  a.deepEqual(disk[other],done,'intact receipt store must survive restart');
  a.ok(disk[target]===null||JSON.stringify(disk[target])===JSON.stringify(old),'unexpected interrupted history');
  console.log('DISK',JSON.stringify(disk));
  await show(p);
  a.equal(await p.evaluate(k=>localStorage.getItem(k),key),saved);
  a.deepEqual(await stores(p),{local:done,idb:done});
  a.deepEqual(await p.evaluate(()=>sample.writes),{local:0,idb:0,[target]:1});
  a.deepEqual(await events(p),[]);
  await tick(p,21999);a.deepEqual(await events(p),[]);
  await tick(p,22000);await tick(p,23000);
  a.deepEqual(await events(p),['TEST NEXT']);
  const all=[...done,[4,22000]];
  a.deepEqual(await stores(p),{local:all,idb:all});
  await show(p);a.deepEqual(await events(p),[]);
  a.deepEqual(await p.evaluate(()=>sample.writes),{local:0,idb:0});
  await tick(p,23000);
  a.deepEqual(await events(p),[]);
  a.deepEqual(await stores(p),{local:all,idb:all});
  a.equal(await p.locator('#reminder-2-dismiss').count(),0);
  a.equal(await p.evaluate(k=>localStorage.getItem(k),key),saved);
  a.deepEqual(await p.evaluate(()=>sample.spoken),[]);
  a.deepEqual(errors,[]);
  console.log('PASS repair',lang,target,'browser='+ctx.browser().version(),'new-process=true missing=1 repaired=1 intact-writes=0 repeat=0 cancelled=0 next=1 reload=0');
 }finally{
  if(ctx)await ctx.close().catch(()=>{});
  fs.rmSync(dir,{recursive:true,force:true,maxRetries:4});
 }
}
(async()=>{
 const {simulatedPanel}=await import('./reminder-alerts.mjs');
 const only=process.argv[2];
 if(only==='chain'){for(const lang of ['tr','en'])await run(lang,'chain',simulatedPanel);return}
 if(only)a.match(only,/^(tr|en)-(local|idb)$/);
 for(const lang of ['tr','en'])for(const target of ['local','idb']){
  if(!only||only===lang+'-'+target)await run(lang,target,simulatedPanel);
 }
})().catch(e=>{console.error(e);process.exitCode=1});
