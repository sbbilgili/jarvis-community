import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {buildSmartHub} from './build-pilot.mjs';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const b=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--disable-dev-shm-usage','--disable-gpu']});
const dir=await mkdtemp(join(tmpdir(),'target-'));
try{
 const file=join(dir,'test.html');
 await writeFile(file,await buildSmartHub());
 for(const width of [360,1100]){
   const p=await b.newPage({viewport:{width,height:840}});
   const errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   p.on('request',r=>{if(!r.url().startsWith('file:'))errors.push('network')});
   await p.addInitScript(()=>{
     window.calls=[];
     for(const name of ['alert','confirm','Notification','Audio','open']){
       Object.defineProperty(window,name,{configurable:true,writable:true,value:function(){window.calls.push(name);}});
     }
     for(const [o,k] of [[Storage.prototype,'setItem'],[HTMLFormElement.prototype,'submit'],[HTMLFormElement.prototype,'requestSubmit'],
       [navigator.mediaDevices,'getDisplayMedia'],[navigator.mediaDevices,'getUserMedia'],[navigator.clipboard,'readText'],
       [window,'open'],[HTMLElement.prototype,'click']]){
       if(o)o[k]=()=>window.calls.push(k);
     }
     for(const e of ['submit','keydown','keyup','click'])document.addEventListener(e,event=>{
       if(e==='submit'||!event.isTrusted)window.calls.push(e);
     },true);
   });
   await p.clock.install({time:new Date("2026-12-28T10:00:00Z")});
   await p.clock.pauseAt(new Date("2026-12-28T10:10:00Z"));
   await p.goto(pathToFileURL(file).href);
   const click=selector=>p.locator('#'+selector).click({timeout:30000});
   const read=id=>p.locator('#'+id).innerText();
   const ids=['A','B','T1','M1','L1','P1','P2'];
   const values=['Açık · %60','Açık · %80','22,5 °C','Hareket var','15 lx','360 W · 1,250000 kWh','720 W · 2,750000 kWh'];
   const displayed=()=>p.locator('article output').allTextContents();
   async function empty(){
     assert.deepEqual(await displayed(),ids.map(()=>'—'));
     const page=await p.locator('body').innerText();
     for(const v of values)assert.ok(!page.includes(v));
     assert.equal(await read('allowed'),'0 / 7');
     assert.ok(await p.locator('#refresh').isDisabled());
   }
   async function locked(){
     assert.equal(await p.locator('article').count(),0);
     assert.equal(await p.locator('#target option').count(),0);
     assert.equal(await read('allowed'),'0 / 0');
     assert.ok(await p.locator('#refresh').isDisabled());
   }
   await locked();await click('home');await empty();
   for(const [i,id] of ids.entries()){
     await click(id+' .access');
     assert.deepEqual(await displayed(),values.map((v,j)=>i===j?v:'—'));
     await click(id+' .access');await empty();
   }
   for(const id of ids)await click(id+' .access');
   assert.deepEqual(await displayed(),values);
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   await p.selectOption('#target',{index:5});await click('link');
   assert.equal(await read('connected'),'6 / 7');
   assert.ok(await p.locator('#P1 .access').isDisabled());
   await click('link');assert.equal(await read('allowed'),'6 / 7');
   await p.clock.runFor(5100);
   assert.deepEqual(await displayed(),ids.map(id=>id==='P1'?'—':'Yenileme gerekli'));
   await click('refresh');
   assert.equal(await read('P1 output'),'—');
   assert.match(await read('P2 output'),/^720 W/);
   await click('stop');await empty();
   await click('A .access');await p.keyboard.press('Escape');await empty();
   await click('T1 .access');
   await p.selectOption('#target','T1');await click('queue');
   await click('work');
   assert.equal(await read('allowed'),'0 / 3');
   assert.equal(await p.locator('#target option').count(),3);
   assert.doesNotMatch(await read('list'),/Giriş katı|Üst kat|22,5|Masa prizi/);
   assert.doesNotMatch(await p.locator('#target').textContent(),/Masa prizi|T1/);
   await click('W-T .access');await click('deliver');
   assert.match(await read('log'),/reddedildi/);
   assert.equal(await read('W-T output'),'19,5 °C');
   await p.selectOption('#target','W-T');await click('queue');
   await click('restart');await locked();
   await click('work');await click('W-T .access');await click('deliver');
   assert.match(await read('log'),/reddedildi/);
   await click('home');await empty();
   assert.doesNotMatch(await read('list'),/Atölye|W-T|19,5|Tezgâh/);
   await click('A .access');await click('queue');await click('deliver');
   assert.match(await read('log'),/kabul edildi/);
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   await p.evaluate(()=>{
     Object.defineProperty(document,'hidden',{value:true,configurable:true});
     document.dispatchEvent(new Event('visibilitychange'));
   });
   await locked();assert.equal(await read('commands'),'0');
   assert.deepEqual(await p.evaluate(()=>window.calls),[]);
   assert.deepEqual(errors,[]);
   console.log(width,'PASS · 7 isolated grants, revoke, loss, reconnect, expiry, manual refresh, stop, Escape, hidden, profile switch, restart, stale delivery, zero sends, API traps');
   await p.close();
 }
}finally{await b.close();await rm(dir,{recursive:true,force:true});}
