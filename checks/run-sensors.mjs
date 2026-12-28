import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {buildSensors} from './build-pilot.mjs';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const b=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--disable-dev-shm-usage','--disable-gpu']});
const dir=await mkdtemp(join(tmpdir(),'target-'));
try{
 const file=join(dir,'test.html');
 await writeFile(file,await buildSensors());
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
   await click('auto');
   assert.match(await read('log'),/Önce/);
   await click('temperature button');
   await click('valid');
   assert.equal(await read('motion output'),'—');
   assert.equal(await read('temperature output'),'21,5 °C');
   await click('motion button');
   await click('valid');
   assert.equal(await read('motion output'),'Hareket var');
   for(const [id,msg] of [['repeat','yinelenen'],['bad','hatalı'],['unit','yanlış'],['old','eski']]){
     await click(id);
     assert.ok((await read('log')).includes(msg));
     assert.equal(await read('temperature output'),'22 °C');
     assert.equal(await read('motion output'),'Hareket var');
   }
   await click('expire');
   assert.equal(await read('motion output'),'—');
   await click('auto');
   await click('temperature button');
   await p.clock.runFor(1000);
   assert.match(await read('motion p'),/3 kabul/);
   assert.equal(await read('temperature output'),'—');
   await click('motion button');
   await p.clock.runFor(1100);
   assert.equal(await read('auto'),'Akışı başlat');
   assert.equal(await read('motion output'),'—');
   await click('motion button');
   await click('repeat');
   assert.match(await read('log'),/henüz/);
   await click('auto');
   await click('restart');
   assert.equal(await read('sends'),'Oturum 2 · Ampul komutu 0');
   assert.equal(await read('motion p'),'İzin kapalı');
   await click('temperature button');
   await click('motion button');
   await click('auto');
   await click('motion button');
   await click('link');
   assert.ok(await p.locator('#temperature button').isDisabled());
   await click('link');
   assert.equal(await read('auto'),'Akışı başlat');
   await click('buffer');
   assert.match(await read('log'),/Önce/);
   await click('temperature button');
   for(const id of ['buffer','ahead','behind']){
     await click(id);
     assert.match(await read('log'),id==='buffer'?/tampon reddedildi/:/kayması reddedildi/);
     assert.equal(await read('temperature output'),'—');
   }
   await click('valid');
   await click('repeat');
   assert.match(await read('log'),/yinelenen/);
   assert.match(await read('temperature p'),/1 kabul/);
   assert.equal(await read('motion p'),'İzin kapalı');
   assert.equal(await read('sends'),'Oturum 2 · Ampul komutu 0');
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   assert.deepEqual(await p.evaluate(()=>window.calls),[]);
   assert.deepEqual(errors,[]);
   console.log(width,'PASS · reconnect, buffer, skew, isolated grants, expiry, invalid, duplicate, stop, restart, zero sends, API traps');
   await p.close();
 }
}finally{await b.close();await rm(dir,{recursive:true,force:true});}
