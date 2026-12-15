// Real board, scoped storage and a single-file example. No device alerts.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {buildTimes} from './build-pilot.mjs';
import {audit} from './keyboard.mjs';

export async function checkTaskReminders(browser,origin,folder){
  const file=join(folder,'saved-task.html');
  await writeFile(file,await buildTimes());
  for(const [width,lang] of [[360,'tr'],[1280,'en']]){
    const name='saved task reminder · '+width+'px · '+lang,errors=[];
    const ctx=await browser.newContext({viewport:{width,height:840},timezoneId:'Europe/Istanbul',reducedMotion:'reduce'});
    ctx.setDefaultTimeout(7500);
    ctx.on('page',page=>page.on('pageerror',e=>errors.push(e.message)));
    ctx.on('request',r=>{
      if(r.method()!=='GET'||(!r.url().startsWith('file:')&&new URL(r.url()).origin!==origin))errors.push('unexpected request');
    });
    const p=await ctx.newPage(),click=s=>p.click(s);
    const prefix='jarvis.community.v1.',id='cb376a7c-94b1-45b8-91e9-af5f021c501f';
    const key=prefix+'space.'+id+'.Studio.tasks';
    const due='2028-02-29',at=Date.parse(due+'T10:00:00+03:00');
    const task={id:1,title:'<b>Test</b> · '+'a'.repeat(80),done:false,work:{project:'Studio',started:true,due}};
    const initial={revision:2,nextId:4,tasks:[task,{id:2,title:'Done',done:true}],
      reminders:[{id:3,title:'Occupied',at:at+59999}],workHistory:[]};
    const stored=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
    const trigger='article[data-id="1"] .task-remind',demo='article[data-id="4"] .task-remind';
    const closed=()=>p.waitForSelector('#taskReminder',{state:'detached'});
    const preview=async(time='10:00')=>{
      await p.fill('#alarmTime',time);await click('#alarmPreview');await p.waitForSelector('#alarmStamp');
    };
    const fits=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&
      [...document.querySelectorAll('dialog[open],.reminder-source,article')].every(el=>el.scrollWidth<=el.clientWidth+1)),name+' overflow');
    const suggest=async()=>{
      assert.ok(await p.isVisible('#alarmConflict'));
      assert.equal(await p.textContent('.alarm-options button:first-of-type'),'10:15');
      await click('.alarm-options button:first-of-type');
      assert.match(await p.textContent('#alarmStamp'),/10:15/);
      assert.ok(await p.isHidden('#alarmConflict'));
    };
    try{
      await p.clock.setFixedTime(new Date('2028-02-28T06:00:00Z'));
      await p.goto(origin+'/');
      await p.evaluate(({prefix,id,key,initial,lang})=>{
        localStorage.setItem(key,JSON.stringify(initial));localStorage.setItem('jarvis.community.lang',lang);
        sessionStorage.setItem(prefix+'context','work:editor:'+id);
      },{prefix,id,key,initial,lang});
      await p.goto(origin+'/work.html');
      assert.equal(await p.locator('.task-remind').count(),1);
      await p.focus(trigger);await p.keyboard.press('Enter');
      assert.equal(await p.getAttribute(':focus','id'),'alarmTime');
      assert.equal(await p.inputValue('#alarmDate'),due);
      assert.equal(await p.locator('#taskReminder b').count(),0);
      assert.ok((await p.textContent('.reminder-source')).includes(task.title));
      await fits();await audit(p,name+' input');
      await p.fill('#alarmDate','2028-02-28');await p.fill('#alarmTime','09:00');await click('#alarmPreview');
      await p.waitForSelector('#alarmError:not(:empty)');assert.deepEqual(await stored(),initial);
      await p.fill('#alarmDate',due);await preview();
      assert.equal(await p.getAttribute(':focus','id'),'alarmStamp');
      await fits();await audit(p,name+' conflict');await suggest();
      await click('#taskReminder .actions:visible button:nth-child(2)');
      assert.equal(await p.inputValue('#alarmTime'),'10:15');await p.keyboard.press('Escape');await closed();
      assert.ok(await p.evaluate(s=>document.activeElement.matches(s),trigger));assert.deepEqual(await stored(),initial);
      const other=await ctx.newPage();await other.goto(origin+'/');await p.bringToFront();
      await other.evaluate(k=>new Promise(ready=>{
        navigator.locks.request(k,()=>new Promise(release=>{window.unlock=release;ready()}));
      }),key);
      await click(trigger);await preview();await click('#alarmApprove');
      assert.ok(await p.isDisabled('#alarmApprove'));await click('#alarmCancel');await closed();
      await other.evaluate(()=>window.unlock());await p.evaluate(k=>navigator.locks.request(k,()=>{}),key);
      assert.deepEqual(await stored(),initial);
      await click(trigger);await preview();await suggest();
      const changed={...initial,revision:3,tasks:[{...task,title:'Review'},initial.tasks[1]]};
      await other.evaluate(([k,s])=>localStorage.setItem(k,JSON.stringify(s)),[key,changed]);
      await click('#alarmApprove');await p.waitForSelector('#alarmError:not(:empty)');
      assert.deepEqual(await stored(),changed);await click('#alarmCancel');await closed();await other.close();
      await click(trigger);await preview();await suggest();await click('#alarmApprove');await closed();
      await p.reload();await p.waitForSelector(trigger);
      const next={...changed,revision:4,nextId:5,reminders:[...changed.reminders,{id:4,title:'Review',at:at+900000}]};
      assert.deepEqual(await stored(),next);
      await click(trigger);await preview('10:15');
      assert.ok(await p.isVisible('#alarmConflict'));assert.equal(await p.locator('#alarmApprove').count(),0);
      await audit(p,name+' duplicate');await click('#alarmCancel');await closed();
      assert.ok(await p.evaluate(b=>!localStorage.getItem(b+'tasks')&&!localStorage.getItem(b+'work.tasks'),prefix));
      await click('header a');await p.waitForSelector('#reminder-4-dismiss');
      assert.ok((await p.textContent('#reminders')).includes('Review'));
      await click('#reminder-4-dismiss');await click('#confirm');
      await p.waitForSelector('#reminder-4-dismiss',{state:'detached'});
      assert.deepEqual((await stored()).reminders,initial.reminders);
      assert.deepEqual((await stored()).tasks,changed.tasks);
      await p.evaluate(({prefix,id})=>sessionStorage.setItem(prefix+'context','work:viewer:'+id),{prefix,id});
      await p.goto(origin+'/work.html');await p.waitForSelector('article');
      assert.equal(await p.locator('.task-remind').count(),0);
      await ctx.setOffline(true);await p.goto(pathToFileURL(file).href+(lang==='en'?'#en-times':''));
      await click(demo);await preview();await suggest();await click('#alarmApprove');await closed();
      assert.equal(await p.locator('article').count(),6);
      await click(demo);await preview('10:15');assert.equal(await p.locator('#alarmApprove').count(),0);
      await p.reload();await click(demo);await preview('10:15');assert.ok(await p.isVisible('#alarmApprove'));
      assert.deepEqual(errors,[]);
      console.log('PASS Chrome · '+name+' · keyboard, axe, cancel, lock, stale, save, reload, duplicate, Home dismissal, viewer, offline');
    }finally{await ctx.close()}
  }
}
