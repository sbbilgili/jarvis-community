import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {buildHubRestart} from './build-pilot.mjs';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const b=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--disable-dev-shm-usage','--disable-gpu']});
const dir=await mkdtemp(join(tmpdir(),'target-'));
try{
 const file=join(dir,'test.html');
 await writeFile(file,await buildHubRestart());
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
   await steps('grant','approve','restart','repeat');
   assert.match(await text('statsA'),/Gönderim 1/);
   assert.match(await text('infoA'),/belirsiz/);
   assert.ok(await p.isDisabled('#grant'));
   await steps('check','linkB','grant');
   assert.doesNotMatch(await text('preview'),/Renk/);
   assert.match(await text('preview'),/geçiş/);assert.match(await text('preview'),/Parlaklık/);
   await steps('approve','tick','tick','restart','repeat','check','grant');
   assert.doesNotMatch(await text('preview'),/Renk|B ·/);
   await steps('approve','tick','tick','tick','tick');
   assert.match(await text('outcome'),/2\/2/);
   assert.match(await text('statsB'),/Gönderim 1/);
   await steps('reset','grant','approve','takeA','restart','repeat','linkB','grant');
   assert.doesNotMatch(await text('preview'),/A ·/);
   await steps('approve','restart','repeat');
   assert.match(await text('infoA'),/kullanıcıda/);assert.equal(await text('levelA'),'%75');
   assert.match(await text('statsA'),/Gönderim 1/);assert.match(await text('statsB'),/Gönderim 1/);
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   assert.deepEqual(errors,[]);assert.deepEqual(await p.evaluate(()=>window.calls),[]);
   console.log(width,'PASS · missing reply, readback, restart, interrupted fade, stale approvals, manual takeover, API traps');
   await p.close();
 }
}finally{await b.close();await rm(dir,{recursive:true,force:true})}
