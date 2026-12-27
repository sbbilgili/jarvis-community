import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {buildRecovery} from './build-pilot.mjs';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const b=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--disable-gpu']});
const dir=await mkdtemp(join(tmpdir(),'target-'));
try{
 const file=join(dir,'test.html');
 await writeFile(file,await buildRecovery());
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
   await p.clock.install();await p.goto(pathToFileURL(file).href);p.setDefaultTimeout(5000);
   const click=k=>p.click('#'+k),text=k=>p.textContent('#'+k),pick=async(k,v)=>{await p.focus('#'+k);await p.keyboard.press(v==='A'?'ArrowDown':'End')};
   for(const id of ['desktop','mobile','device']){
     await click('reset');await p.selectOption('#target',id);
     for(const k of ['pair','seed','action','save','time','restart','restore'])await click(k);
     assert.match(await text('report'),/eklenen 1\nAtlanan tekrar 1\nSüresi dolan 1/);
     await click('connect');assert.match(await text('note'),/#02/);
     assert.match(await text('stats'),/gösterilen 1 · İşlem 0/);
     await click('restart');await click('restore');await click('connect');
     assert.match(await text('stats'),/gösterilen 0 · İşlem 0/);
     await click('revoke');await click('restart');await click('restore');
     assert.match(await text('report'),/reddedildi/);
     assert.ok(await p.isDisabled('#connect'));
     await click('pair');await click('restart');await click('restore');
     assert.match(await text('report'),/reddedildi/);
   }
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   assert.deepEqual(errors,[]);assert.deepEqual(await p.evaluate(()=>window.calls),[]);
   console.log(width,'PASS · desktop/mobile/device, restart, replay, expiry, revoke, re-pair, API traps');
   await p.close();
 }
}finally{await b.close();await rm(dir,{recursive:true,force:true})}
