import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {buildUpdate} from './build-pilot.mjs';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const b=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--disable-dev-shm-usage','--disable-gpu']});
const dir=await mkdtemp(join(tmpdir(),'target-'));
try{
 const file=join(dir,'test.html');
 await writeFile(file,await buildUpdate());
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
   const choose=value=>p.selectOption('#fixture',value);
   await steps('grant','approve','write','trial');
   assert.equal(await text('stable'),'1.0');assert.equal(await text('running'),'1.1');
   await steps('health','replay');assert.equal(await text('stable'),'1.1');
   assert.match(await text('audit'),/engellendi/);
   for(const f of ['corrupt','incompatible','boot-failure','good']){
    await choose(f);await steps('grant','approve');
    if(f==='boot-failure')await steps('write','trial','health');
    if(f==='good')await steps('write','loss','start');
    assert.equal(await text('stable'),'1.1');assert.equal(await text('running'),'1.1');
    await click('replay');assert.match(await text('audit'),/sayısı 0[\s\S]*engellendi/);
    assert.match(await text('trace'),/Ayar %0/);
   }
   await steps('grant','approve','write','trial','revoke','loss','start');
   assert.ok(await p.isDisabled('#grant'));assert.equal(await text('running'),'1.1');
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   assert.deepEqual(errors,[]);assert.deepEqual(await p.evaluate(()=>window.calls),[]);
   console.log(width,'PASS · install, incompatible/corrupt package, failed boot, power loss, stale replay, revoke, API traps');
   await p.close();
 }
}finally{await b.close();await rm(dir,{recursive:true,force:true})}
