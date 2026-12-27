import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {buildPower} from './build-pilot.mjs';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const b=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--disable-dev-shm-usage','--disable-gpu']});
const dir=await mkdtemp(join(tmpdir(),'target-'));
try{
 const file=join(dir,'test.html');
 await writeFile(file,await buildPower());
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
   const steps=async(...ids)=>{for(const id of ids)await click(id)};
   await steps('grant','approve','apply','stop');
   assert.equal(await text('effects'),'1');assert.ok(await p.isDisabled('#ack'));
   await steps('start','connect','replay');
   assert.match(await text('status'),/engellendi/);assert.ok(await p.isDisabled('#grant'));
   assert.equal(await text('level'),'Ayar %0');
   await steps('review','replay');
   assert.match(await text('audit'),/Uygulanan %30/);assert.equal(await text('effects'),'1');
   assert.ok(await p.isEnabled('#grant'));
   await steps('grant','approve','shutdown','start','connect','replay');
   assert.ok(await p.isDisabled('#apply'));assert.equal(await text('effects'),'1');
   await steps('connect','grant','approve','restart','connect','replay');
   assert.equal(await text('effects'),'1');assert.equal(await text('other'),'Ayar %80');
   await steps('grant','approve','apply','ack','revoke','restart');
   assert.equal(await text('effects'),'2');assert.ok(await p.isDisabled('#grant'));
   await steps('reset','grant','approve','apply','ack','restart');
   assert.match(await text('audit'),/Geçmiş kayıt/);assert.equal(await text('level'),'Ayar %0');
   await steps('connect','grant','approve','apply','ack','revoke','restart');
   assert.equal(await text('effects'),'2');assert.ok(await p.isDisabled('#grant'));
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   assert.deepEqual(errors,[]);assert.deepEqual(await p.evaluate(()=>window.calls),[]);
   console.log(width,'PASS · lost reply, cold boot, review, stale replay, shutdown, queued restart, revoke, API traps');
   await p.close();
 }
}finally{await b.close();await rm(dir,{recursive:true,force:true})}
