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
   await p.goto(pathToFileURL(resolve(__dirname,'../dist/Jarvis-Community-v'+require('../package.json').version+'-Tarihli-Yedek.html')).href);
   const click=k=>p.click('#'+k),text=k=>p.textContent('#'+k);
   a.deepEqual(errors,[]);
   const pick=(key,id)=>p.selectOption('#'+key,id);
   const steps=async(...keys)=>{for(const k of keys)await click(k)};
   const base=await text('list');
   a.equal(await p.locator('.tag.deleted').count(),3);
   a.equal(await p.locator('.tag.conflict').count(),2);
   a.equal(await p.locator('select').count(),5);
   a.ok(await p.isDisabled('#preview'));
   a.match(await text('rows'),/Güney.*Kuzey.*Batı/);
   await pick('map','old');await steps('preview','agree');
   a.ok(await p.isDisabled('#apply'));
   await click('deleted');a.ok(await p.isEnabled('#apply'));
   await pick('map','recent');a.ok(await p.isHidden('#apply'));
   await click('preview');a.ok(await p.isDisabled('#apply'));
   a.match(await text('lines'),/1\/1000/);
   await steps('deleted','agree','cancel');a.equal(await text('list'),base);
   await pick('plan','old');await steps('preview','agree','edit');
   a.match(await text('list'),/Doğu/);a.ok(await p.isHidden('#apply'));
   await pick('call','old');await steps('preview','deleted','agree','restart');
   a.ok(await p.isHidden('#apply'));a.doesNotMatch(await text('list'),/Ekibi ara/);
   await pick('plan','old');await pick('meeting','recent');await pick('map','recent');
   await steps('preview','agree');
   a.ok(await p.isDisabled('#apply'));a.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   await steps('deleted','apply','restart');
   const after=await text('list');
   for(const s of ['Doğu kapısı · Tamamlandı','Kuzey kapısı · Açık','1/1000','11:00','09:00','Ekip listesi'])a.ok(after.includes(s),s);
   a.doesNotMatch(after,/Rapor|Ekibi ara|08:00|1\/500/);
   a.equal(await p.locator('select').count(),2);
   for(const [k,n] of [['tasks','4'],['notes','4'],['alarms','2']])a.equal(await text(k),n);
   await pick('report','recent');await steps('preview','deleted','agree','apply');
   a.match(await text('list'),/Rapor · Ekleri kontrol et/);
   a.doesNotMatch(await text('list'),/Ekibi ara/);
   a.deepEqual(await p.evaluate(()=>window.calls),[]);a.deepEqual(errors,[]);
   console.log('PASS',width,b.version(),'cancel, stale approval, restart, mixed dates, selective restore, no external requests or storage/media calls');
   await p.close();
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
