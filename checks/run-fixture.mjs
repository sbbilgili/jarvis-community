import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {buildFixture} from './build-pilot.mjs';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const b=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--disable-gpu']});
const dir=await mkdtemp(join(tmpdir(),'target-'));
try{
 const file=join(dir,'test.html');
 await writeFile(file,await buildFixture());
 for(const width of [360,1100]){
   const p=await b.newPage({viewport:{width,height:840}});
   const errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   p.on('request',r=>{if(!r.url().startsWith('file:'))errors.push('network')});
   await p.addInitScript(()=>{
      window.events=[];
      for(const [o,k] of [[Storage.prototype,'setItem'],[navigator.mediaDevices,'getDisplayMedia'],[window,'open'],[HTMLElement.prototype,'click']]){
        if(o)o[k]=()=>window.events.push(k);
      }
      document.addEventListener('click',e=>{if(e.target.closest('article'))window.events.push('target')},true);
   });
   await p.goto(pathToFileURL(file).href);
   const click=id=>p.click('#'+id,{timeout:2000});
   async function state(expected){
     assert.equal(await p.getAttribute('#lamp','data-state'),expected);
     assert.equal(await p.locator('.ok').count(),Number(expected==='shown'));
   }
   async function ready(){
     await click('allow');await state('waiting');
     await p.waitForSelector('.ok',{timeout:1700});await state('shown');
   }
   await state('off');assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   await click('allow');await state('waiting');await click('again');await state('off');
   await p.waitForTimeout(700);await state('off');assert.match(await p.textContent('#instance'),/HWND 20 · Örnek 2/);
   await ready();await click('again');await state('off');
   await click('allow');await click('stop');await p.waitForTimeout(700);await state('off');
   await ready();await p.keyboard.press('Escape');await state('off');
   await ready();await click('profile');await state('off');
   for(const code of ['lamp','stop']){
     await click('allow');await state('waiting');
     await p.evaluate(k=>document.getElementById(k).hidden=true,code);
     await p.waitForTimeout(200);await state('off');
     await p.evaluate(k=>document.getElementById(k).hidden=false,code);
     await p.waitForTimeout(550);await state('off');
   }
   await ready();
   await p.evaluate(()=>{Object.defineProperty(document,'hidden',{value:true});document.dispatchEvent(new Event('visibilitychange'))});
   await state('off');assert.deepEqual(await p.evaluate(()=>window.events),[]);assert.deepEqual(errors,[]);
   console.log('PASS',b.version(),width,'offline fixture: waiting/shown, same handle reopened, stop, Esc, profile, indicator and stop loss, simulated hidden tab. No observed target click, storage write, display capture or network.');
   await p.close();
 }
}finally{await b.close();await rm(dir,{recursive:true,force:true})}
