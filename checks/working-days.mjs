// Real Work writer and the single-file practice page. No persistent user profile.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {buildWorkdays} from './build-pilot.mjs';
import {audit} from './keyboard.mjs';

export async function checkWorkingDays(browser,origin,folder){
  const file=join(folder,'workdays.html');
  await writeFile(file,await buildWorkdays());
  for(const [width,lang] of [[360,'tr'],[1280,'en']]){
    const name='working days · '+width+'px · '+lang,errors=[];
    const ctx=await browser.newContext({viewport:{width,height:840},timezoneId:'Europe/Istanbul',reducedMotion:'reduce'});
    ctx.setDefaultTimeout(8500);
    ctx.on('page',p=>p.on('pageerror',e=>errors.push(e.message)));
    ctx.on('request',r=>{
      if(r.method()!=='GET'||(!r.url().startsWith('file:')&&new URL(r.url()).origin!==origin))errors.push('unexpected request');
    });
    const p=await ctx.newPage(),click=s=>p.click(s);
    const base='jarvis.community.v1.',id='cb376a7c-94b1-45b8-91e9-af5f021c501f';
    const key=base+'space.'+id+'.Studio.tasks',main=base+'work.tasks';
    const blank={revision:2,nextId:1,tasks:[],reminders:[],workHistory:[]};
    const initial={...blank,workCalendar:{week:[1,2,3,4,5,6],closed:['2028-02-02']}};
    const saved=(k=key)=>p.evaluate(x=>JSON.parse(localStorage.getItem(x)),k);
    const phrase=lang==='tr'?'Her gün saat 10:00 Proje kontrolü. Kapalı günleri atla.':
      'Every day at 10:00 Project check. Skip closed days.';
    const detached=()=>p.waitForSelector('#repeatDialog',{state:'detached'});
    const fits=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&
      [...document.querySelectorAll('dialog[open]')].every(d=>d.scrollWidth<=d.clientWidth+1)),name+' overflow');
    const draft=async text=>{
      await p.fill('#scheduleText',text);await click('#scheduleDraft');await p.waitForSelector('#repeatSkipClosed');
      assert.ok(await p.isChecked('#repeatSkipClosed'));
    };
    const preview=async()=>{
      await click('#repeatPreview');await p.waitForSelector('#repeatSummary');
      assert.equal(await p.getAttribute(':focus','id'),'repeatSummary');
    };
    const expected=['2028-01-31','2028-02-01','2028-02-03','2028-02-04','2028-02-05'];
    const dates=selector=>p.locator(selector+' li').evaluateAll(rows=>rows.map(r=>r.dataset.due));
    try{
      await p.clock.setFixedTime(new Date('2028-01-31T06:00:00Z'));
      await p.goto(origin+'/');
      await p.evaluate(({base,id,key,main,blank,initial,lang})=>{
        localStorage.setItem(main,JSON.stringify(blank));
        localStorage.setItem(key,JSON.stringify(initial));
        localStorage.setItem('jarvis.community.lang',lang);
        sessionStorage.setItem(base+'context','work:editor:'+id);
      },{base,id,key,main,blank,initial,lang});
      await p.goto(origin+'/work.html');
      await draft(phrase);await fits();await audit(p,name+' form');
      assert.equal(await p.inputValue('#repeatTitle'),lang==='tr'?'Proje kontrolü':'Project check');
      await p.focus('#repeatSkipClosed');await p.keyboard.press('Space');await preview();
      assert.equal((await dates('#repeatPlanned')).length,7);
      assert.equal(await p.locator('#repeatPlanned [data-closed]').count(),2);
      assert.match(await p.textContent('#repeatIncluded'),/· 2$/);
      await p.locator('#repeatDialog .actions:visible button').nth(1).click();
      await p.check('#repeatSkipClosed');await preview();
      await click('#repeatExcluded summary');
      assert.deepEqual(await dates('#repeatExcluded'),['2028-02-02','2028-02-06']);
      assert.deepEqual(await dates('#repeatPlanned'),expected);
      await fits();await audit(p,name+' excluded dates');
      await click('#repeatCancel');await detached();assert.deepEqual(await saved(),initial);
      assert.equal(await p.inputValue('#scheduleText'),phrase);
      await draft('Every Sunday Audit. Skip closed days.');await preview();
      assert.equal(await p.locator('#repeatApprove').count(),0);
      assert.equal((await dates('#repeatExcluded')).length,2);
      await click('#repeatCancel');await detached();
      const other=await ctx.newPage();await other.goto(origin+'/');await p.bringToFront();
      await other.evaluate(k=>new Promise(ready=>{
        navigator.locks.request(k,()=>new Promise(release=>{window.release=release;ready()}));
      }),key);
      await draft(phrase);await preview();await click('#repeatApprove');await click('#repeatCancel');await detached();
      await other.evaluate(()=>window.release());await p.evaluate(k=>navigator.locks.request(k,()=>{}),key);
      assert.deepEqual(await saved(),initial);
      await draft(phrase);await preview();
      const changed={...initial,revision:3,workCalendar:{week:[1,2,3,4,5,6],closed:[]}};
      await other.evaluate(([k,s])=>localStorage.setItem(k,JSON.stringify(s)),[key,changed]);
      await click('#repeatApprove');await p.waitForSelector('#repeatError:not(:empty)');
      assert.deepEqual(await saved(),changed);
      await preview();assert.equal((await dates('#repeatPlanned')).length,6);
      await click('#repeatApprove');await detached();await other.close();await p.reload();
      const result=await saved();
      assert.equal(result.tasks.length,6);assert.equal(result.reminders.length,6);
      assert.equal(result.workHistory.length,6);assert.deepEqual(result.workCalendar,changed.workCalendar);
      assert.deepEqual(await saved(main),blank);
      await draft(phrase);await preview();assert.equal(await p.locator('#repeatApprove').count(),0);
      await click('#repeatCancel');await detached();assert.deepEqual(await saved(),result);
      await click('#openRepeat');assert.equal(await p.isChecked('#repeatSkipClosed'),false);
      await p.keyboard.press('Escape');await detached();
      await ctx.setOffline(true);
      await p.goto(pathToFileURL(file).href+(lang==='en'?'#en-workdays':''));
      await p.waitForSelector('#scheduleText');await click('#scheduleDraft');
      assert.ok(await p.isChecked('#repeatSkipClosed'));await preview();
      assert.deepEqual(await dates('#repeatPlanned'),expected);await fits();
      await click('#repeatApprove');await detached();
      assert.equal(await p.locator('article').count(),11);
      await p.reload();await p.waitForSelector('#scheduleText');assert.equal(await p.locator('article').count(),6);
      assert.deepEqual(errors,[]);
      console.log('PASS Chrome · '+name+' · include, skip, all closed, lock, stale calendar, retry, replay, scope, offline');
    }finally{await ctx.close()}
  }
}
