// Use disposable spaces, a fixed local wall clock and the real approval flow.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {buildCapacity,buildTimes} from './build-pilot.mjs';
import {audit} from './keyboard.mjs';

export async function checkReminderTimes(browser,origin,folder){
  const file=join(folder,'times.html');
  await writeFile(file,await buildCapacity());
  const reviewFile=join(folder,'review-times.html');
  await writeFile(reviewFile,await buildTimes());
  for(const [width,lang] of [[360,'tr'],[1280,'en']]){
    const name='reminder times · '+width+'px · '+lang,errors=[];
    const ctx=await browser.newContext({viewport:{width,height:840},timezoneId:'Europe/Istanbul',reducedMotion:'reduce'});
    ctx.setDefaultTimeout(8500);
    ctx.on('page',p=>p.on('pageerror',e=>errors.push(e.message)));
    ctx.on('request',r=>{
      if(r.method()!=='GET'||(!r.url().startsWith('file:')&&new URL(r.url()).origin!==origin))errors.push('unexpected request');
    });
    const p=await ctx.newPage(),click=s=>p.click(s);
    const base='jarvis.community.v1.',id='cb376a7c-94b1-45b8-91e9-af5f021c501f';
    const key=base+'space.'+id+'.Studio.tasks';
    const first='2028-02-28',second='2028-02-29',last='2028-03-01';
    const at=(date,time)=>Date.parse(date+'T'+time+':00+03:00');
    const initial={revision:2,nextId:4,tasks:[],workHistory:[],reminders:
      [at(first,'10:00')+1000,at(second,'10:00')+59999,at(second,'10:15')].map((at,i)=>({id:i+1,title:'Busy '+i,at}))};
    const saved=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
    const phrase=lang==='tr'?'Her gün saat 10:00 Proje kontrolü':'Every day at 10:00 Project check';
    const row=day=>'#repeatPlanned [data-due="'+day+'"]';
    const times=day=>p.locator(row(day)+' .time-choice').allTextContents();
    const closed=()=>p.waitForSelector('#repeatDialog',{state:'detached'});
    const preview=async()=>{await click('#scheduleDraft');await click('#repeatPreview');await p.waitForSelector('#repeatImpact')};
    const fits=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&
      [...document.querySelectorAll('dialog[open],.time-options,.time-changes')].every(d=>d.scrollWidth<=d.clientWidth+1)),name+' overflow');
    const comparisons=()=>p.locator('#repeatTimeChanges strong').allTextContents();
    try{
      await p.clock.setFixedTime(new Date('2028-02-28T06:00:00Z'));
      await p.goto(origin+'/');
      await p.evaluate(({base,id,key,initial,lang})=>{
        localStorage.setItem(key,JSON.stringify(initial));localStorage.setItem('jarvis.community.lang',lang);
        sessionStorage.setItem(base+'context','work:editor:'+id);
      },{base,id,key,initial,lang});
      await p.goto(origin+'/work.html');await p.fill('#scheduleText',phrase);await preview();
      assert.deepEqual(await times(first),['10:15','09:45','10:30']);
      assert.deepEqual(await times(second),['09:45','10:30','09:30']);
      assert.deepEqual(await times(last),[]);
      await fits();await audit(p,name+' choices');
      await p.focus(row(second)+' .time-choice');await p.keyboard.press('Enter');
      assert.equal(await p.getAttribute(':focus','data-due'),second);
      assert.equal(await p.textContent(row(second)+' .impact-time'),'10:00 → 09:45');
      await p.selectOption('#repeatLimit','4');
      assert.equal(await p.textContent('#repeatCollisions'),'1');
      await click(row(first)+' .time-choice');
      assert.equal(await p.textContent('#repeatCollisions'),'0');
      assert.equal(await p.locator('.time-reset').count(),2);
      await fits();await audit(p,name+' adjusted');
      assert.deepEqual(await comparisons(),['10:00 → 10:15','10:00 → 09:45']);
      assert.ok(await p.isHidden('#repeatRemaining'));
      await click('#repeatReviewTimes');
      assert.equal(await p.getAttribute(':focus','id'),'repeatTimeNotice');
      await p.keyboard.press('Tab');await p.keyboard.press('Enter');
      assert.equal(await p.getAttribute(':focus','data-due'),first);
      await click(row(first)+' .time-reset');assert.equal(await p.textContent('#repeatCollisions'),'1');
      assert.deepEqual(await saved(),initial);
      await p.locator('#repeatDialog .actions:visible button').nth(1).click();await click('#repeatPreview');
      assert.equal(await p.textContent('#repeatCollisions'),'2');
      assert.equal(await p.locator('.time-reset').count(),0);
      await click(row(first)+' .time-choice');await click('#repeatCancel');await closed();
      assert.deepEqual(await saved(),initial);
      await preview();await click('#repeatSuggest');await click('#repeatRestoreTimes');
      assert.equal(await p.getAttribute(':focus','id'),'repeatSuggest');
      assert.deepEqual(await comparisons(),[]);assert.equal(await p.textContent('#repeatCollisions'),'2');
      await p.keyboard.press('Enter');assert.equal(await p.getAttribute(':focus','id'),'repeatTimeNotice');
      assert.deepEqual(await comparisons(),['10:00 → 10:15','10:00 → 09:45']);
      await p.keyboard.press('Escape');await closed();assert.deepEqual(await saved(),initial);
      const other=await ctx.newPage();await other.goto(origin+'/');await p.bringToFront();
      await other.evaluate(k=>new Promise(ready=>{
        navigator.locks.request(k,()=>new Promise(release=>{window.unlock=release;ready()}));
      }),key);
      await preview();await click(row(first)+' .time-choice');await click('#repeatApprove');
      assert.ok(await p.isDisabled('.time-reset'));assert.ok(await p.isDisabled('.time-choice'));
      assert.ok(await p.isDisabled('#repeatSuggest'));assert.ok(await p.isDisabled('#repeatReviewTimes'));
      await click('#repeatCancel');await closed();
      await other.evaluate(()=>window.unlock());await p.evaluate(k=>navigator.locks.request(k,()=>{}),key);
      assert.deepEqual(await saved(),initial);
      await preview();await click(row(first)+' .time-choice');
      await click('#repeatSuggest');
      assert.equal(await p.textContent('#repeatCollisions'),'0');
      const changed={...initial,revision:3,nextId:5,reminders:[...initial.reminders,{id:4,title:'Other',at:at(first,'10:15')}]};
      await other.evaluate(([k,s])=>localStorage.setItem(k,JSON.stringify(s)),[key,changed]);
      await click('#repeatApprove');await p.waitForSelector('#repeatError:not(:empty)');
      assert.deepEqual(await saved(),changed);await other.close();await click('#repeatPreview');
      assert.deepEqual(await times(first),['09:45','10:30','09:30']);
      await click(row(first)+' .time-choice');await click(row(second)+' .time-choice');
      await click('#repeatRestoreTimes');await click('#repeatSuggest');
      await click('#repeatApprove');await closed();await p.reload();
      const result=await saved();
      assert.deepEqual(result.reminders.slice(0,4),changed.reminders);
      assert.equal(result.tasks.length,7);assert.equal(result.reminders.length,11);
      assert.deepEqual(result.reminders.slice(4,7).map(r=>r.at),[at(first,'09:45'),at(second,'09:45'),at(last,'10:00')]);
      assert.ok(await p.evaluate(b=>!localStorage.getItem(b+'work.tasks'),base));
      await click('#openBatch');await p.check('#batchAlarms');await click('#batchPreview');await click('#batchConfirm');
      await p.waitForSelector('#batchDialog',{state:'detached'});
      assert.deepEqual((await saved()).reminders,changed.reminders);assert.deepEqual((await saved()).tasks,[]);
      await ctx.setOffline(true);await p.goto(pathToFileURL(file).href+(lang==='en'?'#en-capacity':''));
      await preview();await click('.time-choice');await fits();
      assert.equal(await p.textContent('#repeatCollisions'),'0');assert.equal(await p.textContent('#repeatOver'),'1');
      await click('#repeatApprove');await closed();assert.equal(await p.locator('article').count(),16);
      await p.reload();await p.waitForSelector('#scheduleText');assert.equal(await p.locator('article').count(),9);
      await p.goto(pathToFileURL(reviewFile).href+(lang==='en'?'#en-times':''));
      await preview();
      assert.equal(await p.textContent('#repeatCollisions'),'4');
      assert.match(await p.textContent('#repeatSuggest'),/· 3$/);
      await click('#repeatSuggest');await fits();
      assert.equal(await p.textContent('#repeatCollisions'),'1');
      assert.match(await p.innerText('#repeatRemaining'),/· 1/);
      assert.deepEqual(await comparisons(),['10:00 → 10:15','10:00 → 09:45','10:00 → 10:30']);
      await click('.impact-jump');assert.equal(await p.getAttribute(':focus','data-due'),'2028-03-03');
      await click('#repeatRestoreTimes');
      await p.locator(row(second)+' .time-choice').nth(1).click();
      await click('#repeatSuggest');await p.selectOption('#repeatLimit','4');
      assert.deepEqual(await comparisons(),['10:00 → 09:45','10:00 → 09:45','10:00 → 10:30']);
      await click(row(second)+' .time-reset');assert.equal(await p.textContent('#repeatCollisions'),'2');
      assert.deepEqual(await comparisons(),['10:00 → 09:45','10:00 → 10:30']);
      await click('#repeatCancel');await closed();assert.equal(await p.locator('article').count(),6);
      await preview();await click('#repeatSuggest');await click('#repeatApprove');await closed();
      assert.equal(await p.locator('article').count(),13);
      await p.reload();await p.waitForSelector('#scheduleText');assert.equal(await p.locator('article').count(),6);
      console.log('PASS Chrome · time review · '+width+'px · '+lang+' · fill, preserve, compare, navigate, reset, unresolved, cancel, approve');
      assert.deepEqual(errors,[]);
      console.log('PASS Chrome · '+name+' · choice, restore, keyboard, edit, lock, stale, save, reload, undo, offline');
    }finally{await ctx.close()}
  }
}
