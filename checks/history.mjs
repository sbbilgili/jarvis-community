import assert from 'node:assert/strict';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {audit} from './keyboard.mjs';

// Disposable contexts, synthetic task names and the standalone built by checkWork.
export async function checkHistory(browser,origin,folder){
  for(const [width,lang] of [[360,'tr'],[1280,'en']]){
    const ctx=await browser.newContext({viewport:{width,height:840},timezoneId:'Europe/Istanbul'});
    ctx.setDefaultTimeout(7500);
    const errors=[];
    ctx.on('page',p=>p.on('pageerror',e=>errors.push(e.message)));
    ctx.on('request',r=>{
      if(r.method()!=='GET'||(!r.url().startsWith('file:')&&new URL(r.url()).origin!==origin))errors.push('unexpected request');
    });
    const page=await ctx.newPage(),name='history · '+width+'px · '+lang;
    const key='jarvis.community.v1.work.tasks';
    const saved=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
    const click=selector=>page.click(selector);
    const history=()=>click('#openHistory');
    const close=()=>click('.history-close');
    const approved=async()=>{
      await click('#historyApprove');
      await page.waitForSelector('#historyDialog',{state:'hidden'});
    };
    const fits=async()=>{
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&
        [...document.querySelectorAll('dialog[open]')].every(d=>d.scrollWidth<=d.clientWidth+1)),name+' overflow');
    };
    async function openBoard(p,mode='editor'){
      await p.goto(origin+'/');
      await p.evaluate(mode=>sessionStorage.setItem('jarvis.community.v1.context','work:'+mode),mode);
      await p.goto(origin+'/work.html');
      await p.waitForSelector('#openHistory');
    }
    try{
      await page.goto(origin+'/');
      if(lang==='en')await click('#en');
      await openBoard(page);
      assert.equal(await saved(),null);
      await history();await click('#historyToggle');await fits();
      await page.keyboard.press('Escape');
      assert.equal(await saved(),null);
      await history();await click('#historyToggle');await approved();
      assert.deepEqual((await saved()).workHistory,[]);
      await click('#newTask');
      await page.fill('#taskName','Plan <i>Prova</i>');
      await page.fill('#projectName','Proje A');
      await page.fill('#deadline','2030-06-02');
      await page.selectOption('#taskStatus','doing');
      await click('#preview');await click('#approve');
      await page.waitForSelector('.doing article');
      const created=await saved();
      assert.equal(created.workHistory.length,1);
      await click('header a');await click('#task-1-toggle');await click('#confirm');
      await page.waitForSelector('#tasks .row.done');
      await click('#workBoard');await page.waitForSelector('.done article');
      await page.reload();
      const before=await saved();
      assert.equal(before.workHistory[1].source,'home');
      await history();await fits();await audit(page,name+' list');
      assert.equal(await page.locator('.timeline li').count(),2);
      assert.equal(await page.locator('.timeline i').count(),0);
      assert.equal(await page.locator('.timeline .undo').count(),1);
      await click('.undo');
      assert.ok(await page.evaluate(()=>document.activeElement.matches('.history-cancel')));
      await fits();await audit(page,name+' review');
      await page.keyboard.press('Enter');
      assert.deepEqual(await saved(),before);
      await click('.undo');await approved();
      assert.deepEqual((await saved()).tasks,created.tasks);
      await page.waitForSelector('.doing article');
      await click('.change');await click('#deleteTask');await fits();
      await page.keyboard.press('Escape');
      assert.deepEqual((await saved()).tasks,created.tasks);
      await click('.change');await click('#deleteTask');await click('#approve');
      await page.waitForSelector('article',{state:'detached'});
      assert.equal((await saved()).tasks.length,0);
      await history();await click('.undo');await approved();await page.reload();
      assert.deepEqual((await saved()).tasks,created.tasks);
      console.log('PASS Chrome · '+name+' · opt-in, command and board, cancel, undo, delete and restore, reload, axe');

      const viewer=await ctx.newPage();await openBoard(viewer,'viewer');
      await viewer.click('#openHistory');
      assert.ok(await viewer.isVisible('.timeline'));
      assert.equal(await viewer.locator('#historyToggle,.undo').count(),0);
      await audit(viewer,name+' reader');
      await viewer.close();
      const other=await ctx.newPage();await openBoard(other);
      await history();await click('.undo');
      await other.click('#newTask');await other.fill('#taskName','Second task');
      await other.click('#preview');await other.click('#approve');
      await other.waitForSelector('.todo article');
      await page.waitForSelector('#historyDialog .warning');
      assert.equal(await page.locator('#historyApprove').count(),0);
      await close();await history();await page.selectOption('#historyFilter','1');
      assert.equal(await page.locator('.timeline li').count(),3);
      await click('.undo');await approved();
      assert.deepEqual((await saved()).tasks.map(t=>t.title),['Second task']);
      await other.close();
      const current=await saved();
      await history();await click('#historyToggle');await click('.history-cancel');
      assert.deepEqual(await saved(),current);
      await click('#historyToggle');await approved();
      const after=await saved();assert.deepEqual(after.tasks,current.tasks);
      assert.ok(!Object.hasOwn(after,'workHistory'));
      assert.ok(await page.evaluate(()=>localStorage.getItem('jarvis.community.v1.tasks')===null));
      console.log('PASS Chrome · '+name+' · viewer, two tabs, per-task filter, history erasure, isolation');

      await ctx.setOffline(true);
      await page.goto(pathToFileURL(join(folder,'work-demo.html')).href+'#'+lang);
      await history();assert.equal(await page.locator('.timeline li').count(),6);
      await page.selectOption('#historyFilter','1');await click('.undo');await approved();
      assert.equal(await page.locator('article').count(),5);
      await page.reload();assert.equal(await page.locator('article').count(),6);
      assert.deepEqual(errors,[]);
      console.log('PASS Chrome · '+name+' · offline sample undo and reset');
    }finally{await ctx.close()}
  }
}
