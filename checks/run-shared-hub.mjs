import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {buildSharedHub} from './build-pilot.mjs';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const b=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--disable-dev-shm-usage','--disable-gpu']});
const dir=await mkdtemp(join(tmpdir(),'target-'));
try{
 const file=join(dir,'test.html');
 await writeFile(file,await buildSharedHub());
 for(const width of [360,1100]){
   const p=await b.newPage({viewport:{width,height:840}});
   p.setDefaultTimeout(90000);
   const errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   p.on('request',r=>{if(!r.url().startsWith('file:'))errors.push('network')});
   await p.addInitScript(()=>{
     window.calls=[];
     for(const name of ['alert','confirm','Notification','Audio','open','MediaRecorder','WebSocket','RTCPeerConnection']){
       Object.defineProperty(window,name,{configurable:true,writable:true,value:function(){window.calls.push(name);}});
     }
     for(const [o,k] of [[HTMLCanvasElement.prototype,'toDataURL'],[HTMLCanvasElement.prototype,'toBlob'],
       [HTMLCanvasElement.prototype,'captureStream'],[navigator,'sendBeacon'],[navigator.clipboard,'write'],
       [window,'fetch'],[XMLHttpRequest.prototype,'send'],[window.indexedDB,'open'],[Storage.prototype,'setItem'],[HTMLFormElement.prototype,'submit'],[HTMLFormElement.prototype,'requestSubmit'],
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
   const click=selector=>p.locator('#'+selector).click();
   const read=id=>p.locator('#'+id).innerText();
   const pixels=side=>p.locator('#'+side+' canvas').evaluate(c=>
     c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(byte=>byte!==0));
   const empty=async side=>{
     assert.ok(await p.locator('#'+side+' canvas').isHidden());
     assert.equal(await pixels(side),false);
   };
   const show=async side=>{
     await click(side+' .request');await empty(side);
     await click(side+' .approve');
     assert.ok(await p.locator('#'+side+' canvas').isVisible());
     assert.ok(await pixels(side));
   };
   const card=id=>'devices [data-id="'+id+'"] ';
   const serial=async id=>(await read(card(id)+'.serial')).split(' ')[0];
   const verify=async(id,value)=>{
     await p.locator('#'+card(id)+'input').fill(value);
     await click(card(id)+'.verify');
   };
   // Keep the same document, hub, devices and client objects throughout.
   const deviceButton=(side,id)=>side+' [data-device="'+id+'"] button';
   await click('desktop .home');await click('mobile .deliver');
   const firstSerial=await serial('P1');
   for(const side of ['desktop','mobile']){
     for(const id of ['A','T1','P1'])await click(deviceButton(side,id));
     await click(side+' .motionAllow');await click(side+' .motionNew');
     assert.equal(await read(side+' .grants'),'Okuma izni · 3 / 7');
     assert.match(await read(side),/360 W/);
   }
   await show('desktop');await click('mobile .request');
   await click(card('P1')+'.swap');
   const nextSerial=await serial('P1');assert.notEqual(nextSerial,firstSerial);
   await click(card('A')+'[data-version="3.0"]');
   for(const side of ['desktop','mobile']){
     assert.equal(await read(side+' .grants'),'Okuma izni · 1 / 7');
     assert.match(await read(side),/22,5/);
     assert.doesNotMatch(await read(side),/360 W|%60/);
   }
   await click('link');await empty('mobile');
   assert.equal(await p.locator('#mobile article').count(),0);
   assert.ok(await pixels('desktop'));
   await click('restart');await empty('desktop');await empty('mobile');
   assert.equal(await p.locator('#devices [data-id], article').count(),0);
   await click('desktop .home');await click('link');
   assert.equal(await p.locator('#mobile article').count(),0);
   await click('mobile .deliver');
   assert.equal(await serial('P1'),nextSerial);
   const noGrants=async()=>{
     for(const side of ['desktop','mobile']){
       assert.equal(await read(side+' .grants'),'Okuma izni · 0 / 7');
       assert.equal(await read(side+' .motionStatus'),'İzin yok');
       assert.ok(await p.locator('#'+side+' .approve').isDisabled());
       assert.doesNotMatch(await read(side),/22,5|360 W|%60|Hareket algılandı/);
       await empty(side);
     }
   };
   await noGrants();
   await verify('P1',firstSerial);
   for(const side of ['desktop','mobile'])for(const id of ['A','P1']){
     assert.ok(await p.locator('#'+deviceButton(side,id)).isDisabled());
   }
   await verify('P1',nextSerial);await click(card('A')+'[data-version="2.0"]');
   await noGrants();
   await click(deviceButton('desktop','P1'));
   assert.match(await read('desktop'),/360 W/);
   assert.equal(await read('mobile [data-device="P1"] output'),'İzin yok');
   assert.equal(await read('count'),'Komut · 0');
   assert.deepEqual(await p.evaluate(()=>window.calls),[]);
   assert.deepEqual(errors,[]);
   console.log(width,'PASS · combined replacement, incompatible firmware, disconnect, restart, locked recovery, isolated regrant');
   await click('restart');
   if(process.argv.includes('--journey-only')){await p.close();continue;}
   await click('desktop .home');await click('mobile .deliver');
   for(const side of ['desktop','mobile']){
     await click(side+' [data-device="P1"] button');
     await click(side+' [data-device="P2"] button');
     await click(side+' .motionAllow');await click(side+' .motionNew');
   }
   const previous=await serial('P1');
   await click(card('P1')+'.swap');
   const replacement=await serial('P1');
   assert.notEqual(replacement,previous);
   await verify('P1',previous);
   assert.match(await read(card('P1')+'[role=status]'),/eşleşmedi/);
   for(const side of ['desktop','mobile']){
     assert.ok(await p.locator('#'+side+' [data-device="P1"] button').isDisabled());
     assert.doesNotMatch(await read(side),/360 W/);
     assert.match(await read(side),/720 W/);
   }
   await verify('P1',replacement);
   await click('desktop [data-device="P1"] button');
   assert.equal(await read('mobile [data-device="P1"] output'),'İzin yok');
   await show('desktop');await click('mobile .request');
   await click(card('K1')+'.swap');
   await empty('desktop');await empty('mobile');
   for(const side of ['desktop','mobile']){
     assert.equal(await read(side+' .motionStatus'),'İzin yok');
     for(const control of ['.request','.approve','.motionAllow'])assert.ok(await p.locator('#'+side+' '+control).isDisabled());
   }
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   await verify('K1',await serial('K1'));
   await empty('mobile');await click('mobile .motionAllow');
   assert.ok(await p.locator('#mobile .motionRepeat').isDisabled());
   await show('mobile');await empty('desktop');
   await click('restart');
   await click('desktop .home');await click('mobile .deliver');
   const version=(id,v)=>click('devices [data-id="'+id+'"] [data-version="'+v+'"]');
   const item=(side,id)=>p.locator('#'+side+' [data-device="'+id+'"] button');
   assert.equal(await p.locator('#devices [data-id]').count(),8);
   for(const side of ['desktop','mobile']){
     await item(side,'A').click();await item(side,'P1').click();
     await click(side+' .motionAllow');await click(side+' .motionNew');
   }
   await show('mobile');await version('K1','1.0');await empty('mobile');
   for(const side of ['desktop','mobile']){
     assert.ok(await p.locator('#'+side+' .request').isDisabled());
     assert.ok(await p.locator('#'+side+' .motionAllow').isEnabled());
   }
   await click('mobile .motionAllow');await version('K1','3.0');
   assert.ok(await p.locator('#mobile .motionAllow').isDisabled());
   await version('P1','unknown');await version('A','1.0');await version('T1','1.0');
   for(const side of ['desktop','mobile']){
     assert.ok(await item(side,'A').isDisabled());
     assert.ok(await item(side,'P1').isDisabled());
     assert.ok(await item(side,'T1').isEnabled());
     assert.doesNotMatch(await read(side),/360 W|%60/);
   }
   await version('T1','3.0');assert.ok(await item('mobile','T1').isDisabled());
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   for(const id of ['A','K1','P1','T1'])await version(id,'2.0');
   assert.equal(await read('mobile .grants'),'Okuma izni · 0 / 7');
   await empty('mobile');await click('mobile .work');
   assert.equal(await p.locator('#devices [data-id]').count(),0);
   await click('desktop .deliver');assert.equal(await p.locator('#devices [data-id]').count(),4);
   await click('restart');
   for(const [actor,peer] of [['desktop','mobile'],['mobile','desktop']]){
     await click(actor+' .home');await click(peer+' .deliver');
     const status=()=>read(actor+' .motionStatus');
     await click(actor+' .motionAllow');
     assert.equal(await read(peer+' .motionStatus'),'İzin yok');
     await click(actor+' .motionOld');assert.equal(await status(),'Olay bekleniyor');
     await click(actor+' .motionNew');await empty(actor);await empty(peer);
     assert.match(await status(),/Hareket algılandı/);
     await p.clock.runFor(4900);await click(actor+' .motionRepeat');
     assert.match(await read(actor+' .motionFeedback'),/Yinelenen/);
     await p.clock.runFor(100);assert.equal(await status(),'Olay bekleniyor');
     await click(actor+' .motionNew');await click(actor+' .motionCancel');
     assert.equal(await status(),'İzin yok');await empty(actor);
     await show(actor);assert.equal(await status(),'İzin yok');
     await click(actor+' .motionAllow');await click(actor+' .motionNew');
     await click(actor+' .erase');assert.match(await status(),/Hareket algılandı/);
     await click(peer+' .work');await empty(actor);
     assert.equal(await status(),'İzin yok');
     assert.ok(await p.locator('#'+actor+' .motionAllow').isDisabled());
     await click(actor+' .deliver');assert.equal(await status(),'İzin yok');
     await click(actor+' .motionAllow');
     assert.ok(await p.locator('#'+actor+' .motionRepeat').isDisabled());
     await click('restart');
   }
   await click('desktop .home');
   assert.ok(await p.locator('#mobile .request').isDisabled());
   await click('mobile .deliver');
   await click('desktop .request');await p.clock.runFor(5000);
   assert.ok(await p.locator('#desktop .approve').isDisabled());await empty('desktop');
   await show('desktop');await empty('mobile');
   await show('mobile');await click('mobile .erase');await empty('mobile');
   assert.ok(await pixels('desktop'));
   await p.clock.runFor(4999);assert.ok(await pixels('desktop'));
   await p.clock.runFor(1);await empty('desktop');
   await show('mobile');await click('delay');await empty('mobile');
   await click('answer');await empty('mobile');
   await show('mobile');await show('desktop');
   await click('desktop .work');await empty('desktop');await empty('mobile');
   assert.doesNotMatch(await read('mobile .source'),/K1|K2/);
   await click('mobile .deliver');await empty('mobile');
   assert.match(await read('mobile .source'),/K2/);
   await show('mobile');await p.keyboard.press('Escape');await empty('mobile');
   await click('desktop .home');await show('desktop');
   await p.evaluate(()=>window.dispatchEvent(new Event('pagehide')));
   await empty('desktop');
   for(const [a,b] of [['desktop','mobile'],['mobile','desktop']]){
     const t=' [data-device="T1"] ';
     await click(a+' .home');
     assert.equal(await p.locator('#'+b+' article').count(),0);
     await click(b+' .deliver');
     await click(a+t+'button');
     assert.equal(await read(b+t+'output'),'İzin yok');
     await click(b+t+'button');
     assert.equal(await read(b+t+'output'),'22,5 °C');
     await click(a+t+'button');
     assert.ok(await p.locator('#'+b+' .deliver').isVisible());
     assert.doesNotMatch(await read(b),/22,5/);
     await click(a+t+'button');
     assert.doesNotMatch(await read(b),/22,5/);
     assert.ok(await p.locator('#'+b+t+'button').isDisabled());
     await click(b+' .deliver');assert.doesNotMatch(await read(b),/22,5/);
     await click(b+t+'button');
     await click(a+' .work');
     assert.doesNotMatch(await read(b),/22,5|Masa prizi|Giriş katı|T1|Ev profili/);
     assert.equal(await p.locator('#'+b+' article').count(),0);
     await p.clock.runFor(6000);
     assert.equal(await p.locator('#'+b+' article').count(),0);
     await click(b+' .deliver');
     assert.equal(await p.locator('#'+b+' article').count(),3);
     assert.doesNotMatch(await read(b),/19,5|22,5/);
     await click(b+' [data-device="W-T"] button');
     assert.match(await read(b),/19,5/);
     assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
     await click('restart');
     assert.equal(await p.locator('article').count(),0);
   }
   for(const [actor,peer] of [['desktop','mobile'],['mobile','desktop']]){
     await click('desktop .home');await click('mobile .deliver');
     const device=(side,id)=>side+' [data-device="'+id+'"] ';
     for(const side of [actor,peer]){
       for(const id of ['A','T1','P1'])await click(device(side,id)+'button');
       assert.equal(await read(side+' .grants'),'Okuma izni · 3 / 7');
     }
     await click('delay');await p.clock.runFor(2000);
     await click(device(actor,'T1')+'button');
     const verify=async()=>{
       for(const side of [actor,peer]){
         assert.equal(await read(side+' .grants'),'Okuma izni · 2 / 7');
         assert.equal(await read(device(side,'T1')+'output'),'İzin yok');
         assert.match(await read(device(side,'A')+'output'),/%60/);
         assert.match(await read(device(side,'P1')+'output'),/360 W/);
         assert.equal(await read(device(side,'P2')+'output'),'İzin yok');
       }
     };
     await verify();await click('late');assert.match(await read('result'),/reddedildi/);
     await p.clock.runFor(999);await click('answer');await p.clock.runFor(1);
     assert.equal(await read('status'),'Mobil · Bağlı');await verify();
     await click(peer+' .deliver');await verify();
     await click(actor+' .work');
     assert.equal(await p.locator('#'+peer+' article').count(),0);
     assert.equal(await p.locator('#'+peer+' .grants').textContent(),'');
     await click(peer+' .deliver');
     for(const side of [actor,peer]){
       assert.equal(await read(side+' .grants'),'Okuma izni · 0 / 3');
       assert.doesNotMatch(await read(side),/22,5|360 W|%60|Giriş katı|Ev profili/);
     }
     await click('restart');
   }
   const temp=' [data-device="T1"] ';
   const privateMobile=async()=>{
     assert.equal(await p.locator('#mobile article').count(),0);
     assert.doesNotMatch(await read('mobile'),/22,5|19,5|T1|W-T|Giriş katı|Atölye|Ev profili|İş profili/);
     assert.ok(await p.locator('#mobile .refresh').isDisabled());
   };
   await click('desktop .home');await click('mobile .deliver');
   for(const change of [false,true]){
     await click('desktop'+temp+'button');await click('mobile'+temp+'button');
     assert.equal(await read('mobile'+temp+'output'),'22,5 °C');
     await click('link');await privateMobile();
     assert.equal(await read('desktop'+temp+'output'),'22,5 °C');
     assert.ok(await p.locator('#mobile .work').isDisabled());
     await click('desktop'+temp+'button');
     if(change)await click('desktop .work');
     await privateMobile();assert.ok(await p.locator('#mobile .notice').isHidden());
     await click('link');await privateMobile();
     await click('mobile .deliver');
     assert.equal(await p.locator('#mobile article').count(),change?3:7);
     assert.equal(await p.locator('#mobile .cancel').count(),0);
     assert.doesNotMatch(await read('mobile'),/22,5|19,5/);
   }
   await click('mobile [data-device="W-T"] button');
   assert.match(await read('mobile'),/19,5/);
   await click('link');await click('restart');await privateMobile();
   assert.equal(await read('status'),'Mobil · Çevrimdışı');
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   await click('link');await click('desktop .home');await click('mobile .deliver');
   await click('desktop'+temp+'button');await click('mobile'+temp+'button');
   await click('delay');await p.clock.runFor(2999);await click('answer');
   assert.match(await read('result'),/Oturum korundu/);
   assert.equal(await read('status'),'Mobil · Bağlı');
   assert.equal(await read('mobile'+temp+'output'),'22,5 °C');
   await p.clock.runFor(2001);
   assert.equal(await read('mobile'+temp+'output'),'Yenileme gerekli');
   await click('mobile .refresh');await click('desktop .refresh');
   await click('delay');await p.clock.runFor(2900);await click('late');
   assert.match(await read('result'),/reddedildi/);
   await p.clock.runFor(99);await click('late');await p.clock.runFor(1);
   assert.equal(await read('status'),'Mobil · Zaman aşımı');await privateMobile();
   await click('link');await click('mobile .deliver');
   assert.equal(await read('mobile'+temp+'output'),'İzin yok');
   await click('mobile'+temp+'button');await click('desktop .refresh');
   await click('silent');await p.clock.runFor(2999);
   assert.equal(await read('status'),'Mobil · Yanıt bekleniyor');
   assert.equal(await read('mobile'+temp+'output'),'22,5 °C');
   assert.ok(await p.locator('#mobile .refresh').isDisabled());
   await p.clock.runFor(1);
   assert.equal(await read('status'),'Mobil · Zaman aşımı');
   await privateMobile();
   assert.equal(await read('desktop'+temp+'output'),'22,5 °C');
   await click('link');await privateMobile();await click('mobile .deliver');
   await click('late');
   assert.match(await read('result'),/reddedildi/);
   assert.equal(await read('mobile'+temp+'output'),'İzin yok');
   await click('mobile'+temp+'button');await click('silent');
   await p.clock.runFor(6500);await privateMobile();
   await click('late');await privateMobile();assert.match(await read('result'),/reddedildi/);
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   assert.equal(await read('count'),'Komut · 0');
   assert.deepEqual(await p.evaluate(()=>window.calls),[]);
   assert.deepEqual(errors,[]);
   console.log(width,'PASS · replacement, serial check, fresh permission, version gates and purge, independent motion, stale, duplicate, revoke, profile purge, camera consent, pixel purge, expiry, cancel, profile, delay, Escape, pagehide, mixed grants, scoped revoke during delay, replacement, profile purge, both directions, independent consent, pre-notice purge, delayed delivery, profile isolation, restart, offline purge, revoke, reconnect, fresh grant, timely 2999, independent sample expiry, replay deadline, silent 2999/3000, late replies, API traps');
   await p.close();
 }
}finally{await b.close();await rm(dir,{recursive:true,force:true});}
