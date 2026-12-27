import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {buildAction} from './build-pilot.mjs';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const b=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--disable-gpu']});
const dir=await mkdtemp(join(tmpdir(),'target-'));
try{
 const file=join(dir,'test.html');
 await writeFile(file,await buildAction());
 for(const width of [360,1100]){
   const p=await b.newPage({viewport:{width,height:840}});
   const errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   p.on('request',r=>{if(!r.url().startsWith('file:'))errors.push('network')});
   await p.addInitScript(()=>{
     window.actions=[];
     for(const [o,k] of [[Storage.prototype,'setItem'],[Storage.prototype,'removeItem'],[Storage.prototype,'clear'],
       [navigator.mediaDevices,'getDisplayMedia'],[navigator.mediaDevices,'getUserMedia'],[navigator.clipboard,'readText'],
       [window,'open'],[HTMLElement.prototype,'click']]){
       if(o)o[k]=()=>window.actions.push(k);
     }
     for(const e of ['input','keydown','click'])document.addEventListener(e,event=>{
       if(event.target.closest('article')||!event.isTrusted)window.actions.push(e);
     },true);
   });
   await p.clock.install();
   await p.goto(pathToFileURL(file).href);
   p.setDefaultTimeout(4500);
   const click=k=>p.click('#'+k),wait=ms=>p.clock.fastForward(ms);
   async function expect(n,a=false,b=false){
     assert.equal(await p.textContent('#count'),'Değişiklik · '+n);
     assert.equal(await p.textContent('#aState'),a?'Bölme açık':'Bölme kapalı');
     assert.equal(await p.textContent('#bState'),b?'Bölme açık':'Bölme kapalı');
   }
   const plan=async(id='grant')=>{await click(id);await click('preview')};
   const approve=async(id)=>{await plan(id);await click('confirm')};
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   await plan();await expect(0);
   await p.evaluate(()=>document.getElementById('confirm').dispatchEvent(new MouseEvent('click',{bubbles:true})));
   assert.deepEqual(await p.evaluate(()=>window.actions.splice(0)),['click']);
   await wait(3500);await expect(0);await click('reject');await expect(0);
   await approve();await wait(3500);await expect(1,true);
   await approve('undo');await wait(3500);await expect(2);
   for(const event of ['switch','reopen','take','stop','esc','lost','tamper','replace']){
     await click('reset');await approve();
     if(event==='esc')await p.keyboard.press('Escape');
     else if(event==='lost')await p.evaluate(()=>window.dispatchEvent(new Event('blur')));
     else if(event==='tamper')await p.evaluate(()=>document.querySelector('#plan').textContent='B');
     else if(event==='replace')await p.evaluate(()=>{const el=document.querySelector('#A');el.replaceWith(el.cloneNode(true))});
     else await click(event);
     await wait(3500);await expect(0);
     if(event==='replace'){assert.deepEqual(await p.evaluate(()=>window.actions),[]);await p.reload()}
   }
   await plan();
   await p.evaluate(()=>document.querySelector('#confirm').textContent='Başka işlem');
   await wait(3500);await expect(0);assert.equal(await p.isVisible('#confirm'),false);
   await approve();
   await p.evaluate(()=>document.querySelector('#stop').hidden=true);
   await wait(3500);await expect(0);
   await p.evaluate(()=>document.querySelector('#stop').hidden=false);
   await approve();
   await p.evaluate(()=>document.querySelector('#stop').remove());
   await wait(3500);await expect(0);
   assert.match(await p.textContent('#status'),/iptal edildi/);
   assert.deepEqual(await p.evaluate(()=>window.actions),[]);
   await p.reload();
   await click('reset');await plan();await wait(31000);await expect(0);
   assert.equal(await p.isVisible('#confirm'),false);
   await click('switch');await click('fault');await approve();await wait(3500);await expect(1,false,true);
   assert.match(await p.textContent('#status'),/doğrulanamadı/);
   assert.equal(await p.isVisible('#grant'),false);await click('verify');await expect(1,false,true);
   await approve('undo');await click('switch');await wait(3500);await expect(1,false,true);
   await click('switch');await approve('undo');await wait(3500);await expect(2);
   assert.deepEqual(await p.evaluate(()=>window.actions),[]);assert.deepEqual(errors,[]);
   console.log('PASS',b.version(),width,'A/B, explicit grant, synthetic approval denied, reject, approve, undo, switch, restart, stop, Escape, takeover, blur event, changed preview and confirmation, hidden or missing stop, clone, expiry, readback failure, retry-free reconciliation. No observed target clicks, network, capture or storage calls.');
   await p.close();
 }
}finally{await b.close();await rm(dir,{recursive:true,force:true})}
