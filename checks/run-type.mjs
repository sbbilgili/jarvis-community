import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {buildType} from './build-pilot.mjs';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const b=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--disable-gpu']});
const dir=await mkdtemp(join(tmpdir(),'typeocr-'));
try{
 const file=join(dir,'test.html');
 await writeFile(file,await buildType());
 const p=await b.newPage({viewport:{width:1100,height:850}});
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.on('request',r=>{if(!r.url().startsWith('file:'))errors.push('network')});
 await p.goto(pathToFileURL(file).href);
 const data=await p.evaluate(()=>{
   const o=TypeOCR,rows=[],seen=new Set(),issues=[];
   for(const font of [0,1,2])for(const scale of [1,1.25,1.5])for(const theme of ['light','dark']){
     const row={font,scale,theme,clean:0,shift:0,unseen:0,wrong:0,blend:0,command:0,blank:0,other:0,mask:0};
     for(let index=0;index<o.labels.length;index++){
       const s={font,scale,theme,index,profile:1,revision:1,desktop:1,mask:true,visible:true,stop:true,local:true,locked:false};
       Object.assign(s,o.geometry(s));
       for(const mode of ['clean','shift','unseen','wrong','blend','command','blank','other']){
         s.mode=mode;
         if(mode==='clean'){
           const a=o.sample(s),b=o.sample(s,1);
           if(a&&b&&a.byteLength===s.w*s.h&&a.every((v,i)=>v===b[i]))row.mask++;
           if(index===0&&theme==='light'&&scale===1)seen.add(a.join(','));
           a?.fill(0);b?.fill(0);
         }
         // Isolate pixel accuracy from scheduling. The UI test below uses real time.
         const g=o.create(()=>0),token=g.begin(s);
         let result=null,retained;
         const reason=g.finish(token,s,(value,pixels)=>{result=value;retained=pixels});
         if(retained?.some(Boolean))throw Error('residual bytes');
         if(reason==='ok')row[mode]++;
         if(['clean','shift'].includes(mode)?result!==o.labels[index]:result!==null)issues.push([font,scale,theme,index,mode,reason]);
       }
     }
     rows.push(row);
   }
   return {rows,issues,distinct:seen.size};
 });
 console.log(JSON.stringify(data));
 assert.equal(data.distinct,3);
 assert.equal(data.issues.length,0);
 assert(data.rows.every(r=>r.mask===10));
 for(const width of [360,1100]){
   await p.setViewportSize({width,height:870});
   p.setDefaultTimeout(10000);
   const click=id=>p.click('#'+id),select=(id,v)=>p.selectOption('#'+id,v),status=re=>p.locator('#status').filter({hasText:re}).waitFor();
   const blank=async()=>assert(await p.evaluate(()=>document.querySelector('canvas').hidden&&!document.querySelector('canvas').width));
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   await select('theme','dark');await select('scale','1.5');await select('index',{index:8});
   await select('mode','shift');await click('read');await status(/Doğrulandı · Ölçüm/);
   assert(await p.isVisible('#view'));await click('stop');await blank();
   for(const mode of ['unseen','wrong','other','blend','mask','late']){
     await select('mode',mode);await click('read');await status(/reddedildi|doğrulanamadı|Süre/);await blank();
   }
   await click('read');await p.keyboard.press('Escape');await p.waitForTimeout(1550);await status(/Durduruldu/);await blank();
   await select('mode','clean');await click('read');await select('theme','light');await p.waitForTimeout(450);await blank();
   await click('read');await status(/Doğrulandı/);await select('font',{index:2});await blank();
   console.log('PASS',b.version(),width,'theme switch, output clear, rejection, cancel, timeout, mask, Turkish label');
 }
 assert.deepEqual(errors,[]);
}finally{await b.close();await rm(dir,{recursive:true,force:true})}
