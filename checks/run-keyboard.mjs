import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {buildKeyboard} from './build-pilot.mjs';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const b=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--disable-gpu']});
const dir=await mkdtemp(join(tmpdir(),'target-'));
try{
 const file=join(dir,'test.html');
 await writeFile(file,await buildKeyboard());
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
   const click=k=>p.click('#'+k),text=k=>p.textContent('#'+k),pick=(k,v)=>p.selectOption('#'+k,v);
   const run=async()=>{await click('grant');await click('approve')};
   async function expect(value=''){
     assert.equal(await text('A'),value);
     assert.equal(await text('B'),'');assert.match(await text('audit'),/Basılı · yok/);
   }
   const finish=()=>p.clock.runFor(4500);
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   for(const layout of ['tr-Q','tr-F','en-US']){
     await pick('layout',layout);
     await click('turkish');
     if(layout==='en-US'){
       await click('grant');await expect();assert.equal(await p.isVisible('#approve'),false);
       await click('english');
     }
     const expected=await p.inputValue('#source');
     await run();await finish();await expect(expected);
     await run();await finish();await expect();
     await click('symbols');await run();await finish();await expect(await p.inputValue('#source'));
     await click('reset');
   }
   await pick('layout','tr-F');await click('turkish');
   for(const field of ['other','message','secret']){
     await pick('field',field);await click('grant');await expect();
     assert.equal(await p.isVisible('#approve'),false);
   }
   await pick('field','draft');await click('grant');
   await p.focus('#approve');await p.keyboard.press('Enter');await finish();await expect();
   assert.match(await text('status'),/Enter engellendi/);
   for(const event of ['enter','NumpadEnter','field','layout','source','blur','stop','Escape','tamper']){
     await click('reset');await pick('layout','tr-Q');await click('turkish');
     await run();await p.clock.runFor(1100);
     assert.equal(await text('A'),'');
     if(event==='enter'||event==='stop')await click(event);
     else if(event==='field')await pick(event,'message');
     else if(event==='layout')await pick(event,'tr-F');
     else if(event==='source')await p.fill('#source','abc');
     else if(event==='blur')await p.evaluate(()=>window.dispatchEvent(new Event('blur')));
     else if(event==='tamper')await p.evaluate(()=>document.querySelector('#plan').textContent='other');
     else await p.keyboard.press(event);
     await finish();await expect();
   }
   await click('reset');await p.fill('#source','First');await p.focus('#source');
   await p.keyboard.press('End');await p.keyboard.press('Enter');await p.keyboard.type('Next');
   assert.equal(await p.inputValue('#source'),'First\nNext');await expect();
   await run();await finish();await expect('First\nNext');
   await click('enter');await expect('First\nNext');
   await click('reset');await click('grant');await p.clock.fastForward(31000);await expect();
   assert.equal(await p.isVisible('#approve'),false);
   assert.deepEqual(await p.evaluate(()=>window.calls),[]);assert.deepEqual(errors,[]);
   console.log('PASS',b.version(),width,'TR-Q/F, en-US, Turkish, symbols, multiline, wrong field, Enter/NumpadEnter, partial cancellation, tamper, blur, expiry, undo. No observed synthetic key events, submission, network, screen, clipboard or storage calls.');
   await p.close();
 }
}finally{await b.close();await rm(dir,{recursive:true,force:true})}
