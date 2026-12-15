// Exercise both the local writer and the portable, in-memory Workload view.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {buildWorkload} from './build-pilot.mjs';
import {audit} from './keyboard.mjs';

export async function checkWorkload(browser,origin,folder){
  const file=join(folder,'workload.html');
  await writeFile(file,await buildWorkload());
  for(const [width,lang] of [[360,'tr'],[1280,'en']]){
    const name='workload · '+width+'px · '+lang,errors=[];
    const ctx=await browser.newContext({viewport:{width,height:840},reducedMotion:'reduce'});
    ctx.setDefaultTimeout(8500);
    ctx.on('page',p=>p.on('pageerror',e=>errors.push(e.message)));
    ctx.on('request',r=>{
      if(r.method()!=='GET'||(!r.url().startsWith('file:')&&new URL(r.url()).origin!==origin))errors.push('unexpected request');
    });
    const p=await ctx.newPage(),click=s=>p.click(s);
    const base='jarvis.community.v1.',id='cb376a7c-94b1-45b8-91e9-af5f021c501f';
    const key=base+'work.tasks',otherKey=base+'space.'+id+'.Studio.tasks';
    const initial={revision:2,nextId:4,tasks:[
      {id:1,title:'<b>Menu</b>',done:false,work:{project:'Site',started:true,due:'2001-01-01'}},
      {id:2,title:'Review',done:false},{id:3,title:'Complete',done:true}],
      workHistory:[],workNotes:[{id:1,text:'Private note',priority:'high',requires:2}],reminders:[]};
    const separate={revision:0,nextId:2,tasks:[{id:1,title:'Separate record',done:false}],reminders:[]};
    const saved=(k=key)=>p.evaluate(name=>JSON.parse(localStorage.getItem(name)),k);
    const fits=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&
      [...document.querySelectorAll('dialog[open]')].every(d=>d.scrollWidth<=d.clientWidth+1)),name+' overflow');
    const closed=()=>p.waitForSelector('#loadEditor',{state:'hidden'});
    const filter=group=>click('[data-load="'+group+'"]');
    const count=async group=>Number(await p.textContent('[data-load="'+group+'"] strong'));
    const review=async task=>{
      await click('.load-row[data-task="'+task+'"] .load-change');
      await p.locator('#loadEditor .load-nav button').last().click();
      await click('#loadPreview');await p.waitForSelector('#loadConfirm');
    };
    try{
      await p.goto(origin+'/');
      await p.evaluate(({base,key,otherKey,initial,separate,lang})=>{
        localStorage.setItem(key,JSON.stringify(initial));
        localStorage.setItem(otherKey,JSON.stringify(separate));
        localStorage.setItem('jarvis.community.lang',lang);
        sessionStorage.setItem(base+'context','work:editor');
      },{base,key,otherKey,initial,separate,lang});
      await p.goto(origin+'/work.html');await click('#openWorkload');
      await p.waitForSelector('#loadProject');
      assert.equal(await count('week'),0);assert.equal(await count('late'),1);
      assert.equal(await count('waiting'),1);assert.equal(await count('undated'),1);
      await p.selectOption('#loadProject',':site');await filter('waiting');
      assert.equal(await count('undated'),0);
      assert.match(await p.textContent('.load-row'),/Review/);
      assert.doesNotMatch(await p.textContent('#workload'),/Private note|Separate record/);
      assert.equal(await p.locator('.load-row b').count(),0);
      await fits();await audit(p,name+' overview');
      await click('.load-change');await click('#loadSuggest');await fits();
      assert.equal(await p.locator('.date-option').count(),0);
      assert.match(await p.textContent('#loadOptions .load-dependency'),/Tarihi olmayan|undated/);
      await click('#loadEditor .load-cancel');await closed();assert.deepEqual(await saved(),initial);
      await review(1);await fits();await audit(p,name+' preview');
      assert.ok(await p.evaluate(()=>document.activeElement.matches('.load-cancel')));
      await p.keyboard.press('Enter');await closed();assert.deepEqual(await saved(),initial);
      const other=await ctx.newPage();await other.goto(origin+'/work.html');await p.bringToFront();
      await other.evaluate(k=>new Promise(ready=>{
        navigator.locks.request(k,()=>new Promise(release=>{window.release=release;ready()}));
      }),key);
      await review(1);await click('#loadConfirm');await click('#loadEditor .load-cancel');
      await other.evaluate(()=>window.release());
      await p.evaluate(k=>navigator.locks.request(k,()=>{}),key);
      assert.deepEqual(await saved(),initial);
      await review(1);
      await other.evaluate(([k,s])=>localStorage.setItem(k,JSON.stringify({...s,revision:s.revision+1})),[key,initial]);
      await closed();await other.close();
      const latest=await saved();assert.deepEqual(latest,{...initial,revision:3});
      await review(1);await p.evaluate(()=>{Storage.prototype.setItem=()=>{throw Error('quota')}});
      await click('#loadConfirm');await p.waitForSelector('#loadEditor .warning:not(:empty)');
      assert.deepEqual(await saved(),latest);
      await p.reload();await filter('late');await review(1);
      await click('#loadConfirm');await closed();await p.reload();
      const moved=await saved();
      assert.equal(moved.revision,4);assert.equal(moved.workHistory.length,1);
      assert.equal(moved.tasks[0].work.started,true);assert.deepEqual(moved.workNotes,initial.workNotes);
      assert.equal(await count('week'),1);assert.equal(await count('late'),0);
      await filter('undated');await review(2);await p.keyboard.press('Escape');await closed();
      assert.deepEqual(await saved(),moved);
      await p.evaluate(v=>sessionStorage.setItem('jarvis.community.v1.context',v),'work:viewer:'+id);
      await p.reload();await filter('undated');
      assert.match(await p.textContent('.load-rows'),/Separate record/);
      assert.equal(await p.locator('.load-change').count(),0);
      assert.deepEqual(await saved(otherKey),separate);assert.deepEqual(await saved(),moved);
      await p.evaluate(v=>sessionStorage.setItem('jarvis.community.v1.context',v),'work:editor:'+id);
      await p.reload();await filter('undated');
      await click('.load-change');await click('#loadSuggest');await fits();
      await audit(p,name+' undated suggestions');
      assert.equal(await p.locator('.date-option').count(),3);
      assert.equal(await p.inputValue('#loadDate'),'');
      assert.deepEqual(await saved(otherKey),separate);
      await p.check('#loadWeekdays');
      const dates=await p.locator('.date-option').evaluateAll(nodes=>nodes.map(n=>n.dataset.date));
      assert.equal(dates.length,3);
      assert.ok(dates.every(d=>![0,6].includes(new Date(d+'T00:00:00Z').getUTCDay())));
      await p.locator('.date-option').first().focus();await p.keyboard.press('Enter');
      await p.waitForSelector('#loadConfirm');assert.deepEqual(await saved(otherKey),separate);
      assert.ok(await p.evaluate(()=>document.activeElement.matches('.load-cancel')));
      await p.keyboard.press('Enter');await closed();assert.deepEqual(await saved(otherKey),separate);
      await click('.load-change');await click('#loadSuggest');await p.check('#loadWeekdays');
      await p.locator('.date-option').first().click();await click('#loadConfirm');await closed();
      await p.reload();await p.waitForSelector('.load-row');
      const dated=await saved(otherKey);
      assert.equal(dated.tasks[0].work.due,dates[0]);assert.equal(dated.revision,1);
      assert.equal(dated.workHistory,undefined);assert.deepEqual(await saved(),moved);
      await ctx.setOffline(true);
      await p.goto(pathToFileURL(file).href+(lang==='en'?'#en-workload':''));
      await p.waitForSelector('.load-day');
      assert.equal(await p.locator('.load-day').count(),7);
      assert.equal(await count('week'),6);assert.equal(await count('busy'),1);
      assert.equal(await count('waiting'),2);assert.equal(await count('undated'),1);
      await fits();await audit(p,name+' offline');
      await p.selectOption('#loadProject',lang==='tr'?':web sitesi':':website');
      await click('.load-row[data-task="8"] .load-change');await click('#loadSuggest');await fits();
      await audit(p,name+' filtered suggestions');
      assert.match(await p.textContent('.date-order'),/Yüksek|High/);
      const first=p.locator('.date-option').first();
      const expected=await p.evaluate(()=>JarvisCalendar.shift(JarvisWork.day(),2));
      assert.equal(await first.getAttribute('data-date'),expected);
      assert.match(await first.textContent(),/1 → 2/);
      await first.click();await p.waitForSelector('#loadConfirm');
      assert.match(await p.textContent('.load-compare'),/4 → 3/);
      await p.locator('#loadEditor .actions button').nth(1).click();
      assert.equal(await p.inputValue('#loadDate'),expected);
      assert.equal(await p.locator('.date-option').count(),3);
      await p.keyboard.press('Escape');await closed();
      await click('.load-row[data-task="4"] .load-change');await click('#loadSuggest');
      assert.equal(await p.locator('.date-option').count(),0);
      assert.match(await p.textContent('#loadOptions .load-dependency'),/ayrı bir gün yok|No separate day/);
      await p.keyboard.press('Escape');await closed();
      await p.selectOption('#loadProject','*');assert.equal(await count('busy'),1);
      console.log('PASS Chrome · date suggestions · '+width+'px · '+lang+' · bounds, weekday filter, preview, cancel, save, reload, offline');
      await click('#loadNext');assert.equal(await count('week'),0);
      await click('#loadPrev');await p.selectOption('#loadLimit','4');
      assert.equal(await count('busy'),0);await p.selectOption('#loadLimit','3');
      await filter('busy');assert.equal(await p.locator('.load-row').count(),4);
      await click('.load-day[aria-current=date]');await review(8);
      assert.match(await p.textContent('.load-compare'),/4 → 3/);
      await click('#loadConfirm');await closed();assert.equal(await count('busy'),0);
      assert.equal(await p.locator('.load-row').count(),3);assert.equal(await count('week'),6);
      await click('#loadBack');await click('#openWorkload');await p.reload();
      await p.waitForSelector('.load-day');assert.equal(await count('busy'),1);
      assert.deepEqual(errors,[]);
      console.log('PASS Chrome · '+name+' · project, threshold, review, cancel, lock, stale tab, quota, reload, viewer, offline');
    }finally{await ctx.close()}
  }
}
