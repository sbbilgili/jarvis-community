import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {buildPocket,buildWatch,buildField} from './build-pilot.mjs';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
const {chromium}=createRequire(import.meta.url)('playwright-core');
let browser;
const launch=()=>chromium.launch({executablePath:process.env.CHROME_PATH,args:['--disable-dev-shm-usage','--disable-gpu','--disable-software-rasterizer','--renderer-process-limit=1']});
const dir=await mkdtemp(join(tmpdir(),'pocket-'));
try{
  for(const [device,build] of [['Field',buildField],['Pocket',buildPocket],['Watch',buildWatch]]){
  const field=device==='Field';
  const home=field?'08.15 · Sehpayı kontrol et':'08.00 · Parkta yürüyüş';
  const work=field?'10.00 · P-07 işaretini incele':'09.30 · Toplantıya katıl';
  const file=join(dir,device+'.html');
  await writeFile(file,await build());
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
    const blank=async()=>{
      assert.equal(await text('value'),'');
      assert.ok(await loc('show').isDisabled());
      assert.equal(await loc('choice').locator('option').count(),1);
      assert.doesNotMatch(await p.locator('.device').textContent(),/Parkta|Toplantıya|Planı|Kitap|Sehpayı|P-07|Yedek pili|Ölçü formunu/);
    };
    const pair=async()=>{
      await click('begin');
      const code=await text('value');assert.match(code,field?/^5\d{5}$/:device==='Watch'?/^7\d{5}$/:/^3\d{5}$/);
      await loc('input').fill(code);await click('pair');
      assert.equal(await text('status'),'Eşleşti');
      assert.equal(await text('value'),'');
      assert.equal(await loc('input').inputValue(),'');
    };
    const choose=async()=>{
      await loc('choice').focus();await p.keyboard.press('Home');await p.keyboard.press('ArrowDown');await loc('show').focus();
      assert.equal(await text('value'),'');
      assert.ok(await loc('show').isEnabled());
    };
    assert.match(await p.title(),new RegExp(device));
    assert.equal(await p.locator('body').getAttribute('data-device'),field?'field':device==='Watch'?'watch':null);
    await blank();await layout();
    await click('begin');await loc('input').fill('000000');await click('pair');await blank();
    for(const visible of [false,true])for(const event of ['cancel','link','profile','Escape','pagehide']){
      await pair();await choose();await layout();
      await p.evaluate(()=>document.getElementById('show').dispatchEvent(new MouseEvent('click',{bubbles:true})));
      assert.equal(await text('value'),'');
      if(visible){
        await click('show');
        assert.equal(await text('value'),await loc('profile').inputValue()==='home'?home:work);
        assert.ok(await loc('show').isDisabled());
      }
      if(event==='profile'){
        await loc('profile').focus();await p.keyboard.press(visible?'Home':'End');await loc('begin').focus();
      }else if(event==='Escape')await p.keyboard.press('Escape');
      else if(event==='pagehide')await p.evaluate(()=>window.dispatchEvent(new Event('pagehide')));
      else await click(event);
      await blank();
      if(event==='link'){await click('link');await blank();}
    }
    for(const visible of [false,true])for(const mode of ['lock','sleep']){
      await pair();await choose();
      if(visible){await click('show');assert.equal(await text('value'),home);}
      await click(mode);await blank();await layout();
      if(mode==='sleep'){
        assert.equal(await text('caption'),'Uykuda');
        await p.clock.fastForward(60000);
        await p.evaluate(()=>{
          window.wakeFrames=[];
          document.getElementById('sleep').addEventListener('click',()=>{
            const sample=()=>window.wakeFrames.push([document.getElementById('value').textContent,
              document.getElementById('caption').textContent,document.getElementById('choice').options.length]);
            sample();requestAnimationFrame(sample);
          },{once:true});
        });
        await click('sleep');await p.clock.runFor(34);
        assert.deepEqual(await p.evaluate(()=>window.wakeFrames),[['','Kilitli',1],['','Kilitli',1]]);
      }
      await p.evaluate(()=>document.getElementById('lock').dispatchEvent(new MouseEvent('click',{bubbles:true})));
      assert.equal(await text('caption'),'Kilitli');await blank();
      await loc('lock').focus();await p.keyboard.press('Enter');
      assert.equal(await text('caption'),'Ekran boş');
      assert.equal(await loc('choice').inputValue(),'');assert.ok(await loc('show').isDisabled());
      await choose();await click('show');assert.equal(await text('value'),home);
      await click('cancel');await blank();
    }
    await pair();await choose();await click('show');await p.clock.runFor(4999);
    assert.equal(await text('value'),home);await p.clock.runFor(1);
    assert.equal(await text('value'),'');assert.ok(await loc('show').isDisabled());
    await click('cancel');await blank();
    if(field){
      await pair();await choose();
      const original=await loc('choice').inputValue();
      await click('show');assert.equal(await text('value'),home);
      await click('link');await blank();
      await click('edit');await blank();
      assert.equal(await loc('source').inputValue(),original);
      await click('replace');await blank();
      const replacement=await loc('source').inputValue();
      assert.notEqual(replacement,original);
      await click('link');await blank();
      assert.ok(await loc('fixture').isHidden());
      await pair();assert.equal(await loc('choice').inputValue(),'');
      assert.ok(await loc('show').isDisabled());
      await choose();assert.equal(await loc('choice').inputValue(),replacement);
      assert.equal(await loc('choice').locator('option:checked').textContent(),'Sehpa kontrolü');
      await p.evaluate(()=>document.getElementById('show').dispatchEvent(new MouseEvent('click',{bubbles:true})));
      assert.equal(await text('value'),'');
      await click('show');assert.equal(await text('value'),'Yeni görev 2 · Sehpa ayaklarını kontrol et');
      await p.clock.runFor(5000);assert.equal(await text('value'),'');
      await click('cancel');await blank();
      console.log('Field',width,'PASS offline edit, same label, new identity and fresh consent');
    }
    assert.deepEqual(errors,[]);assert.deepEqual(await p.evaluate(()=>window.calls),[]);
    console.log(device,width,'PASS · lock, sleep, first wake frame, fresh selection and permission, code, selected summary, synthetic click rejected, one use, cancel, disconnect, reconnect, profile, Escape, pagehide, expiry, no monitored calls including location');
    await browser.close();browser=null;
  }
  }
}finally{await browser?.close();await rm(dir,{recursive:true,force:true});}
