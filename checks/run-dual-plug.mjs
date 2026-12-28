import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {buildDualPlug} from './build-pilot.mjs';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const b=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--disable-dev-shm-usage','--disable-gpu']});
const dir=await mkdtemp(join(tmpdir(),'target-'));
try{
 const file=join(dir,'test.html');
 await writeFile(file,await buildDualPlug());
 for(const width of [360,1100]){
   const p=await b.newPage({viewport:{width,height:840}});
   const errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   p.on('request',r=>{if(!r.url().startsWith('file:'))errors.push('network')});
   await p.addInitScript(()=>{
     window.calls=[];
     for(const name of ['alert','confirm','Notification','Audio','open']){
       Object.defineProperty(window,name,{configurable:true,writable:true,value:function(){window.calls.push(name);}});
     }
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
   const hidden=async id=>{
     assert.equal(await read(id+' .power'),'—');
     assert.equal(await read(id+' .energy'),'—');
     assert.ok(await disabled(id+' .revoke'));
   };
   await hidden('P1');await hidden('P2');
   await click('P1 .grant');await hidden('P2');
   assert.equal(await read('P1 .power'),'360');
   await click('P2 .grant');await p.clock.runFor(1000);
   assert.equal(await read('P2 .power'),'720');
   assert.equal(await read('P1 .energy'),'1,250100');
   assert.equal(await read('P2 .energy'),'2,750200');
   for(const [id,other] of [['P1','P2'],['P2','P1']]){
     const peer=()=>read(other+' .energy');
     const before=await peer();
     await click(id+' .wrong');
     assert.match(await read(id+' .note'),/reddedildi/);
     assert.equal(await peer(),before);
     await click(id+' .revoke');await p.clock.runFor(1000);
     await hidden(id);assert.notEqual(await peer(),before);
     await click(id+' .grant');const original=await read(id+' .energy');
     await click(id+' .link');await hidden(id);assert.ok(await disabled(id+' .grant'));
     await click(id+' .link');await hidden(id);
     assert.match(await read(id+' .note'),/Yeni okuma izni/);
     await click(id+' .grant');assert.equal(await read(id+' .energy'),original);
     const active=await peer();
     await click(id+' .reset');await hidden(id);assert.equal(await peer(),active);
     await click(id+' .grant');assert.equal(await read(id+' .energy'),'0,000000');
     await p.clock.runFor(1000);assert.notEqual(await peer(),active);
     assert.equal(await read(id+' .energy'),id==='P1'?'0,000100':'0,000200');
     assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   }
   await p.keyboard.press('Escape');await p.clock.runFor(5000);
   await hidden('P1');await hidden('P2');
   assert.equal(await read('total'),'—');
   await click('P1 .grant');await p.clock.runFor(2000);
   await click('P2 .grant');await p.clock.runFor(1000);
   assert.equal(await read('total'),'0,000500 kWh');
   assert.match(await read('rowP1'),/3 sn/);
   assert.match(await read('rowP2'),/1 sn/);
   await click('P1 .skip');await p.clock.runFor(1000);
   assert.equal(await read('total'),'0,000700 kWh');
   assert.match(await read('rowP1'),/1 boşluk/);
   await click('P1 .revoke');
   assert.equal(await p.locator('#rowP1').count(),0);
   assert.equal(await read('total'),'0,000400 kWh');
   await click('P2 .link');await p.clock.runFor(10000);await click('P2 .link');
   assert.equal(await read('total'),'—');
   await click('P2 .grant');assert.equal(await read('total'),'0,000000 kWh');
   await p.clock.runFor(1000);assert.equal(await read('total'),'0,000200 kWh');
   await click('P2 .reset');assert.equal(await read('total'),'—');
   await p.clock.runFor(10000);await click('P2 .grant');
   assert.equal(await read('total'),'0,000000 kWh');
   await p.clock.runFor(1000);assert.equal(await read('total'),'0,000200 kWh');
   await click('P2 .revoke');assert.equal(await read('total'),'—');
   const limit=(id,v)=>p.locator('#'+id+' .limit').fill(v);
   const visible=id=>p.locator('#'+id+' .notice').isVisible();
   await limit('P1','0');await click('P1 .grant');await hidden('P1');
   await limit('P1','0,2');await limit('P2','0.8');
   await p.evaluate(()=>{
     window.changes=[0,0];
     document.querySelectorAll('.warning').forEach((node,i)=>{
       new MutationObserver(()=>{if(node.textContent)window.changes[i]++;}).observe(node,{childList:true});
     });
   });
   await click('P1 .grant');await click('P2 .grant');
   assert.ok(await disabled('P1 .limit')&&await disabled('P2 .limit'));
   await p.clock.runFor(2000);assert.equal(await visible('P1'),false);
   await p.clock.runFor(1000);assert.ok(await visible('P1'));
   assert.match(await read('P1 .warning'),/0,3 Wh/);
   await click('P1 .dismiss');await p.clock.runFor(1000);
   assert.equal(await visible('P2'),false);
   await p.clock.runFor(1000);assert.ok(await visible('P2'));
   await p.clock.runFor(10000);
   assert.equal(await visible('P1'),false);
   assert.deepEqual(await p.evaluate(()=>window.changes),[1,1]);
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   await click('P1 .revoke');await click('P2 .reset');
   assert.equal(await visible('P2'),false);
   await click('P1 .grant');await click('P2 .grant');
   await p.clock.runFor(2000);await click('P1 .skip');await p.clock.runFor(1000);
   assert.equal(await visible('P1'),false);
   await click('P1 .link');await click('P2 .revoke');await p.clock.runFor(10000);
   await click('P1 .link');await click('P1 .grant');await p.clock.runFor(2000);
   assert.deepEqual(await p.evaluate(()=>window.changes),[1,1]);
   await p.clock.runFor(1000);assert.ok(await visible('P1'));
   await click('P1 .revoke');assert.equal(await visible('P1'),false);
   assert.deepEqual(await p.evaluate(()=>window.changes),[2,1]);
   assert.equal(await read('commands'),'Komut · 0');
   assert.deepEqual(await p.evaluate(()=>window.calls),[]);
   assert.deepEqual(errors,[]);
   console.log(width,'PASS · dual P1/P2, independent grants, wrong target, revoke, reconnect, reset, peer updates, session totals, gaps, removal, per-session warnings, dismiss, no system alerts, Escape, no commands, API traps');
   await p.close();
 }
}finally{await b.close();await rm(dir,{recursive:true,force:true});}
