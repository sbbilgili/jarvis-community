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
   await p.goto(pathToFileURL(resolve(__dirname,'../dist/Jarvis-Community-v'+require('../package.json').version+'-Profil-Yedek.html')).href);
   const click=k=>p.click('#'+k),text=k=>p.textContent('#'+k);
   a.deepEqual(errors,[]);
   const pick=(key,id)=>p.selectOption('#'+key,id);
   const steps=async(...keys)=>{for(const k of keys)await click(k)};
   await p.waitForFunction(()=>!document.getElementById('preview').disabled);
   const hidden=async()=>{a.ok(await p.isHidden('#apply'));a.equal(await p.isChecked('#agree'),false);a.equal(await text('previewList'),'')};
   for(const id of ['A','B']){
     const other=id==='A'?'B':'A',foreign=id==='A'?/Mercan/:/Atlas/;
     for(const k of ['profile','file','proof'])await pick(k,id);
     const initial=await text('list');
     for(const k of ['profile','file','proof']){
       await steps('preview','agree');await pick(k,other);await hidden();
       await click('preview');await hidden();
       a.match(await text('message'),/gizlendi|engellendi/);
       if(k!=='profile')a.doesNotMatch(await p.innerText('body'),foreign);
       await pick(k,id);await hidden();
       a.equal(await text('list'),initial);
     }
     await steps('preview','agree','cancel','preview','agree','restart');await hidden();
     await click('preview');a.ok(await p.isDisabled('#apply'));
     await steps('agree','apply','preview');await hidden();
     const state=await text('list');
     a.doesNotMatch(await p.innerText('body'),foreign);a.equal(await text('count'),'1 kez');
     a.equal(state.split('ölçümü').length,2);a.equal(state.split('yedek notu').length,2);a.equal(state.split('teslim').length,2);
     await steps('damage','preview','agree');await pick('proof',other);
     await click('preview');await hidden();a.match(await text('message'),/engellendi/);
     await pick('proof',id);await steps('preview','agree','apply','restart');
     a.equal(await text('list'),state);a.equal(await text('status'),'Tamam');
     a.equal(await text('count'),'1 kez');
     a.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   }
   await pick('profile','A');a.doesNotMatch(await p.innerText('body'),/Mercan/);
   a.equal(await text('count'),'1 kez');
   a.deepEqual(await p.evaluate(()=>window.calls),[]);a.deepEqual(errors,[]);
   console.log('PASS',width,b.version(),'both profiles; wrong file, proof, switch, restart, cancel, restore, repair; no external requests or storage/media calls');
   await p.close();
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
