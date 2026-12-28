import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {buildPlug} from './build-pilot.mjs';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const b=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--disable-dev-shm-usage','--disable-gpu']});
const dir=await mkdtemp(join(tmpdir(),'target-'));
try{
 const file=join(dir,'test.html');
 await writeFile(file,await buildPlug());
 for(const width of [360,1100]){
   const p=await b.newPage({viewport:{width,height:840}});
   const errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   p.on('request',r=>{if(!r.url().startsWith('file:'))errors.push('network')});
   await p.addInitScript(()=>{
     window.calls=[];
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
   const read=selector=>p.locator('#'+selector).innerText();
   const disabled=id=>p.locator('#'+id).isDisabled();
   async function hidden(){
     assert.equal(await read('power'),'—');
     assert.equal(await read('energy'),'—');
     assert.equal(await read('count'),'Kabul edilen ölçüm · 0');
     assert.ok(await disabled('stale')&&await disabled('revoke'));
     assert.equal(await read('commands'),'Komut · 0');
   }
   await hidden();await click('grant');
   assert.equal(await read('power'),'360');
   assert.equal(await read('energy'),'1,250000');
   await p.clock.runFor(2000);
   assert.equal(await read('energy'),'1,250200');
   for(const id of ['duplicate','invalid','stale','rollback']){
     await click(id);
     assert.match(await read('log'),/reddedildi/);
     assert.equal(await read('energy'),'1,250200');
     assert.equal(await read('count'),'Kabul edilen ölçüm · 3');
   }
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   await click('revoke');await hidden();await p.clock.runFor(10000);await hidden();
   await click('grant');await p.keyboard.press('Escape');await hidden();
   await click('grant');
   await p.evaluate(()=>{
     Object.defineProperty(document,'hidden',{value:true,configurable:true});
     document.dispatchEvent(new Event('visibilitychange'));
   });
   await p.clock.runFor(6000);await hidden();
   assert.deepEqual(await p.evaluate(()=>window.calls),[]);
   assert.deepEqual(errors,[]);
   console.log(width,'PASS · read permission, W/kWh, stale, duplicate, invalid, rollback, revoke + 10s, Escape, hidden, no commands, API traps');
   await p.close();
 }
}finally{await b.close();await rm(dir,{recursive:true,force:true});}
