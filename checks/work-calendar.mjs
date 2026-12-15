// Only disposable browser contexts and synthetic Work data are used here.
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {buildWorkload} from './build-pilot.mjs';
import {audit} from './keyboard.mjs';

export async function checkWorkCalendar(browser,origin,folder){
  const file=join(folder,'work-calendar.html');
  await writeFile(file,await buildWorkload());
  for(const [width,lang] of [[360,'tr'],[1280,'en']]){
    const name='work calendar · '+width+'px · '+lang,errors=[];
    const ctx=await browser.newContext({viewport:{width,height:840},reducedMotion:'reduce'});
    ctx.setDefaultTimeout(8500);
    ctx.on('page',p=>p.on('pageerror',e=>errors.push(e.message)));
    ctx.on('request',r=>{
      if(r.method()!=='GET'||(!r.url().startsWith('file:')&&new URL(r.url()).origin!==origin))errors.push('unexpected request');
    });
    const p=await ctx.newPage(),click=s=>p.click(s);
    const base='jarvis.community.v1.',id='cb376a7c-94b1-45b8-91e9-af5f021c501f';
    const key=base+'space.'+id+'.Studio.tasks',defaultKey=base+'work.tasks';
    const initial={revision:2,nextId:3,tasks:[{id:1,title:'Private',done:false},{id:2,title:'Open',done:false}],
      reminders:[],workHistory:[]};
    const saved=(k=key)=>p.evaluate(name=>JSON.parse(localStorage.getItem(name)),k);
    const fits=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&
      [...document.querySelectorAll('dialog[open]')].every(d=>d.scrollWidth<=d.clientWidth+1)),name+' overflow');
    const open=()=>click('#openWorkCalendar');
    const closed=()=>p.waitForSelector('#workCalendar',{state:'hidden'});
    const approve=async()=>{await click('#wcConfirm');await closed()};
    const review=async()=>{
      await open();await p.uncheck('.wc-week input[value="7"]');await click('#wcAdd');await click('#wcPreview');
      assert.ok(await p.evaluate(()=>document.activeElement.matches('.wc-cancel')));
    };
    try{
      await p.goto(origin+'/');
      await p.evaluate(({base,id,key,defaultKey,initial,lang})=>{
        for(const k of [key,defaultKey])localStorage.setItem(k,JSON.stringify(initial));
        localStorage.setItem('jarvis.community.lang',lang);
        sessionStorage.setItem(base+'context','work:editor:'+id);
      },{base,id,key,defaultKey,initial,lang});
      await p.goto(origin+'/work.html#workload');
      await open();await fits();await audit(p,name+' settings');
      const today=await p.inputValue('#wcDate');
      await click('#wcAdd');await click('#wcAdd');await p.waitForSelector('#workCalendar .warning:not(:empty)');
      assert.equal(await p.locator('.wc-list button').count(),1);
      await click('.wc-list button');await p.keyboard.press('Escape');await closed();
      await review();await fits();await audit(p,name+' review');
      await p.keyboard.press('Enter');await closed();assert.deepEqual(await saved(),initial);

      const other=await ctx.newPage();await other.goto(origin+'/work.html');await p.bringToFront();
      await other.evaluate(k=>new Promise(ready=>{
        navigator.locks.request(k,()=>new Promise(release=>{window.release=release;ready()}));
      }),key);
      await review();await click('#wcConfirm');await click('.wc-cancel');
      await other.evaluate(()=>window.release());await p.evaluate(k=>navigator.locks.request(k,()=>{}),key);
      assert.deepEqual(await saved(),initial);
      await review();
      await other.evaluate(([k,s])=>localStorage.setItem(k,JSON.stringify({...s,revision:3})),[key,initial]);
      await closed();await other.close();
      const latest={...initial,revision:3};
      assert.deepEqual(await saved(),latest);
      await review();await p.evaluate(()=>{Storage.prototype.setItem=()=>{throw Error('quota')}});
      await click('#wcConfirm');await p.waitForSelector('#workCalendar .warning:not(:empty)');
      assert.deepEqual(await saved(),latest);await p.reload();

      await review();await approve();await p.reload();
      const workCalendar={week:[1,2,3,4,5,6],closed:[today]};
      assert.deepEqual(await saved(),{...initial,revision:4,workCalendar});
      await open();
      const [download]=await Promise.all([p.waitForEvent('download'),click('#wcDownload')]);
      const path=await download.path(),payload=JSON.parse(await readFile(path,'utf8'));
      assert.deepEqual(payload,{format:'jarvis-community-work-calendar',version:1,workspace:id,calendar:workCalendar});
      await click('#wcReset');await approve();await open();
      assert.deepEqual(await saved(),{...initial,revision:5});
      await p.setInputFiles('#wcFile',{name:'other.json',mimeType:'application/json',
        buffer:Buffer.from(JSON.stringify({...payload,workspace:null}))});
      await p.waitForSelector('#workCalendar .warning:not(:empty)');
      assert.match(await p.textContent('#workCalendar .warning'),/başka|another/);
      await p.setInputFiles('#wcFile',path);await p.waitForSelector('#wcConfirm');
      assert.deepEqual(await saved(),{...initial,revision:5});
      await approve();
      await p.evaluate(v=>sessionStorage.setItem('jarvis.community.v1.context',v),'work:viewer:'+id);
      await p.reload();await open();await fits();
      assert.equal(await p.locator('#workCalendar input,#wcConfirm,#wcDownload,#wcImport,#wcReset').count(),0);
      assert.deepEqual(await saved(),{...initial,revision:6,workCalendar});
      assert.deepEqual(await saved(defaultKey),initial);

      await ctx.setOffline(true);
      await p.goto(pathToFileURL(file).href+(lang==='en'?'#en-workload':''));
      await open();assert.equal(await p.locator('#wcImport,#wcDownload').count(),0);
      const [excluded,next]=await p.evaluate(()=>[2,3].map(n=>JarvisCalendar.shift(JarvisWork.day(),n)));
      await click('#wcAdd');await p.fill('#wcDate',excluded);await click('#wcAdd');await click('#wcPreview');
      assert.match(await p.textContent('#workCalendar .load-dependency'),/· 5$/);
      await approve();await fits();await audit(p,name+' closures');
      assert.equal(await p.locator('.load-day[data-closed=true]').count(),2);
      assert.equal(await p.textContent('[data-load=closed] strong'),'5');
      await click('[data-load=closed]');await click('.load-row[data-task="8"] .load-change');await click('#loadSuggest');
      assert.equal(await p.locator('.date-option').first().getAttribute('data-date'),next);
      await p.fill('#loadDate',excluded);await click('#loadPreview');await p.waitForSelector('#loadConfirm');
      assert.match(await p.textContent('#loadEditor'),/kapalı|closed/i);
      await p.keyboard.press('Escape');await p.reload();await p.waitForSelector('.load-day');
      assert.ok(await p.locator('[data-load=closed]').isHidden());
      assert.deepEqual(errors,[]);
      console.log('PASS Chrome · '+name+' · cancel, lock, stale tab, quota, backup, scope, reload, viewer, warnings, offline');
    }finally{await ctx.close()}
  }
}
