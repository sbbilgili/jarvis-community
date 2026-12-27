import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {buildInput} from './build-pilot.mjs';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const b=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--disable-gpu']});
const dir=await mkdtemp(join(tmpdir(),'target-'));
try{
 const file=join(dir,'test.html');
 await writeFile(file,await buildInput());
 for(const width of [360,1100]){
   const p=await b.newPage({viewport:{width,height:840}});
   const errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   p.on('request',r=>{if(!r.url().startsWith('file:'))errors.push('network')});
   await p.addInitScript(()=>{
     window.calls=[];
     for(const [o,k] of [[Storage.prototype,'setItem'],[Storage.prototype,'removeItem'],[Storage.prototype,'clear'],
       [navigator.mediaDevices,'getDisplayMedia'],[navigator.mediaDevices,'getUserMedia'],[navigator.clipboard,'readText'],
       [window,'open'],[HTMLElement.prototype,'click']]){
       if(o)o[k]=()=>window.calls.push(k);
     }
     for(const e of ['input','keydown','click','pointerdown'])document.addEventListener(e,event=>{
       if(!event.isTrusted)window.calls.push(e);
     },true);
   });
   await p.clock.install();
   await p.goto(pathToFileURL(file).href);
   p.setDefaultTimeout(5000);
   const click=k=>p.click('#'+k),wait=ms=>p.clock.fastForward(ms),text=k=>p.textContent('#'+k);
   const modeNames={mouse:'Fare',keyboard:'Klavye',window:'Pencere'};
   const held={mouse:'MouseLeft',keyboard:'Shift + A',window:'yok'};
   const released={mouse:'MouseLeft',keyboard:'A → Shift',window:'yok'};
   const count=async n=>assert.equal(await text('count'),'Değişiklik · '+n);
   const plan=async()=>{await click('grant');await click('preview')};
   const approve=async()=>{await plan();await click('confirm')};
   async function clean(n=0){await wait(3500);await count(n);assert.equal(await text('held'),'Basılı · yok')}
   const initialA=await text('A'),initialB=await text('B');
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   for(const [m,name] of Object.entries(modeNames)){
     await click('reset');await click(m);await plan();
     assert((await text('plan')).includes(name));await count(0);
     await p.evaluate(()=>document.getElementById('confirm').dispatchEvent(new MouseEvent('click',{bubbles:true})));
     assert.deepEqual(await p.evaluate(()=>window.calls.splice(0)),['click']);
     await count(0);await click('reject');await approve();
     assert.equal(await text('held'),'Basılı · '+held[m]);
     await clean(1);assert.notEqual(await text('A'),initialA);assert.equal(await text('B'),initialB);
     assert.equal(await text('released'),'Bırakılan · '+released[m]);
     await approve();if(m==='keyboard')assert.match(await text('held'),/Backspace/);
     await clean(2);assert.equal(await text('A'),initialA);
     await click('reset');await click(m);await approve();await click('switch');await clean();
     assert.match(await text('plan'),/Rapor B/);assert.equal(await text('B'),initialB);
     await approve();await click('take');await clean();
     await approve();await click('stop');await clean();assert.match(await text('status'),/kilitli/);
     assert.equal(await p.isVisible('#grant'),false);
   }
   await click('reset');await click('keyboard');await approve();await p.keyboard.press('Escape');await clean();
   assert.equal(await text('released'),'Bırakılan · A → Shift');
   for(const event of ['blur','key','mouse','change','tamper','stopLost']){
     await click('reset');await click('keyboard');await approve();
     if(event==='blur')await p.evaluate(()=>window.dispatchEvent(new Event('blur')));
     if(event==='key')await p.keyboard.press('x');
     if(event==='mouse')await click('A');
     if(event==='change')await click('window');
     if(event==='tamper')await p.evaluate(()=>document.getElementById('plan').textContent='B');
     if(event==='stopLost')await p.evaluate(()=>document.getElementById('stop').hidden=true);
     await clean();assert.equal(await text('released'),'Bırakılan · A → Shift');
   }
   await p.evaluate(()=>document.getElementById('stop').hidden=false);
   await click('reset');await plan();await wait(31000);await count(0);assert.equal(await p.isVisible('#confirm'),false);
   await click('fault');await approve();await clean(1);assert.match(await text('status'),/belirsiz/);
   await click('verify');await count(1);
   await click('keyboard');await approve();await clean(2);
   await click('window');await approve();await clean(3);
   await click('keyboard');await approve();await clean(4);
   assert.match(await text('A'),/açıkMetin · boşGeniş/);
   assert.deepEqual(await p.evaluate(()=>window.calls),[]);assert.deepEqual(errors,[]);
   console.log('PASS',b.version(),width,'3 modes, explicit consent, reject, release, undo, A/B, takeover, emergency, Escape, blur event, input, tamper, hidden stop, expiry, uncertain result and field isolation. No observed synthetic input, storage writes, capture or network.');
   await p.close();
 }
}finally{await b.close();await rm(dir,{recursive:true,force:true})}
