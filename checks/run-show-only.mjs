import assert from 'node:assert/strict';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createRequire} from 'node:module';
import {makeServer} from '../server.mjs';
import {buildShow} from './build-pilot.mjs';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const b=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--disable-gpu']});
const server=makeServer(),dir=await mkdtemp(join(tmpdir(),'show-'));
const key='jarvis.community.v1.tasks',now=Date.now();
const data={revision:2,nextId:7,tasks:[{id:1,title:'Ölçüm',done:false},{id:2,title:'Plan',done:true},{id:3,title:'Plan',done:false}],
  reminders:[{id:4,title:'Plan',at:now+86400000},{id:5,title:'Uygula ve dışarı gönder',at:now+3600000},{id:6,title:'Kontrol',at:now+7200000}]};
try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const url='http://127.0.0.1:'+server.address().port+'/';
  const file=join(dir,'preview.html');await writeFile(file,await buildShow());
  for(const width of [1100,360]){
    const p=await b.newPage({viewport:{width,height:850},reducedMotion:'reduce'});
    p.setDefaultTimeout(8000);
    const errors=[];let monitor=false;
    p.on('pageerror',e=>errors.push(e.message.slice(0,100)));
    p.on('request',r=>{if(monitor||!r.url().startsWith(url))errors.push('request')});
    p.on('popup',()=>errors.push('popup'));p.on('download',()=>errors.push('download'));
    await p.goto(url);
    await p.evaluate(({key,data})=>{
      localStorage.setItem(key,JSON.stringify(data));
      localStorage.setItem('jarvis.community.v1.work.tasks',JSON.stringify({...data,tasks:[{id:1,title:'İş planı',done:false}]}));
    },{key,data});
    await p.reload();
    const initial=await p.evaluate(()=>JSON.stringify(localStorage));
    await p.evaluate(()=>{
      window.events=[];
      for(const k of ['setItem','removeItem','clear']){
        const fn=Storage.prototype[k];
        Storage.prototype[k]=function(...a){events.push(k);return fn.apply(this,a)};
      }
      document.addEventListener('click',e=>{if(!e.isTrusted||e.target.closest('.row'))events.push('click')},true);
      document.addEventListener('input',e=>{if(e.target.id!=='text')events.push('input')},true);
      for(const k of ['getDisplayMedia','getUserMedia'])navigator.mediaDevices[k]=()=>{events.push('capture');throw Error()};
      window.open=()=>events.push('open');
    });
    monitor=true;
    const send=async text=>{
      await p.fill('#text',text);await p.press('#text','Enter');
      assert.equal(await p.evaluate(()=>document.activeElement.id),'text');
    };
    const markers=p.locator('[data-show-only]');
    const marked=async id=>{
      if((await markers.count())!==(id?1:0))console.log('Unexpected',width,id,await p.textContent('#rowGuide'),errors,await p.evaluate(()=>[document.hidden,document.activeElement.id,document.querySelector('#reminders').innerText]));
      assert.equal(await markers.count(),id?1:0);
      if(id){
        // A reminder row has both postpone and dismiss. Verify the exact target, independent of order.
        assert.equal(await markers.locator('button#'+id).count(),1);
        if(id.endsWith('-dismiss'))assert.equal(await markers.locator('button#'+id.replace('-dismiss','-postpone')).count(),1);
        assert.equal(await markers.evaluate(e=>getComputedStyle(e).outlineStyle),'dashed');
      }
    };
    await send('Yalnızca göster görev #1');await marked('task-1-toggle');
    await p.keyboard.press('Escape');await marked(null);
    await send('Görev 2 göster');await marked('task-2-toggle');
    await send('Yalnızca göster görev Plan');await marked(null);
    assert.match(await p.textContent('#rowGuide'),/Birden fazla/);
    await send('Yalnızca göster hatırlatıcı Plan');await marked('reminder-4-dismiss');
    await send('Yalnızca göster hatırlatıcı Uygula ve dışarı gönder');await marked('reminder-5-dismiss');
    await send('Show only reminder #6');await marked('reminder-6-dismiss');
    await send('Yalnızca göster görev #1 sil');await marked(null);
    assert.ok(await p.isHidden('#draft'));
    await send('Yalnızca göster görev #1');await send('Şimdi uygula');await marked(null);
    assert.equal(await p.getAttribute('#alarmAll','aria-pressed'),'true');
    await p.click('#alarmDue');
    await send('Yalnızca göster hatırlatıcı #4');await marked(null);
    assert.equal(await p.getAttribute('#alarmDue','aria-pressed'),'true');
    await p.click('#alarmAll');
    assert.equal(await p.getAttribute('#alarmAll','aria-pressed'),'true');
    await send('Show only task #1');await marked('task-1-toggle');
    await p.evaluate(()=>{const row=document.querySelector('[data-show-only]');row.replaceWith(row.cloneNode(true));});
    await marked(null);
    assert.deepEqual(await p.evaluate(()=>events),[]);
    assert.equal(await p.evaluate(()=>JSON.stringify(localStorage)),initial);
    await send('Yalnızca göster hatırlatıcı #4');await marked('reminder-4-dismiss');
    await p.evaluate(k=>{
      const d=JSON.parse(localStorage.getItem(k));d.reminders[0].title='Başka';localStorage.setItem(k,JSON.stringify(d));
    },key);
    await markers.waitFor({state:'detached'});await send('Show only reminder #4');await marked(null);
    monitor=false;
    await p.reload();await send('Yalnızca göster görev #1');await marked('task-1-toggle');
    await p.click('#profiles');await marked(null);
    await p.click('.profile-work');
    await Promise.all([p.waitForEvent('load'),p.click('.profile-apply')]);
    await marked(null);assert.match(await p.textContent('#tasks'),/İş planı/);
    await send('Show only task #1');await marked('task-1-toggle');
    await p.fill('#text','Görev ekle Örnek');await p.press('#text','Enter');
    assert.ok(await p.isVisible('#draft'));
    const beforeDraft=await p.evaluate(()=>JSON.stringify(localStorage));
    await send('Yalnızca göster görev #1');await marked(null);
    assert.ok(await p.isVisible('#draft'));
    await p.keyboard.press('Escape');assert.ok(await p.isVisible('#draft'));
    await p.keyboard.press('Escape');assert.ok(await p.isHidden('#draft'));
    assert.equal(await p.evaluate(()=>JSON.stringify(localStorage)),beforeDraft);
    await send('Show only task #1');await marked('task-1-toggle');
    await p.evaluate(()=>{Object.defineProperty(document,'hidden',{value:true});document.dispatchEvent(new Event('visibilitychange'))});
    await marked(null);
    assert.deepEqual(errors,[]);
    console.log('PASS',b.version(),width,'TR/EN exact task and reminder, duplicates, hidden, inert title, stale view, same ID profile, Escape, hide. No row clicks, storage writes, external requests or capture during guide.');
    await p.close();
  }
  const p=await b.newPage({offline:true,viewport:{width:360,height:820}});
  p.setDefaultTimeout(5000);
  await p.goto(pathToFileURL(file).href);
  await p.click('#read');assert.equal(await p.locator('[data-show-only]').count(),1);
  await p.click('#switch');assert.equal(await p.locator('[data-show-only]').count(),0);
  await p.selectOption('#target',{index:2});await p.click('#read');
  assert.match(await p.textContent('#rowGuide'),/Birden fazla/);
  await p.selectOption('#target',{index:0});await p.click('#read');
  await p.waitForSelector('[data-show-only]',{state:'visible'});
  await p.waitForSelector('[data-show-only]',{state:'detached',timeout:16000});
  console.log('PASS standalone offline exercise, automatic expiry');
}finally{await b.close();server.close();await rm(dir,{recursive:true,force:true})}
