// A disposable named Work space and the portable example use the same panel.
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {readFile,writeFile} from 'node:fs/promises';
import {buildSteps} from './build-pilot.mjs';
import {audit} from './keyboard.mjs';

export async function checkLists(browser,origin,folder){
  const file=join(folder,'steps.html');
  await writeFile(file,await buildSteps());
  for(const [width,lang] of [[360,'tr'],[1280,'en']]){
    const ctx=await browser.newContext({viewport:{width,height:860},reducedMotion:'reduce'});
    ctx.setDefaultTimeout(8500);
    const errors=[],name='checklists · '+width+'px · '+lang;
    ctx.on('page',p=>p.on('pageerror',e=>errors.push(e.message)));
    ctx.on('request',r=>{
      if(r.method()!=='GET'||(!r.url().startsWith('file:')&&new URL(r.url()).origin!==origin))errors.push('unexpected request');
    });
    const p=await ctx.newPage(),click=s=>p.click(s);
    const base='jarvis.community.v1.',id='cb376a7c-94b1-45b8-91e9-af5f021c501f';
    const key=base+'space.'+id+'.Studio.tasks';
    const initial={revision:0,nextId:9,tasks:[{id:8,title:'Draft',done:false}],reminders:[]};
    const text='Görüşme <em>test</em>',card='[data-id="8"] .checklist-link';
    const saved=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
    const fits=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&
      [...document.querySelectorAll('dialog[open]')].every(d=>d.scrollWidth<=d.clientWidth+1)),name+' overflow');
    const closed=()=>p.waitForSelector('#checklistDialog',{state:'detached'});
    const fields=p.locator('.step-title');
    const draft=async()=>{
      await click(card);await fields.first().fill(text);await fields.first().press('Enter');
      await fields.last().fill('Verify');await p.locator('.step-up').last().click();
      assert.equal(await fields.first().inputValue(),'Verify');
      await p.locator('.step-check').first().check();
      await click('#stepsPreview');
    };
    try{
      await p.goto(origin+'/');
      await p.evaluate(({base,key,id,lang,initial})=>{
        localStorage.setItem(key,JSON.stringify(initial));
        localStorage.setItem('jarvis.community.lang',lang);
        sessionStorage.setItem(base+'context','work:editor:'+id);
      },{base,key,id,lang,initial});
      await p.goto(origin+'/work.html');
      await click(card);await fields.first().fill('Verify');await click('#stepAdd');
      await fields.last().fill('Verify');await click('#stepsPreview');
      await p.waitForSelector('#stepsError:not(:empty)');await fits();
      await p.keyboard.press('Escape');await closed();
      await draft();await fits();await audit(p,name+' review');
      assert.equal(await p.getAttribute(':focus','id'),'stepsCancel');
      assert.equal(await p.locator('.steps-summary em').count(),0);
      await click('#stepsCancel');await closed();assert.deepEqual(await saved(),initial);
      const other=await ctx.newPage();await other.goto(origin+'/work.html');await p.bringToFront();
      await other.evaluate(k=>new Promise(ready=>{
        navigator.locks.request(k,()=>new Promise(release=>{window.release=release;ready()}));
      }),key);
      await draft();await click('#stepsConfirm');await click('#stepsCancel');await closed();
      await other.evaluate(()=>window.release());
      await p.evaluate(k=>navigator.locks.request(k,()=>{}),key);await other.close();
      assert.deepEqual(await saved(),initial);
      await draft();await click('#stepsConfirm');await closed();
      const next=await saved(),items=[{title:'Verify',done:true},{title:text,done:false}];
      assert.deepEqual(next.workChecklists,[{id:8,items}]);assert.deepEqual(next.tasks,initial.tasks);
      assert.ok(await p.evaluate(b=>!localStorage.getItem(b+'tasks')&&!localStorage.getItem(b+'work.tasks'),base));
      await p.reload();assert.equal(await p.textContent(card+' strong'),'1 / 2');
      await click('[data-id="8"] .change');await click('#deleteTask');
      await p.waitForSelector('#taskEditor .warning:not(:empty)');await p.keyboard.press('Escape');
      assert.deepEqual(await saved(),next);
      await click('header a');await click('#backups');
      const [download]=await Promise.all([p.waitForEvent('download'),click('.backup-download')]);
      const buffer=await readFile(await download.path()),copy=JSON.parse(buffer);
      assert.equal(copy.space.id,id);assert.equal(copy.version,6);
      assert.deepEqual(copy.checklists,[{id:1,items}]);
      copy.checklists[0].items.reverse();
      await p.setInputFiles('.backup-file',{name:'review.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(copy))});
      await p.waitForSelector('.diff-row[data-result="conflict"]');
      assert.doesNotMatch(await p.textContent('.backup-diff'),/Görüşme|Verify/);
      await p.goto(origin+'/work.html');await click(card);
      await p.locator('.step-check').last().check();await click('#stepsPreview');
      assert.equal(await p.locator('.steps-summary').count(),2);await fits();
      await p.evaluate(()=>{Storage.prototype.setItem=()=>{throw Error('quota')}});
      await click('#stepsConfirm');await p.waitForSelector('#stepsError:not(:empty)');
      assert.deepEqual(await saved(),next);
      await p.reload();await p.evaluate(v=>sessionStorage.setItem('jarvis.community.v1.context',v),'work:viewer:'+id);
      await p.reload();await click(card);
      assert.equal(await p.locator('#stepsPreview,.step-title,.step-remove').count(),0);
      assert.equal(await p.locator('.steps-summary li').count(),2);await fits();await audit(p,name+' viewer');
      await p.keyboard.press('Escape');await closed();assert.deepEqual(await saved(),next);
      await p.goto(pathToFileURL(file).href+(lang==='en'?'#en':''));
      await p.waitForSelector('#checklistDialog');await fits();await audit(p,name+' editor');
      assert.match(await p.textContent('#stepsCount'),/^1 \/ 3/);
      for(let i=0;i<3;i++)await p.locator('.step-remove').first().click();
      await click('#stepsPreview');await click('#stepsConfirm');await closed();
      assert.equal(await p.locator('.checklist-link strong').count(),0);
      await p.reload();await p.waitForSelector('#checklistDialog');assert.equal(await fields.count(),3);
      assert.deepEqual(errors,[]);
      console.log('PASS Chrome · '+name+' · order, review, lock, cancel, deletion, v6, quota, viewer, offline');
    }finally{await ctx.close()}
  }
}
