// Run against two isolated Work profiles and the built offline example.
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {buildReport} from './build-pilot.mjs';
import {audit} from './keyboard.mjs';

export async function checkReport(browser,origin,folder){
  const demo=join(folder,'report.html');
  await writeFile(demo,await buildReport());
  for(const [width,lang] of [[360,'tr'],[1280,'en']]){
    const name='report · '+width+'px · '+lang;
    const ctx=await browser.newContext({viewport:{width,height:840},timezoneId:'Europe/Istanbul'});
    ctx.setDefaultTimeout(8000);
    const errors=[];
    ctx.on('page',p=>p.on('pageerror',e=>errors.push(e.message)));
    ctx.on('request',r=>{
      if(r.method()!=='GET'||(!r.url().startsWith('file:')&&new URL(r.url()).origin!==origin))errors.push('unexpected request');
    });
    const page=await ctx.newPage(),work='jarvis.community.v1.work.tasks';
    const click=selector=>page.click(selector);
    const fits=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&
      [...document.querySelectorAll('dialog[open]')].every(d=>d.scrollWidth<=d.clientWidth+1)),name+' overflow');
    const saved=()=>page.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort()));
    const rate=()=>page.textContent('#overallProgress');
    const tr=lang==='tr';
    const testName='Site "A", <em>Ölçü</em>';
    const source={revision:2,nextId:5,tasks:[
      {id:1,title:'Hidden title',done:false,work:{project:testName,started:true,due:'2000-01-01'}},
      {id:2,title:'Done title',done:true,work:{project:testName,started:false,due:'2000-01-02'}},
      {id:3,title:'Other job',done:false}
    ],reminders:[{id:4,title:'Private reminder',at:2200000000000}]};
    try{
      await page.goto(origin+'/');
      if(!tr)await click('#en');
      await page.evaluate(()=>{
        sessionStorage.setItem('jarvis.community.v1.context','work:editor');
        localStorage.setItem('jarvis.community.v1.tasks',JSON.stringify({revision:1,nextId:2,
          tasks:[{id:1,title:'Personal task',done:true}],reminders:[]}));
      });
      await page.goto(origin+'/work.html#report');
      assert.ok(await page.isVisible('#projectReport .empty'));
      assert.ok(await page.isDisabled('#reportCsv'));
      assert.equal(await page.locator('#overallProgress').count(),0);
      await page.evaluate(([k,s])=>localStorage.setItem(k,JSON.stringify(s)),[work,source]);
      await page.reload();
      const initial=await saved();
      assert.equal(await rate(),tr?'%33,3':'33.3%');
      assert.equal(await page.locator('.project-card').count(),2);
      assert.equal(await page.locator('.project-card em').count(),0);
      assert.doesNotMatch(await page.textContent('#projectReport'),/Personal task|Private reminder|Hidden title/);
      await fits();await audit(page,name+' overview');
      await click('.project-card [data-jump=late]');
      await page.waitForSelector('.doing article');
      assert.equal(await page.locator('article').count(),1);
      assert.equal(await page.textContent('article h3'),'Hidden title');
      assert.equal(await page.getAttribute('.stats [data-when=late]','aria-pressed'),'true');
      await click('#openReport');await page.waitForSelector('#overallProgress');
      assert.equal(await rate(),tr?'%33,3':'33.3%');
      await click('#reportBack');await page.waitForSelector('.doing article');
      assert.equal(await page.locator('article').count(),1);
      await click('#openReport');await page.waitForSelector('#reportCsv');
      await page.reload();
      await page.waitForSelector('#overallProgress');
      assert.equal(await saved(),initial);
      console.log('PASS Chrome · '+name+' · empty, totals, filters, drill-down, F5, axe');

      await click('#reportCsv');
      assert.ok(await page.evaluate(()=>document.activeElement.matches('#reportExport button:first-child')));
      await fits();await audit(page,name+' download preview');
      await page.keyboard.press('Escape');
      assert.ok(await page.isHidden('#reportExport'));
      await click('#reportCsv');
      const [file]=await Promise.all([page.waitForEvent('download'),click('#reportConfirm')]);
      const csv=await readFile(await file.path(),'utf8');
      assert.match(file.suggestedFilename(),/^Jarvis-Community-Report-\d{4}-\d{2}-\d{2}\.csv$/);
      assert.ok(csv.includes('Site ""A"", <em>Ölçü</em>'));
      assert.equal(csv.trimEnd().split('\r\n').length,3);
      assert.doesNotMatch(csv,/Private reminder|Personal task|Hidden title|Done title|Other job/);
      assert.equal(await saved(),initial);

      const other=await ctx.newPage();
      await other.goto(origin+'/');
      await other.evaluate(()=>sessionStorage.setItem('jarvis.community.v1.context','work:editor'));
      await other.goto(origin+'/work.html');
      await click('#reportCsv');
      await other.click('.doing .change');
      await other.selectOption('#taskStatus','done');await other.click('#preview');await other.click('#approve');
      await page.waitForSelector('#reportExport',{state:'hidden'});
      await page.waitForFunction(value=>document.querySelector('#overallProgress')?.textContent===value,tr?'%66,7':'66.7%');
      assert.equal(await page.textContent('.report-shortcuts [data-jump=late] strong'),'0');
      await other.close();
      await page.evaluate(()=>sessionStorage.setItem('jarvis.community.v1.context','work:viewer'));
      await page.reload();await page.waitForSelector('#overallProgress');
      assert.equal(await page.locator('#reportCsv').count(),0);
      const before=await saved();
      await click('.report-shortcuts [data-jump=open]');await page.waitForSelector('.todo article');
      assert.equal(await page.locator('article').count(),1);
      assert.equal(await page.locator('.change').count(),0);assert.equal(await saved(),before);
      console.log('PASS Chrome · '+name+' · CSV download, stale preview, other tab, viewer, isolation');

      await ctx.setOffline(true);
      await page.goto(pathToFileURL(demo).href+(tr?'':'#en-report'));
      await page.waitForSelector('#overallProgress');
      assert.equal(await rate(),tr?'%33,3':'33.3%');
      assert.equal(await page.locator('.project-card').count(),3);
      await fits();await audit(page,name+' offline report');
      await click('.report-shortcuts [data-jump=today]');
      await page.waitForSelector('.doing article');
      await click('.doing .change');await page.selectOption('#taskStatus','done');
      await click('#preview');await click('#approve');
      await page.waitForSelector('#workTasks .notice:not(:empty)');
      await click('#openReport');await page.waitForSelector('#overallProgress');
      assert.equal(await rate(),tr?'%50':'50%');
      await click('#reportBack');await page.waitForSelector('#openHistory');
      await click('#openHistory');await page.locator('.timeline .undo').first().click();await click('#historyApprove');
      await page.waitForSelector('#historyDialog',{state:'hidden'});
      await click('#openReport');await page.waitForSelector('#overallProgress');
      assert.equal(await rate(),tr?'%33,3':'33.3%');
      await page.reload();assert.equal(await page.locator('.project-card').count(),3);
      assert.deepEqual(errors,[]);
      console.log('PASS Chrome · '+name+' · offline example, complete, undo, reset, axe');
    }finally{await ctx.close()}
  }
}
