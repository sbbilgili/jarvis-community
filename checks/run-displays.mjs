import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {buildDisplays} from './build-pilot.mjs';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
const {chromium}=createRequire(import.meta.url)('playwright-core');
let browser;
const launch=()=>chromium.launch({executablePath:process.env.CHROME_PATH,args:['--disable-dev-shm-usage','--disable-gpu','--disable-software-rasterizer','--renderer-process-limit=1']});
const dir=await mkdtemp(join(tmpdir(),'displays-'));
try{
  const file=join(dir,'displays.html');
  await writeFile(file,await buildDisplays());
  for(const width of [360,1100]){
    browser=await launch();
    const p=await browser.newPage({viewport:{width,height:840}});
    p.setDefaultTimeout(90000);
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.on('request',r=>{if(!r.url().startsWith('file:'))errors.push('network');});
    p.on('download',()=>errors.push('download'));
    await p.addInitScript(()=>{
      window.calls=[];
      for(const [obj,keys] of [
        [window,['fetch','WebSocket','RTCPeerConnection','MediaRecorder','Notification','Audio','open']],
        [Storage.prototype,['setItem']],[indexedDB,['open']],[navigator,['sendBeacon']],
        [navigator.geolocation,['getCurrentPosition','watchPosition','clearWatch']],
        [navigator.mediaDevices,['getUserMedia','getDisplayMedia','enumerateDevices']],
        [navigator.clipboard,['readText','writeText']],[navigator.serial,['requestPort','getPorts']],
        [navigator.bluetooth,['requestDevice']],[navigator.usb,['requestDevice']],
        [XMLHttpRequest.prototype,['send']],[HTMLElement.prototype,['click']]]){
        if(obj)for(const k of keys)Object.defineProperty(obj,k,{configurable:true,value:function(){window.calls.push(k);}});
      }
    });
    await p.clock.install({time:new Date('2026-12-28T12:00:00Z')});
    await p.clock.pauseAt(new Date('2026-12-28T12:01:00Z'));
    await p.goto(pathToFileURL(file).href);
    const loc=k=>p.locator('#'+k),click=k=>loc(k).click(),text=k=>loc(k).textContent();
    const layout=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    const part=(id,k)=>p.locator('#'+id+' .'+k);
    const connect=async id=>{
      await part(id,'begin').click();
      await part(id,'input').fill(await part(id,'code').textContent());
      await part(id,'pair').click();
      assert.equal(await part(id,'status').textContent(),'Eşleşti');
    };
    const screens=async id=>{
      for(const name of ['desk','pocket','watch','field']){
        assert.equal(await part(name,'summary').textContent(),name===id?'08.00 · Parkta yürüyüş':'');
        assert.doesNotMatch(await part(name,'screen').textContent(),/Kitap/);
      }
    };
    const select=async id=>{
      await loc('target').focus();await p.keyboard.press('Home');
      for(let i=0;i<4&&await loc('target').inputValue()!==id;i++)await p.keyboard.press('ArrowDown');
      assert.equal(await loc('target').inputValue(),id);
      await loc('task').focus();await p.keyboard.press('ArrowDown');await loc('show').focus();
      assert.ok(await loc('show').isEnabled());await screens();
    };
    const profile=async key=>{
      await loc('profile').focus();await p.keyboard.press(key);await layout();
      await screens();assert.equal(await loc('target').inputValue(),'');
      assert.equal(await loc('task').inputValue(),'');
      assert.ok(await loc('show').isDisabled());assert.ok(await loc('takeOver').isHidden());
      assert.ok(await loc('replay').isDisabled());
      assert.doesNotMatch(await p.locator('main').textContent(),key==='ArrowDown'?/Yürüyüş|Okuma|Parkta|Kitap oku/:/Ekip toplantısı|Toplantıya katıl|Planlama|Planı incele/);
    };
    assert.equal(await loc('profile').inputValue(),'home');
    const visibleCards=async expected=>assert.deepEqual(
      await p.locator('#cards section:visible').evaluateAll(nodes=>nodes.map(n=>n.id)),expected);
    await visibleCards(['desk','watch']);
    await connect('desk');await connect('watch');await select('watch');
    await click('desktop');await click('mobile');
    assert.ok(await loc('race').isEnabled());
    await profile('ArrowDown');await visibleCards(['pocket','field']);
    assert.ok(await loc('race').isDisabled());
    await connect('pocket');await connect('field');await select('field');
    await click('mobileShow');
    assert.equal(await part('field','summary').textContent(),'09.30 · Toplantıya katıl');
    await profile('Home');await visibleCards(['desk','watch']);
    assert.ok(await loc('race').isDisabled());
    assert.ok(await loc('mobileShow').isDisabled());
    await select('watch');await click('show');await screens('watch');
    await profile('ArrowDown');await visibleCards(['pocket','field']);
    await select('field');await click('desktop');await click('mobile');
    await profile('Home');await profile('ArrowDown');
    assert.ok(await loc('race').isDisabled());
    assert.ok(await loc('mobileShow').isDisabled());
    await select('field');await click('show');
    assert.equal(await part('field','summary').textContent(),'09.30 · Toplantıya katıl');
    for(const [direction,next,source] of [['Home','watch','field'],['ArrowDown','field','watch']]){
      await click('cancel');
      await select(source);
      if(source==='field'){
        await click('loseDesktop');assert.ok(await loc('takeOver').isVisible());
      }else{
        await click('desktop');await click('mobile');assert.ok(await loc('race').isEnabled());
      }
      await click('mobileLink');await screens();
      await profile(direction);
      await click('mobileLink');await screens();
      assert.match(await text('noticeResult'),/Önce eski profil, sonra kopma bildirimi reddedildi/);
      assert.ok(await loc('race').isDisabled());assert.ok(await loc('mobileShow').isDisabled());
      assert.ok(await loc('takeOver').isHidden());
      await select(next);await click('reverse');await screens();
      assert.ok(await loc('mobileShow').isEnabled());await click('mobileShow');
      await click('reverse');
      assert.equal(await part(next,'summary').textContent(),next==='watch'?'08.00 · Parkta yürüyüş':'09.30 · Toplantıya katıl');
      assert.equal(await part(source,'summary').textContent(),'');
      assert.equal(await text('count'),'Toplam gösterim · 1');
    }
    await profile('End');
    assert.equal(await loc('profile').inputValue(),'shared');
    await connect('watch');await select('watch');await click('show');await screens('watch');
    await connect('desk');await connect('pocket');await connect('field');await layout();
    await select('field');assert.match(await text('mobileView'),/Field/);
    await click('desktop');await select('watch');await click('mobile');
    await click('race');await screens('watch');await click('replay');await screens('watch');
    await select('field');await click('mobileShow');await screens('field');
    await part('field','lock').click();await screens();
    await part('field','resume').click();await screens();
    assert.ok(await loc('show').isDisabled());
    await select('field');await part('field','disconnect').click();await screens();
    await part('field','resume').click();await connect('field');await screens();
    assert.ok(await loc('mobileShow').isDisabled());
    await select('field');await click('show');await screens('field');
    await loc('target').focus();await p.keyboard.press('ArrowUp');
    assert.equal(await loc('target').inputValue(),'watch');await screens();
    assert.ok(await loc('show').isDisabled());
    await select('desk');await click('desktop');await select('watch');
    assert.match(await text('mobileView'),/Watch/);
    await click('mobile');await click('race');await screens('watch');
    await click('replay');await screens('watch');
    await part('watch','lock').click();await screens();
    await part('watch','resume').click();await screens();
    assert.ok(await loc('show').isDisabled());
    await select('watch');await part('watch','disconnect').click();await screens();
    await part('watch','resume').click();await connect('watch');await screens();
    assert.ok(await loc('mobileShow').isDisabled());
    await select('watch');await click('mobileShow');await screens('watch');
    await loc('target').focus();await p.keyboard.press('ArrowUp');
    assert.equal(await loc('target').inputValue(),'pocket');await screens();
    assert.ok(await loc('show').isDisabled());
    await profile('Home');
    await connect('desk');await select('desk');await click('loseDesktop');await screens('desk');
    await profile('ArrowDown');assert.ok(await part('desk','begin').isHidden());
    await connect('pocket');await select('pocket');await click('loseMobile');
    assert.match(await part('pocket','summary').textContent(),/Toplantıya/);
    await profile('Home');await select('desk');
    await profile('ArrowDown');await select('pocket');
    await profile('Home');await select('desk');await click('show');await screens('desk');
    await profile('ArrowDown');await select('pocket');await click('show');
    assert.match(await part('pocket','summary').textContent(),/Toplantıya/);
    await profile('Home');
    for(const [device,direction,next] of [['desk','ArrowDown','pocket'],['pocket','Home','desk']]){
      await select(device);await click('loseDesktop');
      assert.match(await text('mobileView'),/Devir isteği/);
      await click('mobileLink');await screens();
      assert.equal(await text('mobileStatus'),'Çevrimdışı');
      await profile(direction);
      assert.equal(await text('mobileStatus'),'Çevrimdışı');
      assert.doesNotMatch(await text('mobilePanel'),/Desk|Pocket|Yürüyüş|Ekip toplantısı|Devir isteği/);
      await select(next);assert.ok(await loc('mobileShow').isDisabled());
      assert.ok(await loc('reverse').isDisabled());
      await click('mobileLink');await screens();await layout();
      const status=await text('mobileStatus');
      assert.match(status,next==='desk'?/Kişisel · Bağlı/:/İş · Bağlı/);
      assert.match(await text('noticeResult'),/Önce eski profil/);
      await click('reverse');await screens();
      assert.match(await text('noticeResult'),/reddedildi/);
      assert.equal(await text('mobileStatus'),status);
      assert.match(await text('mobileView'),/Yeni hedef/);
      assert.ok(await loc('takeOver').isHidden());assert.ok(await loc('mobileShow').isDisabled());
      await loc('task').focus();await p.keyboard.press('End');await loc('show').focus();
      assert.ok(await loc('mobileShow').isDisabled());assert.ok(await loc('show').isEnabled());
      await click('cancel');await select(next);await screens();
      const pending=await text('mobileView');
      await click('reverse');await screens();
      assert.equal(await text('mobileView'),pending);
      assert.ok(await loc('mobileShow').isEnabled());await click('mobileShow');
      const count=await text('count');
      await click('reverse');assert.equal(await text('mobileStatus'),status);
      assert.equal(await text('count'),count);assert.ok(await loc('takeOver').isHidden());
      assert.match(await part(next,'summary').textContent(),next==='desk'?/Parkta/:/Toplantıya/);
      assert.equal(await part(device,'summary').textContent(),'');
      await click('cancel');
    }
    await profile('End');
    await connect('desk');await connect('pocket');await layout();
    const id=width===360?'pocket':'desk',other=id==='desk'?'pocket':'desk';
    await select('desk');await click('desktop');await screens();
    await select('pocket');await click('mobile');await screens();await layout();
    if(width===1100){await loc('order').focus();await p.keyboard.press('End');}
    await click('race');await screens('pocket');assert.match(await text('count'),/· 1$/);
    assert.match(await text('result'),/Mobil onayı/);
    await p.clock.runFor(4999);await click('replay');await screens('pocket');
    assert.match(await text('result'),/reddedildi/);
    await p.clock.runFor(1);await screens();
    await select('pocket');await click('mobile');await select('desk');await click('desktop');
    await click('race');await screens('desk');assert.match(await text('count'),/· 2$/);
    await click('replay');await screens('desk');assert.match(await text('count'),/· 2$/);
    await click('cancel');await screens();
    for(const event of ['lock','sleep','disconnect']){
      await select(id);
      await p.evaluate(()=>document.getElementById('show').dispatchEvent(new MouseEvent('click',{bubbles:true})));
      await screens();await click('show');await screens(id);
      await part(id,event).click();await screens();
      assert.equal(await loc('target').inputValue(),'');
      assert.ok(await loc('show').isDisabled());
      assert.equal(await part(other,'status').textContent(),'Eşleşti');
      await part(id,'resume').click();
      if(event==='sleep')await part(id,'resume').click();
      if(event==='disconnect')await connect(id);
      await screens();await select(other);await click('show');await screens(other);
      await click('cancel');await screens();
    }
    await select(other);await part(other,'lock').click();await screens();
    assert.ok(await loc('show').isDisabled());await part(other,'resume').click();
    await select(id);await click('show');await p.clock.runFor(5000);await screens();
    assert.equal(await loc('target').inputValue(),'');
    for(const [source,device,expire] of [['loseDesktop',id,false],['loseMobile',other,true]]){
      const before=Number((await text('count')).split(' ').pop());
      await select(device);await click(source);await screens(device);
      assert.match(await text('lossInfo'),/belirsiz/);
      assert.equal(await text('takeOver'),source==='loseDesktop'?'Mobilde devral':'Masaüstünde devral');
      assert.ok(await loc('target').isDisabled());
      await p.evaluate(()=>document.getElementById('takeOver').dispatchEvent(new MouseEvent('click',{bubbles:true})));
      assert.ok(await loc('takeOver').isVisible());
      if(expire){await p.clock.runFor(5000);await screens();}
      await click('takeOver');await screens();await layout();
      assert.equal(await loc('target').inputValue(),'');
      assert.equal(await loc('task').inputValue(),'');
      assert.ok(await loc('show').isDisabled());
      await p.clock.runFor(6000);await screens();
      assert.equal(await text('count'),'Toplam gösterim · '+(before+1));
      await select(device===id?other:id);await screens();
      await click('show');await screens(device===id?other:id);
      assert.equal(await text('count'),'Toplam gösterim · '+(before+2));
      await click('cancel');
    }
    await connect('watch');await connect('field');
    let boot=1;
    for(const [source,device,expire] of [['loseDesktop',id,false],['loseMobile',other,true],
        [width===360?'loseMobile':'loseDesktop','watch',width===1100],
        [width===360?'loseDesktop':'loseMobile','field',width===360]]){
      const devices=['desk','pocket','watch','field'];
      await select(device);
      await p.evaluate(()=>{
        window.insertions=[];
        window.audit=new MutationObserver(records=>{
          for(const r of records)for(const node of r.addedNodes)
            if(node.textContent)window.insertions.push(r.target.closest('section').id);
        });
        for(const n of document.querySelectorAll('.summary'))window.audit.observe(n,{childList:true});
      });
      const before=Number((await text('count')).split(' ').pop());
      await click(source);await screens(device);assert.ok(await loc('takeOver').isVisible());
      if(expire){await p.clock.runFor(5000);await screens();}
      await p.evaluate(()=>{
        window.restartFrames=[];
        document.getElementById('restartCenter').addEventListener('click',()=>{
          const sample=()=>window.restartFrames.push([...document.querySelectorAll('.summary')].map(x=>x.textContent));
          sample();requestAnimationFrame(sample);
        },{once:true});
      });
      await click('restartCenter');await p.clock.runFor(34);await screens();
      assert.deepEqual(await p.evaluate(()=>window.restartFrames),[['','','',''],['','','','']]);
      assert.equal(await text('boot'),'Merkez · Açılış '+(++boot));
      assert.ok(await loc('takeOver').isHidden());assert.ok(await loc('replay').isDisabled());
      assert.ok(await loc('target').isDisabled());assert.ok(await loc('show').isDisabled());
      for(const c of devices){
        assert.equal(await part(c,'status').textContent(),'Eşleşmedi');
        assert.equal(await part(c,'input').inputValue(),'');
      }
      await p.clock.runFor(60000);await screens();
      await connect(device);await screens();
      assert.equal(await loc('target').inputValue(),'');assert.equal(await loc('task').inputValue(),'');
      assert.equal(await text('count'),'Toplam gösterim · '+(before+1));
      for(const c of devices)if(c!==device)await connect(c);
      await loc('target').focus();await p.keyboard.press('Home');await p.keyboard.press('ArrowDown');
      for(let n=0;n<devices.indexOf(device);n++)await p.keyboard.press('ArrowDown');
      assert.equal(await loc('target').inputValue(),device);
      assert.ok(await loc('show').isDisabled());
      await loc('task').focus();await p.keyboard.press('ArrowDown');await loc('show').focus();
      await screens();
      await p.evaluate(()=>document.getElementById('takeOver').dispatchEvent(new MouseEvent('click',{bubbles:true})));
      await screens();
      assert.deepEqual(await p.evaluate(()=>{window.audit.disconnect();return window.insertions;}),[device]);
      await click('show');await screens(device);
      assert.equal(await text('count'),'Toplam gösterim · '+(before+2));
      await click('cancel');
    }
    await click('stop');await screens();await layout();
    // One uninterrupted acceptance run. Count actual nonempty insertions
    // on both screens independently of the per-profile application counter.
    await profile('Home');await connect('desk');
    await profile('ArrowDown');await connect('pocket');
    const startHome=width===360;
    if(startHome)await profile('Home');
    const source=startHome?'desk':'pocket',dest=startHome?'pocket':'desk';
    await p.evaluate(()=>{
      window.screenWrites={desk:0,pocket:0};
      for(const name of ['desk','pocket']){
        const screen=document.querySelector('#'+name+' .summary');
        new MutationObserver(records=>{
          for(const r of records)for(const node of r.addedNodes)if(node.textContent)window.screenWrites[name]++;
        }).observe(screen,{childList:true});
      }
    });
    await select(source);await click('mobileLink');await screens();
    await profile(startHome?'ArrowDown':'Home');
    await click('mobileLink');await click('reverse');await screens();
    assert.ok(await loc('mobileShow').isDisabled());
    await select(dest);await click('reverse');await screens();
    await click(startHome?'loseMobile':'loseDesktop');
    const expected=dest==='desk'?'08.00 · Parkta yürüyüş':'09.30 · Toplantıya katıl';
    assert.equal(await part(dest,'summary').textContent(),expected);
    assert.ok(await loc('takeOver').isVisible());
    await click('reverse');assert.equal(await part(dest,'summary').textContent(),expected);
    if(!startHome)await p.clock.runFor(5000);
    await click('restartCenter');await screens();await p.clock.runFor(60000);
    assert.ok(await loc('takeOver').isHidden());assert.ok(await loc('reverse').isDisabled());
    assert.ok(await loc('target').isDisabled());await screens();
    await connect(dest);await screens();
    assert.equal(await loc('task').inputValue(),'');assert.equal(await loc('target').inputValue(),'');
    assert.ok(await loc('show').isDisabled());await select(dest);
    await p.evaluate(()=>document.getElementById('takeOver').dispatchEvent(new MouseEvent('click',{bubbles:true})));
    await screens();await click('stop');await screens();
    await profile(startHome?'Home':'ArrowDown');await screens();
    assert.equal(await part(source,'status').textContent(),'Eşleşmedi');
    assert.deepEqual(await p.evaluate(()=>window.screenWrites),{[source]:0,[dest]:1});
    // Offline reboot: both profiles have two paired displays before the drop.
    const first=startHome?'watch':'field',second=startHome?'field':'watch';
    const away=startHome?'ArrowDown':'Home',back=startHome?'Home':'ArrowDown';
    await connect(source);await connect(first);await profile(away);
    await connect(dest);await connect(second);await profile(back);
    await p.evaluate(()=>{
      window.writes=[];
      const audit=new MutationObserver(records=>{
        for(const r of records)for(const node of r.addedNodes)
          if(node.textContent)window.writes.push(r.target.closest('section').id);
      });
      for(const screen of document.querySelectorAll('.summary'))audit.observe(screen,{childList:true});
    });
    await select(first);await click('loseDesktop');
    assert.ok(await loc('takeOver').isVisible());
    await click('mobileLink');await screens();await profile(away);
    await select(second);await click('restartCenter');await screens();
    assert.match(await text('noticeResult'),/İki eski bildirim/);
    assert.ok(await loc('target').isDisabled());assert.ok(await loc('takeOver').isHidden());
    await click('mobileLink');await screens();
    assert.match(await text('noticeResult'),/reddedildi/);
    for(const id of [dest,second])assert.equal(await part(id,'status').textContent(),'Eşleşmedi');
    await profile(back);
    for(const id of [source,first])assert.equal(await part(id,'status').textContent(),'Eşleşmedi');
    await profile(away);await click('reverse');await p.clock.runFor(60000);
    await screens();await connect(second);await click('reverse');await screens();
    assert.equal(await loc('target').inputValue(),'');assert.equal(await loc('task').inputValue(),'');
    assert.ok(await loc('show').isDisabled());assert.ok(await loc('mobileShow').isDisabled());
    await select(second);await click('reverse');await screens();
    assert.deepEqual(await p.evaluate(()=>window.writes),[first]);
    await click('mobileShow');await click('reverse');
    assert.equal(await part(second,'summary').textContent(),expected);
    await p.clock.runFor(5000);await screens();
    assert.deepEqual(await p.evaluate(()=>window.writes),[first,second]);
    await click('stop');assert.ok(await loc('reverse').isDisabled());
    assert.deepEqual(errors,[]);assert.deepEqual(await p.evaluate(()=>window.calls),[]);
    console.log(width,'PASS · offline reboot with four pairings, late notices and no repeat until new consent, offline switches across all four screens, reverse delivery on reconnect, two profile round trips, pending approvals cleared, four lost replies, no duplicate DOM insertion through re-pairing, four displays, Field and Watch consent isolation, single lifecycle, one DOM summary insertion, no replay through shutdown, reversed and duplicate link/profile notices, current session preserved, offline profile change, fresh mobile selection and consent, isolated profiles, return, no inherited grants or handoff, restart after lost reply, empty first frame, fresh pairing and approval, dropped acknowledgement, explicit takeover before and after expiry, fresh grant, simultaneous client approvals, latest target, replay and expiry, separate pairing, single screen, lock, sleep, disconnect, no handoff, explicit reselection, expiry, no monitored calls including location');
    await browser.close();browser=null;
  }
}finally{await browser?.close();await rm(dir,{recursive:true,force:true});}
