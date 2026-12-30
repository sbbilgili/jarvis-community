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
   await p.goto(pathToFileURL(resolve(__dirname,'../dist/Jarvis-Community-v'+require('../package.json').version+'-Ortak-Kurtarma.html')).href);
   const click=k=>p.click('#'+k),text=k=>p.textContent('#'+k);
   a.deepEqual(errors,[]);
   async function steps(...ids){for(const id of ids)await click(id)}
   const base=await text('list');
   a.ok(await p.isDisabled('#run'));
   await steps('approveA','approveB','loss');
   await p.selectOption('#first','B');
   await click('run');
   a.match(await text('message'),/Yanıt kayıp.*İkinci yazma/);
   a.match(await text('stats'),/1 yazma.*panelB.*v7/);
   await steps('restart','previewA','previewB');
   a.equal(await p.locator('#approveA,#approveB').count(),0);
   for(const title of ['Kroki kontrolü','Ölçeği doğrula','Rapor teslimi','Ara kontrol'])
     a.equal((await text('list')).split(title).length,2);
   await steps('reset','approveA','approveB','editB','run');
   a.match(await text('message'),/Kayıt değişti.*Kayıt değişti/);
   a.match(await text('stats'),/0 yazma/);
   await steps('previewA','approveA','run','restart');
   a.match(await text('list'),/güney/);a.doesNotMatch(await text('list'),/Rapor teslimi/);
   a.match(await text('stats'),/1 yazma.*v8/);
   await steps('reset','approveA','linkA','linkA','approveB','cancelB');
   a.ok(await p.isDisabled('#run'));a.equal(await text('list'),base);
   await steps('previewB','approveB','restart');
   a.ok(await p.isDisabled('#run'));a.equal(await text('list'),base);
   a.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   a.deepEqual(await p.evaluate(()=>window.calls),[]);a.deepEqual(errors,[]);
   console.log('PASS',width,b.version(),'paired restore, no external requests, storage or media calls');
   await p.close();
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
