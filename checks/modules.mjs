import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {audit} from './keyboard.mjs';
import {buildModules} from './build-pilot.mjs';

export async function checkModules(browser,origin,work){
  const offline=join(work,'module-demo.html');
  await writeFile(offline,await buildModules());
  for(const [width,lang] of [[360,'tr'],[1280,'en']]){
    const name='modules · '+width+'px · '+lang;
    const ctx=await browser.newContext({viewport:{width,height:840},reducedMotion:'reduce'});
    ctx.setDefaultTimeout(7000);
    const errors=[];
    ctx.on('page',p=>{
      p.on('pageerror',e=>errors.push(e.message));
      p.on('download',()=>errors.push('unexpected download'));
    });
    ctx.on('request',req=>{
      const u=new URL(req.url());
      if(u.protocol!=='file:'&&(req.method()!=='GET'||u.origin!==origin||u.pathname.startsWith('/api/')))
        errors.push('unexpected network request');
    });
    const p=await ctx.newPage();
    const click=s=>p.click(s);
    const saved=()=>p.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort()));
    const fits=async()=>{
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name);
      assert.ok(await p.evaluate(()=>[...document.querySelectorAll('dialog[open],.module-panel')]
        .every(n=>n.scrollWidth<=n.clientWidth+1)),name);
    };
    const apply=async()=>{
      await click('.module-preview');
      await Promise.all([p.waitForEvent('load'),click('.module-confirm')]);
    };
    try{
      await p.goto(origin+'/');
      await p.evaluate(lang=>{
        sessionStorage.setItem('jarvis.community.v1.context','work:editor');
        localStorage.setItem('jarvis.community.lang',lang);
        localStorage.setItem('jarvis.community.v1.work.tasks',JSON.stringify({
          revision:1,nextId:2,tasks:[{id:1,title:'Demo',done:false,work:{project:'Office',started:false,due:'2020-01-01'}}],reminders:[]
        }));
      },lang);
      await p.reload();
      const initial=await saved();
      await click('#modules');
      assert.ok(await p.evaluate(()=>document.activeElement.id==='mod-chat'));
      await p.keyboard.press('Space');
      assert.ok(!await p.isChecked('#mod-chat'));
      await fits();await audit(p,name+' controls');
      await click('.module-preview');await fits();
      await p.keyboard.press('Escape');
      assert.equal(await p.evaluate(()=>sessionStorage.length),1);
      await click('#modules');
      for(const id of ['chat','extensions','csv','alerts'])await p.uncheck('#mod-'+id);
      await click('.module-preview');
      assert.equal(await p.locator('.module-diff').count(),4);
      await audit(p,name+' review');await click('.module-back');
      await apply();await p.reload();
      assert.ok(await p.isDisabled('#ask'));assert.ok(await p.isDisabled('#extensions'));
      assert.ok(await p.isEnabled('#backups'));assert.ok(await p.isEnabled('#addTask'));
      assert.equal(await saved(),initial);
      await click('#workBoard');await click('#openReport');
      await p.waitForSelector('#overallProgress');
      assert.equal(await p.locator('#reportCsv').count(),0);
      await click('#reportBack');await click('#openCalendar');
      await p.waitForSelector('#calendarAdd');
      assert.equal(await p.locator('#calendarAlerts').count(),0);
      assert.ok(await p.isEnabled('#calendarAdd'));await fits();
      assert.equal(await saved(),initial);assert.deepEqual(errors,[]);
      console.log('PASS Chrome · '+name+' · preview, Escape, reload, editable board, no export or alerts, axe');

      await p.goto(origin+'/');await click('#modules');
      await p.check('#mod-csv');await apply();
      await p.goto(origin+'/work.html#report');
      await click('#reportCsv');
      // A changed session must cancel even a previously opened export.
      await p.evaluate(()=>sessionStorage.removeItem('jarvis.community.v1.modules.work'));
      await click('#reportConfirm');
      assert.ok(await p.isHidden('#reportExport'));
      assert.match(await p.textContent('#projectReport .notice'),/indirilemedi|Download failed/);
      assert.equal(await saved(),initial);
      await p.evaluate(()=>sessionStorage.setItem('jarvis.community.v1.context','work:viewer'));
      await p.goto(origin+'/');await click('#modules');
      assert.equal(await p.locator('.module-toggle:disabled').count(),4);
      assert.equal(await p.locator('.module-preview').count(),0);
      await fits();assert.deepEqual(errors,[]);
      console.log('PASS Chrome · '+name+' · pending CSV rejected after settings change, read-only ceiling');

      await ctx.setOffline(true);
      await p.goto(pathToFileURL(offline).href+(lang==='en'?'#en':''));
      await p.uncheck('#mod-csv');await click('.module-preview');await click('.module-confirm');
      assert.equal(await p.locator('#results .module-no').count(),1);
      await p.selectOption('#profile','personal');
      assert.equal(await p.locator('.module-toggle').count(),2);
      await p.selectOption('#profile','work');assert.ok(!await p.isChecked('#mod-csv'));
      await p.selectOption('#mode','viewer');
      assert.equal(await p.locator('#results .module-yes').count(),1);
      await p.selectOption('#mode','editor');await fits();await audit(p,name+' offline');
      await p.reload();assert.ok(await p.isChecked('#mod-csv'));
      assert.deepEqual(errors,[]);
      console.log('PASS Chrome · '+name+' · self-contained preview, scope, mode changes and reset');
    }finally{await ctx.close()}
  }
}
