'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright-core');
const {pathToFileURL}=require('node:url'),path=require('node:path');
const url=pathToFileURL(path.resolve(__dirname,'../dist/Jarvis-Community-v'+require('../package.json').version+'-B01.html')).href;
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--disable-background-networking','--disable-gpu','--no-zygote']});
 try{
  for(const [lang,width] of [['tr',360],['en',1100]]){
   const context=await browser.newContext({offline:true,serviceWorkers:'block',viewport:{width,height:850}});
   const p=await context.newPage(),violations=[];
   p.on('request',r=>{if(r.url()!==url)violations.push('request')});
   p.on('websocket',()=>violations.push('ws'));
   p.on('pageerror',e=>violations.push(e.message));
   await p.addInitScript(()=>{
    window.attempts=[];
    for(const [obj,key] of [[window,'fetch'],[window,'XMLHttpRequest'],[window,'EventSource'],[window,'WebSocket'],[navigator,'sendBeacon'],[window,'open'],[window,'RTCPeerConnection'],[window,'Worker']]){
     Object.defineProperty(obj,key,{value:function(){attempts.push(key);throw Error('blocked')}});
    }
    document.addEventListener('securitypolicyviolation',()=>attempts.push('policy'));
   });
   await p.clock.install({time:new Date('2026-12-30T00:00:00Z')});
   await p.clock.pauseAt(new Date('2026-12-30T00:01:00Z'));
   await p.goto(url);
   const click=id=>p.locator('#'+id).dispatchEvent('click');
   const state=async want=>assert.equal(await p.getAttribute('#status','data-state'),want);
   const list=()=>p.locator('li').allTextContents();
   const mode=v=>p.selectOption('#mode',v);
   async function ask(q){
    await p.fill('#question',q);await click('send');await state('busy');
   }
   if(lang==='en')await click('lang');
   await state('ready');
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
   await ask('seed');await p.clock.runFor(200);await state('ok');
   await p.locator('#context').evaluate(e=>e.checked=true);
   await mode('slow');await ask('discard');await p.selectOption('#model','B');await state('switched');
   await mode('normal');await ask('next');await p.clock.runFor(200);await state('ok');
   const saved=await list();assert.equal(saved.length,2);assert.match(saved[1],/B · 1 .*NEXT/);
   await p.clock.runFor(4100);assert.deepEqual(await list(),saved);
   await mode('slow');await ask('cancel');await click('cancel');await state('cancelled');
   await ask('expiry');await p.clock.runFor(1999);await state('busy');await p.clock.runFor(1);await state('timeout');
   await p.clock.runFor(2100);assert.deepEqual(await list(),saved);await state('timeout');
   await mode('fault');await ask('fail');await p.clock.runFor(200);await state('error');assert.deepEqual(await list(),saved);
   await p.selectOption('#model','A');await mode('normal');await ask('again');await p.clock.runFor(200);
   await state('ok');assert.match((await list())[2],/A · 2 /);
   await mode('slow');await ask('retired');await click('lang');await p.clock.runFor(4200);
   await state('ready');assert.deepEqual(await list(),[]);
   assert.deepEqual(await p.evaluate(()=>attempts),[]);assert.deepEqual(violations,[]);
   console.log('PASS',browser.version(),lang,width,'A>B>A context=1,2 cancel=1 timeout=2000 late=0 failed=isolated languageReset=1 externalAttempts=0 externalRequests=0');
   await context.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
