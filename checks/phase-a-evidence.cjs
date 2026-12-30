'use strict';
// No listener or external network. Requests are fulfilled from the local panel only.
const {chromium}=require('playwright-core');
const path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const {checkW01}=await import('./w01-approval.mjs');
 const {measureWakeDelivery}=await import('./reminder-alerts.mjs');
 const origin='http://127.0.0.1:48321',blocked=[];
 // Bundle only the local fixture to avoid dozens of intercepted requests per tab.
 const read=name=>require('node:fs').readFileSync(path.join(__dirname,'../web',name),'utf8');
 const panel=read('index.html')
   .replace(/<script src="([\w.-]+\.js)"><\/script>/g,(_,name)=>'<script>'+read(name).replace(/<\/script/gi,'<\\/script')+'</script>')
   .replace('<link rel="stylesheet" href="app.css">',()=>'<style>'+read('app.css')+'</style>');
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--js-flags=--jitless','--no-zygote','--disable-gpu','--disable-background-networking','--disable-sync']});
 const local={async newContext(options){
   const ctx=await browser.newContext({...options,offline:true,serviceWorkers:'block'});
   await ctx.route('**/*',async route=>{
     const req=route.request(),url=new URL(req.url());
     if(req.method()!=='GET'||url.origin!==origin){
       blocked.push('unexpected request');return route.abort();
     }
     if(url.pathname==='/api/status')return route.fulfill({json:{ai:false}});
     if(url.pathname==='/'&&process.argv.includes('--staged'))return route.fulfill({contentType:'text/html; charset=utf-8',body:panel});
     const file=url.pathname==='/'?'index.html':url.pathname.slice(1);
     if(!/^[a-z0-9-]+\.(css|js|html)$/i.test(file))return route.fulfill({status:404});
     return route.fulfill({path:path.join(__dirname,'../web',file)});
   });
   return ctx;
 }};
 try{
   console.log('Offline A evidence',require('../package.json').version,browser.version());
   if(process.argv.includes('--both-full')||process.argv.includes('--staged')){
     const staged=process.argv.includes('--staged');
     const {checkBothFull}=await import('./reminder-alerts.mjs');
     const only=staged&&process.argv[3];
     if(only)assert.match(only,/^(local|idb)-(tr|en)-(true|false)$/);
     await checkBothFull(local,origin,staged,only);assert.deepEqual(blocked,[]);
     console.log(only?'Finished '+only:staged?'PASS staged TR/EN':'PASS both-full TR/EN');return;
   }
   if(process.argv.includes('--history')){
     const {checkHistory}=await import('./reminder-alerts.mjs');
     await checkHistory(local,origin);
     assert.deepEqual(blocked,[]);
     console.log('PASS history TR/EN');return;
   }
   if(process.argv.includes('--profile-voice')){
     const {checkProfileVoice}=await import('./keyboard-return.mjs');
     await checkProfileVoice(local,origin);
     assert.deepEqual(blocked,[]);
     console.log('PASS double disconnect and profile isolation TR/EN');
     return;
   }
   if(process.argv.includes('--three-turn')){
     const {checkThreeTurns}=await import('./keyboard-return.mjs');
     await checkThreeTurns(local,origin);
     assert.deepEqual(blocked,[]);
     console.log('PASS three-turn recovery TR/EN');
     return;
   }
   if(process.argv.includes('--reconnect')){
     const {checkReconnect}=await import('./keyboard-return.mjs');
     await checkReconnect(local,origin);
     assert.deepEqual(blocked,[]);
     console.log('PASS synthetic reconnect TR/EN');
     return;
   }
   if(process.argv.includes('--keyboard')){
     const {checkKeyboard}=await import('./keyboard-return.mjs');
     await checkKeyboard(local,origin);
     assert.deepEqual(blocked,[]);
     console.log('PASS offline keyboard TR/EN');
     return;
   }
   if(!process.argv.includes("--wake-only"))await checkW01(local,origin);
   if(process.argv.includes('--approval-only')){
     assert.deepEqual(blocked,[]);
     console.log('PASS W01 checks TR/EN');
     return;
   }
   await measureWakeDelivery(local,origin);
   assert.deepEqual(blocked,[]);
   console.log('PASS wake acceptance TR/EN with and without Web Locks.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
