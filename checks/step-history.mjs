// Disposable workspaces and an in-memory example. No user data or credentials.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {buildStepHistory} from './build-pilot.mjs';
import {audit} from './keyboard.mjs';

export async function checkStepHistory(browser,origin,folder){
  const file=join(folder,'undo-steps.html');
  await writeFile(file,await buildStepHistory());
  for(const [width,lang] of [[360,'tr'],[1280,'en']]){
    const name='step history · '+width+'px · '+lang,errors=[];
    const ctx=await browser.newContext({viewport:{width,height:840},reducedMotion:'reduce'});
    ctx.setDefaultTimeout(8500);
    ctx.on('page',p=>p.on('pageerror',e=>errors.push(e.message)));
    ctx.on('request',r=>{
      if(r.method()!=='GET'||(!r.url().startsWith('file:')&&new URL(r.url()).origin!==origin))errors.push('unexpected request');
    });
    const p=await ctx.newPage(),click=s=>p.click(s);
    const base='jarvis.community.v1.',id='cb376a7c-94b1-45b8-91e9-af5f021c501f';
    const key=base+'space.'+id+'.Studio.tasks',defaultKey=base+'work.tasks';
    const initial={revision:2,nextId:8,tasks:[{id:7,title:'Menu',done:false}],reminders:[],workHistory:[],
      workChecklists:[{id:7,items:[{title:'Private <em>step</em>',done:true},{title:'Keyboard',done:false}]}]};
    const saved=(k=key)=>p.evaluate(name=>JSON.parse(localStorage.getItem(name)),k);
    const fits=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&
      [...document.querySelectorAll('dialog[open]')].every(d=>d.scrollWidth<=d.clientWidth+1)),name+' overflow');
    const closed=()=>p.waitForSelector('#historyDialog',{state:'hidden'});
    const approve=async()=>{await click('#historyApprove');await closed()};
    const history=async()=>{await click('#openHistory');await click('#stepHistoryOpen')};
    const review=async()=>{await history();await click('.step-undo')};
    try{
      await p.goto(origin+'/');
      await p.evaluate(({base,id,key,defaultKey,initial,lang})=>{
        localStorage.setItem(key,JSON.stringify(initial));
        localStorage.setItem(defaultKey,JSON.stringify(initial));
        localStorage.setItem('jarvis.community.lang',lang);
        sessionStorage.setItem(base+'context','work:editor:'+id);
      },{base,id,key,defaultKey,initial,lang});
      await p.goto(origin+'/work.html');
      await click('#openHistory');await click('#stepHistoryToggle');
      await fits();await audit(p,name+' privacy');
      await p.keyboard.press('Enter');assert.deepEqual(await saved(),initial);
      await click('#stepHistoryToggle');await approve();
      assert.deepEqual((await saved()).workStepHistory,[]);
      await click('.checklist-link');
      await p.locator('.step-remove').first().click();await click('.step-remove');
      await click('#stepsPreview');await click('#stepsConfirm');
      await p.waitForSelector('#checklistDialog',{state:'detached'});
      const removed=await saved();
      assert.equal(removed.workChecklists,undefined);assert.equal(removed.workStepHistory.length,1);
      await p.reload();await history();await fits();await audit(p,name+' timeline');
      assert.doesNotMatch(await p.textContent('.step-timeline'),/Private/);
      await click('.step-undo');await fits();await audit(p,name+' restore');
      assert.equal(await p.locator('.steps-summary em').count(),0);
      assert.match(await p.textContent('.steps-review'),/Private <em>step/);
      assert.ok(await p.evaluate(()=>document.activeElement.matches('.history-cancel')));
      await p.keyboard.press('Enter');assert.deepEqual(await saved(),removed);
      await p.keyboard.press('Escape');await closed();

      const other=await ctx.newPage();await other.goto(origin+'/work.html');await p.bringToFront();
      await other.evaluate(k=>new Promise(ready=>{
        navigator.locks.request(k,()=>new Promise(release=>{window.release=release;ready()}));
      }),key);
      await review();await click('#historyApprove');await click('.history-cancel');
      await other.evaluate(()=>window.release());
      await p.evaluate(k=>navigator.locks.request(k,()=>{}),key);
      assert.deepEqual(await saved(),removed);
      await click('.step-undo');
      await other.evaluate(([k,s])=>localStorage.setItem(k,JSON.stringify({...s,revision:s.revision+1})),[key,removed]);
      await p.waitForSelector('#historyDialog .warning');assert.equal(await p.locator('#historyApprove').count(),0);
      await click('.history-close');await other.close();
      const latest=await saved();
      await review();await p.evaluate(()=>{Storage.prototype.setItem=()=>{throw Error('quota')}});
      await click('#historyApprove');await p.waitForSelector('#historyDialog .warning:not(:empty)');
      assert.deepEqual(await saved(),latest);
      await p.reload();await review();await approve();
      assert.equal(await p.textContent('.checklist-link strong'),'1 / 2');
      assert.deepEqual((await saved()).workStepHistory,[]);
      await click('.checklist-link');await p.locator('.step-check').last().check();
      await click('#stepsPreview');await click('#stepsConfirm');await p.waitForSelector('#checklistDialog',{state:'detached'});
      const checked=await saved();
      assert.equal(checked.workStepHistory.length,1);
      await p.evaluate(v=>sessionStorage.setItem('jarvis.community.v1.context',v),'work:viewer:'+id);
      await p.reload();await click('#openHistory');
      assert.equal(await p.locator('#stepHistoryOpen,#stepHistoryToggle,.step-undo').count(),0);
      assert.deepEqual(await saved(),checked);
      await p.evaluate(v=>sessionStorage.setItem('jarvis.community.v1.context',v),'work:editor:'+id);
      await p.reload();await click('#openHistory');await click('#stepHistoryToggle');await approve();
      const clean=await saved();
      assert.equal(clean.workStepHistory,undefined);assert.deepEqual(clean.workHistory,[]);
      assert.deepEqual(clean.workChecklists,checked.workChecklists);assert.deepEqual(await saved(defaultKey),initial);

      await ctx.setOffline(true);
      await p.goto(pathToFileURL(file).href+(lang==='en'?'#en':''));
      await p.waitForSelector('.step-undo');await fits();
      assert.equal(await p.locator('.step-timeline li').count(),2);
      assert.equal(await p.locator('.step-undo').count(),1);
      await click('.step-undo');await approve();
      assert.equal(await p.textContent('[data-id="1"] .checklist-link strong'),'2 / 3');
      await review();await fits();await audit(p,name+' two lists');await approve();
      assert.equal(await p.textContent('[data-id="1"] .checklist-link strong'),'1 / 3');
      await p.reload();await p.waitForSelector('.step-undo');
      assert.equal(await p.locator('.step-timeline li').count(),2);
      assert.deepEqual(errors,[]);
      console.log('PASS Chrome · '+name+' · opt-in, deletion, undo, cancel, lock, stale review, quota, viewer, erasure, offline');
    }finally{await ctx.close()}
  }
}
