import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {buildRebind} from './build-pilot.mjs';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const b=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--disable-dev-shm-usage','--disable-gpu']});
const dir=await mkdtemp(join(tmpdir(),'target-'));
try{
 const file=join(dir,'test.html');
 await writeFile(file,await buildRebind());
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
   async function verify(serial){
     await click('inspect');
     await p.locator('#code').fill(serial);
     await click('verify');
   }
   async function prepare(serial){
     assert.ok(await disabled('motion'));
     await verify(serial);
     assert.ok(await disabled('measure'));
     await click('motion');await click('light');
     assert.ok(await disabled('approve'));
   }
   await prepare('SIM-1');await click('measure');
   await click('move');await click('old');
   assert.ok(await disabled('approve'));
   await prepare('SIM-1');await click('buffer');
   assert.match(await read('message'),/reddedildi/);
   await click('measure');
   assert.match(await read('proposal'),/Üst kat.*%90/);
   await click('replace');await click('old');
   await verify('SIM-1');
   assert.ok(await disabled('motion'));
   assert.equal(await read('count'),'Toplam komut 0');
   await prepare('SIM-2');await click('buffer');
   assert.ok(await disabled('approve'));
   await click('measure');await click('approve');
   assert.equal(await read('level'),'%90');
   await click('old');
   assert.equal(await read('count'),'Toplam komut 1');
   await click('reset');await prepare('SIM-1');await click('measure');
   await click('move');await prepare('SIM-1');await click('measure');await click('approve');
   assert.equal(await read('level'),'%90');
   assert.equal(await read('count'),'Toplam komut 1');
   await click('manual');await click('move');
   assert.equal(await read('level'),'%35');
   assert.ok(await disabled('approve'));
   await click('reset');await click('inspect');await p.clock.runFor(15000);
   assert.ok(await disabled('motion'));
   await click('reset');await prepare('SIM-1');await click('measure');
   await click('replace');await click('inspect');
   await p.locator('#code').fill('SIM-2');
   await click('restart');
   assert.equal(await read('boot'),'Merkez oturumu 2');
   assert.equal(await p.locator('#inventory .device').count(),2);
   assert.equal(await p.locator('#code').inputValue(),'');
   await click('partial');await click('old');
   assert.ok(await disabled('motion'));
   await verify('Masa lambası');await verify('SIM-1');
   assert.ok(await disabled('motion'));
   await prepare('SIM-2');await click('buffer');
   assert.ok(await disabled('approve'));
   await click('measure');await click('restart');
   await click('old');
   assert.equal(await read('count'),'Toplam komut 0');
   await prepare('SIM-2');await click('measure');await click('approve');
   await click('restart');await click('old');
   assert.equal(await read('count'),'Toplam komut 1');
   assert.equal(await read('level'),'%70');
   assert.match(await read('inventory'),/SIM-1.*%60/);
   assert.match(await read('inventory'),/SIM-2.*%70/);
   assert.ok(await disabled('motion'));
   assert.ok(await disabled('approve'));
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   assert.deepEqual(await p.evaluate(()=>window.calls),[]);
   assert.deepEqual(errors,[]);
   console.log(width,'PASS · interrupted pairing, dual inventory, restart, moved, replaced, wrong serial, stale grants, old packets, manual, expiry, single send, API traps');
   await p.close();
 }
}finally{await b.close();await rm(dir,{recursive:true,force:true});}
