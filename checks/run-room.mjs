import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {buildRoomLight} from './build-pilot.mjs';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const b=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--disable-dev-shm-usage','--disable-gpu']});
const dir=await mkdtemp(join(tmpdir(),'target-'));
try{
 const file=join(dir,'test.html');
 await writeFile(file,await buildRoomLight());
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
   const disabled=()=>p.locator('#approve').isDisabled();
   async function prepare(room){
     await click(room);
     assert.ok(await disabled());
     await click('motionGrant');await click('lightGrant');
     await click('dark');await click('move');
     assert.equal(await disabled(),false);
     assert.equal(await read('preview'),room==='ground'?'Giriş katı · A · %60 → %70':'Üst kat · B · %80 → %90');
   }
   await prepare('ground');
   await click('upper');
   await click('old');
   assert.ok(await disabled());
   assert.ok(await p.locator('#move').isDisabled());
   await click('motionGrant');await click('move');
   assert.ok(await disabled());
   await prepare('upper');await click('wrong');await click('old');
   assert.ok(await disabled());
   await prepare('ground');await click('ambiguous');
   assert.ok(await disabled());
   await prepare('upper');await click('manual');await click('old');
   assert.equal(await read('B'),'%35');
   assert.equal(await read('count'),'Gönderilen komut 0');
   await prepare('ground');await click('approve');
   assert.equal(await read('A'),'%70');
   assert.equal(await read('B'),'%35');
   await click('reset');
   await prepare('upper');await p.clock.runFor(5000);await click('old');
   assert.ok(await disabled());
   await prepare('upper');await click('approve');await click('old');
   assert.equal(await read('B'),'%90');
   assert.equal(await read('A'),'%60');
   assert.equal(await read('count'),'Gönderilen komut 1');
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   assert.deepEqual(await p.evaluate(()=>window.calls),[]);
   assert.deepEqual(errors,[]);
   console.log(width,'PASS · ambiguous, switch, stale, mismatched, manual, expiry, A/B routing, API traps');
   await p.close();
 }
}finally{await b.close();await rm(dir,{recursive:true,force:true});}
