import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {buildClients} from './build-pilot.mjs';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const b=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--disable-gpu']});
const dir=await mkdtemp(join(tmpdir(),'target-'));
try{
 const file=join(dir,'test.html');
 await writeFile(file,await buildClients());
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
   const pair=async()=>{await click('request');await click('pair')};
   await pair();await click('send');await click('toggle');await click('send');
   await click('second');await click('plan');await click('approve');
   assert.match(await text('stats'),/Kuyruk 3/);
   await click('time');await click('toggle');await click('retry');
   assert.match(await text('stats'),/Kuyruk 0 · Gösterilen 2 · Tekrar 1 · İşlem 0 · Süresi dolan 1/);
   assert.match(await text('note'),/Kontrol/);
   await click('mobile');assert.doesNotMatch(await text('note'),/İzmir/);
   await pair();await click('toggle');await click('send');await click('revoke');
   assert.ok(await p.isDisabled('#toggle'));
   await pair();assert.match(await text('stats'),/Kuyruk 0 · Gösterilen 0/);
   await click('device');await pair();await click('plan');await click('approve');
   await click('retry');assert.match(await text('stats'),/İşlem 1/);
   await click('desktop');await click('switch');
   assert.doesNotMatch(await text('note'),/İzmir/);
   await pair();await click('send');assert.match(await text('note'),/Ankara/);
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   assert.deepEqual(errors,[]);assert.deepEqual(await p.evaluate(()=>window.calls),[]);
   console.log(width,'PASS · pairing, offline queue, duplicate, fresh notification, expiry, revocation, device, profile, API traps');
   await p.close();
 }
}finally{await b.close();await rm(dir,{recursive:true,force:true})}
