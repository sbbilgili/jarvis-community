import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {buildPairRace} from './build-pilot.mjs';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const b=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--disable-dev-shm-usage','--disable-gpu']});
const dir=await mkdtemp(join(tmpdir(),'target-'));
try{
 const file=join(dir,'test.html');
 await writeFile(file,await buildPairRace());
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
   async function pair(id){
     await click(id);
     assert.equal(await read('owner'),'Bağlı · '+(id==='desktop'?'Masaüstü':'Mobil'));
     assert.equal(await read(id==='desktop'?'phoneStatus':'deskStatus'),'İstek reddedildi');
     assert.ok(await disabled('sense'));
     await click('motion');await click('light');await click('sense');
     assert.equal(await disabled('yes'),false);
   }
   for(const id of ['desktop','mobile']){
     await click('reset');await pair(id);
     await click('release');await click('late');await click('repeat');
     assert.equal(await read('owner'),'Eşleştirme yok');
     assert.equal(await read('count'),'Komut 0 · Uygulama 0');
     await pair(id==='desktop'?'mobile':'desktop');
     await click('yes');await click('repeat');await click('late');
     assert.equal(await read('count'),'Komut 1 · Uygulama 1');
     await click('manual');await click('restart');await click('repeat');
     assert.equal(await read('level'),'%35');
     assert.equal(await read('count'),'Komut 1 · Uygulama 1');
     assert.ok(await disabled(id));
   }
   await click('reset');await pair('desktop');await click('manual');await click('repeat');
   assert.equal(await read('count'),'Komut 0 · Uygulama 0');
   await click('reset');await pair('mobile');await p.clock.runFor(5000);
   assert.ok(await disabled('yes'));await click('repeat');
   assert.equal(await read('count'),'Komut 0 · Uygulama 0');
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   assert.deepEqual(await p.evaluate(()=>window.calls),[]);
   assert.deepEqual(errors,[]);
   console.log(width,'PASS · both orders, release, replay, single effect, manual, restart, expiry, API traps');
   await p.close();
 }
}finally{await b.close();await rm(dir,{recursive:true,force:true});}
