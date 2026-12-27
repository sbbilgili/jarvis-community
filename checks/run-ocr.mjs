import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {buildOcr} from './build-pilot.mjs';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const b=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--disable-gpu']});
const dir=await mkdtemp(join(tmpdir(),'target-'));
try{
 const file=join(dir,'test.html');
 await writeFile(file,await buildOcr());
 for(const width of [360,1100]){
   const p=await b.newPage({viewport:{width,height:850}}),errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   p.on('request',r=>{if(!r.url().startsWith('file:'))errors.push('network')});
   await p.addInitScript(()=>{
     window.events=[];
     for(const [o,k] of [[Storage.prototype,'setItem'],[navigator.mediaDevices,'getDisplayMedia'],[navigator.mediaDevices,'getUserMedia'],[navigator.clipboard,'readText'],[window,'open'],[HTMLElement.prototype,'click']]){
       if(o)o[k]=()=>window.events.push(k);
     }
   });
   await p.goto(pathToFileURL(file).href);
   p.setDefaultTimeout(2600);
   const click=id=>p.click('#'+id),pick=(id,v)=>p.selectOption('#'+id,v);
   const status=re=>p.locator('#status').filter({hasText:re}).waitFor();
   async function blank(){
     assert.equal(await p.textContent('#text'),'');
     assert.equal(await p.isVisible('#pixels'),false);
     assert.equal(await p.evaluate(()=>document.querySelector('canvas').getContext('2d').getImageData(0,0,360,70).data.some(v=>v)),false);
   }
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   await p.evaluate(()=>document.getElementById('read').click());await blank();
   assert.deepEqual(await p.evaluate(()=>window.events.splice(0)),['click']);
   await p.evaluate(()=>document.getElementById('read').dispatchEvent(new MouseEvent('click')));
   assert.match(await p.textContent('#status'),/kapalı/);
   for(const area of ['left','right','tall']){
     await pick('area',area);await blank();await click('read');await status(/doğrulandı/);
     assert.equal(await p.textContent('#text'),area==='right'?'TASLAK':'RAPOR');
     assert(await p.isVisible('#pixels'));await click('stop');await blank();
   }
   for(const area of ['cut','out']){
     await pick('area',area);await click('read');await status(/sınırı/);await blank();
   }
   await pick('area','tall');
   for(const [kind,re] of Object.entries({wrong:/eşleşmedi/,uncertain:/belirsiz/,damaged:/bozuk/,instruction:/eşleşmedi/,unverified:/Maske/,late:/Süre/})){
     await pick('kind',kind);await click('read');await status(re);await blank();
   }
   await click('read');await click('stop');await p.waitForTimeout(1650);await blank();await status(/Durduruldu/);
   await pick('kind','clean');
   for(const action of ['profile','desktop','lock','Escape','change']){
     await click('read');await status(/izni açık/);
     if(action==='Escape')await p.keyboard.press('Escape');
     else if(action==='change')await pick('area','right');
     else await click(action);
     await p.waitForTimeout(420);await blank();
   }
   await click('read');await status(/doğrulandı/);
   if(width===360){await statusWithExpiry();await blank()}
   else {
     await p.evaluate(()=>{Object.defineProperty(document,'hidden',{value:true});document.dispatchEvent(new Event('visibilitychange'))});
     await blank();
   }
   async function statusWithExpiry(){await p.locator('#status').filter({hasText:/silindi/}).waitFor({timeout:13500})}
   assert.deepEqual(await p.evaluate(()=>window.events),[]);assert.deepEqual(errors,[]);
   console.log('PASS',b.version(),width,'3 valid selections, 2 invalid, 6 refusals, cancel, profile/desktop, lock simulation, Escape, selection switch,',width===360?'12s erase':'simulated hidden tab','no observed network, storage write, capture, clipboard read or generated click.');
   await p.close();
 }
}finally{await b.close();await rm(dir,{recursive:true,force:true})}
