import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {buildIndependent} from './build-pilot.mjs';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const b=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--disable-gpu']});
const dir=await mkdtemp(join(tmpdir(),'typeocr-'));
try{
 const file=join(dir,'test.html');
 await writeFile(file,await buildIndependent());
 for(const width of [360,1100]){
   const p=await b.newPage({viewport:{width,height:860},offline:true});
   const errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   p.on('request',r=>{if(!r.url().startsWith('file:'))errors.push('network')});
   await p.goto(pathToFileURL(file).href);
   for(let index=0;index<9;index++){
     await p.selectOption('#condition',{index});
     await p.evaluate(()=>Promise.all([...document.images].map(i=>i.decode())));
     assert.equal(await p.locator('img').count(),3);
     assert(await p.evaluate(()=>[...document.images].every(i=>i.naturalWidth===168&&i.naturalHeight===48)));
     assert.equal(await p.evaluate(()=>[...document.querySelectorAll('progress')].reduce((n,e)=>n+e.value,0)),180);
     assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   }
   assert.deepEqual(errors,[]);
   console.log('PASS',b.version(),width,'9 conditions, 27 sample images, totals, no external requests');
   await p.close();
 }
}finally{await b.close();await rm(dir,{recursive:true,force:true})}
