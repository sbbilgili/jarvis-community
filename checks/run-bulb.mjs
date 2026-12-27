import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {buildBulb} from './build-pilot.mjs';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const b=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--disable-dev-shm-usage','--disable-gpu']});
const dir=await mkdtemp(join(tmpdir(),'target-'));
try{
 const file=join(dir,'test.html');
 await writeFile(file,await buildBulb());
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
   await p.clock.install();await p.goto(pathToFileURL(file).href);p.setDefaultTimeout(30000);
   const click=k=>p.click('#'+k),text=k=>p.textContent('#'+k),pick=async(k,v)=>{await p.focus('#'+k);await p.keyboard.press(v==='A'?'ArrowDown':'End')};
   await click('grant');assert.match(await text('status'),/İki oda/);
   assert.ok(await p.isDisabled('#approve'));
   for(const key of ['B','grant','approve'])await click(key);
   assert.equal(await text('count'),'0');assert.ok(await p.isDisabled('#approve'));
   for(const key of ['apply','repeat','mismatch'])await click(key);
   assert.equal(await text('count'),'1');assert.equal(await text('actual'),'%65');
   assert.equal(await text('goal'),'%30');assert.match(await text('status'),/Uyuşmazlık/);
   assert.match(await text('stateA'),/%60/);
   for(const key of ['A','toggle','grant','approve','time','toggle','repeat'])await click(key);
   assert.match(await text('audit'),/Süre doldu/);assert.equal(await text('count'),'0');
   assert.ok(await p.isDisabled('#apply'));
   for(const key of ['grant','approve','apply','match'])await click(key);
   assert.equal(await text('actual'),'%30');assert.match(await text('status'),/eşleşti/);
   await click('grant');await click('B');assert.ok(await p.isDisabled('#approve'));
   await click('grant');await click('approve');await click('revoke');assert.ok(await p.isDisabled('#apply'));
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   assert.deepEqual(errors,[]);assert.deepEqual(await p.evaluate(()=>window.calls),[]);
   console.log(width,'PASS · ambiguous rooms, one approval, duplicate, mismatch, offline expiry, match, retarget, revoke, API traps');
   await p.close();
 }
}finally{await b.close();await rm(dir,{recursive:true,force:true})}
