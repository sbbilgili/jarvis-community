import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {buildMobileReceipt} from './build-pilot.mjs';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const b=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--disable-dev-shm-usage','--disable-gpu']});
const dir=await mkdtemp(join(tmpdir(),'target-'));
try{
 const file=join(dir,'test.html');
 await writeFile(file,await buildMobileReceipt());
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
   await p.clock.install({time:new Date("2026-12-28T10:00:00Z")});
   await p.clock.pauseAt(new Date("2026-12-28T10:10:00Z"));
   await p.goto(pathToFileURL(file).href);
   const click=selector=>p.locator('#'+selector).click({timeout:30000});
   const read=selector=>p.locator('#'+selector).innerText();
   const disabled=id=>p.locator('#'+id).isDisabled();
   async function lose(mode='valid'){
     await click('reset');await p.selectOption('#fixture',mode);await click('pair');await click('motion');await click('light');await click('sense');
     assert.equal(await read('count'),'Komut 0 · Uygulama 0');
     assert.ok(await disabled('begin'));
     await click('send');
     assert.equal(await read('level'),'%70');
     assert.match(await read('desk'),/Yanıt yok/);
     assert.ok(await disabled('read'));
     assert.ok(await disabled('send'));
   }
   async function verify(code='SIM-1'){
     await click('begin');await p.locator('#serial').fill(code);await click('verify');
   }
   await lose();await verify('SIM-2');
   assert.ok(await disabled('read'));
   await verify();await click('cancel');await click('replay');
   assert.ok(await disabled('read'));
   await verify();await p.clock.runFor(15000);
   assert.ok(await disabled('read'));
   await verify();await click('read');await click('replay');
   assert.match(await read('receipt'),/Uygulanan %70 · Okuma anında %70/);
   assert.equal(await read('count'),'Komut 1 · Uygulama 1');
   await lose();await verify();await click('manual');
   assert.ok(await disabled('read'));
   await click('restart');await click('replay');await verify();await click('read');
   assert.match(await read('receipt'),/Uygulanan %70 · Okuma anında %35 · Elle müdahale/);
   assert.match(await read('level'),/%35/);
   assert.equal(await read('count'),'Komut 1 · Uygulama 1');
   for(const [mode,reason] of [['missing',/eksik/],['corrupt',/bozuk/],['foreign',/başka cihaza ait/]]){
     await lose(mode);assert.ok(await disabled('fixture'));
     await verify();await click('manual');assert.ok(await disabled('read'));
     await verify();await click('read');
     assert.match(await read('message'),/tekrarlanmadı/);
     await click('replay');await click('restart');
     assert.equal(await read('phone'),'Sonuç belirsiz');
     assert.match(await read('receipt'),reason);
     assert.doesNotMatch(await read('receipt'),/Uygulanan|Doğrulandı|%|SIM-2/);
     assert.equal(await read('count'),'Komut 1 · Uygulama 1');
     assert.match(await read('level'),/%35/);
     assert.ok(await disabled('read')&&await disabled('begin')&&await disabled('send'));
   }
   await lose('missing');await verify();await click('read');
   await click('other');assert.ok(await disabled('read'));
   await verify();await click('read');
   assert.match(await read('receipt'),/belirsiz/);
   assert.ok(await disabled('other'));
   await click('same');assert.ok(await disabled('read'));
   await verify();await click('cancel');assert.ok(await disabled('read'));
   await verify();await p.clock.runFor(15000);assert.ok(await disabled('read'));
   await verify();await click('manual');assert.ok(await disabled('read'));
   await click('restart');await verify();
   assert.match(await read('receipt'),/belirsiz/);
   assert.ok(await disabled('send'));
   await click('read');await click('replay');
   assert.match(await read('receipt'),/Uygulanan %70 · Okuma anında %35 · Elle müdahale/);
   assert.equal(await read('count'),'Komut 1 · Uygulama 1');
   assert.ok(await disabled('read')&&await disabled('begin'));
   async function verifyBoth(){
     await click('begin');await click('beginB');
     await p.locator('#serial').fill('SIM-1');await p.locator('#serialB').fill('SIM-1');
     await click('verifyB');await click('verify');
     assert.ok(!await disabled('read')&&!await disabled('readB'));
   }
   for(const first of ['A','B']){
     await lose('missing');await verify();await click('read');await click('same');
     await verifyBoth();await click(first==='A'?'cancel':'cancelB');
     assert.ok(await disabled('read')&&await disabled('readB'));
     assert.equal(await read('winner'),'');
     await verifyBoth();await click('manual');
     assert.ok(await disabled('read')&&await disabled('readB'));
     await verifyBoth();
     assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
     await click('race'+first);await click('replay');await click('restart');
     assert.equal(await read('winner'),'Son okuyan mobil '+first+' · Toplam geç kayıt okuması 1');
     assert.equal(await read(first==='A'?'phoneB':'phone'),'Kayıt verilmedi');
     assert.match(await read('receipt'),/Uygulanan %70 · Okuma anında %35 · Elle müdahale/);
     assert.equal(await read('count'),'Komut 1 · Uygulama 1');
     assert.ok(await disabled('begin')&&await disabled('beginB'));
   }
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   for(const first of ['A','B']){
     await lose('missing');await verify();await click('read');await click('same');
     await click('manual');await verifyBoth();
     await click('loss'+first);
     assert.match(await read('message'),/eski oturumu reddedildi/);
     assert.equal(await read('phone'),'Sonuç belirsiz');
     assert.equal(await read('phoneB'),'Sonuç belirsiz');
     assert.match(await read('winner'),/yeniden başladı · Geç okuma sayısı 1/);
     assert.ok(await disabled('read')&&await disabled('readB'));
     await click('replay');await click('restart');
     assert.match(await read('receipt'),/Sonuç belirsiz · Okuma yanıtı kayboldu/);
     assert.doesNotMatch(await read('receipt'),/Uygulanan|Doğrulandı|SIM-|%/);
     assert.equal(await read('level'),'%35 · Elle');
     assert.equal(await read('count'),'Komut 1 · Uygulama 1');
     assert.ok(await disabled('begin')&&await disabled('beginB')&&await disabled('send'));
     assert.ok(await p.locator('#late').isHidden());
     assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   }
   assert.deepEqual(await p.evaluate(()=>window.calls),[]);
   assert.deepEqual(errors,[]);
   console.log(width,'PASS · loss, disconnect, identity, expiry, consent, readback, manual, restart, single send, missing/corrupt/foreign receipts, late mismatch, fresh read, dual mobile A/B, no transfer, lost read A/B, restart, API traps');
   await p.close();
 }
}finally{await b.close();await rm(dir,{recursive:true,force:true});}
