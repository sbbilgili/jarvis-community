import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {buildScene} from './build-pilot.mjs';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const b=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--disable-dev-shm-usage','--disable-gpu']});
const dir=await mkdtemp(join(tmpdir(),'target-'));
try{
 const file=join(dir,'test.html');
 await writeFile(file,await buildScene());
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
   const finish=()=>steps('tick','tick','tick','tick');
   await steps('linkB','grant');
   assert.doesNotMatch(await text('preview'),/B ·/);
   await click('approve');await finish();assert.match(await text('outcome'),/Kısmi sonuç · 1\/2/);
   const done=await text('statsA');
   await steps('repeat','linkB','grant');
   assert.doesNotMatch(await text('preview'),/A ·|Renk|geçiş/);
   assert.match(await text('preview'),/B · Üst kat · Parlaklık/);
   await steps('approve','repeat');
   assert.equal(await text('statsA'),done);assert.match(await text('statsB'),/Gönderim 1/);
   assert.match(await text('outcome'),/2\/2/);
   await click('reset');await p.selectOption('#preset','cinema');
   await steps('grant','approve','tick','tick','takeA','repeat','linkA','linkA');await finish();
   assert.equal(await text('levelA'),'%75');assert.equal(await text('levelB'),'%20');
   assert.match(await text('infoA'),/kullanıcıda/);assert.ok(await p.isDisabled('#grant'));
   await steps('reset','grant','approve','tick','linkA','linkA','grant');
   assert.match(await text('preview'),/geçiş/);assert.doesNotMatch(await text('preview'),/Renk|B ·/);
   await click('approve');await finish();assert.match(await text('outcome'),/2\/2/);
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   assert.deepEqual(errors,[]);assert.deepEqual(await p.evaluate(()=>window.calls),[]);
   console.log(width,'PASS · partial scene, scoped preview, retry missing only, takeover, replay, interrupted fade, API traps');
   await p.close();
 }
}finally{await b.close();await rm(dir,{recursive:true,force:true})}
