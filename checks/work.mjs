// Temporary browser profiles only. No user tasks, paid services or microphone.
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {readFile,writeFile} from 'node:fs/promises';
import {audit} from './keyboard.mjs';
import {buildWork} from './build-pilot.mjs';

export async function checkWork(browser,origin,folder){
  const file=join(folder,'work-demo.html');
  await writeFile(file,await buildWork());
  for(const [width,lang] of [[360,'tr'],[1280,'en']]){
    const ctx=await browser.newContext({viewport:{width,height:840},reducedMotion:'reduce',timezoneId:'Europe/Istanbul'});
    ctx.setDefaultTimeout(7000);
    const errors=[];
    ctx.on('page',p=>p.on('pageerror',e=>errors.push(e.message)));
    ctx.on('request',r=>{
      if(r.method()!=='GET'||(!r.url().startsWith('file:')&&new URL(r.url()).origin!==origin))errors.push('unexpected request');
    });
    const page=await ctx.newPage();
    const name='work · '+width+'px · '+lang;
    const key='jarvis.community.v1.work.tasks';
    const saved=()=>page.evaluate(k=>localStorage.getItem(k),key);
    const fits=async()=>{
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&
        [...document.querySelectorAll('dialog[open]')].every(d=>d.scrollWidth<=d.clientWidth+1)),name+' overflow');
    };
    const choose=async p=>{
      await p.goto(origin+'/work.html');
      assert.equal(await p.locator('article').count(),0);
      await Promise.all([p.waitForEvent('load'),p.click('#chooseWork')]);
      await p.waitForSelector('#newTask');
    };
    try{
      await page.goto(origin+'/');
      if(lang==='en')await page.click('#en');
      assert.ok(await page.isHidden('#workBoard'));
      await page.fill('#text',lang==='tr'?'Görev ekle Özel':'Add task Private');
      await page.click('#send');await page.click('#confirm');
      const personal=()=>page.evaluate(()=>localStorage.getItem('jarvis.community.v1.tasks'));
      const first=await personal();assert.ok(first);
      await choose(page);
      assert.equal(await page.locator('article').count(),0);
      assert.equal(await page.getAttribute('html','lang'),lang);
      await page.click('#newTask');
      await page.fill('#taskName','Kayıt');await page.click('#preview');
      assert.ok(await page.evaluate(()=>document.activeElement.matches('.cancel')));
      await page.keyboard.press('Escape');
      assert.equal(await saved(),null);
      await page.click('#newTask');
      const project='Ajans <em>Örnek</em>';
      await page.fill('#taskName','Mobil menü');
      await page.fill('#projectName',project);
      await page.fill('#deadline','2024-02-29');
      await page.selectOption('#taskStatus','doing');
      await fits();await audit(page,name+' form');
      await page.click('#preview');
      assert.equal(await saved(),null);
      assert.equal(await page.locator('dialog em').count(),0);
      await fits();await audit(page,name+' preview');
      await page.keyboard.press('Tab');await page.keyboard.press('Tab');
      assert.ok(await page.evaluate(()=>document.activeElement.id==='approve'));
      await page.keyboard.press('Enter');
      await page.waitForSelector('.doing article');
      const state=await saved();
      await page.reload();
      assert.equal(await page.textContent('.doing .tag'),project);
      assert.equal(await saved(),state);
      assert.equal(await page.textContent('[data-when=late] strong'),'1');
      await page.selectOption('#filterProject',':');
      assert.equal(await page.locator('article').count(),0);
      await page.selectOption('#filterProject','*');
      await page.click('[data-when=late]');
      await fits();await audit(page,name+' saved');
      await page.click('header a');
      await page.waitForSelector('#task-1-toggle');
      assert.match(await page.textContent('#tasks'),/Mobil menü/);
      await page.click('#task-1-toggle');
      await page.click('#workBoard');assert.ok(await page.isVisible('#draft'));
      // Reproduce immediate refresh during a queued approval, without losing data.
      const guard=()=>page.evaluate(()=>!window.dispatchEvent(new Event('beforeunload',{cancelable:true})));
      await page.evaluate(key=>new Promise(ready=>{
        navigator.locks.request(key,()=>new Promise(release=>{window.allowWrite=release;ready()}));
      }),key);
      await page.click('#confirm');
      assert.equal(await guard(),true);
      assert.equal(await saved(),state);
      await page.evaluate(()=>window.allowWrite());
      await page.waitForSelector('#tasks .row.done');
      assert.equal(await guard(),false);
      await page.reload();
      await page.waitForSelector('#tasks .row.done');
      await page.click('#workBoard');
      await page.waitForSelector('.done article');
      assert.equal(await page.textContent('[data-when=late] strong'),'0');
      assert.equal(await page.textContent('.done .tag'),project);
      assert.equal(await personal(),first);
      console.log('PASS Chrome · '+name+' · preview, cancel, keyboard, filters, shared list, queued write, reload, axe');

      await page.click('header a');
      await page.click('#backups');
      const [download]=await Promise.all([page.waitForEvent('download'),page.click('.backup-download')]);
      const bytes=await readFile(await download.path());
      const copy=JSON.parse(bytes.toString('utf8'));
      assert.equal(copy.version,3);assert.equal(copy.profile,'work');
      assert.equal(copy.tasks[0].work.project,project);
      await page.keyboard.press('Escape');
      await page.click('#task-1-remove');await page.click('#confirm');
      await page.waitForSelector('#task-1-toggle',{state:'detached'});
      await page.click('#backups');
      await page.setInputFiles('.backup-file',{name:'sample.json',mimeType:'application/json',buffer:bytes});
      await page.waitForSelector('.backup-rows li');
      assert.match(await page.textContent('.backup-rows'),/2024-02-29/);
      assert.equal(await page.locator('.backup-rows em').count(),0);
      await page.click('.backup-merge');
      await page.waitForSelector('#tasks .row.done');
      await page.click('#workBoard');
      await page.waitForSelector('.done article');
      assert.equal(await page.textContent('.done .tag'),project);
      assert.equal(await personal(),first);
      console.log('PASS Chrome · '+name+' · Work v3 download, preview and restore');

      const other=await ctx.newPage();
      await choose(other);
      await page.evaluate(()=>{window.oldEdit=document.querySelector('.change').onclick});
      await page.click('.change');await page.fill('#taskName','Old draft');await page.click('#preview');
      await other.click('.change');await other.fill('#taskName','New value');
      await other.click('#preview');await other.click('#approve');
      await other.waitForSelector('#taskEditor',{state:'hidden'});
      await other.waitForSelector('article h3:text("New value")');
      await page.waitForSelector('article h3:text("New value")');
      let after=await saved();
      assert.equal(JSON.parse(after).tasks[0].title,'New value');
      await page.click('#approve');
      const conflict=page.locator('#taskEditor[open] [role="alert"]:not(:empty)');
      await conflict.waitFor({state:'visible'});
      assert.match(await conflict.textContent(),/değişti|changed/);
      assert.equal(await page.textContent('#scheduleError'),'');
      assert.equal(await saved(),after);
      await page.keyboard.press('Escape');
      await page.waitForSelector('article h3:text("New value")');
      await page.evaluate(()=>window.oldEdit());
      assert.ok(await page.isHidden('#taskEditor'));
      await page.click('.change');await page.fill('#taskName','Cancelled');await page.click('#preview');
      await page.evaluate(()=>{window.oldApproval=document.querySelector('#approve').onclick});
      await page.keyboard.press('Escape');await page.waitForSelector('#taskEditor',{state:'hidden'});
      await page.click('.change');await page.fill('#taskName','Current');await page.click('#preview');
      await page.evaluate(()=>window.oldApproval());
      assert.equal(await saved(),after);assert.ok(await page.isVisible('#approve'));
      await page.evaluate(async()=>{
        const confirm=document.querySelector('#approve').onclick;
        await Promise.all([confirm(),confirm()]);
      });
      const revision=JSON.parse(after).revision;
      after=await saved();assert.equal(JSON.parse(after).revision,revision+1);
      assert.equal(JSON.parse(after).tasks[0].title,'Current');
      await other.waitForSelector('article h3:text("Current")');
      console.log('PASS Chrome · '+name+' · W01 retired controls and one fresh write');
      await other.close();
      await page.evaluate(()=>sessionStorage.setItem('jarvis.community.v1.context','work:viewer'));
      await page.reload();
      assert.equal(await page.locator('.change').count(),0);assert.ok(await page.isHidden('#newTask'));
      await page.click('[data-when=open]');assert.equal(await page.locator('article').count(),0);
      await page.click('[data-when=all]');await fits();await audit(page,name+' readonly');
      assert.equal(await saved(),after);assert.equal(await personal(),first);
      await page.evaluate(k=>localStorage.setItem(k,'bad json'),key);
      await page.reload();
      assert.equal(await page.locator('article').count(),0);
      assert.ok(await page.isHidden('#newTask'));assert.equal(await saved(),'bad json');
      console.log('PASS Chrome · '+name+' · conflict, read-only, unreadable data, isolation, axe');

      await ctx.setOffline(true);
      await page.goto(pathToFileURL(file).href+'#'+lang);
      assert.equal(await page.locator('article').count(),6);
      assert.equal(await page.getAttribute('html','lang'),lang);
      await fits();await audit(page,name+' offline');
      await page.click('.todo .change >> nth=0');
      await page.selectOption('#taskStatus','done');
      await page.click('#preview');await page.click('#approve');
      await page.waitForSelector('#taskEditor',{state:'hidden'});
      assert.equal(await page.locator('.done article').count(),3);
      await page.reload();
      assert.equal(await page.locator('.done article').count(),2);
      assert.deepEqual(errors,[]);
      console.log('PASS Chrome · '+name+' · standalone offline edit and reset, axe');
    }finally{await ctx.close()}
  }
}
