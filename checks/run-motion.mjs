import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {buildMotionLight} from './build-pilot.mjs';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const b=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--disable-dev-shm-usage','--disable-gpu']});
const dir=await mkdtemp(join(tmpdir(),'target-'));
try{
 const file=join(dir,'test.html');
 await writeFile(file,await buildMotionLight());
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
   const disabled=()=>p.locator('#yes').isDisabled();
   async function pending(){
     await click('reset');
     assert.ok(await disabled());
     await click('lightGrant');
     await click('edge');
     await click('grant');
     await click('motion');
     assert.equal(await disabled(),false);
     assert.match(await read('count'),/komut 0/);
     assert.equal(await read('level'),'%60 → %70');
   }
   for(const id of ['lightGrant','luxOld','luxDup','above','day','old','dup','motion','clear','grant','link','manual','no','escape','timeout']){
     await pending();
     if(id==='timeout')await p.clock.runFor(5000);
     else if(id==='escape')await p.keyboard.press('Escape');
     else await click(id);
     assert.ok(await disabled(),id);
     assert.match(await read('count'),/komut 0/);
     assert.equal(await read('level'),id==='manual'?'%35':'%60');
     if(id==='link'){
       await click('link');
       assert.equal(await read('status'),'M1 · Okuma kapalı');
     }
   }
   await pending();
   await click('above');
   await click('dark');
   assert.ok(await disabled());
   await click('clear');await click('motion');
   assert.equal(await disabled(),false);
   await click('reset');await click('lightGrant');await click('day');
   await click('grant');await click('motion');
   assert.ok(await disabled());
   await click('clear');await click('dark');
   await p.clock.runFor(4000);
   await click('motion');
   assert.equal(await disabled(),false);
   await p.clock.runFor(1000);
   assert.ok(await disabled());
   assert.match(await read('count'),/komut 0/);
   await pending();
   await p.clock.runFor(4900);
   await click('yes');
   assert.ok(await disabled());
   assert.equal(await read('level'),'%70');
   assert.equal(await read('count'),'Gönderilen komut 1 · Üst kat B %80');
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   assert.deepEqual(await p.evaluate(()=>window.calls),[]);
   assert.deepEqual(errors,[]);
   console.log(width,'PASS · 15 cancellations, lux boundary, first expiry, scoped approval, single send, B unchanged, API traps');
   await p.close();
 }
}finally{await b.close();await rm(dir,{recursive:true,force:true});}
