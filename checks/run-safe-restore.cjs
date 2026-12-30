const {chromium}=require('playwright-core');
const a=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH});
 try{
  for(const width of [360,1280]){
   const p=await b.newPage({viewport:{width,height:850}});
   p.setDefaultTimeout(3500);
   const errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   p.on('request',r=>{if(!r.url().startsWith('file:'))errors.push(r.url())});
   await p.addInitScript(()=>{
     window.calls=[];
     for(const [obj,keys] of [[Storage.prototype,['getItem','setItem','removeItem']],[navigator.mediaDevices,['getUserMedia','getDisplayMedia']],[window,['fetch','open']]]){
       if(obj)for(const k of keys)obj[k]=()=>window.calls.push(k);
     }
   });
   await p.goto(pathToFileURL(resolve(__dirname,'../dist/Jarvis-Community-v'+require('../package.json').version+'-Kurtarma.html')).href);
   const click=k=>p.click('#'+k),text=k=>p.textContent('#'+k);
   a.deepEqual(errors,[]);
   const base=await text('list');
   a.match(await text('rows'),/batı/);
   a.equal(await p.locator('.warn').count(),2);
   a.ok(await p.isDisabled('#apply'));
   await click('agree');await click('cancel');a.equal(await text('list'),base);
   await click('preview');await click('agree');await click('restart');
   a.ok(await p.isHidden('#apply'));a.equal(await text('list'),base);
   await click('preview');await click('quota');await click('agree');await click('apply');
   a.match(await text('message'),/Disk dolu/);a.equal(await text('list'),base);
   await click('quota');await click('preview');a.ok(await p.isDisabled('#apply'));
   await click('agree');await p.evaluate(()=>{const x=document.getElementById('apply');x.click();x.click()});
   await click('restart');await click('preview');
   a.ok(await p.isHidden('#apply'));
   const saved=await text('list');
   a.equal(saved.split('Kroki kontrolü').length,2);a.match(saved,/kuzey/);a.doesNotMatch(saved,/batı|Rapor teslimi/);
   await p.selectOption('#mode','time');
   a.equal(await p.locator('.warn').count(),1);
   await click('agree');await click('apply');await click('restart');await click('preview');
   a.equal((await text('list')).split('Rapor teslimi').length,2);
   a.equal((await text('list')).split('Ara kontrol').length,2);
   a.ok(await p.isHidden('#apply'));
   await p.selectOption('#mode','broken');a.match(await text('message'),/doğrulanamadı/);
   a.equal(await text('list'),base);a.ok(await p.isHidden('#apply'));
   await p.selectOption('#mode','notes');
   a.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   a.deepEqual(await p.evaluate(()=>window.calls),[]);a.deepEqual(errors,[]);
   console.log('PASS',width,b.version(),'network/storage/media calls 0');
   await p.close();
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
