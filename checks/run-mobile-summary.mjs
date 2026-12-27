import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {buildMobileSummary} from './build-pilot.mjs';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const b=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--disable-gpu']});
const dir=await mkdtemp(join(tmpdir(),'target-'));
try{
 const file=join(dir,'test.html');
 await writeFile(file,await buildMobileSummary());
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
   const select=id=>p.selectOption('#task',id);
   await click('pair');await select('01');
   assert.doesNotMatch(await text('mobile'),/İzmir/);
   await click('approve');
   assert.match(await text('summary'),/^İzmir/);assert.equal(await text('source'),'Kaynak · Jarvis Masaüstü · A');assert.equal(await text('date'),'Görev tarihi · 2026-12-27');
   assert.doesNotMatch(await text('mobile'),/GİZLİ|Didim|Ankara|Bursa/);
   await click('toggle');assert.match(await text('mobile'),/Çevrimdışı.*İzmir/);
   await click('stop');await click('toggle');
   assert.doesNotMatch(await text('mobile'),/İzmir|2026-|Masaüstü/);
   await select('02');await click('hold');await click('stop');await click('late');
   assert.match(await text('status'),/reddedildi/);
   await select('01');await click('hold');await click('switch');
   await click('pair');await select('01');await click('approve');await click('late');
   assert.match(await text('summary'),/^Ankara/);assert.equal(await text('source'),'Kaynak · Jarvis Masaüstü · B');assert.equal(await text('date'),'Görev tarihi · 2026-12-25');
   assert.doesNotMatch(await p.locator('body').innerText(),/İzmir|Didim|GİZLİ/);
   await select('02');await click('hold');await click('time');await click('late');
   assert.match(await text('status'),/reddedildi/);
   await select('02');await click('approve');await click('toggle');await click('switch');
   assert.doesNotMatch(await p.locator('body').innerText(),/Bursa|Ankara|2026-12/);
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   assert.deepEqual(errors,[]);assert.deepEqual(await p.evaluate(()=>window.calls),[]);
   console.log(width,'PASS · consent, projection, offline, revoke, profile, expired response, API traps');
   await p.close();
 }
}finally{await b.close();await rm(dir,{recursive:true,force:true})}
