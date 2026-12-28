import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {buildDesk} from './build-pilot.mjs';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--disable-dev-shm-usage','--disable-gpu']});
const dir=await mkdtemp(join(tmpdir(),'desk-'));
try{
  const file=join(dir,'desk.html');
  await writeFile(file,await buildDesk());
  for(const width of [360,1100]){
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
    const card=id=>part=>p.locator('#SIM-D0'+id+' [data-part="'+part+'"]');
    const first=card(1),second=card(3);
    const connect=async c=>{
      await c('begin').click();await c('input').fill(await c('code').textContent());
      await c('confirm').click();assert.equal(await c('connection').textContent(),'Bağlı · Eşleşti');
    };
    const pick=async c=>{
      await c('choose').focus();await p.keyboard.press('Home');await p.keyboard.press('ArrowDown');await p.keyboard.press('Enter');
      assert.equal(await c('summary').textContent(),'');
    };
    const screens=async target=>{
      for(const c of [first,second]){
        assert.equal(await c('summary').textContent(),c===target?'10.00 · Planı gözden geçir':'');
        assert.equal(await c('summary').isVisible(),c===target);
      }
    };
    const profile=async key=>{
      await loc('userProfile').focus();await p.keyboard.press(key);
      await p.keyboard.press('Enter');await screens();
    };
    const emptyList=async c=>assert.equal(await c('choose').locator('option').count(),1);
    // One uninterrupted acceptance run, including a lost commit reply,
    // link loss during readback, timeout, recovery and session shutdown.
    {
      const blankBoth=async()=>{
        await screens();await emptyList(first);await emptyList(second);
        assert.doesNotMatch(await text('dual'),/Parkta|Ekip toplantısı|Yürüyüş|Dosya kontrolü/);
      };
      const lost=width===360?first:second;
      await connect(first);await connect(second);
      await pick(first);await first('show').click();
      assert.match(await first('summary').textContent(),/Parkta/);await emptyList(second);
      await profile('ArrowDown');await blankBoth();
      await second('power').click();await pick(second);await second('show').click();
      assert.match(await second('summary').textContent(),/Ekip toplantısına/);
      await click('swapStart');await blankBoth();await click('loseSwap');await blankBoth();
      await connect(first);await connect(second);
      await loc('waitFor').focus();await p.keyboard.press('End');await p.keyboard.press('Enter');
      await click('holdCheck');await lost('link').click();await blankBoth();
      await lost('link').click();await blankBoth();
      assert.match(await text('centreStatus'),/0\/2/);
      await connect(second);await connect(first);await click('holdCheck');
      await p.clock.runFor(15000);await blankBoth();
      assert.match(await text('reportWarning'),/süresi doldu/);
      await connect(first);await click('lateReply');await blankBoth();
      assert.ok(await loc('verifySwap').isDisabled());
      await connect(second);await blankBoth();
      assert.match(await text('appliedCount'),/· 1$/);
      await click('verifySwap');await blankBoth();
      await first('power').click();await emptyList(second);
      assert.doesNotMatch(await text('dual'),/Parkta|Yürüyüş|Okuma/);
      assert.ok(await first('show').isDisabled());
      await pick(first);await first('show').click();
      assert.match(await first('summary').textContent(),/Ekip toplantısına/);
      await profile('Home');await blankBoth();await second('power').click();
      await pick(second);await second('show').click();
      assert.match(await second('summary').textContent(),/Parkta/);
      await click('endSessions');await blankBoth();await layout();
      assert.match(await text('swapInfo'),/kapandı.*· 1$/);
      for(const c of [first,second])assert.equal(await c('connection').textContent(),'Bağlı · Eşleşmedi');
      assert.deepEqual(await p.evaluate(()=>window.calls),[]);
      await p.reload();
    }
    await connect(first);await connect(second);await emptyList(second);
    assert.doesNotMatch(await p.locator('#dual').textContent(),/Ekip toplantısı|Dosya kontrolü/);
    await pick(first);await first('show').click();
    assert.equal(await first('summary').textContent(),'08.00 · Parkta yürüyüş');
    await profile('ArrowDown');await emptyList(first);await emptyList(second);
    assert.equal(await first('connection').textContent(),'Bağlı · Eşleşti');
    assert.equal(await second('connection').textContent(),'Bağlı · Eşleşti');
    await second('power').click();
    assert.doesNotMatch(await p.locator('#dual').textContent(),/Yürüyüş|Parkta|Okuma/);
    await pick(second);await second('show').click();
    assert.equal(await second('summary').textContent(),'09.30 · Ekip toplantısına katıl');
    await profile('Home');await emptyList(second);await emptyList(first);
    await first('power').click();await screens();
    assert.doesNotMatch(await p.locator('#dual').textContent(),/Ekip toplantısı|Dosya kontrolü/);
    await pick(first);await profile('ArrowDown');await profile('Home');
    await first('power').click();await screens();
    assert.ok(await first('show').isDisabled());
    await pick(first);await first('show').click();
    await click('swapStart');await screens();await emptyList(first);await emptyList(second);
    assert.match(await text('swapA'),/SIM-D01 · Kişisel → İş/);
    assert.match(await text('swapB'),/SIM-D03 · İş → Kişisel/);
    await layout();await click('swapAbort');await screens();
    assert.match(await first('serial').textContent(),/Kişisel/);
    await click('swapStart');await p.clock.runFor(15000);
    assert.ok(await loc('swapPreview').isHidden());
    await click('swapStart');await second('link').click();
    assert.ok(await loc('swapPreview').isHidden());
    await second('link').click();await connect(second);
    await click('swapStart');
    await p.evaluate(()=>document.getElementById('swapConfirm').dispatchEvent(new MouseEvent('click',{bubbles:true})));
    assert.ok(await loc('swapPreview').isVisible());
    await click('swapConfirm');await screens();await emptyList(first);await emptyList(second);
    assert.match(await first('serial').textContent(),/İş · SIM-D01/);
    assert.match(await second('serial').textContent(),/Kişisel · SIM-D03/);
    assert.equal(await first('connection').textContent(),'Bağlı · Eşleşmedi');
    assert.equal(await second('connection').textContent(),'Bağlı · Eşleşmedi');
    await connect(first);await connect(second);await second('power').click();
    await emptyList(first);await pick(second);await second('show').click();
    assert.equal(await second('summary').textContent(),'08.00 · Parkta yürüyüş');
    await profile('ArrowDown');await first('power').click();await emptyList(second);
    await pick(first);await first('show').click();
    assert.equal(await first('summary').textContent(),'09.30 · Ekip toplantısına katıl');
    await click('swapStart');await click('swapConfirm');await screens();
    assert.match(await first('serial').textContent(),/Kişisel · SIM-D01/);
    await connect(first);await connect(second);
    await click('swapStart');await click('loseSwap');await screens();await layout();
    assert.match(await text('swapInfo'),/Yanıt alınamadı/);
    assert.ok(await loc('swapStart').isDisabled());assert.ok(await loc('userProfile').isDisabled());
    assert.ok(await loc('singleMode').isDisabled());
    await connect(first);await emptyList(first);
    assert.ok(await loc('verifySwap').isDisabled());
    assert.match(await text('centreStatus'),/1\/2/);
    await click('restartCenter');await screens();await layout();
    assert.match(await text('centreStatus'),/Açılış 2 .*0\/2/);
    assert.ok(await loc('verifySwap').isDisabled());await emptyList(first);await emptyList(second);
    await connect(first);
    await second('link').click();await second('link').click();
    assert.equal(await first('connection').textContent(),'Bağlı · Eşleşmedi');
    await connect(second);await connect(first);await emptyList(first);await emptyList(second);
    assert.match(await first('serial').textContent(),/Doğrulanmadı/);
    assert.match(await text('centreStatus'),/2\/2/);
    await click('restartCenter');await screens();
    assert.match(await text('centreStatus'),/Açılış 3 .*0\/2/);
    assert.ok(await loc('verifySwap').isDisabled());
    assert.ok(await loc('swapStart').isDisabled());
    await connect(second);await emptyList(second);
    assert.ok(await loc('verifySwap').isDisabled());
    await connect(first);await emptyList(first);await emptyList(second);
    await p.evaluate(()=>document.getElementById('verifySwap').dispatchEvent(new MouseEvent('click',{bubbles:true})));
    assert.ok(await loc('verifySwap').isVisible());
    for(const [serial,reason] of [['SIM-D01','sonuç eksik'],['SIM-D03','sonuç eksik'],['SIM-D01','işlem eski'],
      ['SIM-D03','işlem eski'],['SIM-D01','profil farklı'],['SIM-D03','profil farklı']]){
      await loc('reportCase').focus();await p.keyboard.press('ArrowDown');await p.keyboard.press('Enter');
      await click('verifySwap');await screens();await layout();
      assert.ok((await text('reportWarning')).includes(serial+' · '+reason));
      assert.match(await text('centreStatus'),/0\/2/);
      assert.match(await text('appliedCount'),/· 3$/);
      assert.ok(await loc('swapStart').isDisabled());
      await emptyList(first);await emptyList(second);
      await connect(first);await connect(second);await emptyList(first);await emptyList(second);
    }
    await loc('reportCase').focus();await p.keyboard.press('Home');await p.keyboard.press('Enter');
    await loc('waitFor').focus();await p.keyboard.press(width===360?'ArrowDown':'End');await p.keyboard.press('Enter');
    await click('holdCheck');await p.clock.runFor(14999);
    assert.match(await text('delayInfo'),/Bir yanıt geldi/);
    assert.match(await text('centreStatus'),/2\/2/);
    await p.clock.runFor(1);await screens();await layout();
    assert.match(await text('centreStatus'),/0\/2/);
    assert.ok((await text('reportWarning')).includes((width===360?'SIM-D01':'SIM-D03')+' · doğrulama süresi doldu'));
    assert.ok(await loc('verifySwap').isDisabled());
    await connect(first);await click('lateReply');await screens();
    assert.match(await text('centreStatus'),/1\/2/);
    assert.match(await text('appliedCount'),/· 3$/);
    await connect(second);await emptyList(first);await emptyList(second);
    await loc('waitFor').focus();await p.keyboard.press('Home');await p.keyboard.press('Enter');
    await loc('reportCase').focus();await p.keyboard.press('End');await p.keyboard.press('Enter');
    await click('holdCheck');await screens();await emptyList(first);await emptyList(second);
    assert.match(await text('delayInfo'),/İki yanıt bekliyor/);
    assert.match(await text('appliedCount'),/· 3$/);
    await loc('reportCase').focus();await p.keyboard.press('Home');await p.keyboard.press('Enter');
    await screens();await emptyList(first);await emptyList(second);
    await click('verifySwap');await screens();await emptyList(first);await emptyList(second);
    assert.match(await text('swapInfo'),/İki eski yanıt yok sayıldı/);
    assert.equal(await text('reportWarning'),'');
    assert.match(await first('serial').textContent(),/İş · SIM-D01/);
    assert.match(await second('serial').textContent(),/Kişisel · SIM-D03/);
    await first('power').click();await pick(first);
    await first('show').click();assert.equal(await first('summary').textContent(),'09.30 · Ekip toplantısına katıl');
    await profile('End');
    await connect(first);await connect(second);await screens();await layout();
    for(const c of [first,second])if(await c('tasks').isHidden())await c('power').click();
    for(const [a,b] of [[first,second],[second,first]]){
      await pick(a);await screens();await a('show').click();await screens(a);
      await b('link').click();await screens(a);await b('link').click();await connect(b);
      await a('erase').click();await screens();
      await pick(a);await a('show').click();await a('power').click();await screens();
      await a('power').click();await screens();await a('power').click();await screens();
      await pick(a);await a('show').click();await pick(b);await screens();
      await b('show').click();await screens(b);await b('link').click();await screens();
      await b('link').click();await connect(b);await screens();
      await pick(b);await b('show').click();await p.clock.runFor(5000);await screens();
    }
    await click('singleMode');await layout();
    const closed=async()=>{
      assert.equal(await text('phase'),'Kapalı');assert.equal(await text('reading'),'');
      assert.equal(await loc('input').inputValue(),'');assert.ok(await loc('reads').isHidden());
    };
    const submit=async code=>{await loc('input').fill(code);await click('confirm');};
    const pair=async()=>{
      await click('begin');await submit(await text('code'));assert.equal(await text('phase'),'Eşleşti');
      assert.equal(await text('reading'),'');
    };
    const choose=async index=>{
      await loc('sample').focus();await p.keyboard.press('Home');
      for(let i=0;i<index;i++)await p.keyboard.press('ArrowDown');
      await p.keyboard.press('Enter');
    };
    const blank=async()=>{
      assert.equal(await text('summary'),'');
      assert.equal(await loc('chooseTask').inputValue(),'');
      assert.ok(await loc('taskShow').isDisabled());
      assert.doesNotMatch(await p.locator('body').innerText(),/Planı gözden geçir|Raporu hazırla|Çiçekleri sula/);
    };
    const selectTask=async n=>{
      await loc('chooseTask').focus();await p.keyboard.press('Home');
      for(let i=0;i<n;i++)await p.keyboard.press('ArrowDown');
      await p.keyboard.press('Enter');assert.equal(await text('summary'),'');
    };
    const displayTask=async()=>{
      await selectTask(2);await click('taskShow');
      assert.equal(await text('summary'),'14.30 · Raporu hazırla');
      assert.equal(await loc('screen').innerText(),'14.30 · Raporu hazırla');
      assert.ok(await loc('taskShow').isDisabled());await layout();
    };
    await blank();await pair();await selectTask(1);await p.clock.runFor(15000);await blank();
    assert.equal(await text('idleTime'),'Kapalı');
    await click('idleToggle');await selectTask(1);
    await p.clock.runFor(9000);
    await p.evaluate(()=>document.getElementById('renew').dispatchEvent(new MouseEvent('click',{bubbles:true})));
    await p.clock.runFor(999);
    assert.equal(await text('idleTime'),'1 sn');
    await p.clock.runFor(1);await blank();
    assert.ok(await loc('tasks').isHidden());
    await p.evaluate(()=>document.getElementById('unlockDesk').dispatchEvent(new MouseEvent('click',{bubbles:true})));
    assert.ok(await loc('tasks').isHidden());
    await click('unlockDesk');await blank();await displayTask();
    await p.clock.runFor(9000);await click('renew');
    assert.equal(await text('idleTime'),'10 sn');
    await p.clock.runFor(9999);assert.ok(await loc('tasks').isVisible());
    await p.clock.runFor(1);await blank();assert.ok(await loc('tasks').isHidden());
    await loc('unlockDesk').focus();await p.keyboard.press('Enter');await blank();
    await click('idleToggle');await p.clock.runFor(15000);
    assert.equal(await text('idleTime'),'Kapalı');await layout();
    for(const visible of [false,true]){
      if(visible)await displayTask();else await selectTask(2);
      await click('sleepDesk');await blank();
      assert.ok(await loc('unlockDesk').isDisabled());
      await p.evaluate(()=>{
        const node=document.getElementById('summary');
        window.leaks=[];
        const probe=()=>{
          if(node.textContent||!node.hidden||node.getClientRects().length)window.leaks.push('visible');
        };
        window.observer=new MutationObserver(records=>{
          for(const r of records){
            if(r.type==='characterData'&&r.oldValue)window.leaks.push('text');
            if([...r.addedNodes,...r.removedNodes].some(n=>n.textContent))window.leaks.push('mutation');
          }
          probe();
        });
        window.observer.observe(node,{childList:true,attributes:true,characterData:true,characterDataOldValue:true,subtree:true});
        document.getElementById('wakeDesk').addEventListener('click',()=>{
          probe();requestAnimationFrame(()=>{probe();window.frameChecked=true;});
        },{once:true});
        window.frameChecked=false;
      });
      if(visible)await p.clock.fastForward(60000);
      await click('wakeDesk');await p.clock.runFor(34);await blank();
      await p.evaluate(()=>{
        for(const id of ['unlockDesk','taskShow'])document.getElementById(id).dispatchEvent(new MouseEvent('click',{bubbles:true}));
      });
      assert.ok(await loc('tasks').isHidden());
      await click('unlockDesk');await blank();await selectTask(2);
      assert.deepEqual(await p.evaluate(()=>{
        window.observer.disconnect();return [window.frameChecked,window.leaks];
      }),[true,[]]);
      await click('taskShow');assert.match(await text('summary'),/Raporu/);
      await click('taskErase');
    }
    await displayTask();
    await p.evaluate(()=>document.dispatchEvent(new Event('freeze')));await blank();
    await p.evaluate(()=>document.dispatchEvent(new Event('resume')));await blank();
    assert.ok(await loc('tasks').isHidden());await click('unlockDesk');await blank();
    for(const visible of [false,true]){
      if(visible)await displayTask();else await selectTask(2);
      await click('lockDesk');await blank();await layout();
      assert.ok(await loc('tasks').isHidden());
      assert.equal(await loc('chooseTask').locator('option').count(),1);
      assert.match(await text('privacyState'),/kilidi etkin/);
      await click('mobile');assert.ok(await loc('unlockDesk').isDisabled());
      await click('desktop');await click('unlockDesk');await blank();
      await displayTask();await click('taskErase');
    }
    await click('lockDesk');await click('restart');await click('link');await pair();
    assert.ok(await loc('tasks').isHidden());await click('unlockDesk');await blank();
    await displayTask();await p.clock.runFor(4999);assert.match(await text('summary'),/Raporu/);
    await p.clock.runFor(1);await blank();
    await displayTask();await click('taskErase');await blank();
    await displayTask();await click('mobile');await blank();await click('desktop');await blank();
    await displayTask();await click('link');await blank();await click('link');await blank();
    await pair();await displayTask();await click('cancel');await blank();
    await click('mobile');await pair();await blank();await displayTask();
    await click('restart');await blank();await click('link');await click('desktop');
    await choose(1);await pair();assert.ok(await loc('tasks').isHidden());
    await choose(0);await pair();await displayTask();
    await p.evaluate(()=>window.dispatchEvent(new Event('pagehide')));await blank();
    const hold=async()=>{
      await loc('input').fill(await text('code'));await click('hold');
      assert.equal(await text('phase'),'Onay bekletildi');
      assert.equal(await loc('input').inputValue(),'');
    };
    const lose=async()=>{
      const code=await text('code');
      await loc('input').fill(code);await click('lose');
      assert.equal(await text('phase'),'Sonuç belirsiz');
      assert.ok(await loc('reads').isHidden());assert.equal(await text('reading'),'');
      assert.equal(await text('owner'),'Desk sahibi · Masaüstü');
      return code;
    };
    await click('both');await click('mobile');await hold();await click('desktop');
    const original=await lose();await layout();
    await click('mobile');await p.clock.runFor(1000);
    assert.ok(await loc('begin').isDisabled());await click('deliver');
    assert.match(await text('message'),/reddedildi/);assert.equal(await text('phase'),'Meşgul');
    await click('desktop');await click('late');assert.match(await text('message'),/reddedildi/);
    await click('recover');await submit(original);assert.equal(await text('phase'),'Sonuç belirsiz');
    await click('recover');await p.clock.runFor(30000);
    assert.equal(await text('phase'),'Sonuç belirsiz');await click('recover');
    await submit(await text('code'));assert.equal(await text('phase'),'Eşleşti');
    assert.equal(await text('reading'),'');await click('status');await click('cancel');
    await click('begin');await lose();await click('recover');await click('cancel');await closed();
    await click('mobile');await pair();await click('desktop');await click('late');
    assert.equal(await text('owner'),'Desk sahibi · Mobil');assert.equal(await text('phase'),'Meşgul');
    await click('mobile');await click('cancel');await click('desktop');
    await click('begin');await lose();await click('restart');await click('link');await click('late');await closed();
    await click('begin');await lose();await click('recover');await submit(await text('code'));
    await click('late');assert.equal(await text('phase'),'Eşleşti');await click('cancel');
    for(const [winner,loser] of [['desktop','mobile'],['mobile','desktop']]){
      await click(loser);await click('both');await hold();
      await click(winner);await hold();await click('deliver');
      assert.equal(await text('phase'),'Eşleşti');await click('status');
      await click(loser);assert.equal(await text('reading'),'');
      assert.ok(await loc('begin').isDisabled());await click('deliver');
      assert.match(await text('message'),/reddedildi/);
      assert.equal(await text('phase'),'Meşgul');
      await click(winner);assert.match(await text('reading'),/kapalı/);
      await click('cancel');await closed();await layout();
    }
    await click('desktop');await click('both');await hold();await click('cancel');
    await click('deliver');assert.match(await text('message'),/reddedildi/);
    await click('mobile');assert.equal(await text('phase'),'Onay bekliyor');
    await hold();await click('restart');await closed();await click('link');
    await click('begin');const fresh=await text('code');
    await click('deliver');assert.match(await text('message'),/reddedildi/);
    assert.equal(await text('code'),fresh);await submit(fresh);
    await click('status');await click('restart');await closed();await click('link');
    await click('desktop');await closed();await click('both');await hold();
    await p.clock.runFor(30000);await click('deliver');await closed();
    assert.equal(await text('owner'),'Sahip yok');
    await layout();await closed();await click('begin');
    const old=await text('code');await submit('wrong');await closed();
    await click('begin');await p.clock.runFor(30000);await closed();
    await pair();await click('display');assert.match(await text('reading'),/320/);
    await p.clock.runFor(5000);assert.equal(await text('reading'),'');
    await click('status');await click('link');await closed();
    await click('restart');await closed();assert.ok(await loc('begin').isDisabled());
    await click('link');await closed();await click('begin');await submit(old);await closed();
    await choose(1);assert.equal(await text('check'),'Sınırlı');
    await pair();assert.ok(await loc('display').isDisabled());await click('status');
    assert.match(await text('reading'),/kapalı/);
    for(const i of [2,3,4]){
      await choose(i);await closed();assert.equal(await text('check'),'Reddedildi');
      assert.ok(await loc('begin').isDisabled());await layout();
    }
    await choose(0);await pair();await click('restart');await closed();
    await click('link');await pair();await p.keyboard.press('Escape');await closed();
    await pair();
    for(const visible of [false,true]){
      await selectTask(2);
      if(visible)await click('taskShow');
      await click('editTask');await blank();
      await selectTask(2);await click('taskShow');
      assert.equal(await text('summary'),visible?'14.30 · Raporu hazırla':'16.00 · Raporu gözden geçir');
      await click('taskErase');
    }
    for(const visible of [false,true]){
      await selectTask(1);
      if(visible)await click('taskShow');
      await click('deleteTask');await blank();
      assert.equal(await loc('chooseTask').locator('option').count(),visible?2:3);
      await layout();
    }
    // Only the plants fixture remains after the two deletions.
    for(const visible of [false,true]){
      await selectTask(1);
      const prior=await loc('chooseTask').inputValue();
      if(visible)await click('taskShow');
      await click('link');await blank();
      assert.ok(await loc('replaceOffline').isDisabled());
      await loc('sourceId').focus();await p.keyboard.press('ArrowDown');await p.keyboard.press('Enter');
      assert.equal(await loc('sourceId').inputValue(),prior);
      await click('replaceOffline');await layout();
      assert.ok(await loc('replaceOffline').isDisabled());
      const next=await loc('sourceId').locator('option').nth(1).getAttribute('value');
      assert.ok(next);
      assert.notEqual(next,prior);
      await click('link');await blank();await closed();
      assert.equal(await text('sourceResult'),'');
      await pair();await blank();
      await selectTask(1);
      assert.equal(await loc('chooseTask').inputValue(),next);
      assert.equal(await loc('chooseTask').locator('option:checked').innerText(),'Bitki bakımı');
      await click('taskShow');
      assert.equal(await text('summary'),'19.00 · Toprağı kontrol et');
      await click('taskErase');await blank();
    }
    const switchDesk=async (key,id)=>{
      await loc('deskTarget').focus();await p.keyboard.press(key);await p.keyboard.press('Enter');
      await closed();await blank();await layout();
      assert.equal(await text('targetId'),id);assert.equal(await text('code'),id);
      assert.ok(await loc('tasks').isHidden());assert.ok(await loc('wakeDesk').isDisabled());
    };
    await selectTask(1);await click('taskShow');await click('sleepDesk');
    await switchDesk('End','SIM-D03');
    await click('begin');const oldDeskCode=await text('code');
    assert.match(oldDeskCode,/^D03-/);await submit(oldDeskCode);
    assert.ok(await loc('tasks').isHidden());await click('unlockDesk');await blank();
    await selectTask(1);await click('taskShow');assert.match(await text('summary'),/Toprağı/);
    await switchDesk('Home','SIM-D01');
    await click('begin');assert.match(await text('code'),/^D01-/);
    await submit(oldDeskCode);await closed();await pair();await click('unlockDesk');await blank();
    await selectTask(1);await switchDesk('End','SIM-D03');
    await pair();await click('unlockDesk');await blank();
    await selectTask(1);await click('taskShow');assert.match(await text('summary'),/Toprağı/);
    await p.evaluate(()=>window.dispatchEvent(new Event('pagehide')));await closed();
    assert.deepEqual(await p.evaluate(()=>window.calls),[]);assert.deepEqual(errors,[]);
    console.log(width,'PASS · continuous two-Desk acceptance through shutdown, single missing reply at 14999/15000 ms, late reply after one fresh code, reversed verification rounds, missing/stale/wrong profile on both devices, no replay, centre restart after one and two pairings, lost swap reply, reconnect and readback, swap preview, interruption, timeout, re-pair and reverse, private task lists, profile round trip, dual links, exclusive screen, no failover, same-name Desk swap, return, old code denied, fresh approval, sleep, locked wake, first frame and DOM, freeze/resume, idle boundary, keyboard unlock, synthetic click blocked, renewal, opt-out, privacy lock, owner unlock, restart, fresh permission, offline replacement twice, fresh selection and approval, edit/delete pending and visible, renewed consent, selected task only, one use, expiry, cancel, owner purge, lost response, no takeover, verification, stale reply, two contenders, both orders, isolated read, cancel, delayed approval, restart, pairing, code expiry, status, display, mismatch, identity, denied capability, disconnect, reboot, replay, Escape, pagehide, no monitored calls');
    await p.close();
  }
}finally{await browser.close();await rm(dir,{recursive:true,force:true});}
