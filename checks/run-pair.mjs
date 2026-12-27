import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {buildPair} from './build-pilot.mjs';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const b=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--disable-gpu']});
const dir=await mkdtemp(join(tmpdir(),'target-'));
try{
 const file=join(dir,'test.html');
 await writeFile(file,await buildPair());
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
   const allow=async id=>{await click('plan'+id);await click('ok'+id)};
   const prepare=async id=>{await allow(id);await allow(id);await click('plan'+id)};
   await prepare('A');await prepare('B');
   await click('okB');assert.ok(await p.isDisabled('#okA'));
   await p.clock.runFor(3500);
   assert.match(await text('stats'),/· 1.*· 1.*· 0/);
   await click('stop');await click('fault');await allow('B');
   assert.match(await text('status'),/belirsiz/);
   await allow('B');assert.equal(await text('value'),'Ankara 06\nÖlçüm: 40');
   await click('planB');await click('edit');
   assert.ok(await p.isDisabled('#okB'));
   assert.equal(await text('value'),'Kullanıcı notu');
   await click('reset');await prepare('A');await click('okA');await p.keyboard.press('Escape');
   await p.clock.runFor(4000);
   assert.match(await text('stats'),/· 0.*· 0.*· 0/);
   await prepare('B');await click('okB');await p.clock.runFor(3500);
   await allow('B');await allow('B');await allow('B');
   assert.equal(await text('value'),'Boş');
   await click('reset');await prepare('A');await p.clock.runFor(31000);await click('okA');
   assert.match(await text('stats'),/· 0.*· 0.*· 0/);
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   assert.deepEqual(errors,[]);assert.deepEqual(await p.evaluate(()=>window.calls),[]);
   console.log(width,'PASS · competing plans, deferred read, edit vs undo, Escape, fresh recovery, undo, expiry, API traps');
   await p.close();
 }
}finally{await b.close();await rm(dir,{recursive:true,force:true})}
