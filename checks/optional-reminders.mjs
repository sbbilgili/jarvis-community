// Exercise the normal writer and the offline example with synthetic reminders.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {buildTimes} from './build-pilot.mjs';
import {audit} from './keyboard.mjs';

export async function checkOptionalReminders(browser,origin,folder){
  const file=join(folder,'optional-reminders.html');
  await writeFile(file,await buildTimes());
  for(const [width,lang] of [[360,'tr'],[1280,'en']]){
    const name='optional reminders · '+width+'px · '+lang,errors=[];
    const ctx=await browser.newContext({viewport:{width,height:840},timezoneId:'Europe/Istanbul',reducedMotion:'reduce'});
    ctx.setDefaultTimeout(8500);
    ctx.on('page',p=>p.on('pageerror',e=>errors.push(e.message)));
    ctx.on('request',r=>{
      if(r.method()!=='GET'||(!r.url().startsWith('file:')&&new URL(r.url()).origin!==origin))errors.push('unexpected request');
    });
    const p=await ctx.newPage(),click=s=>p.click(s);
    const base='jarvis.community.v1.',id='cb376a7c-94b1-45b8-91e9-af5f021c501f';
    const key=base+'space.'+id+'.Studio.tasks';
    const first='2028-02-28',second='2028-02-29',third='2028-03-01';
    const at=(day,time)=>Date.parse(day+'T'+time+':00+03:00');
    const initial={revision:2,nextId:3,tasks:[],workHistory:[],reminders:
      [first,second].map((day,i)=>({id:i+1,title:'Busy '+i,at:at(day,'10:00')+59999}))};
    const saved=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
    const phrase=lang==='tr'?'Her gün saat 10:00 Proje kontrolü':'Every day at 10:00 Project check';
    const row=day=>'#repeatPlanned [data-due="'+day+'"]';
    const toggle=day=>row(day)+' .reminder-toggle';
    const taskOnly=lang==='tr'?'Yalnızca görev':'Task only';
    const closed=()=>p.waitForSelector('#repeatDialog',{state:'detached'});
    const preview=async()=>{await click('#scheduleDraft');await click('#repeatPreview');await p.waitForSelector('#repeatImpact')};
    const summary=(tasks,n)=>lang==='tr'?tasks+' yeni görev · '+n+' hatırlatıcı':'New tasks: '+tasks+' · Reminders: '+n;
    const fits=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&
      [...document.querySelectorAll('dialog[open],.reminder-toggle,.time-changes')].every(d=>d.scrollWidth<=d.clientWidth+1)),name+' overflow');
    try{
      await p.clock.setFixedTime(new Date('2028-02-28T06:00:00Z'));
      await p.goto(origin+'/');
      await p.evaluate(({base,id,key,initial,lang})=>{
        localStorage.setItem(key,JSON.stringify(initial));localStorage.setItem('jarvis.community.lang',lang);
        sessionStorage.setItem(base+'context','work:editor:'+id);
      },{base,id,key,initial,lang});
      await p.goto(origin+'/work.html');await p.fill('#scheduleText',phrase);await preview();
      assert.equal(await p.textContent('#repeatSummary'),summary(7,7));
      await p.focus(toggle(second));await p.keyboard.press('Enter');
      assert.equal(await p.getAttribute(':focus','data-due'),second);
      assert.equal(await p.textContent(row(second)+' .impact-time'),taskOnly);
      assert.equal(await p.textContent('#repeatSummary'),summary(7,6));
      assert.equal(await p.textContent('#repeatCollisions'),'1');
      await click('#repeatSuggest');await p.selectOption('#repeatLimit','4');
      assert.deepEqual(await p.locator('#repeatTimeChanges strong').allTextContents(),['10:00 → 10:15',taskOnly]);
      await click(toggle(first));assert.match(await p.textContent(toggle(first)),/10:15/);
      await click(toggle(first));assert.equal(await p.textContent(row(first)+' .impact-time'),'10:00 → 10:15');
      await fits();await audit(p,name+' mixed review');
      assert.deepEqual(await saved(),initial);
      await p.locator('#repeatDialog .actions:visible button').nth(1).click();await click('#repeatPreview');
      assert.equal(await p.textContent('#repeatSummary'),summary(7,7));
      await click(toggle(second));await p.keyboard.press('Escape');await closed();
      assert.deepEqual(await saved(),initial);
      // Closing the review must retire the approval even if a writer is waiting.
      const other=await ctx.newPage();await other.goto(origin+'/');await p.bringToFront();
      await other.evaluate(k=>new Promise(ready=>{
        navigator.locks.request(k,()=>new Promise(release=>{window.unlock=release;ready()}));
      }),key);
      await preview();await click(toggle(second));await click('#repeatApprove');
      assert.ok(await p.isDisabled(toggle(second)));await click('#repeatCancel');await closed();
      await other.evaluate(()=>window.unlock());await p.evaluate(k=>navigator.locks.request(k,()=>{}),key);
      assert.deepEqual(await saved(),initial);
      await preview();await click(toggle(second));
      const changed={...initial,revision:3,nextId:4,reminders:[...initial.reminders,{id:3,title:'Other',at:at(first,'10:15')}]};
      await other.evaluate(([k,s])=>localStorage.setItem(k,JSON.stringify(s)),[key,changed]);
      await click('#repeatApprove');await p.waitForSelector('#repeatError:not(:empty)');
      assert.deepEqual(await saved(),changed);await other.close();
      await click('#repeatPreview');await click(toggle(second));await click('#repeatSuggest');await click('#repeatApprove');await closed();
      assert.ok((await p.textContent('#workTasks > .notice')).includes(summary(7,6)));
      await p.reload();const result=await saved();
      assert.equal(result.tasks.length,7);assert.equal(result.tasks[1].work.due,second);
      assert.deepEqual(result.reminders.slice(0,3),changed.reminders);assert.equal(result.reminders.length,9);
      assert.deepEqual(result.workBatches[0].times.slice(0,3),[at(first,'09:45'),null,at(third,'10:00')]);
      assert.ok(await p.evaluate(b=>!localStorage.getItem(b+'work.tasks'),base));
      await click('#openBatch');await p.check('#batchAlarms');await click('#batchPreview');await click('#batchConfirm');
      await p.waitForSelector('#batchDialog',{state:'detached'});
      assert.deepEqual((await saved()).reminders,changed.reminders);assert.deepEqual((await saved()).tasks,[]);
      await p.fill('#scheduleText',lang==='tr'?'Yarın saat 10:00 Prova':'Tomorrow at 10:00 Rehearsal');
      await preview();await click(toggle(second));
      assert.equal(await p.textContent('#repeatSummary'),summary(1,0));
      assert.ok(await p.isHidden('#repeatDelivery'));await click('#repeatApprove');await closed();
      assert.deepEqual((await saved()).reminders,changed.reminders);assert.equal((await saved()).tasks.length,1);
      await ctx.setOffline(true);await p.goto(pathToFileURL(file).href+(lang==='en'?'#en-times':''));
      await preview();await click('#repeatSuggest');await click('.impact-jump');
      const blocked='2028-03-03';
      assert.equal(await p.getAttribute(':focus','data-due'),blocked);
      await click(toggle(blocked));await fits();
      assert.equal(await p.textContent('#repeatCollisions'),'0');assert.ok(await p.isHidden('#repeatRemaining'));
      assert.equal(await p.textContent('#repeatSummary'),summary(7,6));
      await click('#repeatReviewTimes');await p.locator('#repeatTimeChanges button').last().click();
      assert.equal(await p.getAttribute(':focus','data-due'),blocked);
      await click(toggle(blocked));assert.equal(await p.textContent('#repeatCollisions'),'1');
      await click(toggle(blocked));await click('#repeatApprove');await closed();
      assert.equal(await p.locator('article').count(),13);await p.reload();
      await p.waitForSelector('#scheduleText');assert.equal(await p.locator('article').count(),6);
      assert.deepEqual(errors,[]);
      console.log('PASS Chrome · '+name+' · skip, restore, edit, keyboard, cancel, lock, stale, save, reload, undo, one-off, offline');
    }finally{await ctx.close()}
  }
}
