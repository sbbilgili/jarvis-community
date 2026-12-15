import assert from 'node:assert/strict';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {writeFile} from 'node:fs/promises';
import {buildCalendar} from './build-pilot.mjs';
import {audit} from './keyboard.mjs';

// Only synthetic records. No desktop permission or notification leaves the test page.
function mockAlerts(){
  window.testAlerts={requests:0,shown:[],closed:0};
  class FakeAlert {
    static permission='default';
    static async requestPermission(){window.testAlerts.requests++;return FakeAlert.permission='granted'}
    constructor(title,options){window.testAlerts.shown.push({title,options})}
    close(){window.testAlerts.closed++}
  }
  Object.defineProperty(window,'Notification',{configurable:true,value:FakeAlert});
}
export async function checkCalendar(browser,origin,folder){
  const file=join(folder,'calendar.html');
  await writeFile(file,await buildCalendar());
  for(const [width,lang] of [[360,'tr'],[1280,'en']]){
    const ctx=await browser.newContext({viewport:{width,height:860},timezoneId:'Europe/Istanbul'});
    ctx.setDefaultTimeout(8500);
    const errors=[],name='calendar · '+width+'px · '+lang;
    ctx.on('page',p=>p.on('pageerror',e=>errors.push(e.message)));
    ctx.on('request',req=>{
      if(req.method()!=='GET'||(!req.url().startsWith('file:')&&new URL(req.url()).origin!==origin))errors.push('unexpected request');
    });
    await ctx.addInitScript(mockAlerts);
    const page=await ctx.newPage(),key='jarvis.community.v1.work.tasks';
    const click=selector=>page.click(selector);
    const count=group=>page.textContent('[data-bucket="'+group+'"] strong');
    const saved=()=>page.evaluate(k=>localStorage.getItem(k),key);
    const signals=()=>page.evaluate(()=>window.testAlerts);
    const fits=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&
      [...document.querySelectorAll('dialog[open]')].every(d=>d.scrollWidth<=d.clientWidth+1)),name+' overflow');
    const source={revision:2,nextId:5,tasks:[
      {id:1,title:'Secret project task',done:false,work:{project:'Studio <em>A</em>',due:'2028-02-29',started:false}},
      {id:2,title:'Completed',done:true,work:{project:'B',due:'2028-02-29',started:true}},
      {id:3,title:'Legacy',done:false}
    ],reminders:[{id:4,title:'Private alarm',at:2200000000000}]};
    try{
      await page.clock.setFixedTime(new Date('2028-02-29T10:00:00Z'));
      await page.goto(origin+'/');
      if(lang==='en')await click('#en');
      await page.evaluate(([k,s])=>{
        sessionStorage.setItem('jarvis.community.v1.context','work:editor');
        localStorage.setItem(k,JSON.stringify(s));
        localStorage.setItem('jarvis.community.v1.tasks',JSON.stringify({revision:1,nextId:2,
          tasks:[{id:1,title:'Personal item',done:false}],reminders:[]}));
      },[key,source]);
      await page.goto(origin+'/work.html');
      await click('#openCalendar');await page.waitForSelector('#deadlineCalendar');
      assert.equal(await count('today'),'1');assert.equal(await count('undated'),'1');
      assert.equal(await page.locator('.agenda-task').count(),2);
      assert.equal(await page.locator('.agenda-rows em').count(),0);
      assert.doesNotMatch(await page.textContent('#deadlineCalendar'),/Personal item|Private alarm/);
      await fits();await audit(page,name+' month');
      await page.selectOption('#calendarProject',':b');assert.equal(await count('today'),'0');
      await page.selectOption('#calendarProject',':studio <em>a</em>');
      await page.focus('[data-day="2028-02-29"]');await page.keyboard.press('ArrowRight');
      assert.equal(await page.getAttribute(':focus','data-day'),'2028-03-01');
      await click('#calendarAdd');
      assert.equal(await page.inputValue('#deadline'),'2028-03-01');
      assert.equal(await page.inputValue('#projectName'),'Studio <em>A</em>');
      await page.fill('#taskName','Sample');await click('#preview');await page.keyboard.press('Escape');
      assert.deepEqual(JSON.parse(await saved()),source);
      await click('#calendarAdd');await page.fill('#taskName','Sample');await click('#preview');await click('#approve');
      await page.waitForSelector('#taskEditor',{state:'hidden'});
      await page.waitForSelector('.agenda-task');
      assert.equal(await count('soon'),'1');
      assert.deepEqual(JSON.parse(await saved()).reminders,source.reminders);
      await click('#previousMonth');await click('#goToday');
      await page.reload();
      assert.ok(await page.isVisible('#deadlineCalendar'));
      assert.equal(await count('soon'),'1');await fits();
      console.log('PASS Chrome · '+name+' · leap day, keyboard, filter, prefill, cancel, save, F5, axe');

      const initial=await saved();
      assert.equal((await signals()).requests,0);
      await click('#calendarAlerts');await fits();await audit(page,name+' consent');
      await page.keyboard.press('Escape');assert.equal((await signals()).requests,0);
      await click('#calendarAlerts');await click('#confirmAlerts');
      await page.waitForFunction(()=>window.testAlerts.shown.length===1);
      const sent=await signals();
      assert.equal(sent.requests,1);
      assert.doesNotMatch(JSON.stringify(sent.shown),/Studio|Secret|Sample|Private|Legacy/);
      await click('#calendarBack');await click('#openCalendar');await page.waitForSelector('#calendarAlerts');
      assert.equal((await signals()).shown.length,1);
      await page.clock.setFixedTime(new Date('2028-02-29T21:02:00Z'));
      await page.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));
      assert.equal(await count('late'),'1');assert.equal(await count('today'),'1');
      assert.equal((await signals()).shown.length,2);
      await click('#calendarAlerts');assert.equal((await signals()).closed,2);
      await page.reload();assert.equal((await signals()).requests,0);
      assert.equal(await saved(),initial);
      await page.evaluate(()=>sessionStorage.setItem('jarvis.community.v1.context','work:viewer'));
      await page.reload();await click('[data-bucket=undated]');
      assert.equal(await page.textContent('.agenda-task h3'),'Legacy');
      assert.ok(await page.isHidden('#calendarAdd'));
      assert.equal(await page.locator('#calendarAlerts,.agenda-task .change').count(),0);
      assert.equal(await saved(),initial);await audit(page,name+' viewer');
      console.log('PASS Chrome · '+name+' · simulated permission, generic alert, midnight, read-only, isolation');

      await ctx.setOffline(true);
      await page.goto(pathToFileURL(file).href+(lang==='en'?'#en-calendar':''));
      assert.equal(await count('late'),'1');assert.equal(await count('today'),'1');
      assert.equal(await count('soon'),'2');await fits();await audit(page,name+' offline');
      await click('[data-bucket=late]');await click('.agenda-task .change');
      await page.selectOption('#taskStatus','done');await click('#preview');await click('#approve');
      await page.waitForSelector('#taskEditor',{state:'hidden'});assert.equal(await count('late'),'0');
      await click('#calendarBack');await page.waitForSelector('#openHistory');
      await click('#openHistory');await page.locator('.timeline .undo').first().click();await click('#historyApprove');
      await page.waitForSelector('#historyDialog',{state:'hidden'});
      await click('#openCalendar');await page.waitForSelector('#deadlineCalendar');
      assert.equal(await count('late'),'1');
      assert.equal((await signals()).requests,0);
      assert.deepEqual(errors,[]);
      console.log('PASS Chrome · '+name+' · offline board, completion, undo and no notification request');
    }finally{await ctx.close()}
  }
}
