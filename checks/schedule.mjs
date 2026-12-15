// Drive a real editor, a read-only tab and a one-file sample with synthetic input.
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {writeFile} from 'node:fs/promises';
import {buildSchedule} from './build-pilot.mjs';
import {audit} from './keyboard.mjs';

export async function checkSchedule(browser,origin,folder){
  const file=join(folder,'schedule.html');
  await writeFile(file,await buildSchedule());
  for(const [width,lang] of [[360,'tr'],[1280,'en']]){
    const name='schedule · '+width+'px · '+lang,errors=[];
    const ctx=await browser.newContext({viewport:{width,height:860},timezoneId:'Europe/Istanbul'});
    ctx.setDefaultTimeout(8500);
    ctx.on('page',p=>p.on('pageerror',e=>errors.push(e.message)));
    ctx.on('request',r=>{
      if(r.method()!=='GET'||(!r.url().startsWith('file:')&&new URL(r.url()).origin!==origin))errors.push('unexpected request');
    });
    const p=await ctx.newPage(),click=s=>p.click(s);
    const key='jarvis.community.v1.work.tasks';
    const saved=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
    const fits=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&
      [...document.querySelectorAll('dialog[open]')].every(d=>d.scrollWidth<=d.clientWidth+1)),name+' overflow');
    const command=lang==='tr'?'Yarın saat 10:00 Sunum <em>örnek</em>':'Tomorrow at 10:00 Show <em>sample</em>';
    const submit=async text=>{
      await p.fill('#scheduleText',text);await p.press('#scheduleText','Enter');
    };
    const closed=()=>p.waitForSelector('#repeatDialog',{state:'detached'});
    try{
      await p.clock.setFixedTime(new Date('2028-02-28T08:30:00Z'));
      await p.goto(origin+'/');
      await p.evaluate(l=>{
        sessionStorage.setItem('jarvis.community.v1.context','work:editor');
        localStorage.setItem('jarvis.community.lang',l);
      },lang);
      await p.goto(origin+'/work.html');
      await submit('Tomorrow at 25:00 Test');await p.waitForSelector('#scheduleError:not(:empty)');
      assert.equal(await p.locator('#repeatDialog').count(),0);assert.equal(await saved(),null);
      await fits();await audit(p,name+' invalid');
      await submit(command);await p.waitForSelector('#repeatDialog');
      assert.equal(await p.inputValue('#repeatStart'),'2028-02-29');
      assert.equal(await p.inputValue('#repeatFrequency'),'once');
      assert.equal(await p.inputValue('#repeatTime'),'10:00');
      assert.ok(await p.isHidden('#repeatEnd'));
      assert.equal(await p.locator('#repeatDialog em').count(),0);
      assert.equal(await p.locator('#repeatApprove').count(),0);
      await fits();await audit(p,name+' draft');
      await p.keyboard.press('Escape');await closed();
      assert.equal(await p.getAttribute(':focus','id'),'scheduleText');
      assert.equal(await p.inputValue('#scheduleText'),command);
      await click('#scheduleDraft');await p.fill('#repeatTitle','Edited title');
      await click('#repeatPreview');assert.equal(await saved(),null);
      assert.equal(await p.locator('.repeat-list li').count(),1);
      await click('#repeatApprove');await closed();
      const s=await saved();assert.equal(s.tasks.length,1);
      assert.equal(s.tasks[0].title,'Edited title · 2028-02-29');
      assert.equal(s.reminders[0].at,Date.parse('2028-02-29T07:00:00Z'));
      assert.ok(!JSON.stringify(s).includes('<em>'));assert.equal(await p.inputValue('#scheduleText'),'');
      await p.reload();assert.equal(await p.locator('article').count(),1);
      await submit('Tomorrow at 10:00 Edited title');await click('#repeatPreview');
      await p.waitForSelector('#repeatSummary');assert.equal(await p.locator('#repeatApprove').count(),0);
      await click('#repeatCancel');await closed();assert.deepEqual(await saved(),s);
      await submit('Yarın Notları düzenle');await p.waitForSelector('#repeatDialog');
      await p.clock.setFixedTime(new Date('2028-02-28T21:01:00Z'));
      await click('#repeatPreview');await p.waitForSelector('#repeatError:not(:empty)');
      assert.equal(await p.locator('#repeatApprove').count(),0);assert.deepEqual(await saved(),s);
      await p.keyboard.press('Escape');await closed();
      await p.evaluate(()=>sessionStorage.setItem('jarvis.community.v1.context','work:viewer'));
      await p.reload();assert.ok(await p.isHidden('#scheduleBox'));assert.equal(await p.locator('#scheduleText').count(),0);
      await p.goto(pathToFileURL(file).href+(lang==='en'?'#en':''));
      await p.waitForSelector('#scheduleText');
      assert.equal(await p.getAttribute('html','lang'),lang);
      assert.match(await p.inputValue('#scheduleText'),/10:00/);
      await fits();await click('#scheduleDraft');
      assert.equal(await p.inputValue('#repeatFrequency'),'weekly');
      assert.equal(await p.locator('.repeat-days input:checked').count(),2);
      await click('#repeatPreview');assert.equal(await p.locator('.repeat-list li').count(),4);
      await click('#repeatApprove');await closed();
      assert.equal(await p.locator('article').count(),10);
      await p.reload();assert.equal(await p.locator('article').count(),6);
      await p.locator('.phrase-samples button').last().click();await click('#scheduleDraft');
      await click('#repeatPreview');assert.equal(await p.locator('.repeat-list li').count(),3);
      assert.deepEqual(errors,[]);
      console.log('PASS Chrome · '+name+' · keyboard, rollover, duplicate, read-only, sample');
    }finally{await ctx.close()}
  }
}
