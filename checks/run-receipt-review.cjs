const {chromium}=require('playwright-core');
const a=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH});
 try{
  for(const width of [360,1280]){
   const p=await b.newPage({viewport:{width,height:850}});
   p.setDefaultTimeout(10000);
   const errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   p.on('request',r=>{if(!r.url().startsWith('file:'))errors.push(r.url())});
   await p.addInitScript(()=>{
     window.calls=[];
     for(const [obj,keys] of [[Storage.prototype,['getItem','setItem','removeItem']],[navigator.mediaDevices,['getUserMedia','getDisplayMedia']],[window,['fetch','open']]]){
       if(obj)for(const k of keys)obj[k]=()=>window.calls.push(k);
     }
   });
   await p.goto(pathToFileURL(resolve(__dirname,'../dist/Jarvis-Community-v'+require('../package.json').version+'-Kayit-Onarimi.html')).href);
   const click=k=>p.click('#'+k),text=k=>p.textContent('#'+k);
   a.deepEqual(errors,[]);
   const steps=async(...ids)=>{for(const id of ids)await click(id)};
   for(const mode of ['missing','damaged']){
     await p.selectOption('#mode',mode);
     const original=await text('list');
     a.match(await text('lines'),/güney.*kuzey/);
     a.match(await text('lines'),/11:00.*12:00/);
     await steps('preview','agree','cancel');
     a.equal(await text('list'),original);
     await steps('preview','agree','restart','preview');
     a.ok(await p.isDisabled('#apply'));
     await steps('agree','edit');a.ok(await p.isHidden('#apply'));
     const edited=await text('list');a.match(edited,/doğu/);
     await steps('preview','agree','apply','restart');
     a.equal(await text('list'),edited);
     a.equal(await text('count'),'1 kez');
     a.equal(await text('result'),'Doğrulandı');
     a.ok(await p.isHidden('#preview'));
   }
   await p.selectOption('#mode','blocked');
   a.ok(await p.isHidden('#apply'));a.ok(await p.isHidden('#preview'));
   a.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   a.deepEqual(await p.evaluate(()=>window.calls),[]);a.deepEqual(errors,[]);
   console.log('PASS',width,b.version(),'no external requests or storage/media calls');
   await p.close();
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
