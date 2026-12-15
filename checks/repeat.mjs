// Synthetic data only. Exercise the same form and save path used by the live board.
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {writeFile} from 'node:fs/promises';
import {buildRepeat} from './build-pilot.mjs';
import {audit} from './keyboard.mjs';

export async function checkRepeat(browser,origin,folder){
  const file=join(folder,'repeat.html');
  await writeFile(file,await buildRepeat());
  for(const [width,lang] of [[360,'tr'],[1280,'en']]){
    const ctx=await browser.newContext({viewport:{width,height:840},timezoneId:'Europe/Istanbul'});
    const name='repeat · '+width+'px · '+lang,errors=[];
    ctx.setDefaultTimeout(8500);
    ctx.on('page',p=>p.on('pageerror',e=>errors.push(e.message)));
    ctx.on('request',r=>{
      if(r.method()!=='GET'||(!r.url().startsWith('file:')&&new URL(r.url()).origin!==origin))errors.push('unexpected request');
    });
    const p=await ctx.newPage(),click=s=>p.click(s);
    const id='cb376a7c-94b1-45b8-91e9-af5f021c501f',base='jarvis.community.v1.';
    const key=base+'space.'+id+'.Studio.tasks';
    const saved=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
    const fit=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&
      [...document.querySelectorAll('dialog[open]')].every(d=>d.scrollWidth<=d.clientWidth+1)),name+' overflow');
    async function preview(title){
      await click('#openRepeat');await p.fill('#repeatTitle',title);
      await p.selectOption('#repeatFrequency','monthly');
      await p.fill('#repeatStart','2028-01-31');await p.fill('#repeatEnd','2028-03-31');
      await p.fill('#repeatTime','11:30');await click('#repeatPreview');
      await p.waitForSelector('#repeatSummary');
    }
    const blank={revision:0,tasks:[],reminders:[],nextId:1};
    try{
      await p.clock.setFixedTime(new Date('2028-01-30T06:00:00Z'));
      await p.goto(origin+'/');
      await p.evaluate(({base,id,blank,key,lang})=>{
        localStorage.setItem(key,JSON.stringify(blank));
        localStorage.setItem('jarvis.community.lang',lang);
        sessionStorage.setItem(base+'context','work:editor:'+id);
      },{base,id,blank,key,lang});
      await p.goto(origin+'/work.html');await click('#openRepeat');
      await fit();await audit(p,name+' form');
      await p.keyboard.press('Escape');await p.waitForSelector('#repeatDialog',{state:'detached'});
      assert.deepEqual(await saved(),blank);
      await preview('Review <em>sample</em>');
      assert.equal(await p.locator('.repeat-list li').count(),3);
      assert.equal(await p.locator('#repeatDialog em').count(),0);
      assert.equal(await p.getAttribute(':focus','id'),'repeatSummary');
      await fit();await audit(p,name+' review');
      await click('#repeatCancel');assert.deepEqual(await saved(),blank);
      await preview('Review <em>sample</em>');await click('#repeatApprove');
      await p.waitForSelector('#repeatDialog',{state:'detached'});
      const s=await saved();
      assert.deepEqual(s.tasks.map(t=>t.work.due),['2028-01-31','2028-02-29','2028-03-31']);
      assert.equal(s.reminders.length,3);
      assert.equal(s.reminders[1].at,Date.parse('2028-02-29T08:30:00Z'));
      assert.ok(await p.evaluate(b=>!localStorage.getItem(b+'tasks')&&!localStorage.getItem(b+'work.tasks'),base));
      await p.reload();assert.equal(await p.locator('article').count(),3);
      await preview('Review <em>sample</em>');
      assert.equal(await p.locator('#repeatApprove').count(),0);await click('#repeatCancel');
      await preview('Stale');
      const other=await ctx.newPage();await other.goto(origin+'/work.html');await p.bringToFront();
      const changed={...s,revision:s.revision+1};
      await other.evaluate(([k,v])=>localStorage.setItem(k,JSON.stringify(v)),[key,changed]);
      await click('#repeatApprove');await p.waitForSelector('#repeatError:not(:empty)');
      assert.deepEqual(await saved(),changed);
      await p.keyboard.press('Escape');await p.waitForSelector('#repeatDialog',{state:'detached'});
      // Hold the Work writer in a different tab. Closing the review while
      // waiting for its turn must retire the approval, even if a new dialog opens.
      await other.evaluate(k=>new Promise(ready=>{
        navigator.locks.request(k,()=>new Promise(release=>{window.unlock=release;ready()}));
      }),key);
      await preview('Queued');await click('#repeatApprove');
      await p.keyboard.press('Escape');await p.waitForSelector('#repeatDialog',{state:'detached'});
      await click('#openRepeat');
      await other.evaluate(()=>window.unlock());
      await p.evaluate(k=>navigator.locks.request(k,()=>{}),key);
      assert.deepEqual(await saved(),changed);
      await p.keyboard.press('Escape');await p.waitForSelector('#repeatDialog',{state:'detached'});
      await preview('Quota');
      await p.evaluate(()=>{Storage.prototype.setItem=()=>{throw Error('full')}});
      await click('#repeatApprove');await p.waitForSelector('#repeatError:not(:empty)');
      assert.deepEqual(await saved(),changed);
      await p.goto(origin+'/');await p.waitForSelector('#reminders .row');
      assert.equal(await p.locator('#reminders .row').count(),3);
      await p.evaluate(value=>sessionStorage.setItem('jarvis.community.v1.context',value),'work:viewer:'+id);
      await p.goto(origin+'/work.html');await p.waitForSelector('article');assert.ok(await p.isHidden('#openRepeat'));
      await p.goto(pathToFileURL(file).href+(lang==='en'?'#en':''));
      await p.waitForSelector('#repeatTitle');await fit();
      await click('#repeatPreview');assert.equal(await p.locator('.repeat-list li').count(),4);
      await click('#repeatApprove');await p.waitForSelector('#repeatDialog',{state:'detached'});
      assert.equal(await p.locator('article').count(),10);
      await p.reload();await p.waitForSelector('#repeatTitle');
      assert.equal(await p.locator('article').count(),6);
      assert.deepEqual(errors,[]);console.log('PASS Chrome · '+name+' · review, scope, stale, quota, offline');
    }finally{await ctx.close()}
  }
}
