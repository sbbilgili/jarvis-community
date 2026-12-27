import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {buildLight} from './build-pilot.mjs';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const b=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--disable-dev-shm-usage','--disable-gpu']});
const dir=await mkdtemp(join(tmpdir(),'target-'));
try{
 const file=join(dir,'test.html');
 await writeFile(file,await buildLight());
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
   await p.clock.install();await p.goto(pathToFileURL(file).href);p.setDefaultTimeout(30000);
   const click=k=>p.click('#'+k),text=k=>p.textContent('#'+k),pick=async(k,v)=>{await p.focus('#'+k);await p.keyboard.press(v==='A'?'ArrowDown':'End')};
   const steps=async(...keys)=>{for(const k of keys)await click(k)};
   const cmd=async k=>{await p.selectOption('#action',k);await steps('grant','approve')};
   await cmd('transition');await steps('tick','tick','toggle','toggle','tick','replay');
   assert.equal(await text('light'),'Açık · %40');assert.match(await text('status'),/engellendi/);
   await cmd('transition');await steps('tick','manual','tick','replay');
   assert.equal(await text('light'),'Açık · %75');
   await cmd('color');assert.equal(await text('color'),'#67D8FF');
   await cmd('off');assert.equal(await text('light'),'Kapalı');
   await cmd('on');assert.equal(await text('light'),'Açık · %75');
   await cmd('brightness');await click('replay');
   assert.equal(await text('light'),'Açık · %20');assert.equal(await text('effects'),'Uygulanan komut · 6');
   await click('B');
   for(const k of ['color','transition']){
    await p.selectOption('#action',k);await click('grant');
    assert.match(await text('status'),/Desteklenmeyen/);assert.ok(await p.isDisabled('#approve'));
   }
   assert.equal(await text('effects'),'Uygulanan komut · 0');
   await click('reset');await cmd('transition');await steps('tick','tick','tick','tick');
   assert.match(await text('status'),/doğrulandı/);assert.equal(await text('light'),'Açık · %20');
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   assert.deepEqual(errors,[]);assert.deepEqual(await p.evaluate(()=>window.calls),[]);
   console.log(width,'PASS · on, off, brightness, RGB, transition, disconnect, manual, duplicate, unsupported, API traps');
   await p.close();
 }
}finally{await b.close();await rm(dir,{recursive:true,force:true})}
