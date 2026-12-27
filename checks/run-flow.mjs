import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {buildFlow} from './build-pilot.mjs';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const b=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--disable-gpu']});
const dir=await mkdtemp(join(tmpdir(),'target-'));
try{
 const file=join(dir,'test.html');
 await writeFile(file,await buildFlow());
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
   const allow=async()=>{await click('grant');await click('approve')};
   const start=async()=>{await pick('target','B');await allow();await allow()};
   await start();await allow();
   await p.clock.runFor(3200);
   assert.equal(await text('B'),'Kontrol edilmedi');
   await click('stop');await allow();
   assert.equal(await text('A'),'');
   assert.equal(await text('B'),'İzmir 35\nÖlçüm: 25');
   await allow();await allow();
   assert.equal(await text('B'),'');
   assert.match(await text('stage'),/Geri alma doğrulandı/);
   await click('reset');await start();await allow();
   await p.keyboard.press('Escape');await p.clock.runFor(4000);
   assert.match(await text('trace'),/· 0.*· 0/);
   await click('reset');await pick('target','A');await allow();await click('role');await allow();
   assert.match(await text('stage'),/durdu/);
   await click('reset');await start();await click('grant');await click('switch');
   assert.ok(await p.isDisabled('#approve'));
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   assert.deepEqual(errors,[]);assert.deepEqual(await p.evaluate(()=>window.calls),[]);
   console.log(width,'OK · two targets, deferred read, recovery, undo, Escape, wrong field, focus, overflow, API traps');
   await p.close();
 }
}finally{await b.close();await rm(dir,{recursive:true,force:true})}
