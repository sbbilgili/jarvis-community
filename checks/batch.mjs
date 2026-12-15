// Synthetic data in isolated browser contexts. No production storage or notification provider.
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {writeFile} from 'node:fs/promises';
import {buildBatch} from './build-pilot.mjs';
import {audit} from './keyboard.mjs';

export async function checkBatch(browser,origin,folder){
  const file=join(folder,'plans.html');
  await writeFile(file,await buildBatch());
  for(const [width,lang] of [[360,'tr'],[1280,'en']]){
    const ctx=await browser.newContext({viewport:{width,height:860},timezoneId:'Europe/Istanbul'});
    const name='batch · '+width+'px · '+lang,errors=[];
    ctx.setDefaultTimeout(8500);
    ctx.on('page',p=>p.on('pageerror',e=>errors.push(e.message)));
    ctx.on('request',r=>{
      if(r.method()!=='GET'||(!r.url().startsWith('file:')&&new URL(r.url()).origin!==origin))errors.push('unexpected request');
    });
    const p=await ctx.newPage(),click=s=>p.click(s);
    const base='jarvis.community.v1.',id='cb376a7c-94b1-45b8-91e9-af5f021c501f';
    const key=base+'space.'+id+'.Studio.tasks';
    const saved=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
    const fits=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&
      [...document.querySelectorAll('dialog[open]')].every(d=>d.scrollWidth<=d.clientWidth+1)),name+' overflow');
    const closed=()=>p.waitForSelector('#batchDialog',{state:'detached'});
    async function add(title){
      await click('#openRepeat');await p.fill('#repeatTitle',title);
      await p.selectOption('#repeatFrequency','daily');await p.fill('#repeatEnd','2028-02-01');
      await p.fill('#repeatTime','11:30');await click('#repeatPreview');await click('#repeatApprove');
      await p.waitForSelector('#repeatDialog',{state:'detached'});
    }
    try{
      await p.clock.setFixedTime(new Date('2028-01-30T06:00:00Z'));
      await p.goto(origin+'/');
      await p.evaluate(({base,id,key,lang})=>{
        localStorage.setItem(key,JSON.stringify({revision:0,nextId:1,tasks:[],reminders:[]}));
        localStorage.setItem('jarvis.community.lang',lang);
        sessionStorage.setItem(base+'context','work:editor:'+id);
      },{base,id,key,lang});
      await p.goto(origin+'/work.html');await add('Test <em>draft</em>');
      const immediate=await saved();
      assert.equal(immediate.workBatches,undefined);assert.equal(immediate.tasks.length,3);
      await click('#openBatch');assert.equal(await p.locator('.batch-list input:checked').count(),3);
      await click('#batchPreview');await click('#batchConfirm');await closed();
      assert.equal((await saved()).tasks.length,0);
      assert.deepEqual((await saved()).reminders,immediate.reminders);
      await click('#openHistory');await click('#historyToggle');await click('#historyApprove');
      await p.waitForSelector('#historyDialog',{state:'hidden'});
      // New title avoids the surviving independent reminders.
      await add('Plan <em>safe</em>');
      await p.reload();const s=await saved();
      assert.equal(s.workBatches.length,1);assert.equal(s.reminders.length,6);
      await click('#openBatch');await fits();await audit(p,name+' select');
      assert.equal(await p.locator('#batchDialog em').count(),0);
      await click('#batchAll');assert.ok(await p.isDisabled('#batchPreview'));
      await click('#batchAll');await click('#batchTask'+s.tasks[1].id);
      assert.ok(!await p.isChecked('#batchAlarms'));
      await click('#batchAlarms');await click('#batchPreview');
      assert.equal(await p.locator('.batch-review li').count(),2);
      assert.equal(await p.getAttribute(':focus','id'),'batchCancel');
      await fits();await audit(p,name+' review');
      await click('#batchCancel');await closed();assert.deepEqual(await saved(),s);
      await click('#openBatch');await click('#batchPreview');
      const other=await ctx.newPage();await other.goto(origin+'/work.html');await p.bringToFront();
      const newer={...s,revision:s.revision+1};
      await other.evaluate(([k,v])=>localStorage.setItem(k,JSON.stringify(v)),[key,newer]);
      await click('#batchConfirm');await p.waitForSelector('#batchError:not(:empty)');
      assert.deepEqual(await saved(),newer);
      await p.keyboard.press('Escape');await closed();
      // A cancelled approval must not survive a queued writer lock.
      await other.evaluate(k=>new Promise(ready=>{
        navigator.locks.request(k,()=>new Promise(release=>{window.release=release;ready()}));
      }),key);
      await click('#openBatch');await click('#batchPreview');await click('#batchConfirm');
      await click('#batchCancel');await closed();
      await other.evaluate(()=>window.release());
      await p.evaluate(k=>navigator.locks.request(k,()=>{}),key);
      assert.deepEqual(await saved(),newer);
      await click('#openBatch');await click('#batchTask'+s.tasks[1].id);
      await click('#batchAlarms');await click('#batchPreview');await click('#batchConfirm');await closed();
      const out=await saved();
      assert.deepEqual(out.tasks,[s.tasks[1]]);assert.equal(out.nextId,s.nextId);
      assert.deepEqual(out.reminders,[...immediate.reminders,s.reminders[4]]);
      assert.ok(await p.evaluate(b=>!localStorage.getItem(b+'tasks')&&!localStorage.getItem(b+'work.tasks'),base));
      await p.reload();await click('#openBatch');
      assert.equal(await p.locator('.batch-list input:checked').count(),1);
      await click('#batchPreview');
      await p.evaluate(()=>{Storage.prototype.setItem=()=>{throw Error('quota')}});
      await click('#batchConfirm');await p.waitForSelector('#batchError:not(:empty)');
      assert.deepEqual(await saved(),out);
      await p.reload();
      await p.evaluate(v=>sessionStorage.setItem('jarvis.community.v1.context',v),'work:viewer:'+id);
      await p.reload();assert.ok(await p.isHidden('#openBatch'));
      await p.goto(pathToFileURL(file).href+(lang==='en'?'#en':''));
      await p.waitForSelector('#batchDialog');await fits();
      assert.equal(await p.locator('.batch-list input:disabled').count(),1);
      assert.equal(await p.locator('.batch-list input:checked').count(),3);
      await click('#batchPreview');await click('#batchConfirm');await closed();
      assert.equal(await p.locator('article').count(),7);
      await p.reload();await p.waitForSelector('#batchDialog');assert.equal(await p.locator('article').count(),10);
      assert.deepEqual(errors,[]);
      console.log('PASS Chrome · '+name+' · transient, selective, queued, conflict, quota, isolation, offline');
    }finally{await ctx.close()}
  }
}
