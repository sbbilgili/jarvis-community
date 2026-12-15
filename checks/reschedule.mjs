// Verify edits and exact undo against the scoped writer and portable Work example.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {buildTimes} from './build-pilot.mjs';
import {audit} from './keyboard.mjs';

export async function checkReschedule(browser,origin,folder){
  const file=join(folder,'reschedule.html');
  await writeFile(file,await buildTimes());
  for(const [width,lang] of [[360,'tr'],[1280,'en']]){
    const name='reschedule · '+width+'px · '+lang,errors=[];
    const ctx=await browser.newContext({viewport:{width,height:840},timezoneId:'Europe/Istanbul',reducedMotion:'reduce'});
    ctx.setDefaultTimeout(7500);
    ctx.on('page',page=>page.on('pageerror',e=>errors.push(e.message)));
    ctx.on('request',r=>{
      if(r.method()!=='GET'||(!r.url().startsWith('file:')&&new URL(r.url()).origin!==origin))errors.push('unexpected request');
    });
    const p=await ctx.newPage(),click=s=>p.click(s);
    const prefix='jarvis.community.v1.',id='cb376a7c-94b1-45b8-91e9-af5f021c501f';
    const key=prefix+'space.'+id+'.Studio.tasks';
    const date='2028-02-29',at=t=>Date.parse(date+'T'+t+'+03:00');
    const title='<b>Review</b> '+'A'.repeat(80);
    const initial={revision:4,nextId:10,workHistory:[],tasks:[],reminders:[
      {id:8,title,at:at('10:00:25.679')},{id:3,title,at:at('11:00:59')},{id:7,title:'Other',at:at('12:00:00')}]};
    const saved=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
    const closed=()=>p.waitForSelector('#taskReminder',{state:'detached'});
    const open=async()=>{await click('#moveReminder');await p.waitForSelector('#alarmPicker')};
    const preview=async time=>{await p.fill('#alarmTime',time);await click('#alarmPreview');await p.waitForSelector('#alarmStamp')};
    const cancel=async()=>{await click('#alarmCancel');await closed()};
    const approve=async()=>{await click('#alarmApprove');await closed()};
    const fits=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&
      [...document.querySelectorAll('dialog[open],.reminder-source,.alarm-stamp')].every(el=>el.scrollWidth<=el.clientWidth+1)),name+' overflow');
    try{
      await p.clock.setFixedTime(new Date('2028-02-28T06:00:00Z'));
      await p.goto(origin+'/');
      await p.evaluate(({prefix,id,key,initial,lang})=>{
        localStorage.setItem(key,JSON.stringify(initial));localStorage.setItem('jarvis.community.lang',lang);
        sessionStorage.setItem(prefix+'context','work:editor:'+id);
      },{prefix,id,key,initial,lang});
      await p.goto(origin+'/work.html');
      await p.focus('#moveReminder');await p.keyboard.press('Enter');
      assert.equal(await p.getAttribute(':focus','id'),'alarmPicker');
      assert.equal(await p.inputValue('#alarmPicker'),'8');assert.equal(await p.inputValue('#alarmDate'),date);
      assert.equal(await p.locator('#taskReminder b').count(),0);
      assert.match(await p.textContent('#alarmPrevious'),/10:00:25/);
      await p.selectOption('#alarmPicker','3');assert.equal(await p.inputValue('#alarmTime'),'11:00');
      await p.selectOption('#alarmPicker','8');await fits();await audit(p,name+' form');
      await click('#alarmPreview');await p.waitForSelector('#alarmError:not(:empty)');
      await preview('11:00');assert.equal(await p.locator('#alarmApprove').count(),0);
      await click('.alarm-options button:first-of-type');assert.match(await p.textContent('#alarmStamp'),/11:15/);
      await cancel();assert.deepEqual(await saved(),initial);
      assert.equal(await p.getAttribute(':focus','id'),'moveReminder');
      await open();await preview('12:00');await p.waitForSelector('#alarmConflict');
      await fits();await audit(p,name+' conflict');
      await click('.alarm-options button:first-of-type');assert.match(await p.textContent('#alarmStamp'),/12:15/);
      await approve();const changed=structuredClone(initial);changed.revision++;changed.reminders[0].at=at('12:15:00');
      assert.deepEqual(await saved(),changed);
      await click('#undoReminder');assert.match(await p.textContent('#alarmStamp'),/10:00:25/);
      await fits();await audit(p,name+' undo');await cancel();assert.deepEqual(await saved(),changed);
      await click('#undoReminder');await approve();
      const restored={...initial,revision:6};assert.deepEqual(await saved(),restored);
      assert.ok(await p.isHidden('#undoReminder'));
      const other=await ctx.newPage();await other.goto(origin+'/');await p.bringToFront();
      await other.evaluate(k=>new Promise(ready=>{
        navigator.locks.request(k,()=>new Promise(release=>{window.unlock=release;ready()}));
      }),key);
      await open();await preview('14:00');await click('#alarmApprove');
      assert.ok(await p.isDisabled('#alarmApprove'));await cancel();
      await other.evaluate(()=>window.unlock());await p.evaluate(k=>navigator.locks.request(k,()=>{}),key);
      assert.deepEqual(await saved(),restored);
      await open();await preview('14:00');
      const newer={...restored,revision:7};
      await other.evaluate(([k,v])=>localStorage.setItem(k,JSON.stringify(v)),[key,newer]);
      await click('#alarmApprove');await p.waitForSelector('#alarmError:not(:empty)');
      assert.deepEqual(await saved(),newer);await cancel();await other.close();
      await open();await preview('14:00');await approve();await p.reload();await open();
      assert.ok(await p.isHidden('#undoReminder'));
      await p.selectOption('#alarmPicker','8');assert.equal(await p.inputValue('#alarmTime'),'14:00');
      await p.keyboard.press('Escape');await closed();
      assert.deepEqual((await saved()).reminders.map(r=>r.id),[8,3,7]);
      assert.ok(await p.evaluate(b=>!localStorage.getItem(b+'tasks')&&!localStorage.getItem(b+'work.tasks'),prefix));
      await p.evaluate(({prefix,id})=>sessionStorage.setItem(prefix+'context','work:viewer:'+id),{prefix,id});
      await p.reload();await p.waitForSelector('#workTasks');assert.ok(await p.isHidden('#moveReminder'));
      await ctx.setOffline(true);await p.goto(pathToFileURL(file).href+(lang==='en'?'#en-times':''));
      await open();assert.equal(await p.inputValue('#alarmPicker'),'7');
      await preview('11:00');await approve();await click('#undoReminder');await approve();
      await open();assert.match(await p.textContent('#alarmPrevious'),/10:00:25/);
      assert.equal(await p.locator('article').count(),6);assert.deepEqual(errors,[]);
      console.log('PASS Chrome · '+name+' · keyboard, axe, duplicate, conflict, undo, lock, stale, reload, viewer, offline');
    }finally{await ctx.close()}
  }
}
