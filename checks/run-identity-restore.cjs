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
   await p.goto(pathToFileURL(resolve(__dirname,'../dist/Jarvis-Community-v'+require('../package.json').version+'-Kimlikli-Yedek.html')).href);
   const click=k=>p.click('#'+k),text=k=>p.textContent('#'+k);
   a.deepEqual(errors,[]);
   const pick=(key,id)=>p.selectOption('#'+key,id);
   const steps=async(...keys)=>{for(const k of keys)await click(k)};
   const cards=()=>p.locator('article').allTextContents();
   const base=await cards();
   a.equal(base.length,2);a.match(base[0],/Yeni ekip.*14:00/);a.match(base[1],/Güney.*11:00/);
   const id=await p.textContent('#events code');
   await steps('preview','agree','cancel');a.deepEqual(await cards(),base);
   await steps('preview','agree','restart');a.ok(await p.isHidden('#apply'));
   await steps('preview','agree');await pick('source','legacy');
   a.match(await text('message'),/Kalıcı kimlik yok/);
   a.equal(await p.locator('#preview').count(),0);a.ok(await p.isHidden('#apply'));
   await pick('source','past');await click('preview');a.ok(await p.isDisabled('#apply'));
   await steps('agree','apply','restart');
   const next=await cards();
   a.deepEqual(next.slice(0,2),base);a.equal(next.length,3);
   a.ok(next[2].startsWith(id));a.match(next[2],/Batı.*10:00/);
   a.equal(await p.locator('#preview').count(),0);
   a.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   await steps('remove','restart');a.equal(await p.locator('#events li').count(),3);
   a.deepEqual(await cards(),base);await click('preview');a.ok(await p.isDisabled('#apply'));
   a.deepEqual(await p.evaluate(()=>window.calls),[]);a.deepEqual(errors,[]);
   console.log('PASS',width,b.version(),'stable IDs, bindings, cancel, history, legacy, no network/storage/media calls');
   await p.close();
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
